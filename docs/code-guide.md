# Code guide

These are the coding conventions of the project. The linters check length, complexity and imports (`biome.json`,
`.dependency-cruiser.mjs`). This page covers what they cannot check. For the structure of the code, see
[how-it-works.md](how-it-works.md).

## Names

- Use the terms from the [glossary](#glossary), one term per concept.
- Function names start with a verb: `removeUnfinishedSound(dir)`. Names of boolean functions start with `is`, `has` or
  `can`: `isSecret(file)`.
- Write whole words: `course`, not `c`. Single letters are fine for `x`, `y` and one-line callbacks.
- Put the unit in the name: `ABANDONED_AFTER_MINUTES`.
- Do not rename anything stored or public: fields of lessons and documents, course files, commands. If you have to, add a
  migration step to `engine/shared/stored.ts`.

## Functions

- A function should read as a list of steps, with the details in smaller functions below it.
- Separate loading, deciding and saving. The function that decides takes plain values, not files, so it is easy to test.
- Use at most three parameters. If you need more, pass an object.
- Do not pass a bare `true` as an argument. Write `resolveVisibleFile(target, file, { allowFolders: true })`.
- Return early instead of using `else`.
- Use a parser for YAML, SQL or code, not a regular expression.

## Errors

- If a request is invalid, `throw new Refused('this lesson is not in the course')`. A person or an agent reads the message,
  so say what is wrong and how to fix it.
- If the tool has a bug, let the error propagate. Catch only errors you can handle.
- To report several problems at once, return `{ errors, warnings }`.
- Do not signal failure with a special string, and do not add results to a list passed as an argument.

## Comments

Try a better name or a smaller function first. Write a comment only to explain a reason the code cannot express, on its own
line above the code:

```ts
// Docker makes an empty folder for a path that does not exist, so an empty repository is a wrong path.
```

## React

- Compute derived values during rendering. Use `useEffect` only to synchronise with things outside React: the URL, audio,
  server events.
- Components render, hooks hold state, and plain functions contain the logic.
- A scene depends only on its props and the current time, so the same moment always looks the same.

## Commands and the server

- Only the running server writes the queue, the notes and the documents. Commands ask it to.
- Long-running commands do the work themselves. `build` locks the draft of its lesson, `site` locks the website, and
  `survey` locks the course only while it replaces the facts.
- Import large modules inside the function of a command, not at the top of the file, so that every command starts quickly.

## Libraries, tests, commits

- Look for an established library before you write generic code yourself.
- Test observable behaviour. In page tests, find elements by role, label and text. Do not test appearance.
- Each commit does one thing: format, rename, move or change behaviour.

## Glossary

| Term | Meaning |
| --- | --- |
| **target** | The repository a course is about. The page says "your project". |
| **viewer** | The person taking the course. |
| **agent** | The coding agent that writes the lessons. |
| **course** | Everything created about one target for one viewer. |
| **survey**, **facts** | The scan of the target without a language model, and its results. |
| **outline** | The definitions in the code of the target. There is also a scene named `outline`. |
| **map** | The agent's description of the target. A **module map** describes one part in detail. |
| **plan** | The lessons of a course, stored in `programme.json`. A **module** of the plan is a group of lessons. |
| **brief** | The planned content of a lesson. In the plan, this field is named `outline`. |
| **profile** | What the viewer knows and wants. |
| **request**, **queue** | A task for the agent, and the list where tasks wait. |
| **ticket** | Proof that an agent has taken a request. |
| **note**, **question** | Text the viewer wrote during a lesson. A question needs an answer. |
| **agent question** | A question from the agent to the viewer. |
| **lesson** | The content written by the agent: a list of segments. |
| **segment** | One step of a lesson: a sentence, a scene and its sources. |
| **scene**, **kind** | What is drawn on the stage, and its type, such as `flow` or `table`. |
| **stage** | The 1920 × 1080 area where scenes are drawn. |
| **exercise** | A scene that asks the viewer something. The viewer's answer is the **reply**, the correct answer is the **solution**. |
| **source** | A reference to a file and lines in the target. |
| **evidence** | The sources that support a segment, and how certain they are. |
| **excerpt** | The lines of a file that a scene shows. |
| **narration** | The audio of a lesson with its timing. The **voice** is the speaker. |
| **caption** | The current sentence, shown as text on the page. |
| **film** | A lesson with its code and timing, ready to play. |
| **draft** | A film that only the agent can see. |
| **version** | A finished film. It never changes. A new version replaces it. |
| **publish** | To turn a draft into a version. |
| **stale** | Outdated: created from something that has changed since. |
| **revision** | Identifies the state of a document, so that nobody overwrites a newer one. |
| **release** | A version of the tool itself. |
| **still**, **frame** | An image of a segment, and a single image of a video. |
