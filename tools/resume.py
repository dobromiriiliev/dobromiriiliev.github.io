"""Render an ATS-readable, one-page public resume, with deep links into the map."""

from io import BytesIO
from fontTools.ttLib import TTFont as Variable
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from catalog import (
    ITEMS,
    PUBLIC_WORK,
    GH,
    WEB,
    NAME,
    SCHOOL,
    LINKEDIN,
    PDF,
    DEGREE,
    YEAR,
    PAPER,
    PAPER_TITLE,
)


def build(target):
    for name, weight in [("Text", 425), ("Bold", 690), ("Heading", 650)]:
        font = Variable(
            target
            / "assets"
            / ("space-grotesk.woff2" if name == "Heading" else "dm-sans.woff2")
        )
        instantiateVariableFont(font, {"wght": weight}, inplace=True)
        for record in font["name"].names:
            if record.nameID == 6:
                record.string = ("Portfolio" + name).encode(record.getEncoding())
        font.flavor = None
        buf = BytesIO()
        font.save(buf)
        buf.seek(0)
        pdfmetrics.registerFont(TTFont(name, buf))
    c = canvas.Canvas(str(target / PDF), pagesize=(612, 792), invariant=1)
    c.setTitle(NAME + " | Computer Science")
    c.setAuthor(NAME)
    c.setSubject("Software engineering, scientific computing and machine learning")
    ink, mid, teal = "#10243b", "#33465a", "#006264"
    x, right = 34, 578

    def txt(s, y, sz=10.25, font="Text", color=ink, x0=x, url=None, limit=right):
        length = pdfmetrics.stringWidth(s, font, sz)
        if length + x0 > limit + 0.15:
            raise ValueError((s, round(length + x0 - limit, 2)))
        c.setFont(font, sz)
        c.setFillColor(HexColor(color))
        c.drawString(x0, y, s)
        if url:
            c.linkURL(url, (x0, y - 2, x0 + length, y + sz), relative=0)
        return x0 + length

    def righttxt(s, y, sz=9.6):
        begin = right - pdfmetrics.stringWidth(s, "Text", sz)
        txt(s, y, sz, "Text", mid, begin)
        return begin - 6

    txt(NAME, 744, 27, "Heading")
    righttxt("Atlanta, GA", 748, 10.4)
    pos = x
    for lab, link in [
        (WEB.split("//")[1][:-1], WEB),
        (GH.split("//")[1], GH),
        ("linkedin.com/in/dobiiliev", LINKEDIN),
    ]:
        if pos > x:
            pos = txt("     /     ", 725, 10.3, "Text", "#8094a3", pos)
        pos = txt(lab, 725, 10.3, "Bold", teal, pos, link)
    y = 725

    def section(s):
        nonlocal y
        y -= 25
        end = txt(s.upper(), y, 10.9, "Heading", teal)
        c.setStrokeColor(HexColor("#a7c9c9"))
        c.setLineWidth(0.55)
        c.line(end + 10, y + 3.4, 198 if s == "Selected projects" else right, y + 3.4)
        y -= 1

    def title(s, role, date, key=None):
        nonlocal y
        y -= 17.4
        stop = righttxt(date, y)
        start = txt(s, y, 10.9, "Bold", ink, url=WEB + "#" + key if key else None)
        if role:
            txt("  /  " + role, y, 10.3, "Text", mid, start, limit=stop)

    def line(s):
        nonlocal y
        y -= 14.0
        txt(s, y, 10.1, "Text", mid)

    def job(key, org, role, *bullets):
        title(org, role, ITEMS[key]["time"], key)
        for s in bullets:
            line(s)

    section("Education")
    title(SCHOOL, DEGREE, YEAR)
    line(
        "Coursework in algorithms, computer organization, linear algebra, probability and combinatorics."
    )
    section("Experience")
    job(
        "spectroscopy",
        "Georgia Tech Research Institute",
        "Quantum spectroscopy research",
        "Use tensor networks to simulate molecular spectra and compare the signatures of related compounds.",
    )
    job(
        "radar",
        "Georgia Tech Research Institute · SEAL",
        "Research assistant",
        "Integrated regression tests into GitLab CI/CD to catch numerical changes in radar simulations.",
        "Measure runtime and output variation across runs to distinguish model changes from stochastic variability.",
    )
    job(
        "ibm",
        "IBM Granite",
        "Machine learning intern",
        "Built a Python and Docling pipeline to parse text and tables from 4–6 PDFs per second and split them into chunks.",
        "Benchmarked FAISS and Qdrant for vector search and integrated more than 10 REST APIs into the Docker pipeline.",
    )
    job(
        "makerspace",
        "NVIDIA AI Makerspace",
        "Georgia Tech VIP research software developer",
        "Built Linux and Slurm workflows to schedule CPU and GPU experiments on shared computing clusters.",
    )
    job(
        "emory",
        "Emory University",
        "Computational pathology research intern",
        "Automated QuPath with Python and paquo to segment tissue with U-Net and classify regions with DenseNet.",
    )
    job(
        "sandia",
        "Sandia National Laboratories",
        "Scientific computing software engineering intern",
        "Compared CPU and GPU Monte Carlo runs for identical random sequences with fixed seeds and matching inputs.",
        "Automated six scientific workflows in Python and Bash, cutting manual processing time by about 40%.",
    )
    section("Selected projects")
    suffix = f"All {len(ITEMS)} projects and roles"
    sx = right - pdfmetrics.stringWidth(suffix, "Bold", 9.4)
    txt(suffix, y + 1, 9.4, "Bold", teal, sx, WEB + "#work")
    newest = PUBLIC_WORK[0][1] if PUBLIC_WORK else None
    if newest:
        latest = newest["title"]
        while (
            pdfmetrics.stringWidth("Latest public project   " + latest, "Text", 9.4)
            > sx - 226
        ):
            latest = latest[:-2] + "…"
        label = "Latest public project   " + latest
        txt(
            label,
            y + 1,
            9.4,
            "Text",
            ink,
            sx - 15 - pdfmetrics.stringWidth(label, "Text", 9.4),
            WEB + "#" + newest["id"],
            limit=sx - 5,
        )
    title(
        "Q-Scope", "Georgia Tech Quantum Hackathon winner", "Python, Qiskit", "qscope"
    )
    line(
        "Built the simulation and Bayesian inference loop for diagnosing drift in a four-qubit Ising model."
    )
    line(
        "Ranked 98 candidate experiments by expected information gain across 60 possible drift scenarios."
    )
    title("AtlasFS", "Distributed file system", "C++, Linux, TCP/IP", "atlasfs")
    line(
        "Built a coordinator for chunk replication, per-chunk reader–writer locks and failover after missed heartbeats."
    )
    title(
        "Shadowboxing",
        "Independent solution to Jane Street’s December 2026 puzzle",
        "Python, OR-Tools",
        "shadowboxing",
    )
    line(
        "Modeled numerical and spatial constraints in CP-SAT to solve five linked grids covering 979 cells."
    )
    title(
        "MATH 1554 Visual Companion",
        "Linear algebra course materials",
        "Python, Manim",
        "companion",
    )
    line(
        "Created 42 animated scenes showing how to solve systems of equations and visualize linear transformations."
    )
    section("Teaching, leadership and training")
    job(
        "club",
        "Google Developer Club",
        "Founder and executive team member",
        "Connected students with more than 20 developers through IBM TechXchange and DevFest.",
    )
    job(
        "physics-ta",
        "Georgia Tech",
        "Undergraduate teaching assistant, physics labs",
        "Guide students in testing their predictions against lab measurements in mechanics and electromagnetism.",
    )
    job(
        "bloomberg",
        "Bloomberg Accelerator",
        "Student participant",
        "Compared option chains and backtested a strategy that placed third among Georgia Tech participants.",
    )
    section("Publication")
    y -= 15
    txt(
        "A. Goyal, D. Iliev and R. Guardado. “"
        + PAPER_TITLE.rsplit(" Neurological", 1)[0],
        y,
        10.1,
        "Text",
        mid,
        url=PAPER,
    )
    y -= 14.0
    txt(
        "Neurological Analysis.” IEEE Underwater Technology, 2025.  doi.org/10.1109/UT61067.2025.10947443",
        y,
        10.1,
        "Text",
        teal,
        url=PAPER,
    )
    section("Technical skills")
    line(
        "Python, C, C++, Bash, Linux, Git, Docker, Slurm, GitLab CI/CD, NumPy, PyTorch, Qiskit, FAISS, Qdrant and MATLAB."
    )
    assert y > 25, y
    c.showPage()
    c.save()
    print("Résumé bottom baseline", round(y, 2))
