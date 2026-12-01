# Search visibility and maintenance

## What the site tells a search engine

What the Ai is a free arcade of browser games and small apps in which each idea was built several times by different AI models. Every page says so in plain text:

- **Homepage** (`/`): one `h1`, a paragraph stating what the site is, and one block per title with its category, a one-line description and an ordinary link to every edition: a tile with that edition's picture, labelled with the model's name. The opening shows one title as a pile of cards, one card per edition. Under it the day's shared runs, each a link straight into today's. Below the collection, a "Compare by model" section and five short answers to the questions people ask first (is it free, what "built by an AI model" means, which version to try, what is shared, where the code is).
- **Guides** (`/games/<title>/index.html`, `/apps/<title>/index.html`): what the title is, a short list of facts about it, every edition with its picture and a description of how it differs, controls and tips.
- **Model comparison** (`/models.html`): a table of every title against the four model families (Claude, GPT, Gemini, Grok), every edition with its picture, and a section per family listing its editions. This is the page for searches such as "games made by Claude" or "GPT vs Gemini game".
- **About** (`/about.html`): who maintains the project, data use, and how to compare fairly.
- **Editions**: each keeps its own page, with a unique title, description, canonical URL, Open Graph and Twitter tags, and a picture of its own for shared links (see below).

Structured data states facts only. The homepage carries `WebSite`, `Organization` and a `CollectionPage` with an `ItemList` of the guides. Each guide is a `CollectionPage` about a `VideoGame` or `WebApplication` (free, runs in a web browser) with an `ItemList` of its editions and a `BreadcrumbList`. Each edition is a `VideoGame` or `WebApplication` with a `BreadcrumbList`. There are no ratings, reviews or awards, because none exist.

`sitemap.xml` lists the homepage, About, the model comparison, every guide and every edition. `robots.txt` allows crawling and points to the sitemap. `/index.html` and query variants resolve to the canonical `https://whatthe.ai/`. `404.html` is marked `noindex`. The unlisted school app stays out of the catalogue and the sitemap.

Every link works without JavaScript. Scripts only add the theme switch, the typing brand, the version "Surprise me" picks, dealing another game into the pile, the play counts, and what the visitor's own browser remembers: a tick on what was played, the visitor's best, "New" on what arrived since the last visit, and the daily streak.

## Performance

One stylesheet (`css/site.css`) and one deferred script (`js/site.js`) serve the homepage, guides, model comparison and About; the pages that show play counts add `js/played.js`, and the homepage and the guides add `js/mine.js` for what the device remembers. Two fonts are self-hosted from `/fonts` with `font-display: swap`, both preloaded. Thumbnails live in `images/thumbs/`, at most 480 pixels wide, WebP. All images carry explicit dimensions; images below the first row load lazily, and the picture in front of the pile is fetched first. The play counts are written into room the page already keeps for them, so nothing moves when they arrive. Where the browser can, a page of the site is fetched when a link to it is aimed at (speculation rules, same origin only) and one page fades into the next (a cross-document view transition, not for visitors who asked for less movement). Nothing here is a claim about measured field Core Web Vitals.

## Updating the catalogue

`seo/catalog.json` is the single source for the homepage, guides, model comparison, About and every edition's metadata.

1. Edit `seo/catalog.json`. A title needs `id`, `name`, `hub`, `category`, `summary`, `card` (the line on the homepage), `color` (the block behind its artwork), `intro`, `controls`, `tips`, `image` and `versions`. A version needs `model`, `path`, `added` (the day it joined the collection, `YYYY-MM-DD`: a returning visitor sees "New" on what was added since the last visit), `thumb`, `detail` and `description`, and may set `image`, `language` (an edition that is not in English: its tile says so, "Deutsch") and `daily` (the edition has a shared daily run: `name`, `line` and `verb` are the words of its ticket in the homepage's row of daily runs, and the edition opens today's run when its address ends in `?today`). A title may set `audience` to `children`: its editions then load nothing from another site, the visit counter included. The first version listed is the default, and lies in front of the pile. Every version needs a `thumb` of its own, 480×480 WebP in `images/thumbs/`: a tile shows what its version looks like, so two versions never share a picture (a test checks this). A screenshot of the edition is fine. Describe what the code does; do not invent features.
2. Run `python scripts/build-guides.py`. It writes `index.html`, the guides, `models.html`, `about.html`, `404.html` and the head metadata of each edition. Edition scripts, styles and bodies are never touched. The page templates live in this script.
3. Run `python scripts/update-seo.py`. It fills in the homepage's structured data from the cards and rebuilds `sitemap.xml` with modification dates from Git.
4. After adding an edition, changing a tile picture or renaming a model, run `node scripts/share-images.cjs` (it needs Playwright with Chromium) and then step 2 again. It draws the picture a shared link shows: 1200×630 JPEG in `images/share/`, one per edition (named after its tile picture) and one per guide, with the game's name, the model, and the pile of cards with that edition in front. A test fails while an edition has none.
5. Run `python tests/seo_test.py` and `node --test tests/*.test.mjs`, then look at the homepage, a guide and the model comparison in a browser, in light and dark mode and at phone width.
6. Commit the generated HTML and the sitemap. The host needs no build step.

Model families are worked out from the start of the model label (`Claude…`, `GPT…`/`ChatGPT…`, `Gemini…`, `Grok…`) in `family()` in the build script. Every shared file is fetched under an address that ends in a number (`site.css?v=8`), so that a browser never runs a new file next to a cached old one. After changing any of them, run `python scripts/bump-versions.py`: it compares the working tree with `origin/main` and raises the number wherever a changed file is named, in the build script's constants (`ASSETS` for `css/site.css` and `js/site.js`, `PLAYED`, `MINE`, `SIGN`) as well as in the editions, and in everything that names those. `--check` only reports. The homepage's share image `images/whattheai-share.jpg` (1200×630) is a screenshot of the homepage's first screen at that size, without play counts; retake it when the opening changes.

## How the pages are laid out

A title owns a colour (`color` in the catalog). The build script works out which ink reads on it (`--on-c`: the site's dark ink or white, whichever has more contrast) and a test keeps that at 4.5:1 or better.

- **The pile** (`figure.hand`) opens the homepage and every guide: one card per edition with the model's name on its top edge, each card a little lower than the one before, so every name can be read. On the homepage "Deal another game" lays out the next title, read from the line-ups further down the page; the pile keeps the room of the title with the most editions, so nothing below it moves.
- **A line-up** (`[data-lineup]`) is one title's editions side by side: on the homepage a row of tiles on the title's colour (`ol.takes`), which is as long as the title has editions and scrolls sideways on a phone; on a guide the list of versions.
- **The comparison** (`table.matrix`) is a table on a wide screen and a grid of four columns on a narrow one. Its ARIA roles keep it a table for a screen reader in both.

`js/played.js` writes the play counts into these: `[data-count]` beside an edition, `[data-played]` for a title's sum, `[data-total-plays]` for everything a page shows, `[data-family-plays]` per model family.

`js/mine.js` writes what the device remembers (`js/common/device.js`: which editions were played, when the last visit was, on which days a daily run was finished; all of it in the browser's own storage). A link to an edition carries `data-added`, and its `li` gets the class `done` once it was played; `[data-mine]` under it holds the visitor's best; `[data-progress]` is the row of marks, one `i[data-mark]` per edition; `[data-streak]` the last seven days. In the row of daily runs (`section.today`) `[data-reset]` is the time until the next one and `[data-best]` the best result of the day, which is the only thing here that is asked of the service.

- **The sign** (`<whattheai-sign>`, `js/sign/sign.js`) is the site inside an edition: the wordmark, which leads home, and the name of the model, which opens the line-up of every version of that game. The build script writes what it needs into each edition's head (`#whattheai-edition`, the title and its versions) and loads it; the edition places the element where its own link to the site used to be. An edition that places none gets one in its top left corner. When a game ends (`whattheai:finish`, sent by the rankings), the sign deals the next version that was not played yet as a card at the top of the screen.

## What only the site owner can do

- **Google Search Console.** Nothing in this repository can verify the domain or submit a sitemap. In the verified property, submit `https://whatthe.ai/sitemap.xml`, request indexing for the homepage and `/models.html`, and check the Page indexing and Enhancements reports after the next crawl. Bing Webmaster Tools accepts the same sitemap.
- **Cache.** After a deploy, check both `/` and `/index.html`; a cached root can lag behind. Purging needs the hosting or CDN account.
- **Measurement.** Record impressions, clicks and average position for the homepage before and after, over equal date ranges. Rankings, rich results and indexing are never guaranteed.
- **Analytics.** Cloudflare Web Analytics is on every page the build script writes and on every edition, except the editions of the two games made for small children (`audience` in the catalogue). The About page's data-use paragraph says so; keep the two in step. The numbers themselves are in the Cloudflare account.

References: [Google's SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [structured data guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
