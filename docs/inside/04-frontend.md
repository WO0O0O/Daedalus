# 4. The page

Everything you see is in `app/static/`. It is plain JavaScript that the browser runs as it is. There is no build step: change a file, reload the page, and the change is there.

## The files

| File | Job |
|---|---|
| `index.html` | The empty frame: sidebar, message box, and places for the other views |
| `app.css` | Every colour, size and layout, for light and dark |
| `app.js` | The main file: chats, cards, menus, updates |
| `welcome.js` | The first visit: opening scene and setup |
| `guide.js` | The six pages of "How it works" |
| `files.js` | The page "Your files" |
| `markdown.js` | Turns a reply into headings, lists and tables, safely |
| `voice.js` | Speech to text |
| `icons.js` | The small line icons |
| `icon.svg` | The icon in the browser tab |
| `pixel.js`, `scene.js` | Drawing tools for pixel art, and the opening scene |
| `world.js`, `figures.js`, `gods.js`, `powers.js` | Your team ([page 9](09-gods-and-art.md)) |

## The views

One page, and a few views that take turns:

| View | Element | Opened by |
|---|---|---|
| Chat | `#chat` | New chat, or a chat in the sidebar |
| Your team | `#world` | `visit()` |
| Your files | `#papers` | `browse()` |
| Setup and guide | `#welcome` | `greet()`, `tour()` |
| A message in place of the chat, such as "Sign in" | `.gate` | `gate()` |

One word on the whole page (a "class") says what is shown: `away` hides the chat, `new` hides the sidebar and the top bar, and `shut` folds the sidebar away.

## The main idea: the page only repeats what the server says

The page keeps no truth of its own. The server sends **events**, numbered 1, 2, 3 and so on. For each kind there is one small function in the object `on` in `app.js`:

| Event | What the page does |
|---|---|
| `user` | Adds your message, shows "Thinking" |
| `delta` | Adds a piece of the reply |
| `text` | Puts the finished paragraph in place of its pieces |
| `step` | Adds a line to the folded list of steps |
| `approve` | Shows an approval card |
| `question` | Shows a card with choices |
| `answered` | Turns the card into one line |
| `notice` | Shows a short remark |
| `done`, `error` | Ends the reply |

Two more come through the same connection: `list` (all chats and their state, for the sidebar and the team) and `chat` (the ID of a new, empty chat).

**Why this is good:** a reload, a second tab and an old chat all work the same way. The server sends the events again, and the same functions build the same page.

## What `app.js` remembers

| Name | Holds |
|---|---|
| `chat` | The ID of the chat on the screen |
| `chats` | The list for the sidebar |
| `last` | The number of the last event, so that a lost connection carries on in the right place |
| `busy`, `ready` | Is a reply coming? Can you send? |
| `asks` | Cards that wait for an answer |
| `typed`, `trays` | What you typed and added in each chat, but did not send |
| `going` | A counter that goes up at every change of view |

`going` solves a common problem. You press "Your team", and before it has loaded you press "New chat". When the slow answer arrives, its number is old, so it is ignored. Without this, the wrong view would open.

What the browser keeps: the key and the current chat for this tab, and your choice of light or dark. Nothing else.

## Two small helpers do most of the work

```js
el("div", "card", child1, child2)     // make an element with a class and things inside
button("b k", "Allow once", action)   // make a button
```

There is no `innerHTML` anywhere, and a test makes sure of that. Text is always added as text. So if an AI or a document writes `<script>`, you see those letters, and nothing runs.

## Replies: `markdown.js`

AI replies use Markdown: `**bold**`, lists, tables. This file reads it line by line and makes page elements.

- **Pictures are not loaded.** The address of a remote picture could carry your words to a stranger.
- **Links always show where they go.** A link that says "bank" but goes elsewhere shows the real site next to it.
- Only `http` and `https` links become links.

## The look

- `app.css` starts with a list of colours by job, such as `--bg`, `--text` and `--soft`. Dark mode is the same list with other values. Everything else uses the names.
- The main screens are quiet and neutral on purpose. The colour and the fun are in the opening scene and in Your team.
- Below 760 pixels wide, the sidebar slides over the page and two columns become one.
- Questions such as "Delete this chat?" use `sure()`, a strip in the page. Browser pop-ups are not used, and a test makes sure of that too.

## For people who do not use a mouse or cannot see the screen

- Every control is a real button or field, so the Tab key reaches it.
- A hidden line, `#live`, is read aloud by screen readers: "Needs you: Create shopping-list.md?", "Reply finished".
- The pictures are hidden from screen readers, and the same facts stand in the list next to them.
- When the page is drawn again, the focus goes back to where it was.
- With "less motion" set on the computer, every scene is a still picture.

## Speaking: `voice.js`

The microphone button only appears if the browser says that it can turn speech into text **on this computer**. Many browsers send the sound to a server. In those, the page gives a tip about the computer's own dictation instead, and says that this may send the sound to Apple or Microsoft.
