# How it works

An agent studies a repository and writes lessons as JSON files. The tool collects facts about the repository, checks the
lessons against the code, generates the voice and plays the lessons on a local page.

**The agent does the thinking and the writing. The tool does everything that does not need a language model.**

## From a repository to a lesson

![Survey, map, plan, lesson, check, review and build, one after another. Errors found by the check or the review go back to the lesson.](pictures/how-a-lesson-is-made.svg)

| Step | Who | What happens | Result |
| --- | --- | --- | --- |
| 1. Survey | tool | Collects the files, the Git history and the definitions in the code. | `facts/` |
| 2. Map | agent | Reads the code and describes the structure of the project. | `map.json` |
| 3. Plan | agent and viewer | The agent suggests lessons and the viewer chooses. | `programme.json` |
| 4. Lesson | agent | Writes the narration and the scenes, with references to the code. | `lessons/` |
| 5. Check | tool | Rejects references to files, lines or commits that do not exist, and scenes that do not fit the stage. | |
| 6. Review | second agent | Compares the lesson with the code. Errors go back to step 4. | |
| 7. Build | tool | Generates the voice and combines it with the scenes and the code. | `versions/` |

The **viewer** is the person taking the course. The **target** is the repository the course is about.

## How the page and the agent talk

When the viewer presses a button, the page adds a request to a queue. The agent waits for requests with `lecture queue wait`,
does the work and closes the request. The page shows the progress.

![1: a button on the page puts a request into the queue. 2: the agent takes it and does the work. 3: the finished lesson goes to the files of the course. 4: the page shows it.](pictures/page-and-agent.svg)

The agent and the page are not connected directly. They communicate through the queue and the course files. If no agent is
running, requests stay in the queue until one starts.

## Architecture

One Docker container runs the server and the commands. The page runs in the browser. The agent runs on your computer,
outside the container.

![On your computer: your agent and your browser, the tool in a Docker container, your repository, mounted read-only, and the folder courses.](pictures/the-parts.svg)

```
start               installs, updates and starts the tool for a project
lecture             runs a command in the container
engine/
  cli/              the commands
  server/
    survey/         collects the facts
    target/         reads the repository safely
    course/         the plan, the queue, the notes and the state of a course
    lesson/         check, review, voice, pictures and video of a lesson
    site/           a course as a website
    http/           the server of the page
    files/          reading, writing and locking files
  scenes/           one folder for each kind of picture
  shared/           data shapes and themes, used by the server and the page
  voice/            the Python program that speaks
  web/              the page, in React
skills/             instructions for the agent
tests/              Vitest, and Playwright for the page
```

`web` and `scenes` do not import from `server`. `shared` runs in both the browser and Node, so it uses neither React nor
Node modules. `npm run lint` checks these boundaries.

## Course files

Each course is a folder in `courses/`, which Git ignores.

| File | Contents | Written by |
| --- | --- | --- |
| `course.json` | Name and settings. | `start`, agent, page |
| `profile.json` | What the viewer knows and wants. | page |
| `facts/` | The results of the survey. | tool |
| `rules/` | Extra rules for the survey, for a language or a framework. | agent |
| `map.json`, `map/` | The structure of the project. | agent |
| `programme.json` | The plan. | agent, page |
| `lessons/` | The text of each lesson. | agent |
| `drafts/`, `build/` | The latest draft and review of each lesson, and videos. | tool |
| `versions/` | Every finished lesson, and earlier plans. | tool |
| `queue/`, `notes/`, `progress.json` | Requests, notes and viewing progress. | page, agent |
| `site/` | The course as a website. | tool |

The schemas of these files are in `engine/shared/course/documents.ts`. The schema of a lesson is in
`engine/shared/lesson/schema.ts`.

## How a lesson plays

A lesson is a list of **segments**. Each segment has a sentence to narrate and a **scene** to draw.

![Sentences, scenes, lines of code and the voice on one timeline. The page, the video and the website play the same film.](pictures/a-film.svg)

The tool compiles a lesson into a **film**: one file with the sentences, the code and the timing. Each frame depends
only on the film, the current time, the theme, the viewer's answers and their setting for reduced motion. With the same
settings, the same moment looks the same on the page, in a still image and in a video.

The voice is Kokoro, a speech model that runs in the container.
