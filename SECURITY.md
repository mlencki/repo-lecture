# Security

## How your code is protected

- Your project is mounted read-only. The tool never runs its code, or programs configured in its Git settings.
- The tool refuses to read files outside the project, files ignored by Git, and secrets files.
- It detects secrets by file name and by well-known formats. **It cannot detect every secret.** A plain password in ordinary
  code is not recognised, so review a lesson before you share it.

## What leaves your computer

- **Your agent** sends everything it reads, including your code, to its model provider. If your code must not be sent there,
  do not use the tool with that agent.
- **The tool** sends nothing about you or your code. It downloads its image, its packages and the speech model. On each start
  it asks GitHub whether a newer version exists, and installs it only when you press Update.
- **A website** built with `lecture site` stays in a local folder until you publish it. After that, anyone who can open it can
  read the code it contains.

## Known risks

- **The agent runs on your computer with your permissions**, not in the container. The files in `skills/` tell it what not to
  do, but cannot enforce it. Use the permission settings of your agent for that.
- **The page has no password.** It listens only on `127.0.0.1` and rejects requests from other websites, but any program on
  your computer can open it.
- **A repository can contain text that tries to manipulate your agent** (prompt injection). The rules tell the agent to ignore
  such text, but this is not a guarantee.

## Working with a repository you do not trust

1. Start the agent in an **empty folder**, not in the repository, so that it does not load the agent settings stored there.
   Pass the path instead: `~/.repo-lecture/start /path/to/the/repository`.
2. Make the agent ask for approval before it runs commands. A virtual machine without your keys is even safer.

## Reporting a vulnerability

Please do not open a public issue. On GitHub, choose **Security**, then **Report a vulnerability**. Describe the problem, how
to reproduce it, and your version (`~/.repo-lecture/lecture doctor`). Do not include real secrets or private code.

Only the latest release gets fixes.
