---
title: simple_shell
slug: simple-shell
summary: A minimal Unix shell in C that runs commands from the PATH in interactive and piped modes, with its own tokenizer, built-ins and error handling.
coverImage: "[[cover.png]]"
gallery: []
itchUrl:
steamUrl:
otherUrls:
  - https://github.com/maxlov/simple_shell
tags:
  - C
  - Linux
videoId:
videoUrl:
date: 2020-11-24
featured: false
order:
audience: [software]
softwareFeatured: false
softwareOrder: 4
softwareSummary:
---
A small Unix command interpreter written in C with Matthew Salem at Holberton School. It reads a line, finds the program, runs it in a child process and waits for it to finish, without using the standard shell or `system()`.

**Role:** Co-developer (pair project) · **Language:** C · **Platform:** Linux

## What it does
- Runs in interactive mode with a prompt, or non-interactively when commands are piped in (`echo "ls -l" | ./hsh`).
- Splits each line into arguments and looks the command up in every directory on `PATH`.
- Starts programs with `fork` and `execve`, and waits for the child before reading the next line.
- Has built-in `env`, `clear` and `exit`, and is structured so new built-ins are easy to add.
- Ignores Ctrl+C at the prompt instead of quitting, and prints shell-style errors for unknown commands.

## What I took away
Reimplementing this by hand was a great challenge I learned a lot from. There's a lot that normal shell does that is does in the background, and understanding how to write something that breaks apart a string written or piped into the shell reworked how I think about it. It was also my first real experience splitting a C codebase across two people.
