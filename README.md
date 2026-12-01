whatthe.ai gives you a chance to play almost only singel prompt Ai generated browser games 100% free - no login required!

## How the site is put together

The homepage, the guides, the model comparison and the About page are generated from `seo/catalog.json` by `python scripts/build-guides.py` followed by `python scripts/update-seo.py`. There is no build step on the host; the generated HTML is committed. See [SEO.md](SEO.md) for the details and for what to do in Google Search Console.

Tests: `node --test tests/*.test.mjs` and `python tests/seo_test.py`.

Two more scripts keep what the generator cannot know in order: `python scripts/bump-versions.py` raises the version numbers of changed shared files wherever they are named, and `node scripts/share-images.cjs` draws the picture a shared link to an edition or a guide shows.

## Rankings

Every edition of every game has a board, and all of them work the same way through one ranking system in `js/rankings`: one player name for the whole site, a finished game saved by itself, the records kept on a device, the shared boards and one rankings panel. Each edition only says what a result is and how two compare. See [js/rankings/README.md](js/rankings/README.md).

### What gets played

Every board counts its finished games. The homepage, the guides and the model comparison show those counts: how often each version of a game was played and which most, what a game adds up to, and what the editions of each model family add up to. `js/played.js` reads them from the service in one request and writes them where the page generator left room. For that, each edition in `seo/catalog.json` names its `board`, the same key it has in `js/rankings/boards.js` (a test compares the two). With fewer than ten finished games nothing is called "most played" yet, and a copy of a page on another address shows no counts at all.

## What a browser remembers

The site has no accounts, so "you" is a browser. It keeps a short note in its own storage (`js/common/device.js`): which editions were opened and played, when the last visit was, and on which days a shared daily run was finished. Nothing in it leaves the device.

- On the homepage and the guides, `js/mine.js` ticks off what was played, writes the visitor's best result under it, shows how much of the collection that is, marks what was added since the last visit as "New", and fills in the row of daily runs: the time until the next one, the best result of the day and the days in a row the visitor has finished one.
- In every edition, the site's sign (`<whattheai-sign>`, `js/sign/sign.js`) stands where the edition's own link back to the site used to be: the wordmark leads home, and the model's name opens the line-up of every version of that game, with a tick on the ones already played. When a game ends, the next version that was not played yet is dealt as a card at the top of the screen. The page generator writes what the sign needs into each edition's head.

## What visitors share

The rankings and the board of Yes! I Said It. are the only things shared between visitors. Both are kept by the site's own small service in [`api/`](api/README.md): a Cloudflare Worker and a D1 database on Cloudflare's free plan. It stores a name and a result, or a statement and its votes, and nothing about who sent them. Pages reach it through `js/common/api.js`. Before a statement is kept, Cloudflare Turnstile confirms that a person is writing: out of sight, or in a small sheet when it has to ask (`js/said/human.js`, and `api/src/person.js` on the service's side).
