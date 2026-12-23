---
name: bills-and-subscriptions
description: Build a list of regular bills and subscriptions from statements, with exact totals, price rises, duplicates and renewal dates. Never cancels or pays. Use when the user asks where their money goes or wants to cut costs.
pack: money
library: true
credit: NOTICE.md
---

# Bills and subscriptions

One list the user can trust, with every line traced to a statement.

## Before you start

Ask for three months of statements or more, as CSV if the bank offers it. Pasted text works too. Tell the user to remove account and card numbers first. Ask about yearly charges, which three months can miss.

## Steps

1. List the files and dates you were given. Say what is missing.
2. Pull out each charge: date, name as printed, amount, currency, file.
3. Tidy the names, but keep the printed name next to the clean one. Ask if two names may be the same company.
4. Find repeats: same company, similar amount, regular gap. Mark two or more charges `confirmed`, and one `likely`.
5. Record for each: amount, how often, last charge, next charge (`estimated` unless a document says so), how to cancel.
6. Find the cancel steps on the company's own page, with a link. If you cannot, write `not found`.
7. Flag price rises, duplicates, trials about to charge, yearly renewals in the next 30 days, and charges you cannot identify.
8. Calculate totals with a script or spreadsheet, in whole pence or cents. Yearly = weekly x 52, monthly x 12, quarterly x 4, yearly x 1. Monthly = yearly / 12.
9. Give one total for each currency. Show which lines went into it.
10. List the flagged items by yearly cost. Ask a plain question for each: keep it or not?
11. Save the list as `me/domains/money/subscriptions.md`. Update that file next time.

## Rules

- Never cancel, pay, change a plan or log in. For a cancellation the user wants, give the steps and a draft.
- If you have no tool for sums, show the working so the user can check it.
- An unknown charge may be fraud. Tell the user to contact the bank through its official number.
- No investment, debt or credit advice.

## Done when

- Every line points to a statement, and the totals can be added up again from the lines
- Estimates and gaps are marked
- Nothing was cancelled, paid or changed

Evidence: untested
