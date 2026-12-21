"""Local Course Atlas companion. Run with Python 3.10+ from a website checkout."""

from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
from threading import Lock
import time
from urllib.error import HTTPError
from urllib.parse import parse_qs, quote, urlencode, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

DOCS = Path(__file__).resolve().parents[2] / "docs"
PORT = int(os.environ.get("ATLAS_PORT", "8765"))
BASE = os.environ.get("ATLAS_ORIGIN", f"http://127.0.0.1:{PORT}").rstrip("/")
CANVAS = os.environ.get("CANVAS_ORIGIN", "").rstrip("/")
ID = os.environ.get("CANVAS_CLIENT_ID", "")
SECRET = os.environ.get("CANVAS_CLIENT_SECRET", "")
CALLBACK = "/study/canvas/callback"
SCOPES = " ".join(
    "url:GET|/api/v1/courses" + path
    for path in (
        "",
        "/:course_id/modules",
        "/:course_id/modules/:module_id/items",
        "/:course_id/pages/:url_or_id",
        "/:course_id/assignments/:id",
    )
)
sessions = {}
guard = Lock()


def configured():
    return bool(re.fullmatch(r"https://[a-z0-9.-]+", CANVAS, re.I) and ID and SECRET)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(path, token=None, params=None, method=None):
    if not configured() or not path.startswith(
        ("/api/v1/courses", "/login/oauth2/token")
    ):
        raise ValueError("Invalid Canvas endpoint")
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = Request(
        CANVAS + path,
        data=urlencode(params).encode() if params else None,
        headers=headers,
        method=method,
    )
    with build_opener(NoRedirect()).open(req, timeout=15) as reply:
        data = reply.read(4_194_305)
        if len(data) > 4_194_304:
            raise ValueError("Response too large")
        return json.loads(data) if data else {}, reply.headers.get("Link", "")


def pages(token, path):
    for _ in range(30):
        rows, links = request(path, token)
        if not isinstance(rows, list):
            raise ValueError("Expected a list")
        yield from rows
        nxt = re.search(r'<([^>]+)>;\s*rel="next"', links)
        if not nxt:
            return
        url = urlsplit(nxt[1])
        if (
            url.scheme != "https"
            or url.netloc != urlsplit(CANVAS).netloc
            or url.path != urlsplit(path).path
        ):
            raise ValueError("Invalid pagination")
        path = url.path + "?" + url.query
    raise ValueError("Too many pages")


def classes(token):
    path = "/api/v1/courses?enrollment_type=student&state[]=available&per_page=100"
    return [
        {"id": str(int(c["id"])), "name": c["name"]}
        for c in pages(token, path)
        if c.get("name")
    ]


def modules(token, cid):
    base = "/api/v1/courses/" + str(int(cid))
    result = []
    budget = 0
    for module in pages(token, base + "/modules?include[]=items&per_page=100"):
        items = module.get("items")
        if items is None or module.get("items_count", 0) > len(items):
            items = pages(
                token, base + f"/modules/{int(module['id'])}/items?per_page=100"
            )
        rows = []
        for item in items:
            if item.get("type") == "SubHeader":
                continue
            row = {"title": item.get("title") or item.get("type") or "Canvas item"}
            link = item.get("html_url") or ""
            if link.startswith(CANVAS + "/"):
                row["html_url"] = link
            slug = item.get("page_url")
            try:
                if item.get("type") == "Page" and slug and slug not in (".", ".."):
                    row["body"] = (
                        request(base + "/pages/" + quote(slug, safe=""), token)[0].get(
                            "body"
                        )
                        or ""
                    )
                elif item.get("type") == "Assignment" and item.get("content_id"):
                    row["description"] = (
                        request(
                            base + "/assignments/" + str(int(item["content_id"])), token
                        )[0].get("description")
                        or ""
                    )
            except HTTPError as error:
                if error.code not in (403, 404):
                    raise
            budget += len(json.dumps(row))
            if budget > 20_000_000 or len(result) >= 240:
                raise ValueError("Import a smaller export")
            rows.append(row)
        if rows:
            result.append({"name": module.get("name"), "items": rows})
    return {"modules": result}


def issue(info, seconds):
    key = secrets.token_urlsafe(32)
    now = time.monotonic()
    with guard:
        for stale in [k for k, v in sessions.items() if v["until"] <= now]:
            del sessions[stale]
        sessions[key] = {**info, "until": now + seconds}
    return key


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOCS), **kwargs)

    def log_message(self, *args):
        pass  # Do not log authorization codes, paths or course identifiers.

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        super().end_headers()

    def reply(self, obj=None, status=200, redirect=None, cookie=None):
        body = json.dumps(obj).encode() if not redirect else b""
        self.send_response(303 if redirect else status)
        if redirect:
            self.send_header("Location", redirect)
        if cookie is not None:
            attrs = "; Path=/study/canvas/; SameSite=Lax; HttpOnly"
            if BASE.startswith("https:"):
                attrs += "; Secure"
            if not cookie:
                attrs += "; Max-Age=0"
            self.send_header("Set-Cookie", "atlas=" + cookie + attrs)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        if self.headers.get("Host") != urlsplit(BASE).netloc:
            return self.reply({}, 403)
        if not url.path.startswith("/study/canvas/"):
            if self.command != "GET":
                return self.reply({}, 405)
            if url.path == "/":
                return self.reply(redirect="/study/")
            return super().do_GET()
        try:
            self.canvas(url)
        except (ValueError, KeyError, TypeError, OSError, HTTPError):
            self.reply(
                {"error": "Canvas was unavailable. Reconnect or use a course export."},
                502,
            )

    do_POST = do_GET

    def canvas(self, url):
        route = url.path.removeprefix("/study/canvas/")
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        key = cookie["atlas"].value if "atlas" in cookie else ""
        with guard:
            session = sessions.get(key, {})
            if time.monotonic() >= session.get("until", 0):
                sessions.pop(key, None)
                session = {}
        token = session.get("token")
        if self.command == "POST":
            if route != "logout" or self.headers.get("Origin") != BASE:
                return self.reply({}, 403)
            with guard:
                sessions.pop(key, None)
            if token:
                try:
                    request("/login/oauth2/token", token, method="DELETE")
                except (OSError, ValueError):
                    pass
            return self.reply({}, cookie="")
        if route == "status":
            return self.reply({"ready": configured(), "signedIn": bool(token)})
        if not configured():
            return self.reply({}, 503)
        if route == "login":
            state = secrets.token_urlsafe(32)
            params = urlencode(
                dict(
                    client_id=ID,
                    response_type="code",
                    redirect_uri=BASE + CALLBACK,
                    state=state,
                    scope=SCOPES,
                )
            )
            return self.reply(
                redirect=CANVAS + "/login/oauth2/auth?" + params,
                cookie=issue({"state": state}, 600),
            )
        if route == "callback":
            q = parse_qs(url.query)
            if not session.get("state") or not secrets.compare_digest(
                session["state"], q.get("state", [""])[0]
            ):
                return self.reply(
                    {"error": "Expired sign-in. Start again from Course Atlas."}, 403
                )
            with guard:
                valid = sessions.pop(key, None)
            if not valid or not q.get("code"):
                return self.reply(redirect="/study/?canvas=cancelled", cookie="")
            data = request(
                "/login/oauth2/token",
                params=dict(
                    grant_type="authorization_code",
                    client_id=ID,
                    client_secret=SECRET,
                    redirect_uri=BASE + CALLBACK,
                    code=q["code"][0],
                ),
            )[0]
            current = issue(
                {"token": data["access_token"]},
                min(3300, int(data.get("expires_in", 3600))),
            )
            return self.reply(redirect="/study/?canvas=connected", cookie=current)
        if not token:
            return self.reply({}, 401)
        if route == "classes":
            available = classes(token)
            session["ids"] = {r["id"] for r in available}
            return self.reply(available)
        match = re.fullmatch("course/([0-9]+)", route)
        if match and match[1] in session.get("ids", set()):
            return self.reply(modules(token, match[1]))
        self.reply({}, 404)


if __name__ == "__main__":
    if not re.fullmatch(
        r"https://[a-zA-Z0-9.-]+|http://(?:127\.0\.0\.1|localhost):[0-9]+", BASE
    ):
        raise SystemExit("Use a local origin or an HTTPS origin.")
    print(
        f"Course Atlas at {BASE}/study/ · Canvas {'configured' if configured() else 'file import only'}",
        flush=True,
    )
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        server.serve_forever()
