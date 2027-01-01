# Facts

`lecture survey` scans a repository before the agent reads it. It uses no language model, does not run the code and takes
seconds. The facts tell the agent where to look. What the code does, it learns by reading it.

| File in `facts/` | Contents |
| --- | --- |
| `tree.json` | Every file with its language and line count. |
| `git.json` | How often each file changed, since when and by how many authors, and which files change together. |
| `landmarks.txt` | Good starting points: documents, manifests, commands, CI, containers, database, tests. |
| `outline.txt` | Definitions in the code: functions, classes and types. Tests are excluded. |

The JSON files have one fact per line, so they are easy to search. Each survey replaces all of them.
Without a Git history there is no `git.json`.

## The outline

[ast-grep](https://ast-grep.github.io) parses the code. For a large project the outline is shortened, first to names, then to
folders. `lecture outline <path>` shows one file or folder in more detail, and `--all` turns shortening off.

Files without any definitions found are listed at the end. To support another language or framework, add rules to the course
as described in `skills/add-rules/SKILL.md`.

## Limitations

The facts do not include:

- calls and imports between files,
- definitions inside functions, and default exports without a name,
- the line count and definitions of files over 1 MB, and definitions in files that are not encoded in UTF-8,
- the contents of `vendor` and `node_modules`, and definitions in generated files,
- landmarks with unusual names, such as a test that is not named like one,
- history beyond the latest 3000 commits, file names from before a rename, and pairs of files beyond the 300 most frequent.
  When the history is cut off, a fact has `among` instead of `first`.

## Which files are read

- In a Git repository: the tracked files. Elsewhere: all files except installed packages and build output.
- Symbolic links are followed only if they lead to another of these files.
- If `.git` exists but cannot be read, nothing is read. Otherwise ignored files could end up in a lesson.
- Secrets files are excluded by name: `.env`, keys, `credentials.json`, `secrets.yml` and others. Examples such as
  `.env.example` are read. The list is in `engine/server/target/secret-files.ts`.
- Lines with a known token format, a password in a URL or a private key are removed from the outline.
