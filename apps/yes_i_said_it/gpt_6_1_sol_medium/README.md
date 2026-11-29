# Yes! I Said It. — GPT-6.1 Sol Medium

A new implementation of the anonymous opinion board. Paper-and-ink editorial design, an orange accent, keyboard-accessible controls, responsive layouts, and an optional dark theme. No build step: open `game.html` through the repository's static server.

## Experience

- A 420-character composer, device-local drafts, accurate length feedback, and explicit send/failure states. Ctrl/Cmd+Enter sends; plain Enter makes a newline.
- Latest, Loved, and Hated use server-ordered live queries. Divisive ranks balanced disagreement in the recent posts already loaded; it does not claim to rank the whole database.
- Search filters loaded statements. More voices paginates 40 documents at a time; the first page remains live. Older loaded pages refresh when the board is refreshed.
- Voting works directly in the feed and thread: vote, cancel, or switch. Transactions maintain both counts and net score. A per-statement pending guard and Web Locks (where supported) avoid accidental simultaneous local votes.
- A native dialog presents the current statement, its direct replies, and up to 12 ancestor statements. A continuation link handles deeper conversations. Replies are capped at 60 documents per view, avoiding the original recursive collection scans and composite-index requirements.
- Conversation links use `#thread=<document-id>`. Browser history, Escape, close button, focus trapping, and device-local reply drafts are supported.
- Hide is private to this browser. Restore hidden posts reverses it. Conversation starter text is never presented as a real public post and is only published if the user submits it.
- Music starts only on request, at 25% volume, and pauses when the tab is hidden. No autoplay.
- Static introductory text, canonical URL, unique metadata, WebApplication JSON-LD, sitemap entry, and a new SVG catalog thumbnail.

## The shared board

The board is kept by the site's own service (`/api`) and reached through `/js/said/board.js`, the same way in every edition; the `yesisaidit_votes` storage key matches Gemini 2.5 Pro. All versions read and write the same conversations and votes. The feed and an open conversation stay live: the page asks the board for news every few seconds while people are writing, less often while nothing changes, and not at all in a background tab. Gemini's files remain unchanged and its URL is retained in the homepage selector, sitemap, and new version's links.

User text is inserted with `textContent`, never interpreted as markup. Invalid ids, overlong text, blank posts, malformed counts and timestamps are handled locally, and the service checks them again.

This is still an anonymous board with browser-local vote memory, not authenticated one-person-one-vote. Clearing storage or using another browser can bypass that memory. The UI's posting cooldown is a convenience. The service enforces the length limit, limits how fast one visitor can post and vote, and can take a statement off the board. It does not know who anyone is, so it cannot hold a person to one vote.

## Validation

`node --test tests/yes_sol.test.mjs` from repository root covers validation, Unicode boundaries, new/cancel/switched votes, divisive sorting, search/hide filtering, legacy normalization, and, against the service's real code on a database in memory, votes that fail and are retried, posting, rejected orphan replies, the live feed, paging, and a conversation with the statements above it.

Browser checks against the service's real code cover live feed, voting, pagination, text rendered literally, reply and ancestor navigation, deep links, Escape, saved draft reload, failed send/retry, theme, and 390px mobile overflow. No test posts or votes are written to the production board.

After changing catalog routes, run `python scripts/update-seo.py` and commit the generated catalog JSON-LD and sitemap with the release.
