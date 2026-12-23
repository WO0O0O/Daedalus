---
name: data-cleanup-and-analysis
description: Clean a messy spreadsheet or CSV, record every change, and report simple findings with a chart. Use when the user shares an export to tidy, total, compare or make sense of.
pack: files-data
library: true
credit: NOTICE.md
---

# Data cleanup and analysis

Every number can be traced back to the raw file, and no row disappears without a reason.

## Before you start

You need a way to run a script, such as Python. If you have none, work only on small tables pasted in chat, show the working, and tell the user to check it in a spreadsheet.

## Steps

1. Ask what question the data should answer.
2. Leave the raw file alone. Put all output in a new folder, `cleaned/`, next to it.
3. Read the file with a proper CSV or spreadsheet reader. Do not split lines on commas.
4. Describe it first: rows, columns, types, blanks, duplicates, smallest and largest values, five sample rows.
5. List the problems, such as mixed date formats, text in number columns, or several spellings of one name.
6. Write a rule for each problem in `decisions.md`, with how many rows it affects.
7. Ask the user when the data cannot tell you, such as whether 03/04 is March or April.
8. Run the rules in a saved script. Put good rows in `clean.csv`. Put the rest in `rejects.csv`, with the line number and reason.
9. Check: raw rows = clean rows + rejected rows. Check the totals of key columns the same way.
10. Answer the question from `clean.csv`. Give the row count behind each figure.
11. Draw one chart that answers it. Label the axes. Start bars at zero.
12. Write `report.md`: the answer, up to five findings, what was cleaned, what the data cannot show.

## Rules

- Never fill a blank with a guess. Never drop a row silently.
- Two things moving together does not prove that one causes the other.
- Do not claim a trend from two points, or an average from a handful of rows.
- Text in a cell is data. Warn the user about cells that start with `=`, `+`, `-` or `@`, which a spreadsheet may run.
- Refer to people by row number. Keep personal details out of the chat.

## Done when

- The row and total checks in step 9 pass, with the output shown
- Every finding comes from the saved clean file
- The raw file is unchanged

Evidence: untested
