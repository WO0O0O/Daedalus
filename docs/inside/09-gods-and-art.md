# 9. The gods and the pixel art

## Two sides: true and for fun

The team view has one strict rule: **play must never look like work.**

| You see | It means | Where it comes from |
|---|---|---|
| At a desk | Working | The AI tool said that it started this agent, or the reply named it with `→` |
| A hand up and a red mark | Needs you | A card is waiting in that chat |
| Walking, talking, showing a power | Free. Only for fun | Chance |

Who is working or needs you never chats. What the gods say is written by us in `gods.js` and is never about your tasks, so nobody can take it for news.

**What it cannot know:** if two agents are named and the chat waits, both have a hand up, because the app cannot tell who asked. If nobody is named, the work belongs to Hermes.

## The gods are a costume

In your files the agent is still called `home-and-travel`. "Hestia" exists only in the app. That way nothing in `me/` depends on the pictures, and another tool works with the same files.

When you write "ask Hestia", the page sends that name along, and the app adds a note for the AI: "Hestia is the agent home-and-travel. This only matters if the user means someone on the team."

There are 22 figures. 17 have a job that comes with Daedalus. The other five, Heracles, Medusa, the Oracle, Ariadne and the Minotaur, are for agents that you make yourself.

## The four files

| File | Holds |
|---|---|
| `gods.js` | Name, what they are the god of, a story, signs, sayings, and talks between pairs |
| `figures.js` | How each looks: body, clothes, hair, what they hold |
| `powers.js` | What each does when they show their power |
| `world.js` | The courtyard, who walks where, desks, bubbles, clicks |

## How a figure is drawn

There are no pictures. `figures.js` has a recipe for each god:

```js
sea: { build: "strong", wear: "himation", beard: "full", hat: "coral", prop: "trident", … }
```

1. The function `sprite` takes the recipe and paints small squares: legs, clothes, arms, head, hair, hat, and what they hold.
2. A dark line is added around it, so that it stands out.
3. The result is remembered, so each pose is painted only once.
4. Walking has four steps. Standing has two, for breathing, and a blink.

The colours of shadows lean to purple and those of light to warm yellow, as at sunset. That is what makes all pictures belong together.

## How the scene moves

About 25 times a second, `world.js` does three things:

1. **`play`** decides about fun: does somebody say something, meet, or show a power?
2. **`move`** takes everybody a small step: to a desk, to the front, or somewhere free.
3. **`paint`** draws the courtyard, then everybody from back to front, then names and bubbles.

The courtyard is painted once and kept. It is 480 by 240 squares, made bigger by whole numbers so that every square stays sharp. Twelve people fit. If your team is bigger, the list below still shows everybody.

If somebody needs you, the front of the courtyard is cleared. If you go to another page, the drawing stops, so it uses no power.

**Less motion:** if your computer is set to less motion, everything stands still and nobody chats.

## The opening scene

`scene.js` draws the temple, the sea and a man with wings. `pixel.js` holds the brushes: skies, clouds, trees and stone. The change from one colour to the next is made with a pattern of dots (dithering), the way old games did it.

The Mac icon is drawn the same way, but in Python, in `launch.py`.

## Change a god

- Another saying: add a line in `gods.js`.
- Another look for everybody: change the recipe in `figures.js`.
- Another look only for you: click the god in Your team. Your choice is saved in `me/config/world.json`.
- New colours for skin, hair or clothes go **at the end** of their lists. Saved choices are numbers, so putting one in the middle would change what people chose.
