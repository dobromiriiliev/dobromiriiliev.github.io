# Course Atlas · Design journal

## Entry 01 · The contract before the interface

I want this to feel like an instrument I could have opened in a campus computer lab in 2004. The map is the dark drawing surface. The paper at its edge is where I read, work and check my answers. The map answers “Where am I?” The journal answers “What do I do next?”

I build in one direction. A screen may only assemble components. A component may only assemble controls. A control may only spend tokens from its own layer. When a composition fails at a small size I fix the smallest responsible part first.

## Entry 02 · Atoms

| Law | Constraint | Rejection test |
| --- | --- | --- |
| A01 · Rhythm | Use a 4 px unit. The only spacing steps are 4, 8, 12, 16, 20, 24 and 32 px. Optical offsets, borders, type and projected coordinates are separate measurements. | A one-off margin to fix a screen rejects the change. |
| A02 · Ink | Navy is space. Ivory is reading paper. Cyan marks a connection. Amber marks the selection. Green is earned recall. Red is reserved for errors and destructive choices. | Removing color must leave the active selection and review result legible. |
| A03 · Type | DM Sans for commands, a local serif for long reading, monospace for identifiers and measurements. Body text is at least 16 px with 1.45 leading. Microtype starts at 12 px. Cap a reading line at 68 characters. | Titles may wrap. No ellipsis may be the only way to read a lesson name. |
| A04 · Shape | One-pixel strokes, two-pixel corners on controls, square panels. Depth belongs to the map, the page edge and pressed buttons. | No glass blur, decorative gradients, pill collections or unexplained pictograms. |
| A05 · Mechanics | Commands have text and hover, focus, pressed and disabled states. Buttons are at least 36 px high and 44 px on touch screens. Focus gets a 3 px outline. | Tab through every route without a mouse. A hidden or clipped focus is a defect. |
| A06 · Motion | Nothing auto-rotates. The map responds to deliberate movement. No motion carries information by itself. | Reduced motion must preserve every action and the complete reading order. |
| A07 · Contrast | Target 4.5 to 1 for ordinary text, 3 to 1 for large text and control boundaries. | Measure rendered colors on both the chart and the paper. |

## Entry 03 · Molecules

| Component | Parts | Invariant |
| --- | --- | --- |
| Course entry | Code, short title, selected edge | A student can tell which class is open with color disabled. |
| Tree node | Number, name, projected stem | Leave the label facing the reader. Keep full text available in the outline. |
| Reading entry | Topic, explanation, worked example, references | A reference opens its source. Imported text is inert. |
| Review card | Prompt, reveal, answer, evidence, four ratings | No rating exists before reveal. No automatic credit for opening a page. |
| Progress measure | Number, denominator, meter, next review | Stable recall requires repeated success. Explain how counts are computed. |
| Import form | Named inputs, source choice, status, commit | No empty class, invisible failure, silent file omission or transfer of notes to the portfolio. |

## Entry 04 · Organisms

1. **Shelf.** Keep the course picker, search and import together. Personal classes stay distinct from the public set.
2. **Chart.** Show the current course, one focus and its neighbors. Project links grow from the selected topic. Rotation, pan, zoom and a home position belong to the chart. An ordered outline offers the same destinations by keyboard.
3. **Field journal.** Use a continuous paper surface. Place the reading, original materials, private annotations and practice entry in learning order.
4. **Practice.** One question owns the page. Keep the answer hidden until recall. Each rating updates scheduling, progress and the next prompt in one operation.
5. **Transfer desk.** Explain what stays on the device before asking for files. A visible export and erase path is mandatory.

## Entry 05 · Page gates

A wide window has a shelf, chart and page. At narrower widths the shelf becomes a picker. On a phone the map leads into the same journal in document order. Never scale a desktop screen down to phone size.

Before releasing a revision I open a short class, a long class and a new import. I test 390 px and 1440 px widths, drag, keyboard access, content overflow, answer concealment, recovery after reload, invalid input, a lost network and the privacy boundary. I record exceptions and fixes here. A passing screenshot alone proves none of these.


## Entry 06 · Assembly order

When a new screen is proposed I first name the single decision that belongs there. I write down what the reader needs before making it, what confirms it and how to undo it. Only then do I choose controls. Adding a second primary action means I have two screens competing for attention.

| Step | I build | I refuse to ship |
| --- | --- | --- |
| 0. Tokens | A semantic name for each color, space and type role in [atlas.css](../docs/study/atlas.css) | A new swatch without a purpose, a raw hex value outside the palette, a one-off gap or a second typeface for the same role |
| 1. Atoms | A text button, field, anchor, heading, meter, focus ring or rule in [controls.js](../docs/study/controls.js) | An atom that knows a course ID, touches storage or imports the chart |
| 2. Molecules | Rows built around a single state change, such as a labelled field, answer disclosure or a four-way rating | Another way to render the same control, a state conveyed by hue alone or the source answer in the unrevealed page |
| 3. Organisms | The [chart](../docs/study/tree.js), the [journal](../docs/study/app.js), the shelf and the transfer desk | A chart that owns the review schedule or a lesson renderer that parses arbitrary markup |
| 4. Page | One selected class, concept and journal tab in the URL, with the same selection on every visible surface | Losing my place when I return from a project, leaking a course title into a shared link or hiding the source of an answer |

### Worked decision · rating one answer

The smallest visible piece is a button with a text label. A second line tells me when the card will return. Four buttons make one decision. I only see that row after I have tried the question and revealed its answer. When I press Good I expect the card, due date and progress count to change together.

The [scheduler](../docs/study/practice.js) computes the interval. The [store](../docs/study/store.js) commits my rating. Only a successful write advances the page. The card being graded stays fixed even if another card becomes due while I think. Until I rate it there is no credit.

### Worked decision · selecting an idea

The course stays at the center. The selected idea has an amber edge, a chevron, a number and its name in the journal. A solid curve belongs to a lesson. A dashed curve belongs to a project or a source. The page lists every other example so that the first link has no special academic weight.

Keep the world coordinates separate from the projected label coordinates. Snapshot the pivot before moving any projected label. Search outward for the closest readable position. If a narrow phone has no room for the final label, reserve evenly spaced rows for that projection. Return to the free layout as soon as there is room. The outline remains available throughout.

## Entry 07 · First release review

| Observation | Smallest fix | Release check |
| --- | --- | --- |
| A paper field rule painted over the primary button. White type disappeared on the cream surface. | Lower the specificity of the base field. Put the command colors in the palette. | Read foreground and background from the rendered page. Reject anything below 4.5 to 1 on the tested pairs. |
| The second branch was measured from a pivot I had already shifted. Several labels ended up in the same quadrant. | Copy the pivot once before the projection pass. | Orbit, zoom and reset in an isolated browser. Check initial node rectangles for every class. |
| The six-topic probability course crowded a 320 px screen. | Give the chart a minimum drawing height and handle a fully occupied gap. | Open all 21 courses at 320 × 650, 390 × 844, 844 × 510 and 1440 × 900. Check clipping, collisions, horizontal overflow and command height. |
| Revealing the first answer failed to compute interval labels. | Use the scheduler’s shared time unit. | Reveal, rate, reload and read the saved note and count. No rating control may exist before reveal. |
| An imported sentence could be mistaken for a worked solution. | Label extracted examples “From the material.” Keep the original accessible. | Read a text PDF and a sample Canvas cartridge. Check that embedded markup stays inert and does not load remote resources. |

### Evidence and limits

[The release tests](../tools/test_atlas.py) exercise the token contract, contrast samples, initial map geometry, active controls, simulated Canvas sign-in, source imports, offline review after loading, scheduling, backup and restoration. On the first release, 92 × 240 yielded 22,080 distinct prompt positions across 21 classes. Each lesson produced 240 different question strings. Of the total, 9,200 use calculated answers. Many share a method or a prompt pattern. Distinct wording alone says nothing about the instructional value of a question.

The geometry test samples the starting view. It cannot prove every possible camera angle, screen size or imported title. The contrast sample does not certify accessibility. Canvas sign-in needs a separate test with a real institutional key.

## Entry 08 · Rule for the next revision

Record the failing task, viewport, input method and current result. Change the lowest layer responsible for the defect. Write down the new result and a repeatable check. A deliberate exception must name the reader it helps, the rule it bends and the condition for removing it. A prettier screenshot on its own does not pass this review.
