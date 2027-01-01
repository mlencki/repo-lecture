# Scenes

All scenes a lesson can use, grouped by what they show. This file is generated from `engine/scenes` by
`lecture catalogue --all`. Do not edit it by hand.

A segment selects its scene with `type` and sets the fields listed below. A segment without a scene keeps the
previous one. `lecture catalogue <type>` prints one scene with an example. An id is up to 20 lowercase letters, digits and hyphens.
`text, up to 40` means at most 40 characters.

## At a glance

**Opening and closing**

<table>
<tr>
<td align="center"><a href="#links-where-can-i-read-more"><img src="pictures/scenes/links.webp" width="190" alt="The scene links"><br>links</a></td>
<td align="center"><a href="#summary-what-should-i-remember-from-this-lesson"><img src="pictures/scenes/summary.webp" width="190" alt="The scene summary"><br>summary</a></td>
<td align="center"><a href="#title-what-is-this-lesson-about"><img src="pictures/scenes/title.webp" width="190" alt="The scene title"><br>title</a></td>
</tr>
</table>

**Code**

<table>
<tr>
<td align="center"><a href="#anatomy-what-does-each-part-of-this-line-mean"><img src="pictures/scenes/anatomy.webp" width="190" alt="The scene anatomy"><br>anatomy</a></td>
<td align="center"><a href="#annotate-what-should-i-notice-in-these-lines"><img src="pictures/scenes/annotate.webp" width="190" alt="The scene annotate"><br>annotate</a></td>
<td align="center"><a href="#blocks-what-is-inside-this-condition-loop-or-callback-and-what-is-not"><img src="pictures/scenes/blocks.webp" width="190" alt="The scene blocks"><br>blocks</a></td>
<td align="center"><a href="#code-which-lines-do-this-and-where-are-we-in-the-process"><img src="pictures/scenes/code.webp" width="190" alt="The scene code"><br>code</a></td>
</tr>
<tr>
<td align="center"><a href="#copies-how-do-these-copies-differ"><img src="pictures/scenes/copies.webp" width="190" alt="The scene copies"><br>copies</a></td>
<td align="center"><a href="#diff-which-lines-did-this-change-remove-and-add"><img src="pictures/scenes/diff.webp" width="190" alt="The scene diff"><br>diff</a></td>
<td align="center"><a href="#dive-what-happens-inside-this-call"><img src="pictures/scenes/dive.webp" width="190" alt="The scene dive"><br>dive</a></td>
<td align="center"><a href="#morph-how-does-the-simple-version-become-this-one"><img src="pictures/scenes/morph.webp" width="190" alt="The scene morph"><br>morph</a></td>
</tr>
<tr>
<td align="center"><a href="#outline-how-is-this-file-structured"><img src="pictures/scenes/outline.webp" width="190" alt="The scene outline"><br>outline</a></td>
<td align="center"><a href="#pair-how-are-these-two-places-connected"><img src="pictures/scenes/pair.webp" width="190" alt="The scene pair"><br>pair</a></td>
<td align="center"><a href="#runs-where-do-these-two-cases-diverge"><img src="pictures/scenes/runs.webp" width="190" alt="The scene runs"><br>runs</a></td>
<td align="center"><a href="#terminal-what-happens-when-i-run-this"><img src="pictures/scenes/terminal.webp" width="190" alt="The scene terminal"><br>terminal</a></td>
</tr>
<tr>
<td align="center"><a href="#trace-how-do-the-values-change-step-by-step"><img src="pictures/scenes/trace.webp" width="190" alt="The scene trace"><br>trace</a></td>
<td align="center"><a href="#uses-where-is-this-name-used-and-where-is-it-not"><img src="pictures/scenes/uses.webp" width="190" alt="The scene uses"><br>uses</a></td>
</tr>
</table>

**Data**

<table>
<tr>
<td align="center"><a href="#align-which-part-here-corresponds-to-which-part-there"><img src="pictures/scenes/align.webp" width="190" alt="The scene align"><br>align</a></td>
<td align="center"><a href="#cells-what-is-in-each-position-of-a-row-or-a-grid-and-how-does-it-move"><img src="pictures/scenes/cells.webp" width="190" alt="The scene cells"><br>cells</a></td>
<td align="center"><a href="#chart-how-much-compared-with-what"><img src="pictures/scenes/chart.webp" width="190" alt="The scene chart"><br>chart</a></td>
<td align="center"><a href="#hierarchy-what-is-the-structure-of-this-tree-and-how-does-it-grow-or-split"><img src="pictures/scenes/hierarchy.webp" width="190" alt="The scene hierarchy"><br>hierarchy</a></td>
</tr>
<tr>
<td align="center"><a href="#http-what-is-sent-over-the-network-and-what-comes-back"><img src="pictures/scenes/http.webp" width="190" alt="The scene http"><br>http</a></td>
<td align="center"><a href="#journey-what-does-this-data-look-like-at-each-step"><img src="pictures/scenes/journey.webp" width="190" alt="The scene journey"><br>journey</a></td>
<td align="center"><a href="#matrix-which-combinations-apply"><img src="pictures/scenes/matrix.webp" width="190" alt="The scene matrix"><br>matrix</a></td>
<td align="center"><a href="#merge-what-is-the-result-of-merging-one-into-the-other"><img src="pictures/scenes/merge.webp" width="190" alt="The scene merge"><br>merge</a></td>
</tr>
<tr>
<td align="center"><a href="#plot-how-does-a-number-grow-or-fall"><img src="pictures/scenes/plot.webp" width="190" alt="The scene plot"><br>plot</a></td>
<td align="center"><a href="#query-what-does-this-query-do-to-the-rows"><img src="pictures/scenes/query.webp" width="190" alt="The scene query"><br>query</a></td>
<td align="center"><a href="#schema-how-is-the-data-structured"><img src="pictures/scenes/schema.webp" width="190" alt="The scene schema"><br>schema</a></td>
<td align="center"><a href="#share-how-much-of-the-whole-is-this"><img src="pictures/scenes/share.webp" width="190" alt="The scene share"><br>share</a></td>
</tr>
<tr>
<td align="center"><a href="#sieve-what-gets-through-and-what-is-rejected"><img src="pictures/scenes/sieve.webp" width="190" alt="The scene sieve"><br>sieve</a></td>
<td align="center"><a href="#space-where-are-things-on-a-surface-and-how-far-apart"><img src="pictures/scenes/space.webp" width="190" alt="The scene space"><br>space</a></td>
<td align="center"><a href="#state-which-states-can-this-have-and-what-causes-each-transition"><img src="pictures/scenes/state.webp" width="190" alt="The scene state"><br>state</a></td>
<td align="center"><a href="#table-how-do-these-cases-compare"><img src="pictures/scenes/table.webp" width="190" alt="The scene table"><br>table</a></td>
</tr>
<tr>
<td align="center"><a href="#template-what-text-do-we-get-with-this-value"><img src="pictures/scenes/template.webp" width="190" alt="The scene template"><br>template</a></td>
<td align="center"><a href="#viewport-which-part-of-it-is-visible"><img src="pictures/scenes/viewport.webp" width="190" alt="The scene viewport"><br>viewport</a></td>
</tr>
</table>

**Architecture**

<table>
<tr>
<td align="center"><a href="#boundary-how-far-does-it-get-and-what-stops-it"><img src="pictures/scenes/boundary.webp" width="190" alt="The scene boundary"><br>boundary</a></td>
<td align="center"><a href="#cycle-what-repeats-again-and-again"><img src="pictures/scenes/cycle.webp" width="190" alt="The scene cycle"><br>cycle</a></td>
<td align="center"><a href="#flow-what-are-the-components-how-are-they-grouped-and-what-passes-between-them"><img src="pictures/scenes/flow.webp" width="190" alt="The scene flow"><br>flow</a></td>
<td align="center"><a href="#heatmap-where-is-the-code-and-where-does-it-change"><img src="pictures/scenes/heatmap.webp" width="190" alt="The scene heatmap"><br>heatmap</a></td>
</tr>
<tr>
<td align="center"><a href="#history-how-did-it-become-like-this"><img src="pictures/scenes/history.webp" width="190" alt="The scene history"><br>history</a></td>
<td align="center"><a href="#holders-who-holds-a-reference-to-this-and-does-it-still-exist"><img src="pictures/scenes/holders.webp" width="190" alt="The scene holders"><br>holders</a></td>
<td align="center"><a href="#lanes-what-happens-in-parallel-and-who-waits-for-whom"><img src="pictures/scenes/lanes.webp" width="190" alt="The scene lanes"><br>lanes</a></td>
<td align="center"><a href="#layers-which-layers-does-the-system-have-and-which-one-are-we-in"><img src="pictures/scenes/layers.webp" width="190" alt="The scene layers"><br>layers</a></td>
</tr>
<tr>
<td align="center"><a href="#picture-what-does-it-look-like-in-the-images-of-the-project"><img src="pictures/scenes/picture.webp" width="190" alt="The scene picture"><br>picture</a></td>
<td align="center"><a href="#pileup-how-many-are-there-after-each-step"><img src="pictures/scenes/pileup.webp" width="190" alt="The scene pileup"><br>pileup</a></td>
<td align="center"><a href="#ripple-what-does-this-change-affect"><img src="pictures/scenes/ripple.webp" width="190" alt="The scene ripple"><br>ripple</a></td>
<td align="center"><a href="#screen-what-does-the-user-see-and-which-code-is-behind-it"><img src="pictures/scenes/screen.webp" width="190" alt="The scene screen"><br>screen</a></td>
</tr>
<tr>
<td align="center"><a href="#sequence-who-sends-what-to-whom-and-in-which-order"><img src="pictures/scenes/sequence.webp" width="190" alt="The scene sequence"><br>sequence</a></td>
<td align="center"><a href="#stack-who-called-whom-and-how-deep-are-we"><img src="pictures/scenes/stack.webp" width="190" alt="The scene stack"><br>stack</a></td>
<td align="center"><a href="#timeline-what-happens-when"><img src="pictures/scenes/timeline.webp" width="190" alt="The scene timeline"><br>timeline</a></td>
<td align="center"><a href="#tree-where-is-this-file-in-the-project"><img src="pictures/scenes/tree.webp" width="190" alt="The scene tree"><br>tree</a></td>
</tr>
<tr>
<td align="center"><a href="#wrap-what-does-the-call-pass-through-on-its-way-in-and-out"><img src="pictures/scenes/wrap.webp" width="190" alt="The scene wrap"><br>wrap</a></td>
<td align="center"><a href="#zoom-where-does-this-fit-in-the-whole"><img src="pictures/scenes/zoom.webp" width="190" alt="The scene zoom"><br>zoom</a></td>
</tr>
</table>

**Teaching**

<table>
<tr>
<td align="center"><a href="#compare-why-this-way-and-not-the-other"><img src="pictures/scenes/compare.webp" width="190" alt="The scene compare"><br>compare</a></td>
<td align="center"><a href="#domino-what-breaks-if-this-is-removed"><img src="pictures/scenes/domino.webp" width="190" alt="The scene domino"><br>domino</a></td>
<td align="center"><a href="#quote-why-was-it-decided-this-way"><img src="pictures/scenes/quote.webp" width="190" alt="The scene quote"><br>quote</a></td>
<td align="center"><a href="#sketch-what-if-no-other-scene-fits"><img src="pictures/scenes/sketch.webp" width="190" alt="The scene sketch"><br>sketch</a></td>
</tr>
<tr>
<td align="center"><a href="#term-what-does-this-term-mean-here"><img src="pictures/scenes/term.webp" width="190" alt="The scene term"><br>term</a></td>
</tr>
</table>

**Exercises**

<table>
<tr>
<td align="center"><a href="#branch-what-if"><img src="pictures/scenes/branch.webp" width="190" alt="The scene branch"><br>branch</a></td>
<td align="center"><a href="#explore-what-is-each-component"><img src="pictures/scenes/explore.webp" width="190" alt="The scene explore"><br>explore</a></td>
<td align="center"><a href="#fill-what-belongs-in-the-gap"><img src="pictures/scenes/fill.webp" width="190" alt="The scene fill"><br>fill</a></td>
<td align="center"><a href="#match-can-i-match-each-of-these-with-what-it-does"><img src="pictures/scenes/match.webp" width="190" alt="The scene match"><br>match</a></td>
</tr>
<tr>
<td align="center"><a href="#order-in-which-order-does-this-happen"><img src="pictures/scenes/order.webp" width="190" alt="The scene order"><br>order</a></td>
<td align="center"><a href="#predict-what-will-this-give"><img src="pictures/scenes/predict.webp" width="190" alt="The scene predict"><br>predict</a></td>
<td align="center"><a href="#quiz-did-i-understand-what-i-just-saw"><img src="pictures/scenes/quiz.webp" width="190" alt="The scene quiz"><br>quiz</a></td>
<td align="center"><a href="#rate-how-clear-was-this"><img src="pictures/scenes/rate.webp" width="190" alt="The scene rate"><br>rate</a></td>
</tr>
<tr>
<td align="center"><a href="#recall-what-do-i-remember-from-an-earlier-lesson"><img src="pictures/scenes/recall.webp" width="190" alt="The scene recall"><br>recall</a></td>
<td align="center"><a href="#spot-which-line-does-it"><img src="pictures/scenes/spot.webp" width="190" alt="The scene spot"><br>spot</a></td>
<td align="center"><a href="#walk-what-happens-next"><img src="pictures/scenes/walk.webp" width="190" alt="The scene walk"><br>walk</a></td>
</tr>
</table>

## Opening and closing

### `links`: Where can I read more?

<img src="pictures/scenes/links.webp" width="480" alt="The scene links">

**When to use:** Resources the viewer may want next: documentation, a specification, the issue where something was decided. Use only URLs you have opened or that appear in the target.

**When not to use:** For files of the target, use `summary`. Never give a URL from memory or one of a private system.

- `heading` (optional): text, up to 50.
- `links`: a list of 1 to 5, each:
    - `title`: text, up to 70. The name of the page.
    - `url`: text, up to 300.
    - `why` (optional): text, up to 90. What the viewer will find there that this lesson does not cover.

### `summary`: What should I remember from this lesson?

<img src="pictures/scenes/summary.webp" width="480" alt="The scene summary">

**When to use:** The last segment: two to five things to remember, and the files covered in the lesson.

**When not to use:** Do not list everything that was said, or include a point the lesson did not show.

- `points`: a list of 1 to 5, each text, up to 90.
- `files` (optional): a list of up to 4, each text.

### `title`: What is this lesson about?

<img src="pictures/scenes/title.webp" width="480" alt="The scene title">

**When to use:** The first segment of a lesson, with two to four things it will show.

**When not to use:** Not in the middle of a lesson. A new part of the same lesson needs no title, only its first picture.

- `heading` (optional): text, up to 80. Shown instead of the title of the lesson.
- `points`: a list of 1 to 4, each text, up to 90.

## Code

### `anatomy`: What does each part of this line mean?

<img src="pictures/scenes/anatomy.webp" width="480" alt="The scene anatomy">

**When to use:** One dense line where each part has a meaning: a command with options, a regular expression, a query, a type, a cron line.

**When not to use:** For notes on whole lines, use `annotate`.

- `text`: text, up to 90. One line, as it is written.
- `file` (optional): text. The file that contains the line. The check compares them.
- `parts`: a list of 2 to 6, each. Pieces of the text, in its order, each with what it says:
    - `piece`: text, up to 40.
    - `means`: text, up to 70.
    - `said` (optional): text, up to 40. Words of `say` at which it is highlighted.
- `at` (optional): a whole number from 1. The piece being discussed, counted from 1.

### `annotate`: What should I notice in these lines?

<img src="pictures/scenes/annotate.webp" width="480" alt="The scene annotate">

**When to use:** An excerpt where individual lines deserve a comment: a guard, an order that matters, a pitfall, a setting in a configuration file. The voice goes through the notes in order, and each note appears when its turn comes.

**When not to use:** Do not highlight more than 15 lines at once: split the excerpt. Do not repeat what a line plainly says. To walk through steps, use `code` with a `path`, which shows the current position.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last highlighted line, counted from 1.
- `notes`: a list of 1 to 4, each. In the order of the narration, from the top of the file down, with one note per line:
    - `line`: a whole number from 1. A highlighted line, counted from 1.
    - `text`: text, up to 90.

### `blocks`: What is inside this condition, loop or callback, and what is not?

<img src="pictures/scenes/blocks.webp" width="480" alt="The scene blocks">

**When to use:** Nesting that determines what runs: nested callbacks, an `if` without braces, the contents of a transaction or a lock.

**When not to use:** For notes on individual lines, use `annotate`. For the parts of a long file, use `outline`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The excerpt, at most 15 lines.
- `blocks`: a list of 1 to 5, each. In the order of the narration. Two lie one inside the other, or apart:
    - `lines`: 2 whole numbers. Inside the excerpt.
    - `label`: text, up to 40.
    - `note` (optional): text, up to 56.
- `at` (optional): a whole number from 1. The block being discussed.

### `code`: Which lines do this, and where are we in the process?

<img src="pictures/scenes/code.webp" width="480" alt="The scene code">

**When to use:** Whenever the voice talks about specific lines. Repeat the same `path` in consecutive segments and change `at`: the highlight and the marker move.

**When not to use:** Do not highlight more than 15 lines at once: split the excerpt over several segments. For notes on individual lines, use `annotate`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last highlighted line, counted from 1.
- `path` (optional):
    - `title`: text, up to 30.
    - `steps`: a list of 2 to 6, each:
        - `label`: text, up to 26.
        - `note` (optional): text, up to 38.
    - `at`: a whole number from 1. The current step, counted from 1.

### `copies`: How do these copies differ?

<img src="pictures/scenes/copies.webp" width="480" alt="The scene copies">

**When to use:** Code that was copied: the scene highlights what was changed or forgotten.

**When not to use:** For two places that work together, use `pair`. For one place before and after a change, use `diff`.

- `rows` (optional): a whole number from 1 to 5. How many lines each copy has.
- `copies`: a list of 2 to 8, each. The tool finds what differs. `rows` + 1 for each copy: at most 16 in all:
    - `file`: text. A path inside the target.
    - `line`: a whole number from 1. Its first line.
- `total` (optional): a whole number from 2 to 9999. How many there are in all.
- `at` (optional): a whole number from 1. The copy being discussed.

### `diff`: Which lines did this change remove and add?

<img src="pictures/scenes/diff.webp" width="480" alt="The scene diff">

**When to use:** A fix or a decision visible in a few lines. The scene starts with the old code, then marks the old lines as removed and adds the current lines of the target. Say first what was wrong, then what replaced it.

**When not to use:** Take the old code from the history of the target, never from a guess. For two designs that were never in the code, use `compare`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last line that are there now, counted from 1: at most 8.
- `before`: a list of up to 5, each text, up to 120. The lines that stood there before, with their indentation. Empty when the lines are new.

### `dive`: What happens inside this call?

<img src="pictures/scenes/dive.webp" width="480" alt="The scene dive">

**When to use:** Following a call into its code without losing the context. Repeat the same scene with `at` 1 to come back out.

**When not to use:** For two places that are only related, use `pair`. For a whole chain of calls, start with a `sequence` or `stack`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The lines around the call, at most 15.
- `call`: text, up to 60. The call as it is written on one of those lines.
- `into`:
    - `file`: text. A path inside the target.
    - `lines`: 2 whole numbers. What runs there, at most 15 lines.
- `at` (optional): a whole number from 1 to 2. 1: before the call. 2: inside. Without it: goes in while the voice speaks.

### `morph`: How does the simple version become this one?

<img src="pictures/scenes/morph.webp" width="480" alt="The scene morph">

**When to use:** Building up code in 2 to 5 steps, one scene per step, from a naive version to the code of the target. Lines that stay move to their new place, and new lines are highlighted.

**When not to use:** For an older version of the target, use `diff`.

- `title`: text, up to 50. The same in every step: it ties them together.
- `file`: text. The file of the target that the code leads to.
- `code` (optional): a list of 1 to 12, each text. A step that is not in the target. The stage labels it as such.
- `lines` (optional): 2 whole numbers. In place of `code`: these lines of the file, at most 12.
- `note` (optional): text, up to 110. What this step changes, and why.

### `outline`: How is this file structured?

<img src="pictures/scenes/outline.webp" width="480" alt="The scene outline">

**When to use:** Before the lesson goes into a long file: its real structure and the purpose of each part. Move `at` from part to part. The viewer can click a part to read its first lines.

**When not to use:** Not for a file short enough to read in full. For the files of a folder, use `tree`.

- `file`: text. A path inside the target.
- `parts`: a list of 2 to 8, each. From the top, without overlaps. They do not have to cover the whole file:
    - `name`: text, up to 40. A function, a class, or what the lines are for.
    - `lines`: 2 whole numbers. The first and the last line of the part.
    - `note` (optional): text, up to 80.
    - `said` (optional): text, up to 40. Words of `say` at which it is highlighted.
- `at` (optional): a whole number from 1. The part being discussed, counted from 1.

### `pair`: How are these two places connected?

<img src="pictures/scenes/pair.webp" width="480" alt="The scene pair">

**When to use:** A connection between two files: a call and the function it runs, a route and its handler, a test and the code it tests. Each link joins a line on the left to a line on the right and appears with the voice.

**When not to use:** Not for lines longer than 72 characters, because each panel takes half the stage. For one file, use `code` or `annotate`.

- `left`:
    - `file`: text. A path inside the target.
    - `lines`: 2 whole numbers. The first and the last line shown: at most 12.
- `right`:
    - `file`: text. A path inside the target.
    - `lines`: 2 whole numbers. The first and the last line shown: at most 12.
- `links`: a list of 1 to 3, each. In the order of the narration. A line carries one link:
    - `from`: a whole number from 1. A line shown on the left.
    - `to`: a whole number from 1. A line shown on the right.
    - `label`: text, up to 40.

### `runs`: Where do these two cases diverge?

<img src="pictures/scenes/runs.webp" width="480" alt="The scene runs">

**When to use:** The same code with two inputs: one that works and one that does not.

**When not to use:** For the values at each step, use `trace`. For work that happens in parallel, use `lanes`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The excerpt, at most 15 lines.
- `runs`: a list of 2, each. The first is drawn while the voice begins, then the second:
    - `name`: text, up to 20. The case: `The server fails`.
    - `through`: a list of 1 to 15, each a whole number from 1. The lines that run, from the top.
    - `end`: text, up to 60. How it ends.

### `terminal`: What happens when I run this?

<img src="pictures/scenes/terminal.webp" width="480" alt="The scene terminal">

**When to use:** A command the viewer could run, and its output: a test run, a migration, a build. The output appears line by line with the voice. Copy it from a real run, and name that run in `evidence` with the level `ran`.

**When not to use:** Never invent output. For one request and its response, use `http`. Keep only the lines the voice talks about.

- `command`: text, up to 90. What is typed, without the prompt.
- `output`: a list of 1 to 12, each text, up to 100. The output, one entry per line. An empty text is an empty line.
- `exit` (optional): a whole number from 0 to 255. The exit status, if the lesson discusses it.

### `trace`: How do the values change, step by step?

<img src="pictures/scenes/trace.webp" width="480" alt="The scene trace">

**When to use:** Following a loop, a recursion or a handler with one concrete input. Repeat the same `steps` in consecutive segments and move `at`: the current line is highlighted, and the table shows the values after it.

**When not to use:** Do not show values that come neither from a run nor from the lines shown. If there are no values, `code` with a `path` is enough. At most 6 variables.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last line of the excerpt, counted from 1.
- `steps`: a list of 2 to 8, each. In the order the lines run:
    - `line`: a whole number from 1. The line that has just run, inside the excerpt.
    - `values`: The variables this line gave a value: a name of at most 12 characters to a value of at most 28. One not named keeps its value.
- `at`: a whole number from 1. The current step, counted from 1.

### `uses`: Where is this name used, and where is it not?

<img src="pictures/scenes/uses.webp" width="480" alt="The scene uses">

**When to use:** A value that is set but never read, or is missing where you would expect it: that part shows "nowhere".

**When not to use:** For the purpose of the parts of a file, use `outline`. Note that a name in a comment counts as a use.

- `file`: text. A path inside the target.
- `name`: text. A variable, a function, a field.
- `sets` (optional): a list of up to 20, each a whole number from 1. Of those lines, the ones that give it a value.
- `parts`: a list of 2 to 6, each. Parts of the file, from the top, without overlaps:
    - `name`: text, up to 32.
    - `from`: a whole number from 1.
    - `to`: a whole number from 1.
- `at` (optional): a whole number from 1. The part being discussed.

## Data

### `align`: Which part here corresponds to which part there?

<img src="pictures/scenes/align.webp" width="480" alt="The scene align">

**When to use:** One text in several forms: source, tokens and output; bytes and characters; a line and its colours. The tool counts the length of each part.

**When not to use:** For the meaning of each part, use `anatomy`. For a record, use `journey`.

- `layers`: a list of 2 to 4, each text, up to 20. The names of the forms, from the top.
- `columns`: a list of 2 to 24, each a list of 2 to 4, each text, up to 10. Each piece in every form: `["⇥", "·······", "0000000"]`. An empty text: nothing stands there.
- `lit` (optional): a list of up to 24, each a whole number from 1. The highlighted columns, counted from 1.
- `note` (optional): text, up to 100.

### `cells`: What is in each position of a row or a grid, and how does it move?

<img src="pictures/scenes/cells.webp" width="480" alt="The scene cells">

**When to use:** Values in positions: a queue, a sort, a buffer. With `rows`, a grid: copies that must match, bits and a mask, weights. Use one scene per step with the same `title`, and the changes are animated.

**When not to use:** For variables next to code, use `trace`. For records, use `journey`. For yes and no by name, use `matrix`.

- `title`: text, up to 70. What it is.
- `cells` (optional): a list of 1 to 12, each text, up to 8. One row, from the left. An empty text is an empty place.
- `rows` (optional): a list of 1 to 6, each. Instead of `cells`. A value that changes is highlighted when it appears:
    - `name` (optional): text, up to 18.
    - `cells`: a list of up to 24, each text, up to 8.
    - `lit` (optional): a list of up to 24, each a whole number from 0. Its highlighted positions, counted from 0.
- `heads` (optional): a list of 1 to 24, each text, up to 12. With `rows`: names above the positions, instead of their numbers.
- `groups` (optional): a list of up to 6, each. With `rows`: positions that belong together:
    - `name`: text, up to 24.
    - `from`: a whole number from 0.
    - `to`: a whole number from 0.
    - `note` (optional): text, up to 24.
- `line` (optional): With `rows`: how far something has come.
    - `after`: a whole number from 0.
    - `label`: text, up to 30.
- `shade` (optional): With `rows` of numbers: colour, from none at `from` to full at `to`.
    - `from`: a number.
    - `to`: a number.
- `first` (optional): a whole number from 0 to 999999. The number of the first position.
- `lit` (optional): a list of up to 12, each a whole number from 0. With `cells`: the highlighted positions, counted from 0.
- `marks` (optional): a list of up to 3, each. Names that point at a position: head, i:
    - `name`: text, up to 10.
    - `at`: a whole number from 0.
- `note` (optional): text, up to 110. What was just done.

### `chart`: How much, compared with what?

<img src="pictures/scenes/chart.webp" width="480" alt="The scene chart">

**When to use:** A few measured numbers in the same unit that are worth comparing: times, sizes, counts. Keep the scene and move `at` to the bar being discussed. The numbers must come from a run or a count, never from a guess.

**When not to use:** For numbers in different units, or exact values to look up, use `table`.

- `title` (optional): text, up to 60. What is counted.
- `unit` (optional): text, up to 12. Printed after every number: ms, lines.
- `bars`: a list of 2 to 8, each. From the top. The largest number is the longest bar:
    - `label`: text, up to 28.
    - `value`: a number from 0 to 999999999.
- `at` (optional): a whole number from 1. The bar being discussed, counted from 1: it alone keeps its colour.

### `hierarchy`: What is the structure of this tree, and how does it grow or split?

<img src="pictures/scenes/hierarchy.webp" width="480" alt="The scene hierarchy">

**When to use:** Any tree: parsed text, an index, elements, categories, decisions. In the next scene with the same `title`, nodes appear, disappear and move.

**When not to use:** For files, use `tree`. For branches that join again, use `flow`.

- `title`: text, up to 70.
- `nodes`: a list of 2 to 20, each. From left to right, at most 5 levels:
    - `id`: an id.
    - `label`: text, up to 16.
    - `note` (optional): text, up to 20.
    - `under` (optional): an id. Its parent node. A node without one is a root.
    - `by` (optional): text, up to 8. The label on the line to it: `yes`.
- `lit` (optional): a list of up to 20, each an id. Highlighted one after another: a path down, a subtree.
- `note` (optional): text, up to 110. What was just done.

### `http`: What is sent over the network, and what comes back?

<img src="pictures/scenes/http.webp" width="480" alt="The scene http">

**When to use:** Showing an endpoint from the outside, before or after its code: one request and its response, with only the headers and fields that matter.

**When not to use:** For an exchange between several participants, use `sequence`. Do not invent a response: write only what the code in the lesson would send.

- `request`:
    - `method`: `GET` or `POST` or `PUT` or `PATCH` or `DELETE`.
    - `path`: text, up to 46.
    - `headers` (optional): a list of up to 4, each text, up to 54. Only the headers the lesson discusses, as `Name: value`.
    - `body` (optional): text. At most 10 lines of at most 54 characters.
- `response`:
    - `status`: a whole number from 100 to 599.
    - `headers` (optional): a list of up to 4, each text, up to 54.
    - `body` (optional): text. At most 10 lines of at most 54 characters.

### `journey`: What does this data look like at each step?

<img src="pictures/scenes/journey.webp" width="480" alt="The scene journey">

**When to use:** Following one concrete record through the code: what comes in, how it is transformed, what is stored, what is returned. Move `at` over consecutive segments and keep the same example values.

**When not to use:** For the components without the data, use `flow`. For one request and its response, use `http`. Show only the fields that change, not all of them.

- `stops`: a list of 2 to 4, each:
    - `name`: text, up to 22. What the record is here: the request body, the row.
    - `note` (optional): text, up to 36.
    - `fields`: a list of 1 to 6, each. A field that is new at a stop, or has another value than when it was last shown, is marked:
        - `name`: text, up to 18.
        - `value`: text, up to 26.
- `at` (optional): a whole number from 1. The stop the record is at, counted from 1. The stops after it are not drawn yet.

### `matrix`: Which combinations apply?

<img src="pictures/scenes/matrix.webp" width="480" alt="The scene matrix">

**When to use:** Two sets of things against each other: roles and permissions, versions and features, tests and what they cover, states and their flags, groups and members.

**When not to use:** For things with a few different properties, use `table`. For values that move, use `cells`.

- `title`: text, up to 70.
- `columns`: a list of 2 to 9, each text, up to 20.
- `rows`: a list of 2 to 7, each:
    - `name`: text, up to 26.
    - `cells`: a list, each text, up to 24. One per column: `yes`, `no`, a few words, or empty.
- `all` (optional): `true`. The tool highlights the columns with `yes` in every row.
- `at` (optional): a whole number from 1. The row being discussed.
- `column` (optional): a whole number from 1. The column. With `at` too: one cell.
- `note` (optional): text, up to 100.

### `merge`: What is the result of merging one into the other?

<img src="pictures/scenes/merge.webp" width="480" alt="The scene merge">

**When to use:** Settings over defaults, a change applied to a state, a patch applied to a record. The tool marks what is kept, replaced, added and lost.

**When not to use:** For a record on its way through the code, use `journey`. For code, use `diff`.

- `old`: What was there.
    - `name`: text, up to 24.
    - `fields`: a list of 1 to 6, each:
        - `name`: text, up to 14.
        - `value` (optional): text, up to 14.
        - `inside` (optional): a list of 1 to 4, each. A nested object, instead of `value`:
            - `name`: text, up to 14.
            - `value`: text, up to 14.
- `over`: What is put over it.
    - `name`: text, up to 24.
    - `fields`: a list of 1 to 6, each:
        - `name`: text, up to 14.
        - `value` (optional): text, up to 14.
        - `inside` (optional): a list of 1 to 4, each. A nested object, instead of `value`:
            - `name`: text, up to 14.
            - `value`: text, up to 14.
- `result`: text, up to 24. The name of the result, which the tool calculates.
- `deep` (optional): `true`. Objects inside are merged too, not replaced.

### `plot`: How does a number grow or fall?

<img src="pictures/scenes/plot.webp" width="480" alt="The scene plot">

**When to use:** A number over time, size or steps, and two cases that diverge. Say whether the values are measured or calculated.

**When not to use:** For a few separate numbers, use `chart`. For events without a number, use `timeline`.

- `title`: text, up to 70.
- `x`: text, up to 30. The horizontal axis, with its unit: `seconds`.
- `y`: text, up to 30. The vertical axis.
- `curves`: a list of 1 to 3, each:
    - `name`: text, up to 22.
    - `points`: a list of 2 to 60, each 2 numbers. Pairs of x and y, x growing.
- `marks` (optional): a list of up to 3, each. Points worth a comment:
    - `x`: a number.
    - `y`: a number.
    - `label`: text, up to 34.
- `limit` (optional): A level drawn across.
    - `y`: a number.
    - `label`: text, up to 30.
- `at` (optional): a whole number from 1. The line being discussed.

### `query`: What does this query do to the rows?

<img src="pictures/scenes/query.webp" width="480" alt="The scene query">

**When to use:** A condition that matches too many rows or too few, a delete, a grouping.

**When not to use:** For the structure of the tables, use `schema`. For how a value gets into the query, use `template`.

- `query`: text, up to 120. In one line.
- `does` (optional): `reads` or `deletes` or `changes`.
- `columns`: a list of 1 to 5, each text, up to 22.
- `rows`: a list of 1 to 7, each a list, each text, up to 22. Example data. Say that it is made up.
- `takes`: a list of up to 7, each a whole number from 1. The rows it takes, counted from 1.
- `gives` (optional): The result, each row with the rows it is made `from`: for groups and sums.
    - `columns`: a list of 1 to 3, each text, up to 22.
    - `rows`: a list of 1 to 7, each:
        - `from`: a list of 1 to 7, each a whole number from 1.
        - `cells`: a list, each text, up to 22.

### `schema`: How is the data structured?

<img src="pictures/scenes/schema.webp" width="480" alt="The scene schema">

**When to use:** The tables of a database, or the types a module passes around: their fields and the references between them. The tables appear one by one with the voice, followed by the relations. Take names and types from migrations or type definitions.

**When not to use:** For rows of example values, use `table`. For one record that changes on its way, use `journey`.

- `tables`: a list of 2 to 4, each. Side by side in this order: put related tables next to each other:
    - `id`: an id.
    - `name`: text, up to 22.
    - `fields`: a list of 1 to 9, each. Only the relevant ones, not all:
        - `name`: text, up to 16.
        - `type` (optional): text, up to 12.
        - `key` (optional): true or false. The field that identifies a row.
- `relations` (optional): a list of up to 5, each:
    - `from`: text. The field that points: "table.field", by the id of the table.
    - `to`: text. A "table.field", or the id of a table alone.

### `share`: How much of the whole is this?

<img src="pictures/scenes/share.webp" width="480" alt="The scene share">

**When to use:** The parts of one whole: the lines of a file by purpose, a time limit and what uses it up. The numbers must be counted or measured.

**When not to use:** For numbers that do not add up to a whole, use `chart`.

- `title`: text, up to 60. What the whole is.
- `unit` (optional): text, up to 12.
- `whole`: a number to 999999999. All of it, or the limit: parts may go over it.
- `parts`: a list of 1 to 7, each:
    - `label`: text, up to 36.
    - `value`: a number to 999999999.
- `rest` (optional): text, up to 36. What the remaining part is.
- `at` (optional): a whole number from 1. The part being discussed.

### `sieve`: What gets through, and what is rejected?

<img src="pictures/scenes/sieve.webp" width="480" alt="The scene sieve">

**When to use:** A filter, a validation, input sanitising: a few real values, one of them rejected by mistake.

**When not to use:** For rows of a table, use `query`. For a record that changes in several steps, use `journey`.

- `rule`: text, up to 60. What the rule lets through.
- `items`: a list of 1 to 6, each. In the order of the narration. The tool highlights what is lost on the way:
    - `in`: text, up to 20.
    - `out` (optional): text, up to 20. The output. Leave it out if there is none.
    - `why` (optional): text, up to 40.
- `at` (optional): a whole number from 1. The item being discussed.

### `space`: Where are things on a surface, and how far apart?

<img src="pictures/scenes/space.webp" width="480" alt="The scene space">

**When to use:** Code about positions: a layout, a collision, a drag, a map. In the next scene with the same `title`, things move.

**When not to use:** For components without a position, use `flow`. For what a page looks like to its user, use `screen`.

- `title`: text, up to 70.
- `width`: a number to 99999.
- `height`: a number to 99999. The ground; x goes right and y down, as on a screen.
- `things`: a list of 1 to 8, each:
    - `id`: an id.
    - `label`: text, up to 28.
    - `x`: a number from -99999 to 99999.
    - `y`: a number from -99999 to 99999. Its middle.
    - `w` (optional): a number to 99999.
    - `h` (optional): a number to 99999. Without a size it is a dot.
    - `area` (optional): `true`. A zone or a limit: only its edge.
- `gaps` (optional): a list of up to 3, each. Distances: `19 px`:
    - `from`: 2 numbers.
    - `to`: 2 numbers.
    - `label`: text, up to 24.

### `state`: Which states can this have, and what causes each transition?

<img src="pictures/scenes/state.webp" width="480" alt="The scene state">

**When to use:** Something with a status: an order, a job, a subscription. Label each transition with its cause. Keep the scene and move `at` as the voice follows it.

**When not to use:** For the steps of a program, use `flow`, or `code` with a `path`. Do not include a state that no code of the target sets.

- `states`: a list of 2 to 7, each:
    - `id`: an id.
    - `label`: text, up to 18.
- `moves`: a list of 1 to 10, each. A move may lead back, or from a state to itself:
    - `from`: an id.
    - `to`: an id.
    - `label`: text, up to 16. What causes the transition.
- `at` (optional): an id. The state being discussed.

### `table`: How do these cases compare?

<img src="pictures/scenes/table.webp" width="480" alt="The scene table">

**When to use:** A few cases with the same properties: statuses, settings, roles, environments. Keep the scene over several segments and move `mark` to the row being discussed.

**When not to use:** For a database table with its columns and relations, use `schema`. For only two things, use `compare`.

- `columns`: a list of 2 to 5, each text, up to 24. The headings.
- `rows`: a list of 1 to 7, each a list, each text, up to 40. Each row has a cell for every column.
- `mark` (optional): a list of 1 to 7, each a whole number from 1. The highlighted rows, counted from 1.

### `template`: What text do we get with this value?

<img src="pictures/scenes/template.webp" width="480" alt="The scene template">

**When to use:** Text built from values: a query, a URL, HTML, a command. Show one scene with an ordinary value, then one with a value that breaks out of its placeholder.

**When not to use:** For what a query does to the rows, use `query`. For the parts of a fixed line, use `anatomy`.

- `template`: text, up to 100. Each gap as `{{name}}`: `WHERE id = {{id}}`.
- `fill`: A value for each gap.
- `code` (optional): text, up to 60. The part of a value that is no longer read as a value.
- `means` (optional): text, up to 100. What the result says to whoever reads it.

### `viewport`: Which part of it is visible?

<img src="pictures/scenes/viewport.webp" width="480" alt="The scene viewport">

**When to use:** A window that moves over something long: a page of results, a scrolled list, a time window, a batch.

**When not to use:** For a few values, use `cells`. For positions and sizes, use `space`.

- `whole`: text, up to 24. The name of the long thing.
- `part`: text, up to 24. The name of the visible part.
- `items`: a list of 4 to 60, each text, up to 44. All items, one line each, counted from 0.
- `size`: a whole number from 2 to 10. How many are visible.
- `from`: a whole number from 0. The first visible item. Keep the rest and change `from`: the window slides.
- `at` (optional): a whole number from 0. The item being discussed. It must be visible.
- `adds` (optional): `true`. With `at`: shows the sum: where the part begins, and the place in it.

## Architecture

### `boundary`: How far does it get, and what stops it?

<img src="pictures/scenes/boundary.webp" width="480" alt="The scene boundary">

**When to use:** Paths through the same zones that end differently: allowed or bypassing the check; served from the cache or not; rejected at the limit.

**When not to use:** For the messages between them, use `sequence`. If something also happens on the way out, use `wrap`.

- `zones`: a list of 2 to 4, each. From the outside in: browser, server, database:
    - `name`: text, up to 24.
    - `note` (optional): text, up to 36.
- `ways`: a list of 1 to 3, each:
    - `name`: text, up to 50. Who arrives, and how.
    - `stops`: a list of 1 to 4, each. Its stops, inward:
        - `zone`: a whole number from 1 to 4.
        - `label`: text, up to 30.
        - `gate` (optional): text, up to 10. What is at this point: `check`, `cache`, `limit`.
- `at` (optional): a whole number from 1. The path being discussed.

### `cycle`: What repeats again and again?

<img src="pictures/scenes/cycle.webp" width="480" alt="The scene cycle">

**When to use:** When the loop is the point: an event loop, a worker, polling, retries. Without `at`, the marker goes round once with the voice.

**When not to use:** For steps with an end, use `flow`. For several paths between states, use `state`.

- `steps`: a list of 3 to 7, each. In order, clockwise from the top. The last leads to the first:
    - `label`: text, up to 20.
    - `note` (optional): text, up to 26. A file, a function, or a few words.
- `centre` (optional): text, up to 44. What repeats, or how often: "every 5 s, until it is stopped".
- `at` (optional): a whole number from 1. The current step, counted from 1. Without it, the marker goes round once with the voice.

### `flow`: What are the components, how are they grouped, and what passes between them?

<img src="pictures/scenes/flow.webp" width="480" alt="The scene flow">

**When to use:** The components a request, a job or a piece of data passes through, before showing the code of any of them. Keep the scene and move `at` as the voice goes from one to the next. `value` is what each one produces, and `back` is what returns.

**When not to use:** For the states of one thing, use `state`. For messages over time, use `sequence`. Every node must be something the lesson can show in the target.

- `nodes`: a list of 2 to 7, each:
    - `id`: an id.
    - `label`: text, up to 18.
    - `note` (optional): text, up to 26. A file or a word under the label.
    - `value` (optional): text, up to 16. What it holds or returns. A new value is highlighted.
- `arrows`: a list of up to 10, each:
    - `from`: an id.
    - `to`: an id.
    - `label` (optional): text, up to 16.
- `inside` (optional): a list of up to 3, each. Frames: the nodes of one network, process or team:
    - `name`: text, up to 22.
    - `nodes`: a list of 1 to 7, each an id.
- `back` (optional): `true`. The arrows point the other way: an answer, an error, a share.
- `at` (optional): an id. The current node. Change it, and the marker moves.
- `shown` (optional): a whole number from 1. How many of the nodes are visible, in the given order. Increase it to build up the diagram.

### `heatmap`: Where is the code, and where does it change?

<img src="pictures/scenes/heatmap.webp" width="480" alt="The scene heatmap">

**When to use:** A large target. The tool measures it: a larger tile has more code, and a stronger colour means more commits.

**When not to use:** For a few files, use `tree`. For dependencies between components, use `flow` or `layers`.

- `folder` (optional): text. Only this folder; all of the target without it.
- `marks` (optional): a list of up to 5, each. What to look at:
    - `path`: text. A file or a folder.
    - `label`: text, up to 40.
    - `said` (optional): text, up to 40. Words of `say` at which it is highlighted.
- `at` (optional): a whole number from 1. The mark being discussed, counted from 1.

### `history`: How did it become like this?

<img src="pictures/scenes/history.webp" width="480" alt="The scene history">

**When to use:** Code that is explained by its past. The tool shows from Git how often it changed, and you name the turning points.

**When not to use:** For the change itself, use `diff`. For what happens while the code runs, use `timeline`.

- `path`: text. A file or a folder of the target.
- `moments`: a list of 2 to 5, each. In order of time:
    - `day`: text. As in 2026-03-31.
    - `label`: text, up to 60. What changed, in your words.
    - `commit` (optional): text. Left out only when git does not know it.
    - `said` (optional): text, up to 40. Words of `say` at which it is highlighted.
- `at` (optional): a whole number from 1. The moment being discussed, counted from 1.

### `holders`: Who holds a reference to this, and does it still exist?

<img src="pictures/scenes/holders.webp" width="480" alt="The scene holders">

**When to use:** Something that is shared by several holders, kept alive by one, or gone while one still refers to it: references, closures, connections, foreign keys.

**When not to use:** For what calls what, use `flow`. For how many there are, use `pileup`.

- `title` (optional): text, up to 70. Kept in the next scene, the arrows move.
- `holders`: a list of 1 to 5, each. Functions, variables, services:
    - `id`: an id.
    - `name`: text, up to 28.
    - `note` (optional): text, up to 36.
    - `gone` (optional): `true`. No longer needed, but still there.
- `things`: a list of 1 to 5, each. What they hold:
    - `id`: an id.
    - `name`: text, up to 24.
    - `value` (optional): text, up to 24.
    - `cells` (optional): a list of 1 to 8, each text, up to 5. Instead of `value`: its contents, piece by piece.
    - `gone` (optional): `true`. It no longer exists: whoever still holds it is marked.
- `holds`: a list of 1 to 12, each. From a holder to a thing:
    - `from`: an id.
    - `to`: an id.
- `at` (optional): a whole number from 1. The holder being discussed.

### `lanes`: What happens in parallel, and who waits for whom?

<img src="pictures/scenes/lanes.webp" width="480" alt="The scene lanes">

**When to use:** Work that overlaps or waits: threads, parallel requests, async calls, a lock, a race condition. The lengths are to scale.

**When not to use:** For events one after another, use `timeline`. For who sends what, use `sequence`. If the numbers are not measured, leave out `unit` and say so in the narration.

- `unit` (optional): text, up to 8. ms, s.
- `lanes`: a list of 2 to 5, each:
    - `name`: text, up to 18. A thread, a worker, a request.
    - `spans`: a list of 1 to 8, each:
        - `from`: a number from 0.
        - `to`: a number from 0.
        - `label` (optional): text, up to 40. It must fit in the length of its span.
        - `waits` (optional): `true`. Drawn empty.
- `marks` (optional): a list of up to 3, each. Moments that concern all lanes:
    - `time`: a number from 0.
    - `label`: text, up to 24.
- `at` (optional): a number from 0. The time we are at. Without it the time runs through with the voice, and stays at the end in a next segment that keeps the picture.

### `layers`: Which layers does the system have, and which one are we in?

<img src="pictures/scenes/layers.webp" width="480" alt="The scene layers">

**When to use:** A system built in layers, each talking only to the next: interface, handlers, domain, storage. Without `at`, the layers appear with the voice. With it, move it over segments as the lesson goes deeper.

**When not to use:** For components that call each other freely, use `flow`. For one thing inside another, use `zoom`.

- `layers`: a list of 2 to 5, each. From the top down:
    - `name`: text, up to 28.
    - `note` (optional): text, up to 54.
    - `inside` (optional): a list of 1 to 4, each text, up to 20. A few things it contains.
- `at` (optional): a whole number from 1. The current layer, counted from 1.

### `picture`: What does it look like in the images of the project?

<img src="pictures/scenes/picture.webp" width="480" alt="The scene picture">

**When to use:** An image the target already has: a diagram, a screenshot, or up to ten small images side by side. Look at it first, and say so if it is out of date.

**When not to use:** If a scene can draw it from the code, use that scene: it follows the theme and is checked against the code.

- `file`: text. A path inside the target, of at most 1 MB.
- `shows`: text, up to 90. What it shows, and where it comes from.
- `spots` (optional): a list of up to 5, each. Places on the picture, in percent from its left and its top:
    - `x`: a number from 5 to 95.
    - `y`: a number from 5 to 95.
    - `label`: text, up to 40.
    - `said` (optional): text, up to 40. Words of `say` at which it is highlighted.
- `label` (optional): text, up to 28. Its name under it, among others.
- `others` (optional): a list of up to 9, each. More pictures beside it, instead of `spots`:
    - `file`: text.
    - `label`: text, up to 28.
- `at` (optional): a whole number from 1. The spot or the image being discussed. Without it, they appear one by one.

### `pileup`: How many are there after each step?

<img src="pictures/scenes/pileup.webp" width="480" alt="The scene pileup">

**When to use:** Things that are added and removed: a leak, a queue that fills up, a pool that runs out, a limit.

**When not to use:** For a measured number, use `plot`. For who still holds something, use `holders`.

- `title`: text, up to 70. What is counted.
- `level` (optional): How many there should or can be: those above the limit are highlighted.
    - `at`: a whole number from 0 to 24.
    - `under`: text, up to 16. `of use`, `served`.
    - `over`: text, up to 16. `left behind`, `waiting`.
- `times`: a list of 2 to 8, each. In order. The tool adds them up: from 0 to 24:
    - `label`: text, up to 16.
    - `added`: a whole number from 0 to 24.
    - `removed` (optional): a whole number from 0 to 24.
- `at` (optional): a whole number from 1. The step being discussed.

### `ripple`: What does this change affect?

<img src="pictures/scenes/ripple.webp" width="480" alt="The scene ripple">

**When to use:** One change that affects many: subscribers that compare values, callers of a function, readers of a file.

**When not to use:** For who calls whom, use `flow`. For a chain where each failure causes the next, use `domino`.

- `change`: text, up to 44. What has changed.
- `told`: a list of 2 to 7, each. All with values, or all without:
    - `name`: text, up to 20.
    - `note` (optional): text, up to 26. What it checks, uses, or is.
    - `before` (optional): text, up to 14. With `now`: the tool compares them.
    - `now` (optional): text, up to 14.
    - `hit` (optional): `true`. Without values: it is one of those affected.
- `does` (optional): text, up to 14. What it means for those: `renders`, `breaks`.
- `rest` (optional): text, up to 14. And for the others.

### `screen`: What does the user see, and which code is behind it?

<img src="pictures/scenes/screen.webp" width="480" alt="The scene screen">

**When to use:** Before the code that handles a click or fills a page. The stage labels it as a sketch.

**When not to use:** For a screenshot from the target, use `picture`. For exact positions, use `space`.

- `title`: text, up to 50. Which page it is.
- `items`: a list of 2 to 16, each. Only what matters; at most 5 have `does`, each with its file and line:
    - `id`: an id.
    - `kind`: `text` or `heading` or `button` or `field` or `icon` or `picture` or `area`.
    - `label` (optional): text, up to 40.
    - `x`: a number from 0 to 100.
    - `y`: a number from 0 to 100.
    - `w`: a number from 0 to 100.
    - `h`: a number from 0 to 100. Corner and size, in percent of the page.
    - `does` (optional): text, up to 60. What it does, beside the page.
    - `file` (optional): text.
    - `line` (optional): a whole number from 1. The line of the target that says so.
- `press` (optional): an id. The item the user presses.
- `at` (optional): a whole number from 1. Which of the items with `does` is being discussed.

### `sequence`: Who sends what to whom, and in which order?

<img src="pictures/scenes/sequence.webp" width="480" alt="The scene sequence">

**When to use:** An exchange over time between a few participants: a browser, the application, another service, a queue. Use one message for each thing the voice says. They appear one by one.

**When not to use:** For calls inside one file, use `code` with a `path`. Do not include a message that is not in the target or its documentation.

- `parties`: a list of 2 to 4, each text, up to 18. From left to right.
- `messages`: a list of 1 to 7, each:
    - `from`: a whole number from 1. The party that sends, counted from 1.
    - `to`: a whole number from 1. The party that receives. The same party: something it does by itself.
    - `text`: text, up to 40.
    - `reply` (optional): true or false. True for an answer; it is drawn with a broken line.

### `stack`: Who called whom, and how deep are we?

<img src="pictures/scenes/stack.webp" width="480" alt="The scene stack">

**When to use:** A chain of calls that the voice follows down and back up: middleware around a handler, a recursion, an error passed up to the callers. Repeat the same `frames` in consecutive segments and move `at`: the stack grows and shrinks.

**When not to use:** For messages between participants, use `sequence`. For components that only depend on each other, use `flow`.

- `frames`: a list of 2 to 6, each. From the first call, at the bottom, to the deepest: each is called by the one before:
    - `name`: text, up to 30.
    - `place` (optional): text, up to 40. Where it is: a file, or a file and a line.
- `at`: a whole number from 1. How many of the frames are on the stack now.

### `timeline`: What happens when?

<img src="pictures/scenes/timeline.webp" width="480" alt="The scene timeline">

**When to use:** Events at different times: a scheduled job, retries, the lifetime of a request or a token. With `at`, all events are visible and the marker moves over consecutive segments.

**When not to use:** For who sends what to whom, use `sequence`. For the states of something, use `state`. The distances do not represent durations.

- `events`: a list of 2 to 6, each. In order of time, drawn at even distances:
    - `time`: text, up to 12. When: `02:00`, `+5 s`, `retry 2`.
    - `label`: text, up to 28.
    - `note` (optional): text, up to 44.
- `at` (optional): a whole number from 1. The current event, counted from 1.

### `tree`: Where is this file in the project?

<img src="pictures/scenes/tree.webp" width="480" alt="The scene tree">

**When to use:** Showing where a few files are among their neighbours. Include only what matters. Without `at`, the rows appear with the voice. With it, move it over segments and the highlight moves.

**When not to use:** Do not list a whole folder. For one thing inside another, down to a function, use `zoom`.

- `entries`: a list of 2 to 12, each. The folders above an entry are drawn by themselves: with them at most 13 rows, 5 deep:
    - `path`: text. A file or folder in the target; no name over 28 characters.
    - `note` (optional): text, up to 44.
- `at` (optional): a whole number from 1. The entry whose path is highlighted, counted from 1.

### `wrap`: What does the call pass through on its way in and out?

<img src="pictures/scenes/wrap.webp" width="480" alt="The scene wrap">

**When to use:** Middleware, decorators, interceptors. The call moves with the voice. Then show the same scene with `turns` for a call that is stopped on the way.

**When not to use:** For calls that are not wrapped in each other, use `stack`. For the parts of a system, use `layers`.

- `call`: text, up to 30. What goes in.
- `layers`: a list of 1 to 4, each. From the outermost in:
    - `name`: text, up to 24.
    - `before` (optional): text, up to 30. What it does on the way in.
    - `after` (optional): text, up to 30. And on the way out.
- `core`: text, up to 30. What is in the middle.
- `answer`: text, up to 30. What comes out.
- `turns` (optional): a whole number from 1. The layer, counted from 1, that responds itself, so the call goes no further in.

### `zoom`: Where does this fit in the whole?

<img src="pictures/scenes/zoom.webp" width="480" alt="The scene zoom">

**When to use:** Locating a file or a function before showing its code. Start with `at` on the whole and move it inward over consecutive segments.

**When not to use:** For what calls what, use `flow`. For a few files among their neighbours, use `tree`.

- `levels`: a list of 2 to 4, each. From the outermost inward: the repository, a folder, a file, a function:
    - `label`: text, up to 28.
    - `note` (optional): text, up to 44.
    - `beside` (optional): a list of 1 to 3, each text, up to 20. A few other things at the same level, drawn dimmed next to it. Not on the outermost level.
- `at`: a whole number from 1. The level in focus, counted from 1. The levels inside it are not drawn yet.

## Teaching

### `compare`: Why this way and not the other?

<img src="pictures/scenes/compare.webp" width="480" alt="The scene compare">

**When to use:** When the code made a choice and the lesson explains it: the rejected option on the left, the chosen one on the right, and the reason as the verdict.

**When not to use:** For two versions of code, use `diff`, or `morph` for steps. For more than two things, use `table`.

- `left`:
    - `heading`: text, up to 40.
    - `points`: a list of 1 to 5, each text, up to 80.
- `right`:
    - `heading`: text, up to 40.
    - `points`: a list of 1 to 5, each text, up to 80.
- `verdict` (optional): text, up to 100. The conclusion from the two, shown last.

### `domino`: What breaks if this is removed?

<img src="pictures/scenes/domino.webp" width="480" alt="The scene domino">

**When to use:** Something small that a lot depends on. Show the row standing, then the same `links` with `gone`: they fall with the voice.

**When not to use:** For steps that do not depend on each other, use `flow`. Each link must follow from the one before.

- `links`: a list of 3 to 6, each:
    - `label`: text, up to 44. A statement that depends on the one before.
    - `falls` (optional): text, up to 44. What is true once it has fallen.
- `gone` (optional): a whole number from 1. The one removed, counted from 1: it and all after it fall.

### `quote`: Why was it decided this way?

<img src="pictures/scenes/quote.webp" width="480" alt="The scene quote">

**When to use:** When the authors of a decision wrote down the reason: a commit message, an issue, a comment. The voice explains what it means for the code and does not read it out.

**When not to use:** Never invent or edit a quotation. For your own key sentence, use `summary`.

- `text`: text, up to 280. The exact words, without quotation marks.
- `source`: text, up to 60. Who or where: a commit and its date, an issue, a comment.
- `about` (optional): text, up to 100. The file of the target it is about.

### `sketch`: What if no other scene fits?

<img src="pictures/scenes/sketch.webp" width="480" alt="The scene sketch">

**When to use:** The last resort, for an idea with its own shape: an angle, a form, a detour. At most two per lesson. In the next scene with the same `title`, shapes move.

**When not to use:** Not for anything another scene can show, even if less well: the tool cannot check a drawing, and the stage says so.

- `title`: text, up to 70.
- `why`: text, at least 30, up to 240. Not shown on the stage: the scenes you considered, and what each one cannot show.
- `shapes`: a list of 1 to 24, each. Later ones lie on top. One without `said` comes with the one before it:
    - `id`: an id.
    - `kind`: `dot` or `text` or `box` or `circle` or `arc` or `line` or `arrow` or `curve` or `polygon`.
    - `points`: a list of 1 to 40, each 2 numbers. x to 160, y down to 60. Box: two corners. Circle: middle, edge. Arc: middle, start, end, clockwise. Curve: smooth through all; closed when it ends where it began.
    - `label` (optional): text, up to 40.
    - `look` (optional): `filled` or `solid` or `dashed` or `thick` or `faint`.
    - `about` (optional): 2 numbers. It rotates around this point to its new position.
    - `lit` (optional): `true`.
    - `said` (optional): text, up to 40. Words of `say` at which it is highlighted.

### `term`: What does this term mean here?

<img src="pictures/scenes/term.webp" width="480" alt="The scene term">

**When to use:** The first time a lesson needs a word with a special meaning in this target, or a technical term the viewer may not know. Explain it in your own words first, then show the code or the example.

**When not to use:** Not for a word every developer knows. Use one scene per term.

- `term`: text, up to 40. As the target writes it.
- `meaning`: text, up to 200. In a sentence or two.
- `file` (optional): text. A path inside the target, where the word shows. With `lines`.
- `lines` (optional): 2 whole numbers. The first and the last line shown: at most 6.
- `example` (optional): text, up to 160. An example in words, when no code shows it.

## Exercises

### `branch`: What if…?

<img src="pictures/scenes/branch.webp" width="480" alt="The scene branch">

**When to use:** After a flow with a condition: two or three named cases and the path of each. The viewer selects the node where the given case ends, and the answer highlights the path. Name only the case. The next segment (no scene) says where it ends.

**When not to use:** Not for cases that end at the same node. For the result of one input, use `predict`.

- `nodes`: a list of 3 to 7, each:
    - `id`: an id.
    - `label`: text, up to 18.
    - `note` (optional): text, up to 26. A file or a word under the label.
- `arrows`: a list of up to 10, each:
    - `from`: an id.
    - `to`: an id.
    - `label` (optional): text, up to 16.
- `cases`: a list of 2 to 3, each:
    - `name`: text, up to 28. In a few words: "The cart is empty".
    - `path`: a list of 2 to 7, each an id. Its nodes from the first, which all cases share, to the last, where no other case ends; an arrow joins each to the next.
- `asks`: a whole number from 1. The case asked about, counted from 1.
- `why` (optional): text, up to 110. One sentence on why; shown with the answer.

### `explore`: What is each component?

<img src="pictures/scenes/explore.webp" width="480" alt="The scene explore">

**When to use:** A `flow` where every box has a text, for a first look at components that can be read in any order. On the page the viewer clicks the boxes. The lesson continues when they press "Go on" or have read them all. Nothing is saved.

**When not to use:** If the components must be introduced in a fixed order, use `flow` and move `at`. Not for more than a sentence or two per box.

- `nodes`: a list of 3 to 7, each:
    - `id`: an id.
    - `label`: text, up to 18.
    - `note` (optional): text, up to 26. A file or a word under the label.
    - `text`: text, up to 150. What this part is or does, read when it is opened.
- `arrows`: a list of up to 10, each:
    - `from`: an id.
    - `to`: an id.
    - `label` (optional): text, up to 16.

### `fill`: What belongs in the gap?

<img src="pictures/scenes/fill.webp" width="480" alt="The scene fill">

**When to use:** Making the viewer recall one piece of an excerpt they have seen: the call, the condition, the status. It stays blank until the viewer answers. Say only what is missing. The next segment (no scene) gives the answer.

**When not to use:** Not for a piece one can only guess, such as a name. The other options must be wrong in this code and about the same length.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last highlighted line, counted from 1.
- `line`: a whole number from 1. The highlighted line with the gap.
- `options`: a list of 2 to 4, each text, up to 30. Pieces of code to choose from.
- `answer`: a whole number from 1. The right option, counted from 1: the text left out. It must stand in that line of the file, once.
- `why` (optional): text, up to 110. One sentence on why; shown with the answer.

### `match`: Can I match each of these with what it does?

<img src="pictures/scenes/match.webp" width="480" alt="The scene match">

**When to use:** After several files, statuses or names were shown, each with its own purpose. The viewer matches the pairs. Say only the question. The next segment (no scene) gives the pairs.

**When not to use:** Not if one description fits two items, or for things the lesson has not shown. For steps in time, use `order`.

- `question`: text, up to 100.
- `pairs`: a list of 3 to 5, each. The correct pairs. The right side is shown shuffled:
    - `left`: text, up to 40. A file, a status, a name.
    - `right`: text, up to 90. What it does or means.

### `order`: In which order does this happen?

<img src="pictures/scenes/order.webp" width="480" alt="The scene order">

**When to use:** After a flow, a sequence or a handler whose order matters and was shown. The viewer clicks the steps in order. Say only the question. The next segment (no scene) gives the order.

**When not to use:** Not for steps that could happen in a different order, or that the lesson has not shown. For a single choice, use `quiz`.

- `question`: text, up to 100.
- `steps`: a list of 3 to 6, each text, up to 60. In the correct order. The scene shuffles them, always in the same way.

### `predict`: What will this give?

<img src="pictures/scenes/predict.webp" width="480" alt="The scene predict">

**When to use:** When the viewer sees the code and can run it in their head: a branch, a sum, an order of calls. Say only the input. The next segment (no scene) gives the result and the reason, as with `quiz`.

**When not to use:** Not if the result depends on something the excerpt does not show, or for more than 15 highlighted lines. For a question without code, use `quiz`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last highlighted line, counted from 1.
- `given`: text, up to 80. The input, in words.
- `outcomes`: a list of 2 to 4, each text, up to 50.
- `answer`: a whole number from 1. The actual result, counted from 1.
- `why`: text, up to 110. One sentence on why; shown with the answer.

### `quiz`: Did I understand what I just saw?

<img src="pictures/scenes/quiz.webp" width="480" alt="The scene quiz">

**When to use:** After an excerpt with a clear point to test. Say only the question: the lesson stops and waits for the viewer to choose (a video shows the answer). The next segment, with no scene, gives the answer.

**When not to use:** Not if the lesson has not shown the answer yet, and not more than once in a lesson of a few minutes.

- `question`: text, up to 120.
- `options`: a list of 2 to 4, each text, up to 70.
- `answer`: a whole number from 1. The right option, counted from 1.
- `why` (optional): text, up to 140. One sentence on why; shown with the answer.

### `rate`: How clear was this?

<img src="pictures/scenes/rate.webp" width="480" alt="The scene rate">

**When to use:** Once, near the end of a lesson that explained something hard. The answer is saved in `progress.json` under `ratings` and helps to plan the next lessons. Ask it in the narration, in a `general` segment. A video only asks.

**When not to use:** To test knowledge, use `quiz` or another exercise. Not more than once per lesson.

- `about` (optional): text, up to 90. What was explained, in a few words; shown under the question.

### `recall`: What do I remember from an earlier lesson?

<img src="pictures/scenes/recall.webp" width="480" alt="The scene recall">

**When to use:** Near the start of a lesson that builds on an earlier one, for the one thing it needs from there. The viewer answers in their head, then presses "I remember" or "I forgot". Say only the question. The next segment (no scene) gives the answer.

**When not to use:** For something shown in this lesson, use `quiz`. `from` must be a written lesson that comes earlier in the course.

- `from`: text. The id of the earlier lesson that taught it. The scene shows its title.
- `question`: text, up to 120.
- `answer`: text, up to 200. One or two sentences, as that lesson said it.

### `spot`: Which line does it?

<img src="pictures/scenes/spot.webp" width="480" alt="The scene spot">

**When to use:** Making the viewer look for one thing in an excerpt: the guard, the write, the call that leaves the file. They click a line. Say only the question. The next segment (no scene) names the line.

**When not to use:** Not if the answer is spread over the excerpt, or if the excerpt has more than 15 lines. For the result of a line, use `predict`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last line of the excerpt, counted from 1: any of them can be pressed.
- `question`: text, up to 90.
- `answer`: 2 whole numbers. The first and the last right line (the same number twice for one line; three at most). Pressing any of them is right.
- `why` (optional): text, up to 120. One sentence on why; shown with the answer.

### `walk`: What happens next?

<img src="pictures/scenes/walk.webp" width="480" alt="The scene walk">

**When to use:** A `trace` controlled by the viewer, for a handler or a loop they should run in their head with one input. "Next step" highlights the next line and shows the values after it. Name only the input. The next segment can say how it ends. Nothing is saved.

**When not to use:** If the voice has something to say at each step, use `trace`. To ask for the result, use `predict`.

- `file`: text. A path inside the target.
- `lines`: 2 whole numbers. The first and the last line of the excerpt, counted from 1.
- `steps`: a list of 3 to 8, each. In the order the lines run:
    - `line`: a whole number from 1. The line that has just run, inside the excerpt.
    - `values`: The variables this line gave a value: a name of at most 12 characters to a value of at most 28. One not named keeps its value.
