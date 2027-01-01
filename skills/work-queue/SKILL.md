---
name: lecture-work-queue
description: Do the work the viewer asks for on the repo-lecture page, one request after another. Use after `start`, and when the viewer says to go on with a course or to work through the queue.
---

# Work through the queue

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

Everything you do for a course is a request in its queue. `start` puts the first one there: a new course needs its
code read. The others come from the page: a lesson, a change of the plan, an answer. What the viewer should know you say
there (`queue say`), what you must know you ask there (`queue ask`), and in your window a line at the start and at the
end is enough.

Before the first request, tell the viewer the address of the page, as `start` printed it, that everything goes on
there, and that this window must stay open. If you have not run `start` in this session, run `~/.repo-lecture/start` in the
folder of the project: it prints the address, changes nothing in the course, and asks for what the course still lacks.

What the viewer tells you in your window about themselves, you write down for them: `document profile` takes
`{ "about": "…" }`, in their words, as step 4 of `skills/survey/SKILL.md` writes the map. Then `queue begin`: the
plan is made from the map and the profile, and is asked for when both are there.

## The round

```bash
~/.repo-lecture/lecture --course <name> queue take
```

It prints the request as JSON, with your **ticket** for it: use that in every command about it. Then:

1. Read the skill for its `kind`, unless you have read it in this session:

   | Kind | Skill |
   | --- | --- |
   | `refresh-map` | `skills/survey/SKILL.md` |
   | `revise-programme`, `profile-changed` | `skills/programme/SKILL.md` |
   | `write-lesson` | `skills/write-lesson/SKILL.md`, by whom and what then: [A lesson](#a-lesson) |
   | `answer-note` | `skills/answer-note/SKILL.md` |
   | `update-tool` | below |

   `comment` is what the viewer said to it. `answer` is their answer to the question you, or an agent before you, asked
   with `question`: go on from there.
2. Do it, whole. Before each step say in a few plain words what you do now; the viewer reads it on the page, so no ids, no
   commands and no names of tools: "Reading how orders are charged", "Recording the voice". That is `queue say`, under
   [Words for the viewer](#words-for-the-viewer).
   Say something at least every ten minutes. A request that is silent for fifteen may be given to another agent.
3. Close it.
   ```bash
   ~/.repo-lecture/lecture --course <name> queue done <ticket>
   ```
   `done` looks for what was asked for and refuses when it is not there. `queue fail` is for what cannot be done; the
   reason is shown to the viewer, so write it for them. What you did only in part is not done.
4. Take the next one.

**When a command says that the request was stopped or taken over, stop that work** and take the next: the viewer took it
back, or another agent has it. Leave the files as they are.

## A lesson

Give each lesson to a fresh agent, if you can start one (in Claude Code: the Agent tool). Your own window then stays small
however long the course is. Tell it:

> repo-lecture is running. Read `~/.repo-lecture/skills/work-queue/rules.md`, which holds for you, and
> `~/.repo-lecture/skills/write-lesson/SKILL.md`, and write the lesson <id> of the course <name>. The project is at <path>.
> Before each step tell the viewer in a few plain words what you do, with `queue say <ticket> -` and the words in a heredoc
> as the rules show. The viewer said: <comment, answer>

When it has finished, go on with `skills/verify-lesson/SKILL.md`: another fresh agent reviews the lesson, and you build it.
Several lessons can be made at the same time: take the request of each first, so that the page says what is being done.
Without other agents, read `skills/write-lesson/SKILL.md` and write it yourself.

## Words for the viewer

```bash
~/.repo-lecture/lecture --course <name> queue say <ticket> - <<'TEXT'
Reading how orders are charged
TEXT
~/.repo-lecture/lecture --course <name> queue fail <ticket> --reason - <<'TEXT'
This lesson was to show the billing code, which is not in the project.
TEXT
```

Every text of your own goes in this way, as the rules say. No line of it may be only `TEXT`: with such a line, take another
word for both ends.

## When you need to know something

```bash
~/.repo-lecture/lecture --course <name> queue ask <ticket> - <<'TEXT'
The plan has two lessons on payments. Which matters more to you: how a charge is made, or what happens when it fails?
TEXT
```

The question stands on the page, and the request comes back to the front of the queue with the answer. Until then go on
with the next one. Ask only what the code, the profile and the comment do not tell, one thing at a time.

## When nothing is waiting

**If a command can run in the background and wake you when it ends** (in Claude Code: `run_in_background`), run this one so,
and end your turn. It costs nothing while nothing happens, for minutes or for days:

```bash
~/.repo-lecture/lecture --course <name> queue wait --forever
```

**If not**, run `queue wait` without `--forever`. It ends after 100 seconds at the latest, before most agents cut a command
off: run it again, until the viewer says stop.

Both end when there is something to take, and take nothing themselves. While you wait, the page shows that you are ready. When
the wait is stopped by something else, because the container was made again or your program has a limit for it, start it again.

## `update-tool`

The viewer said yes to the newer version of repo-lecture. In the folder of the project:

```bash
~/.repo-lecture/start --update
```

It gets the image of the newer version first, which can take several minutes: give it that long, or run it in the background. Then
close the request, and read `skills/work-queue/rules.md` and the skills again before you use them: they may have changed. When it
could not be updated, the version before works on: fail the request with what it said. When it says that repo-lecture is
still busy or still being started, run the same command again before you close the request.
