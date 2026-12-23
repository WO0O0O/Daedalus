---
name: file-curation
description: Tidy a messy folder by sorting, renaming and finding duplicates, without deleting anything. Use when the user wants to organise downloads, a desktop, photos or a project folder.
pack: everyday
library: true
credit: NOTICE.md
---

# File curation

Brings order to a folder, with every move approved first and easy to undo.

## Before you start

You need a tool that can list and move files. If you have none, ask the user for a file list and give them the plan to carry out.

## Steps

1. Confirm the exact folder. Do not go above it.
2. List what is there: names, types, sizes, dates. Count the files.
3. Open a few unclear files to see what they are. A name is only a hint.
4. Find duplicates by comparing content (a checksum), not names.
5. Propose a simple folder structure and one naming rule. Prefer five folders or fewer.
6. Show the full list of moves and renames. Wait for a yes.
7. Save the list first as `moves-<date>.csv` with the old and new path of each file.
8. Move in small batches. If the new name is taken, add `(2)`. Never overwrite.
9. Put suspected duplicates and junk in a folder called `_to-review`. The user decides what to delete.
10. Count the files again. The total must match step 2, plus the move list.

## Rules

- Never delete a file or empty the bin.
- Leave alone: system folders, app folders, hidden files, code projects, and synced folders unless the user agrees.
- If a move fails, stop and report. Do not force it.

## Done when

- The file count matches before and after
- The move list exists, so every move can be reversed
- `_to-review` has a reason for each item

Evidence: untested
