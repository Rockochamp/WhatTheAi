# What the Ai rankings

One ranking system for every game on whatthe.ai. Each game still decides what a result is and how two
results compare, because that is part of the game. Everything around it works the same way in every
edition of every game, and every edition has a board:

- **The player's name.** One name for the whole site, kept on the device (`whattheai.player`). It is
  optional and up to 16 characters; without one a result is listed as Anonymous. A name given in any
  game is the name in all of them. No game has a name mechanic of its own.
- **Saving.** A finished game is kept on the device and sent to its board by itself. No game asks
  first.
- **Records on the device.** The ten best results per board, kept in the browser.
- **The shared boards.** Each edition keeps the Firestore collection it always had, with the same
  fields in every row, so no score was lost and none had to be moved.
- **The words.** "You are number 4 in the rankings." reads the same after a round of Crazy Clicker as
  after a reign in Hammurabi, in English and in German.
- **The panel.** One rankings panel, in the site's look, with the game's colour in its header.

| File | What it holds |
| --- | --- |
| `rankings.js` | Names, device records, reading and writing boards, the words. |
| `panel.js` | The panel, a custom element. Opened by `rankings.open()`. |
| `boards.js` | Every board on the site: collection, row stamp, play counter, colour. |

## Using it in an edition

Give each edition one file that talks to this folder (its `records.js`, `board.js` or `rank.js`), and
let the rest of the game import from there.

```js
import { createRankings, player, bindNameField, runId } from "../../../js/rankings/rankings.js?v=1";
import { BOARDS } from "../../../js/rankings/boards.js?v=1";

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
rankingsButton.onclick = () => rankings.open();          // or { scope: "device" }
```

`finish` keeps the result on the device and, on the live site, sends it. `onStatus` receives the line
for the result screen and a state: `sending`, `saved`, `failed` (kept, and sent again on a later
visit), `refused` or `preview` (not on whatthe.ai). The returned `post()` sends the result once more,
for a "try again" button.

A game without a name field does not get one built for it. It gives one of its own buttons to the
rankings instead:

```js
rankings.nameButton(button);   // reads "Playing as Mira"; pressing it opens the site's name sheet
```

The sheet is the panel, opened only for the name. A game made for small children can pass
`names: [...]` in its rules: those names are offered on the sheet, and one tap takes one, so nobody
has to type. Leo's games do this with the names they used to offer as the only choice. Whether typed
or tapped, it is the same site-wide name.

Pages that are one classic script load the module with `import()` and keep playing if it fails; see
`games/cosmic_dodge/cosmic_dodge_chatgpt_o3_mini_high.html` or `games/kenai/grokbot/rank.js`.

### What a game can say about its results (`rules`)

| Field | Meaning |
| --- | --- |
| `valid(record)` | Could the game have produced this? Used for device records and for rows read from a board. |
| `compare(a, b)` | Best first. Default: the higher score. Between equals the earlier result stands first. |
| `row(record, lang)` | `{ score?, detail? }` as text for a row. |
| `wire(record)` | The fields a row stores, when a record holds more than that. |
| `read(fields, part)` | A stored row as a record; return `null` to leave it out. |
| `rowId(record)` | The row's id, when it is not the record's. |
| `partOf(record)`, `parts` | For editions with a board per course, class or world: which one, and the menus to choose with. |
| `daily(record)` | Does it belong on the daily board? |
| `reduce(records)` | Folds rows before ranking (one journey, many rows). |
| `ceiling` | The most the board's ordering field can really be. Rows above it are neither listed nor counted. |
| `about` | How a score is made, in a sentence or two. Shown under the lists. |
| `adopt(read)` | Device records an edition kept in a shape of its own, as records. |
| `names` | Names the game offers on the name sheet, to take with a tap. |
| `lang` | `"en"`, `"de"`, or a function returning one. |

### Adding a board (`boards.js`)

Add an entry keyed `game/edition`. The comment at the top of the file explains every field. Two rules
matter more than the rest:

1. **A row is never written in a shape its collection has not seen.** The database's rules were
   written for the rows each edition used to send. `stamp`, `timestamp`, `stats`, `nameField` and
   `nameMax` exist so a board can say exactly what its rows look like.
2. **A collection is never renamed.** The name is where the scores are.

## How a board is read and written

Over Firestore's REST interface, so no page downloads the Firebase SDK:

- `runQuery`, ordered by one field, for the lists. One read of forty rows serves a game's own short
  list, the place a new result is given and the panel's first page.
- `commit` for a result: the row is created (never overwritten, so sending twice is harmless) and the
  edition's play counter in `globalStats` goes up in the same write.
  Should a board refuse that, it is offered the forms it took before the rankings were one system:
  the name cut to the ten characters the oldest boards allowed, and then the row without the counter.
- `runAggregationQuery` for a place further down than the first page.

Only `whatthe.ai` and `www.whatthe.ai` talk to the boards. Anywhere else (a preview, a local copy, a
test) results stay on the device and the panel says so.

## Rules for changing these files

- Every import of these modules carries a version (`rankings.js?v=1`). When a file here changes after
  it has been live, raise the number in **every** importer, and in everything that imports those, so
  a browser can never run a new file next to a cached old one.
- The panel keeps key presses, clicks and touches to itself, so a game never reacts to what happens
  in it. Key releases pass through, so a key held when the panel opened is let go in the game.
- Names in a list are always set as text, never as markup.

## Tests

`node --test tests/rankings.test.mjs` covers this folder, and each edition's test file covers its
rules. `tests/helpers/firestore.mjs` is a stand-in database kept in memory; nothing in the tests
reaches the real one. `tests/rankings_wiring.test.mjs` checks that every edition is connected the
same way: that every edition of every game in `seo/catalog.json` has a board, that none shares one,
that none holds a result back until a button is used, and that none has a name list of its own.

## Not part of this

- `js/fable/kit.js` still contains the board code the Claude editions used before (`createBoard`).
  Nothing imports it any more. It was left in place because that file is imported under one address by
  some twenty-five scripts; remove it the next time the kit gets a new version.
