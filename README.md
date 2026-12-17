whatthe.ai gives you a chance to play almost only singel prompt Ai generated browser games 100% free - no login required!

## How the site is put together

The homepage, the guides, the model comparison and the About page are generated from `seo/catalog.json` by `python scripts/build-guides.py` followed by `python scripts/update-seo.py`. There is no build step on the host; the generated HTML is committed. See [SEO.md](SEO.md) for the details and for what to do in Google Search Console.

Tests: `node --test tests/*.test.mjs` and `python tests/seo_test.py`.

Three more scripts keep what the generator cannot know in order: `python scripts/bump-versions.py` raises the version numbers of changed shared files wherever they are named, `node scripts/share-images.cjs` draws the picture a shared link to an edition or a guide shows, and `node scripts/moving-pictures.cjs` records three seconds of an edition being played for the picture that moves on its tile.

## Rankings

Every edition of every game has a board, and all of them work the same way through one ranking system in `js/rankings`: one player name for the whole site, a finished game saved by itself, the records kept on a device, the shared boards and one rankings panel. Each edition only says what a result is and how two compare. See [js/rankings/README.md](js/rankings/README.md).

### What gets played

Every board counts its finished games. The homepage, the guides and the model comparison show those counts: how often each version of a game was played and which most, what a game adds up to, and what the editions of each model family add up to. `js/played.js` reads them from the service in one request and writes them where the page generator left room. For that, each edition in `seo/catalog.json` names its `board`, the same key it has in `js/rankings/boards.js` (a test compares the two). With fewer than ten finished games nothing is called "most played" yet, and a copy of a page on another address shows no counts at all.

## What a browser remembers

The site has no accounts, so "you" is a browser. It keeps a short note in its own storage (`js/common/device.js`): which editions were opened and played, when the last visit was, and on which days a shared daily run was finished, and what it picked. The note itself never leaves the device; what a page tells the site's service is only that something happened (see "How the site is used" below).

- On the homepage and the guides, `js/mine.js` ticks off what was played, writes the visitor's best result under it, shows how much of the collection that is, marks what was added since the last visit as "New", and fills in the row of daily runs: the time until the next one, the best result of the day and the days in a row the visitor has finished one.
- In every edition, the site's sign (`<whattheai-sign>`, `js/sign/sign.js`) stands where the edition's own link back to the site used to be: the wordmark leads home, and the model's name opens the line-up of every version of that game, with a tick on the ones already played. When a game ends, the next version that was not played yet is dealt as a card at the top of the screen. The page generator writes what the sign needs into each edition's head.
- **A dare** is a result sent to a friend as a link: "Beat my 1,240 in Cosmic Dodge by Claude" (`js/common/dare.js`). The sign offers it after a personal best and beside the visitor's best in the line-up. The link carries the number and the name and nothing else, so nothing is stored for it; whoever opens it is told what to beat, and after a game whether that worked, with a dare to send back. A name in a link is checked against the site's list of words before it is shown. Boards whose result is more than one number have no dares.

## The whole screen

A game is better without a browser's bars around it. How it gets rid of them depends on the device, and `js/common/screen.js` decides which way there is:

- **A computer, Android, an iPad:** the browser can hand a page the whole screen. The site's sign has a third part for it in every edition, a button that gives the game the screen and takes it back. Escape, a swipe or the browser's own cross give it back as well, and the button follows. On a phone the sign of three parts is exactly as wide as the sign of two was (the number of versions is written on the little card), so no edition's header had to make room.
- **An iPhone:** no browser on it can do that for anything but a video. What has no bars there is an app on the Home Screen, and the site is one when it is put there: every page names `/app.webmanifest` and the app's pictures. So on an iPhone the sign's third part opens a sheet with the three steps (Share, "Add to Home Screen", open it from the icon). That is said once: after it the part is gone from the sign, and the line-up keeps the answer. The homepage has the same tip, shown once to an iPhone that has played here (`js/mine.js`), and the answer for everyone under "Good to know".
- **The site as an app** (from a Home Screen, or in a frame that was not allowed the screen): there is nothing to offer, and the sign has its two parts.

The app's pictures are drawn by `node scripts/app-icons.cjs` from the wizard's vector original in `images/app/` (Twemoji, CC BY 4.0). An app on an iPhone's Home Screen keeps a storage of its own, so the name and the results in the browser stay in the browser; the About page says so. No page pushes the offer to install: a browser that would show a bar for it is asked not to (`beforeinstallprompt`), and the offer stays in its menu.

## Sound that comes back

An iPhone takes a page's sound away when the page is left for another app, the lock screen or a call, and does not reliably give it back: Web Audio there has a state of its own, "interrupted", that an edition asking "is it suspended?" never resumes; a context can say it is running while its clock stands still; and a resume asked for at the moment of coming back may never be answered. Which of these happens differs from one version of iOS to the next. So every edition has `js/common/sound.js` in its head, an ordinary script that is there before the edition's own and looks after every AudioContext the page makes, whoever wrote the page:

- **What the page wants is kept.** A context the page suspends while it is in front is a sound switch and is left alone. One that was running, or that the page suspended only because it was being left, should run again.
- **Coming back** resumes it, whatever its state is called, and asks a few more times.
- **The next tap** starts what still does not run: suspended as the finger goes down, resumed as it is lifted, because some versions of iOS do not resume what was not suspended first, and only a finger being lifted counts as the visitor's wish there. On an iPhone or iPad a context that says it is running after coming back, without a finger having started it, is stopped and started the same way, once.
- **Once a second** while the page is in front: what should run and does not is asked again, and a context whose clock stands still is suspended and resumed.

`?soundcheck` at the end of an edition's address shows what the script sees: the state of each context, whether its clock moves, and the last things done about it. The editions built on the shared kit (`js/fable/kit.js`) also resume a context whatever its state is called. Tests: `node --test tests/sound_keeper.test.mjs`, with a page and a context that do what an iPhone does.

## What the pages show of a game

- **Pictures that move.** A tile, a card of the pile and a picture in a guide's list of versions show three seconds of that edition being played (`js/moving.js`, recordings in `images/clips/`): while pointed at or reached with the keyboard, on the card in front of the pile when the page opens, and on a touch screen on the picture nearest the middle once scrolling stops. Never more than one at a time, and not at all for a visitor who asked for less movement or less data.
- **The builds in order.** Every guide lists its versions from the first build to the latest with the time between them, from the day each joined the collection (`added` in the catalogue). Where the catalogue has the `prompt` a title or a version was built from, it is shown there.
- **Side by side.** `/side-by-side.html` opens two versions of one title next to each other, each as it is, in a frame (`js/side.js`). Guides link to it on a screen wide enough for two.

## What visitors share

The rankings, the board of Yes! I Said It., what visitors pick and a few numbers about how the site is used are the only things shared between visitors. All of it is kept by the site's own small service in [`api/`](api/README.md): a Cloudflare Worker and a D1 database on Cloudflare's free plan. It stores a name and a result, a statement and its votes, or a bare number, and nothing about who sent them. Pages reach it through `js/common/api.js`. Before a statement is kept, Cloudflare Turnstile confirms that a person is writing: out of sight, or in a small sheet when it has to ask (`js/said/human.js`, and `api/src/person.js` on the service's side).

`js/crowd.js` shows what all visitors did and picked, on the site's own pages:

- **Last week's champions** on the homepage: the best result on each board between Monday and Sunday (UTC), each line a link to the version it was won on. A name is checked against the site's list of words before it is shown.
- **Which one did it best** on every guide to a title with more than one version: a visitor who has played two of them can pick a favourite, one pick per browser, and change it. With five picks or more, the version that leads alone is marked "Players' pick". Inside an edition, the site's sign asks for the pick once, after a game ends, when a second version was played.
- **Ask for it** in the model comparison: every empty cell is a version nobody built yet, and can be asked for. The numbers say what to build next.

### How the site is used

Pages tell the service when a visit begins and whether that page was as narrow as a phone's, when an edition is opened or played, when a second version of the same title follows, and when a dare is sent or followed (`js/common/count.js`). The service adds one to that day's number and keeps nothing else, so the numbers answer what the rankings cannot: whether people who open an edition play it, try another version, or come back. `/numbers.html` shows the last four weeks. It is not linked from anywhere and not indexed, but anyone who knows the address can read it: these are counts, and nothing in them is about a visitor.
