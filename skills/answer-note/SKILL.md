---
name: lecture-answer-note
description: Answer a question the viewer asked while watching a repo-lecture lesson. Use for answer-note requests.
---

# Answer a note

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

While watching, the viewer wrote a question about one moment of a lesson. The request names the `note` and the
`lesson`.

```bash
~/.repo-lecture/lecture --course <name> notes --json
```

The note has the `text` of the question, the `time`, what was being `said`, and the `scene` on the stage then.

1. Read that part of the lesson and the code it shows. The question is about that moment; answer that, not the
   topic in general.
2. Find the answer **in the target**. If the code does not answer it (a "why" that no commit, comment or document
   explains), say that it does not, and what the likeliest reason is, marked as your guess.
3. Answer in the note, in a few sentences of plain English, naming the file and lines. The command is below.
4. **Ask what the question shows.** If the lesson said something unclear or wrong, correct it as
   `skills/write-lesson/SKILL.md` says, have it reviewed and build it as `skills/verify-lesson/SKILL.md` says, and say so in your answer; the viewer goes to the new
   version when they choose. If the question is about something no lesson covers, propose a
   lesson in the programme (`skills/programme/SKILL.md` says how it is written) and say so in the answer.

```bash
~/.repo-lecture/lecture --course <name> notes answer <note id> - <<'TEXT'
Because the request was understood; … (src/orders/create.js, lines 7 to 9)
TEXT
```

The answer goes in this way and never in quotes: a shell runs what stands in backticks or `$()` between them.

Do not answer from general knowledge when the question is about this code. Do not rewrite a lesson the viewer did
not complain about.

When the answer stands in the note, close the request: `queue done <ticket>`.
