---
name: lecture-write-lesson
description: "Write one repo-lecture lesson as a JSON file: the rules of voice, segments and scenes, evidence for every statement, and the look at the draft. Use for write-lesson requests, one lesson to an agent."
---

# Write a lesson

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

A lesson is one file, `lessons/<id>.json` in the course. The viewer hears `say` and sees a scene that changes with the
voice. You write it until it is right in your eyes. Then somebody who has not seen you work reads it against the code.

## Before you write

When `lessons/<id>.json` is there already, the request is to make it again: because the code changed (`~/.repo-lecture/lecture --course <name> check <id>`
names the lines), because the viewer said something (`comment`), or because the voice failed the last time. Read it, change
what that asks for and leave the rest: a sentence that stays is not spoken again. If nothing is wrong with the text, it is finished.

1. **The lesson's place**: its entry in `programme.json` (title, `teaches`, `needs`, the outline if there is one),
   the module it is in, the lessons around it.
2. **The viewer**: `profile.json`, whole.
3. **The ledger**: for each concept this lesson `needs`: does the profile say the viewer knows it, or does another
   lesson teach it? Then use it without explaining. If it is in neither, teach it here briefly, or give it one sentence
   and add a lesson for it to the programme.
4. **The map**: `map.json`, and `map/<module>.json` when the module has one. Start from it, not from a new study of the
   repository. Add to it what the next lesson would have to find again: a word, a risk, a step of a flow.
5. **The code**: open every file you will show, now, and take the line numbers from it. A line that is drawn has at most
   168 characters: 104 beside a path, notes or a question, 72 in a `pair`.
6. **The scenes**: the index has every kind with the question it answers, on a line each. Choose for each moment by the
   question the viewer has then, and print the kinds you chose, with their fields and an example of each:

   ```bash
   ~/.repo-lecture/lecture --course <name> catalogue --index
   ~/.repo-lecture/lecture --course <name> catalogue code flow table
   ```

   `examples/demo/lessons/01-01-an-order.json` shows how a short lesson goes from start to end. The other lesson there is
   ninety thousand characters with every kind of scene: do not read it.

## The voice

- **Plain English.** Short sentences, common words, one idea in each. No idiom, no filler, no praise, no reassurance.
  Say "we" and "you". Use the real terms: simple language is not simple content.
- **Talk to a developer as a developer.** Say the thing itself, with a concrete example from this code: a real
  function, a real row, a real file. A queue is not a line at a shop. A comparison from outside programming only for an
  idea that is hard and new to this viewer, at most one in a lesson.
- **Compare with what the viewer knows**, from the profile: "this is what a service provider does in Laravel". Say where
  the comparison stops being true, and call nothing a difference that is none.
- **Explain once.** What the profile says they know, or an earlier lesson teaches, is used and not explained.
- **Show no secret**, and nothing the profile says must not be shown. If a key is written in the file, choose lines that
  leave it out. In examples you make up, neutral names and values.

## The file

```json
{
    "id": "02-01-the-order-model",
    "module": "Module 2 · Orders",
    "title": "The order model",
    "segments": [
        { "say": "This lesson follows one request through the shop.", "general": true, "scene": { "type": "title", "points": ["…"] } },
        { "say": "The handler starts by finding the cart of the user.", "scene": { "type": "code", "file": "src/orders/create.js", "lines": [5, 6] } },
        { "say": "Four twenty two tells the caller that the request was understood, but cannot be carried out.", "show": "422 tells the caller …" }
    ]
}
```

- `id` is the name of the file and the id in the programme. `module` and `title` are shown on the stage.
- **`say`** is read by a speech model, so write it **as it is spoken**: no symbols (`_ { } < > = | / \ # [ ] ( ) *
  & @ ^ ~ $` and backticks), no file names with a dot, no code. Write "create dot J S" for `create.js`, "user id" for `user_id`,
  "four twenty two" for `422`. 30 to 560 characters, one to four sentences.
  Names and abbreviations are the exception: one that has a pair in `engine/voice/respellings.txt` (`ORM`, `EC2`, `kubectl` and
  other common ones) stays as it is written, and the tool respells it for the voice. The check names a word the voice may
  misread: write that one out, or, for a name of the target you say often, give it a pair of its own in
  `course.json`, `"spoken": { "Conduit": "con-do-it" }`, written with `lecture document course` as every document is.
- **`show`** is the caption, when it should differ from `say`: the same sentence with the written forms
  (`create.js`, `422`). Leave it out when `say` reads well.
- **`scene`** is the picture. Left out, the scene of the segment before stays: use that to say two or three things
  about one picture. A segment lasts as long as its sentence, so cut the text where the picture should change.
- **`said`**: the parts of an `anatomy`, an `outline`, a `picture`, a `heatmap` and a `history` light up exactly when they
  are spoken of, when each names its words of `say`: `"said": "then the cart"`. All of them or none, in that order.
- **An exercise** (`quiz`, `predict` and the like) is two segments. The first says only the question and what to
  do: the lesson stops when it is said and waits for the viewer. The next, with no scene, says the answer.
- `pause`: seconds of rest after the voice; half a second when not given.

Length: the `minutes` of the programme, give or take a quarter; 12 to 30 segments. About 15 characters of `say` are one
second, so 5 minutes are about 4500 characters in all: count before you check.

## Evidence

Every segment stands on the code, or says that it is not about the code.

- A scene that shows lines of a file (a `term` only with `file` and `lines`) **is** evidence for those lines. What the voice
  or the rest of the picture (a `path`, a note, a label) claims beside them needs `evidence` of its own.
- A `heatmap`, a `uses` without `sets`, and a `history` whose moments all name a commit, are taken from the target by the tool: they need none either.
- An `outline`, an `anatomy` with a `file` and a `morph` with `code` show the target and are still no evidence: name the lines.
- A `rate` is about the lesson and not about the code: it is `general`.
- A segment that keeps the picture of the one before stands on the evidence of that one, and may carry its own:
  that is how a guess spoken over code is marked. `general` covers its own sentence only.
- Any other segment with a scene of its own (a flow, a table, a sequence, a comparison, a summary) names what it
  rests on:
  ```json
  "evidence": [{ "file": "src/payments.js", "lines": [3, 6], "level": "read" }]
  ```
  At most twelve to a segment: with more to prove, say less in it or make two of it.
  What stands on the history names a commit in place of a file: `{ "commit": "1a2b3c4", "level": "read" }`.
  `read`: these lines, or this commit, say it. `ran`: you ran something that confirmed it, with `"command": "…"` (only with the
  viewer's consent to run it). `guess`: you infer it from names or structure; the stage then says "a guess".
- A segment that says nothing about the target's own code (the opening, a transition, a general concept, how a
  library or the language behaves) has `"general": true`. Say only what you are sure of about a library; the
  viewer cannot check it in the target. Said together with something about the code, it stands on the lines that use it.
- That something never happens stands on every place where it could: search for them, and name them.

If you cannot find the lines, you do not know it: leave the claim out, or mark it a guess, and let it sound like one.

What readers of finished lessons found wrong most often. Look for it while you write:

- An opening or an ending that says more than the lesson showed.
- One branch or one moment told as the whole: look for the case in which it is not so.
- A name taken for its meaning: open the function that is called.
- "Every", "only", "never", and counts: search the whole file, not the lines you cite.
- What was so before a change: only a commit shows it. What a README or a comment claims is no evidence for what the code does.

## A good lesson

1. A `title`: what the lesson is for, and one line that ties it to what came before.
2. One picture that gives the idea before any code: a `flow`, a `sequence`, a `state`, a `table`.
3. The code, a few lines at a time, the lit lines moving with the voice. Do not read code out; say what it does and
   why it is so. After three or four steps of code, a picture of what just happened.
4. What can go wrong, or what was decided and why, where the code or its history says so.
5. A `summary`: what the viewer can now do, in three or four lines, and the files to open.

The check warns about a lesson that is only code, or nearly all one kind.

### When no kind can show it

You may draw it yourself, with `sketch`: plain shapes on a sheet, and nothing else. It is the last resort. The tool cannot check a
drawing against the code, and the stage tells the viewer so.

1. Name in `why` the kinds you tried and what each fails to show. "It would look better" is no reason; when a
   kind shows the idea at all, use that kind.
2. At most two different drawings in a lesson: the check refuses a third. One drawing may go on over several segments with the same
   `title`: its shapes move.
3. Draw one idea with few shapes, and work the points out from the numbers of the code: a right angle is right, and what is
   twice as long is drawn twice as long.
   What turns has `about`, so that it goes round and not straight through; what no longer matters is `faint`. A curve goes through
   the points you worked out: take enough of them. With more than a few points, work them out with a small script, by the same
   rule as the code.
4. Look at every step in the stills. The check refuses labels that lie on each other
   or go over the edge; a label on a line, or a wrong shape, only you can see.
5. When it is done, look for others like it:
   `grep -h -A3 '"type": *"sketch"' ~/.repo-lecture/courses/*/lessons/*.json | grep '"why"'`. The same sort of drawing in
   three unrelated lessons is a kind of scene that is missing: tell the viewer so, and leave it to them
   (`skills/add-scene/SKILL.md`).

## Look at it

```bash
~/.repo-lecture/lecture --course <name> check <id>      # fix every ERROR; read every warning
~/.repo-lecture/lecture --course <name> stills <id>     # its length, and the sheets with its pictures as it is now
```

A `CUT` line of `stills` names what does not fit: shorten it, or split the scene. Then open the sheets, and hold each picture
against its sentence. `07` is the end of segment 7; `07-1` and `07-2` are moments before it, each after something lit up, moved
or came in, with the second over it. After a change open only the pictures you changed, `07.png` beside the sheets.

- Does each picture show what the voice says at that moment? Nothing is lit, and no sum or result shown, before its time. Until the
  voice is recorded the seconds are estimates. Can it be read?
- Is every label, arrow, number and order in the picture as the code has it?
- Can each sentence be followed by ear alone?
- At the end, can the viewer do or explain what the plan says this lesson `teaches`? A concept that nobody taught them
  needs a word here, or a lesson in the plan.

When nothing of this is open, say so to whoever gave you the lesson: they have it reviewed, build it and close the request.
When you took the request yourself, go on with `skills/verify-lesson/SKILL.md`.
