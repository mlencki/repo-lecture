# Lessons made before

What earlier versions of the tool published, kept as it was then. `tests/browser/old-films.spec.ts` opens each film on the
page and holds what it shows against `words.json`; `tests/old-lessons.test.ts` reads each lesson and document. **Never bring
these files up to date.** When one no longer opens, the change needs a step in `engine/shared/stored.ts`.

Each folder holds the lesson, its film without the sound, and the words the film showed. `raft` holds the documents of its
course too; its `progress.json` was written for the test.

| Folder | About | At commit | Licence of the code shown |
| --- | --- | --- | --- |
| `raft` | [etcd-io/raft](https://github.com/etcd-io/raft) | `2acdff9` | Apache-2.0 |
| `zustand` | [pmndrs/zustand](https://github.com/pmndrs/zustand) | `6fd8b39` | MIT |
| `kilo` | [antirez/kilo](https://github.com/antirez/kilo) | `323d93b` | BSD-2-Clause |
| `micrograd` | [karpathy/micrograd](https://github.com/karpathy/micrograd) | `7bc720e` | MIT |
| `mini-redis` | [tokio-rs/mini-redis](https://github.com/tokio-rs/mini-redis) | `3d93b42` | MIT |
| `demo-order`, `demo-every-scene`, `demo-fullest`, `demo-moved-on-1`, `demo-moved-on-2` | `examples/demo` | | that of this repository |

The films of the five projects show some lines of their code, coloured and otherwise unchanged. That code belongs to its
authors, and the licence of each lies beside its film. The code of `raft` is Copyright The etcd Authors, whom its licence file
does not name.

`demo-every-scene` has every kind of scene, `demo-fullest` the fields and the values of them that no other film uses, and
`demo-moved-on-1` and `-2` the kinds whose next picture goes on from the last one, moved on. The demo has no commits: those
of the `history` scenes are made up.

A new kind of scene, or a new format, gets a film of its own here:

1. Put a film and its lesson in a new folder under `courses/`, which the container can write: `courses/new/<name>/film.json` and
   `lesson.json`. A published lesson has both in `courses/<course>/versions/<lesson>/<n>/`; the film of a draft is in
   `courses/<course>/drafts/<lesson>/`. Take no lesson about private code.
2. `docker compose exec -T app node tests/films.ts courses/new --keep` writes `words.json` beside them.
3. Move the folder `<name>` here, and add its line to the table.

The same command shows whether a change harms other courses: `--keep` on a copy of them before it, and without `--keep`
after it.
