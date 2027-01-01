---
name: lecture-verify-lesson
description: "Have a written repo-lecture lesson reviewed by somebody who did not write it, correct what they find, record the voice and give it to the viewer. Use after a lesson was written or changed."
---

# From a written lesson to the viewer

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

The check holds a lesson to its form. Whether it is true, only a reader can say, and its writer is the wrong one: writers
overlook their own mistakes. So a lesson is built for a request only when somebody read
all of it, as it is now, and found no fault.

## 1. Have it read

```bash
~/.repo-lecture/lecture --course <name> queue say <ticket> - <<'TEXT'
Having the lesson checked against the code
TEXT
~/.repo-lecture/lecture --course <name> review <id>
```

The first is for the viewer, and keeps the request yours: say something before each reading. The second prints the path of a
file for the reader. Start a fresh agent, on the strongest model you have, and give it these two sentences with the paths
filled in, and nothing else. What you or the writer thought is what it must not know.

> Read <the file> whole and do what it says. The repository is <the folder of the project>.

It hands its answer in itself. When it has no shell it gives you JSON: hand that in, unchanged, with the command in the file.

You cannot start one? Then read it yourself, last of all: open that file, go through the lesson segment by segment, and
answer from the lines you open now, not from what you remember. The tool cannot see who read, or whether anybody did. Never
hand in an answer for a reading that did not happen.

## 2. Have it corrected

`review <id>` now prints the faults. The agent that wrote the lesson corrects them, if you can go on with it, else a fresh one:

> A reader found faults in the lesson <id> of the course <name>: `~/.repo-lecture/lecture --course <name> review <id>` prints
> them. Correct them as `~/.repo-lecture/skills/verify-lesson/SKILL.md` says under "Correct it". If you did not write the
> lesson, read `~/.repo-lecture/skills/work-queue/rules.md` and `~/.repo-lecture/skills/write-lesson/SKILL.md` first. The
> project is at <path>.

Then have it read again, as above: `review` makes the file anew, and a fresh reader, who is not told of the one before, reads
the whole lesson. Go on until it says `reviewed as it is now, no fault`.

### Correct it

For whoever corrects:

- Open the proof first. When the fault is one, change the sentence or the picture. "Say instead" is a proposal, not yet in the
  form of `say`.
- **Look for the same fault elsewhere in the lesson**: a reader names one place.
- What the reader could not tell is `not known`, and does not pass either. Prove it with lines, say it as a guess, or
  leave it out.
- When the reader is wrong, or could not tell what the lines you name do show, leave the words as they are: the next reader
  decides. If it is open again, change it.
- Then `check` it, make the `stills` again and look at what you changed.

## 3. Give it to the viewer

```bash
~/.repo-lecture/lecture --course <name> queue say <ticket> - <<'TEXT'
Recording the voice
TEXT
~/.repo-lecture/lecture --course <name> build <id> --ticket <ticket>
```

It takes nearly as long as the lesson plays, and the first time it downloads the voice, 340 MB: run it in the background, or
with the longest limit your commands have. A lesson that was there before stays as an earlier version. When the voice cannot
be made, fail the request and say so: the lesson is kept, and the next try only has to speak it.

Then close the request with `queue done`.
