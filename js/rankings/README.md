# What the Ai rankings

One ranking system for every game on whatthe.ai. Each game still decides what a result is and how two
results compare, because that is part of the game. Everything around it works the same way in every
edition of every game, and every edition has a board:

- **The player's name.** One name for the whole site, kept on the device (`whattheai.player`). It is
  optional and up to 16 characters; without one a result is listed as Anonymous. A name given in any
  game is the name in all of them. No game has a name mechanic of its own.
- **Saving.** A finished game is kept on the device and sent to its board by itself. No game asks
  first.
- **Records on the device.** The ten best results per board, kept in the browser. Games quote them
  ("your best"); the panel lists them only on a copy of the page, where there are no shared boards.
- **The shared boards.** One board per edition, kept by the site's own service (`/api`). A board
  only grows: a result is added once and never changed.
- **This week.** Every board also reads as what arrived since Monday (UTC), and the best result of
  each finished week stays on as that week's champion. No game does anything for this.
- **The words.** "You are number 4 in the rankings." reads the same after a round of Crazy Clicker as
  after a reign in Hammurabi, in English and in German.
- **The panel.** One rankings panel, in the site's look, with the game's colour in its header. It
  has the same two lists in every game: This week and Everyone.
- **The list on the start screen.** Every game shows the best of its board where a visitor sees it
  before the first game, in the same look as the panel. Pressing the list opens the panel.

| File | What it holds |
| --- | --- |
| `rankings.js` | Names, device records, reading and writing boards, the words. |
| `panel.js` | The panel, a custom element. Opened by `rankings.open()`. |
| `shortlist.js` | The list on a start screen, a custom element. Filled by `rankings.shortlist()`. |
| `boards.js` | Every board on the site. The pages and the service both read it. |
| `names.js` | What a player's name is. The pages and the service both use it. |
| `result.js` | A result in words ("1,240", "level 14"), for the pages that quote one outside a game: the homepage, last week's champions, a dare. |

## Using it in an edition

Give each edition one file that talks to this folder (its `records.js`, `board.js` or `rank.js`), and
let the rest of the game import from there.

```js
import { createRankings, player, bindNameField, runId } from "../../../js/rankings/rankings.js?v=4";
import { BOARDS } from "../../../js/rankings/boards.js?v=2";

export const rankings = createRankings(BOARDS["my_game/my_edition"], {
  valid: (r) => typeof r.playerName === "string" && Number.isSafeInteger(r.score) && r.score >= 0,
  row: (r) => ({ detail: `Level ${r.level}` }),   // what a row says beside the score
  ceiling: 1_000_000,                             // the most the game can really score
});
```

```js
// The name field of the start screen is the site's name field.
const name = bindNameField(input, { error: errorLine });
startButton.onclick = () => { if (name.commit()) start(); };

// Once, when a game ends.
rankings.finish({ id: runId(), playerName: player.recordName, score, level }, {
  onStatus: (message) => (statusLine.textContent = message),
});

// Any "Rankings" button.
rankingsButton.onclick = () => rankings.open();          // or { scope: "week" } to open on this week's list
```

`finish` keeps the result on the device and, on the live site, sends it. `onStatus` receives the line
for the result screen and a state: `sending`, `saved`, `failed` (kept, and sent again on a later
visit, also when the service is busy or has used up its daily allowance), `refused` or `preview`
(not on whatthe.ai). The returned `post()` sends the result once more, for a "try again" button.

A game without a name field does not get one built for it. It gives one of its own buttons to the
rankings instead:

```js
rankings.nameButton(button);   // reads "Playing as Mira"; pressing it opens the site's name sheet
```

The sheet is the panel, opened only for the name. A game made for small children can pass
`names: [...]` in its rules: those names are offered on the sheet, and one tap takes one, so nobody
has to type. Leo's games do this with the names they used to offer as the only choice. Whether typed
or tapped, it is the same site-wide name.

### The best of the board on the start screen

A game's start screen shows the best results of its board, so nobody has to find a button first. The
list is the site's, like the panel. The edition gives it a place:

```html
<whattheai-shortlist class="shortlist" id="shortlist" tone="dark"></whattheai-shortlist>
```

```css
.shortlist { width: 300px; --rows: 10; }                     /* where it stands is the game's own layout */
@media (max-width: 700px) { .shortlist { --rows: 3; } }      /* fewer rows where the start button needs the room */
```

```js
rankings.shortlist(document.getElementById("shortlist"));
```

- `--rows` says how many rows there is room for: ten at most by default, three to five on a phone.
  From 500 pixels of width the list sets its rows in two columns, so ten need the height of five.
- `tone="dark"` or `tone="light"` says which of the site's two looks suits the screen it stands on.
  Without it the list follows the visitor's choice, as the panel does.
- The start button comes first. On a small screen the list stands under it, and a start screen that
  no longer fits scrolls. The list never covers a control, and it never stands over the picture a
  start screen is built around.
- An edition with several boards (a course, a table, a world) says which one the list shows, and
  tells it when that changes:
  `const best = rankings.shortlist(host, { part: () => ({ table: table.id }) });` and, after a pick,
  `best.refresh()`. The list names the board under its header. Call `refresh()` too when the page
  changes language.
- Where one place does not suit every screen, a page may hold the list twice and let its stylesheet
  show one of them (see `games/BananaSurvivors/gpt6_astra`). A list that is not in view asks the
  service for nothing: it reads when it comes into view, and again when a result of this device has
  been taken.
- A page whose rankings load late (`import()`) hides the element until then:
  `.shortlist:not(:defined) { display: none; }`.
- On a copy of the page there is no shared board. The list then shows the device's own records and
  says where the rankings are.

Four of the oldest editions have listed a top of their own on the start screen since before this
list existed. They keep it, in their own look; pressing it opens the same panel.

Pages that are one classic script load the module with `import()` and keep playing if it fails; see
`games/cosmic_dodge/cosmic_dodge_chatgpt_o3_mini_high.html` or `games/kenai/grokbot/rank.js`.

### What a game can say about its results (`rules`)

| Field | Meaning |
| --- | --- |
| `valid(record)` | Could the game have produced this? Used for device records and for rows read from a board. |
| `compare(a, b)` | Best first. Default: the higher score. Between equals the earlier result stands first. |
| `row(record, lang)` | `{ score?, detail? }` as text for a row. |
| `wire(record)` | The fields a row keeps, when a record holds more than that. |
| `read(fields, part)` | A row as a record; return `null` to leave it out. |
| `rowId(record)` | The row's id, when it is not the record's. |
| `partOf(record)`, `parts` | For editions with a board per course, class or world: which one, and the menus to choose with. |
| `daily(record)` | Does it belong on the daily board? |
| `reduce(records)` | Folds rows before ranking (one journey, many rows). |
| `ceiling` | The most the board's ordering number can really be. Rows above it are neither listed nor counted. |
| `about` | How a score is made, in a sentence or two. Shown under the lists. |
| `adopt(read)` | Device records an edition kept in a shape of its own, as records. |
| `names` | Names the game offers on the name sheet, to take with a tap. |
| `lang` | `"en"`, `"de"`, or a function returning one. |

### Adding a board (`boards.js`)

Add an entry keyed `game/edition`. The comment at the top of the file explains every field. That
entry is all a new edition needs: the service reads the same list, so the board exists as soon as
the site is deployed. Nothing has to be created or allowed anywhere else.

A result must fit what the service keeps: a name, one number to sort by between -1e15 and 1e15
(higher is better), and up to about 2000 characters of other details.

## How a board is read and written

By asking the site's service (`/api`, through `/js/common/api.js`). A result travels as its name, the
number its board is sorted by, and the rest as the game wrote it; a row comes back as the record the
game made, with the moment the service took it as `timestamp`.

- One read of forty rows serves the list on the start screen, a game's own short list, the place a
  new result is given, the play count and the panel's first page. "Show the top 100" is a second
  read.
- A result is added once. Sending it again changes nothing, so a result that may not have arrived is
  simply sent again. The answer says where it stands and how many games the board has counted.
- A daily run carries its day, and the service can list a day's runs (`scope=today`). The panel does
  not: a daily run counts for the week and for all time like any other.
- "This week" is one read of the week's list and one of the champions before it. A week is named by
  its Monday (UTC); finished weeks never change, so their champions are kept for two minutes.
- A place is counted up to 1000. Further down the result line says "Your result is in the rankings."

Only `whatthe.ai` and `www.whatthe.ai` talk to the boards. Anywhere else (a preview, a local copy, a
test) results stay on the device and the panel says so.

When the boards moved from the database they used to live in, the results on them were not moved.
Results that are still on a player's device, and stood on an edition's old board, are sent to the
new one the first time that player comes back.

## Rules for changing these files

- Every import of these modules carries a version (`rankings.js?v=2`). When a file here changes after
  it has been live, raise the number in **every** importer, and in everything that imports those, so
  a browser can never run a new file next to a cached old one. `python scripts/bump-versions.py`
  does the whole walk; `tests/rankings_wiring.test.mjs` names the current number of `rankings.js`.
- `finish()` tells the page that a game ended: a `whattheai:finish` event on `window`, with the
  board, the result's id and, for a daily run, its day. The site's sign (`js/sign/sign.js`) listens
  to it to offer the next version and to keep the daily streak. Nothing else may depend on it.
- The panel keeps key presses, clicks and touches to itself, so a game never reacts to what happens
  in it. Key releases pass through, so a key held when the panel opened is let go in the game.
- Names in a list are always set as text, never as markup.

## Tests

`node --test tests/rankings.test.mjs` covers this folder, and each edition's test file covers its
rules. The tests run the service's real code on a database in memory (`tests/helpers/service.mjs`);
nothing in them reaches the real one. `tests/rankings_wiring.test.mjs` checks that every edition is connected the
same way: that every edition of every game in `seo/catalog.json` has a board, that none shares one,
that none holds a result back until a button is used, and that none has a name list of its own.

