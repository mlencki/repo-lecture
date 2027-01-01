---
name: lecture-add-scene
description: Add a new kind of scene to repo-lecture when no existing kind can draw what several lessons need. For one lesson use the scene `sketch`.
---

# Add a scene

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

Then read what `lecture catalogue` prints, with the picture you need in mind. Most pictures are one of the kinds that
exist, used well. A new kind is worth it when several lessons need a picture that none of them
can draw. Keep it general, of use to any course.

For one lesson that needs a picture of its own there is `sketch`. The same sort of sketch in several courses is the best sign that
a kind is missing.

Before you build one, hold it to these three. When one fails, do not build it:

1. **Three examples from fields that have nothing to do with each other**, written down with their values. A picture of
   one algorithm, one protocol or one library is a scene of a lesson, not a kind of scene.
2. **No existing kind does it with one more optional field.** Then add the field, there: `cells` with `rows` is a grid, a
   log in several copies, and bits under a mask.
3. **No word on the stage that belongs to one of the examples.** "Safe up to here" and "a majority" are for the lesson to
   say: a label is a field. What the tool works out by itself is true in every example.

## Ask first

A new scene changes the tool itself, `~/.repo-lecture`, and not the course. Ask the viewer (`queue ask`): what you want to add,
why the existing kinds do not do, and what it means: while the change is only on this computer, `start` cannot bring
the tool up to date. Go on only when they agree. Then make a branch for it
(`git -C ~/.repo-lecture switch -c scene-<kind>`): the change is kept apart, and can be offered to the project as a
pull request when the viewer asks for that.

**Every path below is in `~/.repo-lecture`**, and every command is written with it: you are most likely in the folder
of the target, where nothing may be written and nothing run.

## What a scene is

A folder `engine/scenes/<kind>/`: `schema.ts`, `Scene.tsx`, and a stylesheet when the shared parts do not do.
`engine/scenes/layers/` is the model. Nothing outside the folder is written by hand.

- **`schema.ts`**: a Zod schema of what a lesson may give the scene, and `meta`: the question it answers, when to
  use it, when not, and an example. **Every limit is in the schema**: the most rows, the longest text. What the
  schema lets through must fit on the stage; there is no scrolling. Rules between fields are here too, by `rules`, with
  a message for the author of a lesson.
  A kind that shows or names something of the target also exports `hooks` from here: `engine/scenes/hooks.ts` says which
  there are, `engine/scenes/outline/schema.ts` has most of them. Nothing else holds a scene to the target.
- **`Scene.tsx`**: a React component that draws the scene from its props: the scene's data, the segment, the
  segment before, the film, and the time. **It is a pure function of those.** No state, no effects, no timers, no
  measuring of the page, no CSS transitions or animations. That is what makes a moment of a film always the same picture.
- **`<kind>.css`**: sizes in pixels for a stage of 1920 by 1080. What the layout is worked out from stands once, in
  `SIZES` of the kind (`parts/sizes.ts`), and is read here: `font: var(--font-name)`, `var(--space-row)`. No text under
  24 px where there is room: smaller, it is not read in a small window. Colours only as theme tokens (`var(--ink)`,
  `var(--accent)` and the rest in `engine/shared/themes/theme.ts`). Never a colour of your own: the viewer chooses the
  theme. Put every rule under the scene's own class.

**An exercise** is a scene the viewer answers. Start from `engine/scenes/quiz/`; `engine/scenes/meta.ts` says what its `meta`
can say, and `engine/scenes/index.ts` what it is given. In short:

- The lesson stops when the voice of its segment, the question, has ended. With `meta.answer` the next segment must
  keep the scene and say the answer.
- It draws three states: **open** on the page (`onReply` is given: things to press, nothing given away), **finished**
  (their answer judged, the right one shown), and **in a video** (no `onReply` at all: the answer comes by `time`).
- Whatever is pressed is a `<button>` that calls `onReply(reply, isRight)`. Without `isRight` the reply is kept and the lesson waits
  on, for an exercise of several presses (`order`); with `null` it goes on and nothing is kept (`walk`).

A scene that asks nothing may still answer to the viewer (`outline`, `lanes`): it calls `onReply(what)`, the player stops
the lesson and gives it back as `reply` until the lesson goes on or is moved. Without a reply it draws the lesson.

What kinds share is in `engine/scenes/parts/`. Take from it before you write your own:

| For | Take |
| --- | --- |
| rules between fields | `rules.ts`: `unique`, `known`, `counted`, `readable`, and `id` for a thing others name |
| when something comes, and how far it is | `motion.ts`: `moment`, `since`, `rise`, `between`, `dimmed` |
| a list spoken of one by one, or one thing of it | `pointing.ts` |
| the same picture moved on from the scene before | `continued.ts`, or `sameBut` in `before.ts` |
| how wide a text is, and in how many lines it stands | `text.ts`: the true widths of the fonts. Never guess by the number of letters |
| room: in the middle, and larger when there is little | `room.ts` and `Enlarged.tsx`: give the `SIZES` and the height at a width, infinity where a text would be cut |
| boxes and arrows, code, a legend | `Graph.tsx`, `CodeBlock.tsx`, `Legend.tsx` |
| an exercise: its state, its options, its column beside code | `exercise.ts`, `Options.tsx`, `Press.tsx`, `Task.tsx` |

A count or a conclusion on the stage is of what has come so far, never of what is still to come.

## The steps

1. Write the example first, as it would stand in a lesson.
2. Write `schema.ts` with `meta` and, where the kind needs them, `hooks`, with limits that keep the fullest case on the
   stage. A rule the schema holds a scene to gets a test in `tests/scene-schemas.test.ts`, and an exercise a line in
   `tests/browser/exercise-kinds.spec.ts`. How a scene looks and moves has no tests: you look at it, in step 6.
3. Write `Scene.tsx` and the CSS. `docs/code-guide.md` says how code is written here.
4. Register the kind:
   ```bash
   cd ~/.repo-lecture && docker compose run --rm -v ./engine/scenes/generated:/app/engine/scenes/generated app npm run generate
   ```
5. Add a segment with the scene to the demo lesson that shows every kind, `examples/demo/lessons/01-02-every-scene.json`. Set
   up the demo course as `AGENTS.md` says, then write the catalogue and its pictures again:
   ```bash
   cd ~/.repo-lecture && ./lecture catalogue --all > docs/scenes.md
   docker compose run --rm -T -v ./docs/pictures/scenes:/app/docs/pictures/scenes app node examples/scene-pictures.ts
   ```
6. Look at `stills` of a lesson with the example and with the fullest case, every text at its longest and every list at its
   most, in a dark theme and a light one (`--theme paper`). Nothing may be named as cut.
7. Lessons made today must open in every later version. Keep a film with the new kind among the old ones, as
   `tests/fixtures/old/README.md` says. (When you change the fields of a kind there is, its old films stay as they are and
   `engine/shared/stored.ts` gets a step that brings them up to date.)
8. The check of the tool is green:
   ```bash
   docker compose --project-directory ~/.repo-lecture exec -T app npm run check
   ```
9. The server still runs the code it was started with and takes a film with the new kind for one of a newer version. Start it again:
   ```bash
   docker compose --project-directory ~/.repo-lecture restart app
   ```

Only then use it in a lesson of the course.
