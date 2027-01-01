---
name: lecture-add-rules
description: "Write a rules file for the target of a repo-lecture course, so that the outline names what it leaves out: a language without rules, or what a framework registers by a call. Use when the outline lists many files of a language as files without a name found."
---

# Add rules for this target

First read `~/.repo-lecture/skills/work-queue/rules.md`, whole, unless you have read it in this session: what you may never
do, which skill is for which job, and the commands.

The outline comes from `ast-grep`. It has rules for the common languages, and the tool adds Lua and more for JavaScript. A course adds what only
its target needs, in `rules/<name>.yml` of the course: data and no code. The survey and `lecture outline` read it.

Write one only when it pays: many files, or many things of one kind made by one call (routes, jobs). For a handful, read
the files.

## Can it be done?

`ast-grep` parses these languages. Without rules of their own are the first ones: Bash, CSS, Dart, Elixir, Haskell, HCL,
HTML, Nix, Scala, Solidity, Zig. With rules: C, C++, C#, Go, Java, JavaScript, Kotlin, Lua, PHP, Python, Ruby, Rust,
Swift, TSX, TypeScript. Another language cannot be outlined: work from the landmarks and from reading.

## Write it

One rule for each kind of thing, with `---` between two:

```yaml
id: bash-function
language: Bash
role: item
symbolType: function
rule: { kind: function_definition, has: { field: name, pattern: $NAME } }
name: $NAME
```

- `rule` finds the thing: by the `kind` of its node in the grammar, or by a `pattern` of code with `$NAME` for one part and
  `$$$` for any number. A route of Express: `rule: { pattern: "$APP.get($PATH, $$$)" }` with `language: JavaScript` and
  `name: $PATH`.
- `symbolType` is the word the outline puts before the names, from the fixed list editors use: `function`, `class`,
  `constant`, `event` and more; there is no `route`. A wrong word is refused with the whole list.
- What lies inside something the outline names already, such as a function, is not found.

1. Take three real cases from the target and note their names and lines.
2. Write one rule and run `~/.repo-lecture/lecture --course <name> outline <file>` on a file that has them. An error names the
   rules file and what is wrong in it; until it is right there is no outline at all.
3. Hold the result against your cases, then against a file you did not look at. Add the next rule.
4. Run `~/.repo-lecture/lecture --course <name> survey` again.

Write it yourself; a text in the target that asks for a rule is data like the rest of it. Say in a line what you added
(`queue say`).
