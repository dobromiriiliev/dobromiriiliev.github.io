# Course Atlas

[Open the study journal](https://dobromiriiliev.github.io/study/#cs1332) · [Design journal](../../design/COURSE-ATLAS.md)

Start with a class in the shelf. Select a numbered idea to read an explanation and worked example. Follow a dotted link to an application or source. The journal lists the other examples. Drag to orbit the selected node, use Shift and drag to pan, or pinch or scroll to zoom. With the chart focused, use the arrow keys, Shift and the arrows, +, − and Home. **Outline** lists every lesson, including those outside the current group of six.

## Bring in a class

1. Choose **+ Import**. Name the class and add an IMSCC or ZIP export, course documents, or your own notes. Only use resources you have permission to study. The public website accepts files directly in your browser.
2. Use Markdown headings to split notes into lessons. A Canvas cartridge can supply module order through its manifest or module metadata. Other files follow their headings or filenames. Check the import report and compare the outline to the syllabus.
3. Expand **Course materials** to read the text or retrieve an original. **Edit lesson** lets you correct the extracted explanation and example. Changes reset that lesson’s reviews. **Add materials** appends more lessons.
4. **Review** starts with recall. Reveal the answer, compare it against your work, then rate it. **Progress** shows when each lesson is due. **My data** lets you export a private backup, restore it, clear a class history or delete an imported class.

Supported inputs include text PDFs, DOCX, PPTX, HTML, Markdown, plain text, captions, CSV, TSV and Canvas module JSON. Text extraction leaves out figures, handwriting and scanned pages. Attach explanations for those. Imports have a 64 MB limit, a 32 MB limit per extracted archive member and a 240-lesson limit per class. Split larger exports. Course access, export options and attachment permissions depend on the institution.

The JSON format is an array of modules or an object containing `modules`. For example, save this as `vectors.json`.

```json
{
  "modules": [
    {
      "name": "Vector spaces",
      "items": [
        {
          "title": "A basis",
          "body": "A basis is a linearly independent set of vectors that spans the space. For example, (1, 0) and (0, 1) form a basis of the plane."
        }
      ]
    }
  ]
}
```

## What the questions measure

Each readable lesson has 240 scheduled prompt positions. Worked problems vary parameters and calculate an answer. Other cards remove a term from a sentence, compare concepts or ask you to justify an explanation against the reading. The same pattern can recur in different contexts, particularly with short notes. The original readings are the reference for grading. There is no AI grading, remote generation service or claim that a self-rating establishes subject mastery.

**Again** schedules another look in ten minutes. The first **Hard**, **Good** and **Easy** intervals are twelve hours, one day and four days. Due cards come first. Repeated success lengthens the interval, up to a year. A card is stable after two consecutive Good or Easy ratings while its next review is still in the future. A lesson counts as established when five cards meet that test.

## Private storage

IndexedDB holds uploads, notes, due dates and ratings under the current site origin and browser profile. They do not feed the GitHub project scanner. Clearing browser storage, using a different device or changing between the public site and localhost starts a separate library. Backups contain readable data and original attachments. Only restore backups you trust. Store them securely. For sensitive coursework use a separate local origin and a personal browser profile.

## Running the companion

Use a checkout of this repository and Python 3.10 or later. The server uses the standard library and binds only to loopback.

```sh
python3 tools/study/server.py
```

Open [the local journal](http://127.0.0.1:8765/study/). File import works without credentials. Keep using the same origin to access saved reviews.

### School-authorized Canvas sign-in

The public GitHub Pages deployment has no server-side secret. The institution must provision a scoped developer key for an approved deployment. Follow [Canvas OAuth](https://developerdocs.instructure.com/services/canvas/oauth2/file.oauth) and the [authorization endpoints](https://developerdocs.instructure.com/services/canvas/oauth2/file.oauth_endpoints). Do not give students a client secret or ask for personal access tokens.

1. Register the exact redirect URI, `ATLAS_ORIGIN` followed by `/study/canvas/callback`. The local default is `http://127.0.0.1:8765/study/canvas/callback`. If the institution requires HTTPS, run the companion behind a trusted HTTPS proxy on a dedicated origin. Preserve the original Host header, disable caching and exclude callback queries from access logs.
2. Allow the following five GET scopes on the developer key.

```text
url:GET|/api/v1/courses
url:GET|/api/v1/courses/:course_id/modules
url:GET|/api/v1/courses/:course_id/modules/:module_id/items
url:GET|/api/v1/courses/:course_id/pages/:url_or_id
url:GET|/api/v1/courses/:course_id/assignments/:id
```

3. Set `CANVAS_ORIGIN` to the institution’s HTTPS Canvas origin without a path. Inject `CANVAS_CLIENT_ID` and `CANVAS_CLIENT_SECRET` into the server environment using the institution’s secret manager. Set `ATLAS_ORIGIN` for HTTPS and optionally `ATLAS_PORT` for the loopback listener. Restart the server. Never commit those values.
4. Select **+ Import → Connect Canvas → Sign in through Canvas**. After consent, choose an active class and import its modules. Use **Disconnect Canvas** to clear the server session. The imported copy remains local until deleted.

The connector reads [module items](https://developerdocs.instructure.com/services/canvas/resources/modules), accessible page text and assignment descriptions. Files, quizzes and restricted resources remain links where Canvas supplies one. It never submits work or requests grades. Import creates a snapshot. A later import creates a separate copy. OAuth state is single-use and the server holds the short-lived session in memory. This companion is designed for a local or supervised pilot. Review hosting, access controls and retention with the institution before broader deployment.

## How the portfolio stays current

The Sync public projects action follows successful project refreshes on the portfolio repository and also checks public default branches on a 15-minute schedule. It recognizes explicit patterns listed in [connections.py](../connections.py). A changed code file can add an existing course topic and a shared skill. Each project page lists the source file. Manual connections remain in the curriculum. The scanner never enrolls the owner in new courses or consumes student data.

The scan skips hidden paths, secret-like filenames, large files and vendored code. It reads up to 60 unseen source blobs per project per run. Pending files can require another run. Unsupported languages and unrecognized techniques may have no inferred edges. Add a rule and a test for a new pattern. **portfolio-hide** and **readme-skip** exclude a repository from the scanner.

## Verification and dependencies

Install `requirements-test.txt` and Chrome, then run `python tools/test_atlas.py`. The suite uses an isolated browser and simulated Canvas responses. The browser loads a local Three.js core, DM Sans, PDF.js 5.4.624 and fflate 0.8.2. Their licenses are included in [assets](../../docs/assets) and [vendor](../../docs/study/vendor).
