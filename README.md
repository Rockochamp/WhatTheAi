whatthe.ai gives you a chance to play almost only singel prompt Ai generated browser games 100% free - no login required!

## How the site is put together

The homepage, the guides, the model comparison and the About page are generated from `seo/catalog.json` by `python scripts/build-guides.py` followed by `python scripts/update-seo.py`. There is no build step on the host; the generated HTML is committed. See [SEO.md](SEO.md) for the details and for what to do in Google Search Console.

Tests: `node --test tests/*.test.mjs` and `python tests/seo_test.py`.

## Rankings

Every edition of every game has a board, and all of them work the same way through one ranking system in `js/rankings`: one player name for the whole site, a finished game saved by itself, the records kept on a device, the shared boards and one rankings panel. Each edition only says what a result is and how two compare. An edition that already had a board keeps the collection it always had. See [js/rankings/README.md](js/rankings/README.md).
