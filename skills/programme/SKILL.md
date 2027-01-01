---
name: lecture-programme
description: "Propose and revise the programme (the plan) of a repo-lecture course: modules, lessons, what each teaches and needs, minutes against the budget, and outlines. Use for revise-programme and profile-changed requests."
---

# The programme: what the course will be, before any of it is written

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

Writing lessons is the expensive part. So the viewer shapes the course first, seeing what it costs in minutes, and
you write only what they ask for. The page calls it the plan. It is `programme.json` in the course; the viewer changes it on the page
while you work.

The viewer's page writes the programme too, so **write it through the tool, on top of the version you read**:

```bash
~/.repo-lecture/lecture --course <name> document programme                      # prints { "version", "value" }
~/.repo-lecture/lecture --course <name> document programme /app/courses/<name>/new.json --version <version>
~/.repo-lecture/lecture --course <name> document progress                       # what the viewer watched and answered
```

Put your new programme in a file in the course folder (here `new.json`; delete it afterwards). If the viewer changed
the programme meanwhile, the write is refused: read again, make your change again. When there is no programme yet,
the version is the empty string `""`.

`progress` tells how the course goes: `watched`; `replies`, the exercises answered right or wrong; `ratings`, how clear
the viewer found a lesson. One that was `partly` clear or `unclear` is worth another way of saying it: propose it.

## Propose

From the map and the profile:

```json
{
    "budget": 180,
    "modules": [{
        "id": "orders", "title": "Orders", "about": "How an order is made, from the request to the charge.", "depth": "deep",
        "lessons": [{ "id": "02-01-the-order-model", "title": "The order model", "teaches": ["the order model"], "needs": ["HTTP"], "minutes": 6 }]
    }]
}
```

- **budget**: the minutes the profile names; without any, a guess of yours that suits the target, 60 to 120. The lessons of all modules that are not skipped should fit in it. If the
  target is too large, or a later request takes the course over it, leave out what serves the viewer least and say
  so in the `about` of the module it would belong to; thin lessons are worse than fewer.
- **modules** follow the map, in the order a person should learn them: what the rest stands on comes first. Their
  ids are yours to choose; a module of the map may become two here, or two one.
- **depth**: `skip` (the viewer knows it, or it does not serve what they want), `overview` (one lesson), `normal`,
  `deep` (the part they came for). The viewer leaves a module out or takes it back on the page, which keeps the
  depth it had in `was`: leave that field as it is.
- **lessons**: 3 to 7 minutes each, and mean it: the page shows the minutes, and a written lesson is held to them. One lesson, one thing a person can then do or explain.
- **id**: two digits of the module, two of the lesson, a few words: `02-01-the-order-model`. It is a name, not a
  place: the order of the lessons is their order in the list, so a lesson added later takes the next free number
  wherever it stands. An id never changes once a lesson file exists.
- **teaches** and **needs** are the ledger that lets lessons be written in any order. A concept is a short noun
  phrase, written the same way everywhere. Every `needs` is something the profile says the viewer knows, or in some
  lesson's `teaches`. Leave out what a developer knows in any language (a loop, a test);
  what belongs to one (async in JavaScript) is a concept.
- **outline** (optional): your plan of a lesson that needs one before it is written: `points`, `shows` (files and
  lines, checked against the target), `scenes` (kinds). The viewer sees the points on the screen of the lesson before it is made.

Weigh the profile: what the viewer knows gets no lesson, and their own tools are the best comparisons. What they are
learning gets room.

An empty profile means that the viewer passed the questions by: plan for a developer who knows the main language of the
target and is new to this code.

Run `~/.repo-lecture/lecture --course <name> check`; when `course` has no error, close the request. The page opens the plan to the viewer, who leaves out
modules, asks for lessons and writes what to change. Do not start a lesson nobody asked for.

## Revise (`revise-programme`)

Without a programme it means: propose. Else it carries the viewer's `comment`, which says what it is about. Change the
programme to what they asked; keep the ids of lessons that stay; keep `teaches` and `needs` coherent afterwards. If the comment asks
for something the code does not have, say so in the reason and fail the request. A lesson that is already written
is never deleted by a revision: leave its file, and take it out of the programme only if the viewer said to. When they
want a written lesson changed, ask for it, with their words:

```bash
~/.repo-lecture/lecture --course <name> queue add write-lesson --lesson <id> --comment - <<'TEXT'
…
TEXT
```

## The profile changed (`profile-changed`)

Read the new profile and change the programme for the lessons that are not made yet: something now known needs no
lesson; something now being learned needs room. **Do not write a made lesson again for it.** When one now explains far too much
or too little, ask with `queue ask` whether the viewer wants it made again.
