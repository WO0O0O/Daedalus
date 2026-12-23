---
name: flashcards
description: Turn notes into question cards, quiz the user one card at a time, and space the reviews so facts stick. Use when the user wants flashcards, a quiz on their notes or help memorising.
pack: career-learning
library: true
credit: NOTICE.md
---

# Flashcards

Works because the cards need real recall and the marking is honest.

## Make a deck

1. Take the user's notes, chapter or list. Ask what it is for and how many minutes a day they have.
2. Write one fact per card. Avoid yes/no questions and questions that give away the answer.
3. Keep answers to one short sentence. Split a list into several cards.
4. Note where in the material each answer came from. Flag anything that looks wrong.
5. Show the cards. Let the user cut or change them.
6. Save the deck as `me/domains/learning/decks/<name>.csv` with these columns: `id,question,answer,source,due,interval_days,reviews,misses`. New cards are due today with an interval of 0.

If you cannot save files, print the deck and ask the user to paste it back next time.

## Run a session

1. Get today's date from a tool, or ask. Pick cards due today or earlier, plus up to ten new ones.
2. Ask one question. Stop and wait. Do not hint or show the answer.
3. Mark the reply against the card: right, partly or wrong. If in doubt, choose the lower mark.
4. Show the card's answer and what was missed, in a line or two.
5. Set the next review:
   - wrong or partly: 1 day
   - right: 0 becomes 1 day, 1 becomes 3 days, and any longer gap is multiplied by 2.5 and rounded
6. Set `due` to today plus the interval. Update `reviews` and `misses`. Save every few cards.
7. At the end, give the score, what is due tomorrow, and cards missed four times or more. Offer to rewrite those.

## Rules

- Answers come from the user's material. Mark any card that uses outside knowledge `added`.
- Never change an answer in a session to match a reply. Flag it and fix it afterwards.
- One question per message.

## Done when

- The deck file was read back, and every card has a due date
- Every card reviewed has a new due date that follows step 5

Evidence: untested
