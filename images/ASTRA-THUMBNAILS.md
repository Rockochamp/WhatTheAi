# Astra homepage covers · September 2026

Built-in image-generation tool, three separate square outputs, converted to WebP for the site. No text overlays. Original PNGs remain in the local generated-images folder.

- `cosmic-astra.webp`: text-to-image generation. Brief: luminous cyan triangular craft dodging fiery orange asteroids, deep violet space, strong readable arcade composition. Source `exec-7fcfc083-f131-49ab-9f44-692cee0fe335.png`.
- `hammurabi-astra.webp`: reference-image generation using the game's `kingdom.webp`. Brief: warm Mesopotamian ziggurat city, river, wheat plots, markets and citizens, composed as a living strategy kingdom. Source `exec-f91c0ee7-279b-4932-9db3-4ae36c6313ce.png`.
- `banana-astra.webp`: reference-image generation using `cover-v3.webp`. Brief: old rotten banana veteran with torn teal headband and brass seed gun, crowned meat boss and varied monsters in moonlit jungle ruins. Source `exec-8a82e041-3ff7-46cb-a6b6-1b199694e833.png`.

Each homepage version option declares its matching thumbnail. Cards with an Astra version default to GPT-6 Astra (`cosmic-astra.webp`, `hammurabi-astra.webp`, `banana-astra.webp`). Grok / Gemini / o3-mini stay selectable with their own art. The title already supplies each image's accessible name, so thumbnail images remain decorative.

# Grok 4.6 homepage cover · September 2026

- `cosmic-grok.webp`: text-to-image generation. Brief: cream-white dagger interceptor with twin amber ion engines through rusty-iron asteroids, gold-copper nebula, dark planet with gold crescent. No text. Converted to 800×800 WebP.
- In-game backdrop: `games/cosmic_dodge/grok_4_6/void-gold.webp` — gold-ringed planet, copper nebula, dark left half for UI overlay. No ships, asteroids, or text.

GPT-6 Astra is the default Cosmic Dodge destination. Selecting Grok / Gemini / o3-mini restores those thumbnails and routes.

# Grok 4.6 Crazy Clicker cover · September 2026

- `crazy-clicker-grok.webp`: text-to-image generation. Brief: molten cream-white solar core in a near-black ember void, collapsing cream timing ring, arterial orange corona. No text, no hands. Converted to 800×800 WebP.

# Grok 4.6 Banana Survivors cover · September 2026

- `banana-grok.webp`: split-banana still life. Golden fruit opened like a wound, arterial drip on black iron, one peel curling as a scythe. No jungle, no veteran with a seed gun, no text. 800×800 WebP.
- In-game hangar: `games/BananaSurvivors/grok_4_6/cover-grok.webp` — 16:9 meat locker, crescent banana in blood, dark left for UI.
- Floor tile: `games/BananaSurvivors/grok_4_6/locker.webp`.

Grok 4.6 is **SPLIT**, written from scratch — no guns, orbiting peels, split-dash. Astra is the default Banana Survivors destination; Grok / Gemini stay selectable with their own art.

# AGI Barometer Grokbot Edition cover · October 2026

- `thumbs/agi-grokbot.webp` (480×480 WebP): drawn procedurally with Pillow, because no image-generation tool was available. Brief: neon barometer gauge in blue → violet → teal with its needle resting at 0, faint rising teal line chart behind it, dark navy grid. No text, people or logos. The Gemini editions keep `AgiBarometer.webp`.

# Screenshots as tiles · November 2026

On the homepage, the guides and the model comparison every edition is a tile with its own picture. Three editions shared a picture with a sibling, which made two different versions look alike. They now show screenshots of themselves, taken in Chrome and saved as 480×480 WebP:

- `thumbs/cosmic-gemini.webp`: Cosmic Dodge by Gemini 3.5 Flash (High), a few seconds into a run.
- `thumbs/agi-gemini-flash.webp`: the AGI Barometer by Gemini 3.5 Flash (High), its combined indicator.
- `thumbs/agi-gemini-pro.webp`: the AGI Barometer by Gemini 3.1 Pro (High), its four lab gauges.

`thumbs/CosmicDodge.webp` is a screenshot of the ChatGPT o3-mini-high edition and stays its tile. `thumbs/AgiBarometer.webp` is no longer a tile; the larger `AgiBarometer.webp` remains the share image of both Gemini editions.

# The last two covers become screenshots · December 2026

Two tiles still showed a cover picture that the edition itself never shows: a stone bust for Hammurabi by Grok 3 Reasoning and a hand on a red phone for Crazy Clicker by Gemini 2.5 Pro. Both are plain pages, and the tile now says so. Taken in Chrome a moment into a game, 480×480 WebP, without the site's sign:

- `thumbs/hammurabi-grok3.webp`: the first year's ledger.
- `thumbs/crazy-clicker-gemini.webp`: nine beats into a round.

# Pictures for shared links · December 2026

`images/share/` holds one 1200×630 JPEG per edition and per guide, drawn by `scripts/share-images.cjs` from the tile pictures: the game's name, the model, and the hand of cards with that edition in front. See SEO.md.
