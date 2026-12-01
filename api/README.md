# The service behind whatthe.ai

A few things on the site are shared between visitors: the rankings of every game, the board of
Yes! I Said It., what visitors pick (the version of a game that did it best, a version nobody built
yet), and a handful of numbers about how the site is used. This folder is where all of it is kept.
It is one small Cloudflare Worker (`src/`) in front of one D1 database, and it runs on Cloudflare's
free plan.

The site itself stays what it is: static files. A page reaches the service through
`/js/common/api.js`, which knows its address. Only these files ask it for anything (a test keeps
the list): `/js/rankings/rankings.js`, `/js/said/board.js`, `/js/played.js`, `/js/mine.js`,
`/js/crowd.js`, `/js/numbers.js` and `/js/common/count.js`.

## What it keeps, and what it does not

- A result: a name, the number its board is sorted by, and whatever else the game wrote next to it.
- A statement or a reply, and how many people agreed and disagreed with it.
- A number per choice of a poll: how often a version was picked as the one that did it best, and
  how often a version that does not exist yet was asked for.
- A number per day for a few things that happen on the site: a visit that began (a browser's first,
  or one of a browser that was here before), whether the page it began on was as narrow as a
  phone's, an edition opened, an edition played, a second version
  of the same title opened in one visit, a dare sent ("Beat my 1,240") and an edition opened
  through one. There is no visitor in these rows, no moment and no order,
  so they cannot be put together into what one person did.

Nothing about who sent it. There are no accounts and no cookies, and no address is written to the
database or to the logs. A visitor's address is only used, in passing, to limit how much one visitor
can send in a minute.

## Addresses

Answers are JSON. A request that is turned down gets `{ "error": { "code", "message" } }`.

| | |
| --- | --- |
| `GET /v1/health` | `{ ok, boards, personCheck }` |
| `GET /v1/rankings/:game/:edition` | A board, best first: `{ rows, plays }`. `part`, `scope=week` or `scope=today`, `limit`, `max`. |
| `GET /v1/rankings/:game/:edition/champions` | The best of each finished week, newest first: `{ week, weeks }`. `part`, `weeks`, `max`. |
| `GET /v1/rankings/:game/:edition/place?score=` | `{ asGood }`: how many results are at least as good. |
| `POST /v1/rankings/:game/:edition` | Adds a result: `{ id, name, score, part?, day?, max?, data? }`. |
| `GET /v1/plays` | How often every board was played, in one answer: `{ boards, total, since, uncounted }`. |
| `GET /v1/champions` | Last week's best on every board, in one answer: `{ week, boards: { id: { name, score, at } } }`. |
| `GET /v1/counts` | How the site is used, per day: `{ from, to, rows: [{ day, what, place, n }] }`. `days` (1 to 92, default 28). |
| `POST /v1/counts` | Adds one to today's numbers: `{ counts: [["visit", "new"\|"back"], ["screen", "phone"\|"wide"], ["open"\|"play"\|"second"\|"dare"\|"dared", "<title>/<edition>"]] }`, at most six at once. |
| `GET /v1/votes` | Every poll in one answer: `{ polls: { "best/<title>": { "<title>/<edition>": n }, "next": { "<title>/<family>": n } } }`. |
| `POST /v1/votes/best/:title` | Moves a pick: `{ from, to }`, each one of the title's editions or `null`. Answers the poll as it then stands. |
| `POST /v1/votes/next` | Asks for a version that does not exist yet, or takes that back: `{ from, to }`, each `"<title>/<family>"` or `null`. |
| `GET /v1/said` | The board: `{ posts, next }`. `order=latest\|top\|bottom`, `limit`, `after`. |
| `GET /v1/said/:id` | A statement with what it answers and its replies: `{ post, ancestors, replies }`. |
| `POST /v1/said` | Says something: `{ text, parentId?, token? }`. `token` is the writer's Turnstile token, needed where the check is on. |
| `POST /v1/said/:id/vote` | `{ from, to }`, each `"upvote"`, `"downvote"` or `null`. |

The comments in `src/rankings.js`, `src/said.js`, `src/counts.js` and `src/votes.js` describe each
one fully.

## How it is built

- **Boards come from the site.** `src/app.js` imports `/js/rankings/boards.js`, the same list the
  pages use. An edition added there has a board as soon as the site is deployed.
- **Editions come from the site, too.** `src/counts.js` and `src/votes.js` import
  `/js/common/editions.js`, which the page generator writes from the catalogue. Only what is listed
  there is counted or can be picked, so nobody can open a poll or count a place the site does not
  have. A title with more than one version has a poll (`best/<title>`); every title a model family
  has not built is a choice of the poll `next`.
- **A pick is a show of hands, not an election.** Like a vote on Yes! I Said It., it is not tied to
  anyone: the browser remembers what it picked and says so when it changes its mind, and the service
  moves one from there to here.
- **A board only grows.** A result is added once and never changed. Sending it again does nothing,
  so a page can repeat a request it is not sure arrived. The play count is kept by a trigger, so it
  cannot disagree with the rows.
- **Every list is answered from an index** (there is a test for it), so reading a board costs about
  as many rows as it shows. A place is counted up to 1000; further down a result is simply on the
  board.
- **Votes are counted in one step**, so two people voting at the same moment are both counted.
- **A week is its Monday.** Every result is stamped with the Monday (UTC) of the week it arrived in.
  The list of the running week and the champions of the weeks before are read by that stamp, from an
  index, and nothing is ever reset or moved: on Monday the new week is simply empty.
- **A game is counted once.** Where a game reaches its board in steps (a journey adds a row for every
  place it lights), `run` in `boards.js` says how its rows hang together, and only the first one
  counts as a game played.
- **The tables create themselves, and keep up.** A request that meets a new, empty database creates
  them and is then answered. One that meets a database from an earlier version adds what that lacks
  (`heal` in `src/app.js`, `migrate` in `src/schema.js`, which is the whole schema). Nothing is ever
  set up or changed by hand.
- **Only whatthe.ai may use it from a browser**, and there are limits per visitor and minute
  (`wrangler.jsonc`).
- **A statement needs a person.** Before a statement or a reply is kept, Cloudflare Turnstile confirms
  the token the page sent with it: that it comes from a check a browser passed on whatthe.ai, made for
  a statement, and not used before (`src/person.js`; the page's side is `/js/said/human.js`). The check
  is on when the Worker has the secret `TURNSTILE_SECRET`, which is set in the Cloudflare dashboard
  (the Worker's Settings, Variables and Secrets) and never written into this repository. Without
  the secret nothing is checked. Reading, voting and game results are not checked. `GET /v1/health`
  says whether the check is on (`personCheck`).

Scores are reported by the page, as on every casual scoreboard: the service checks that a result has
the right shape and stays within bounds, not that it was really played. `hidden` takes a row off
every list without deleting it:

```sql
UPDATE results SET hidden = 1 WHERE board = 'crazy_clicker/grok_4_6' AND id = '…';
UPDATE said SET hidden = 1 WHERE id = '…';
```

## Where it runs

The service is online, at the address in `/js/common/api.js`. Opening that address with `/v1/health`
at the end shows whether it is up. Its Worker (`whattheai-api`) is connected to this repository in
the Cloudflare dashboard, so every push to `main` builds and deploys it. By hand: `npx wrangler
deploy` in this folder.

Setting it up again from nothing, in the Cloudflare dashboard:

1. Create a D1 database and put its id into `wrangler.jsonc`. The tables create themselves.
2. **Workers & Pages → Create → Import a repository**, and choose this repository.
3. Project name `whattheai-api`, as in `wrangler.jsonc`. Under advanced settings, set **Path** to
   `/api`. Leave the build command empty, and preview builds and Cloudflare Access off.
4. Deploy. The address is at the end of the build log:
   `https://whattheai-api.<your-subdomain>.workers.dev`. Put it into `/js/common/api.js`.
5. For the check that a person is writing: **Turnstile → Add widget**, hostname `whatthe.ai`, mode
   Managed. The site key goes into `/js/said/human.js`. The secret key goes onto the Worker and
   nowhere else: its **Settings → Variables and Secrets → Add**, type **Secret**, name
   `TURNSTILE_SECRET`. `/v1/health` then answers `"personCheck": true`.

If the site's domain is managed by Cloudflare, the service can live at `api.whatthe.ai` instead: add
that as a custom domain in the Worker's settings and change the address in `/js/common/api.js`.

## Staying on the free plan

Cloudflare's free plan has daily allowances and no bill: when one is used up, requests are turned
down until the next day (UTC). The pages are built for that. A game plays on, keeps its result on the
device and sends it on a later visit; the board of Yes! I Said It. says it cannot be reached.

The service is frugal on purpose. A finished game is one request to add it and one to read the list.
An edition that is opened tells the service once per visit, in one request together with the visit
itself, and once more when it is played; each is one row written.
A page of Yes! I Said It. that is open asks for news every ten seconds while people are writing, less
and less often while nothing changes, and not at all while it is in the background.

The check that a person is writing costs nothing either: Turnstile's free plan has no limit on the
number of checks.

## Tests

From the repository's root: `node --test tests/*.test.mjs`. The tests run this folder's real code
against a real SQLite database in memory (`tests/helpers/service.mjs`); nothing is faked but the thin
layer that makes SQLite look like D1. `tests/api.test.mjs` covers the service itself.

`npx wrangler dev` runs it on your machine in Cloudflare's own runtime, with a local database.
