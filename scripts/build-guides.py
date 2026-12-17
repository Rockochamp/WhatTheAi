"""Generate every static page from seo/catalog.json: the homepage, one guide
per game, the model comparison, About, the 404 page, and the head metadata of
each edition. No build is required by the host: generated HTML is committed.

Run: python scripts/build-guides.py && python scripts/update-seo.py
"""
import json
import re
from datetime import datetime
from html import escape as e
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://whatthe.ai'
CATALOG = json.loads((ROOT / 'seo/catalog.json').read_text())
ASSETS = '10'  # bump when css/site.css or js/site.js change
# What gets played: fills in the play counts on the pages that leave room for them (js/played.js).
PLAYED = '<script type="module" src="/js/played.js?v=2"></script>'
# What this device played: ticks, the visitor's own best and what is new since the last visit, read from the browser's storage (js/mine.js).
MINE = '<script type="module" src="/js/mine.js?v=7"></script>'
# The site's sign in every edition: the way home, the other versions of the same game, and the next one when a game ends (js/sign/sign.js).
# Bump the number when that file, or anything it imports, changes.
SIGN = '<script type="module" src="/js/sign/sign.js?v=7"></script>'
# Sound that comes back in every edition: an iPhone takes a page's sound away when the page is left, and not every
# edition gets it back by itself (js/common/sound.js). An ordinary script, so that it is there before the edition's own.
SOUND = '<script src="/js/common/sound.js?v=1"></script>'
# What all visitors did and picked: last week's champions, the best version of a game, the versions asked for.
CROWD = '<script type="module" src="/js/crowd.js?v=6"></script>'
# The site's list of words no name may contain. A page that shows names loads it before the script that shows them.
BLOCKLIST = '<script defer src="/js/common/blocklist.js"></script>'
# The page that shows how the site is used.
COUNTS = '<script type="module" src="/js/numbers.js?v=2"></script>'
# Two versions of one title next to each other (side-by-side.html).
SIDE = '<script type="module" src="/js/side.js?v=1"></script>'
# The moving pictures: three seconds of an edition being played, in place of its still picture.
MOVING = '<script type="module" src="/js/moving.js?v=1"></script>'
# The site as an app on a phone's Home Screen: what it is called there, its picture (drawn by scripts/app-icons.cjs)
# and the note that lets a browser open it without its own bars (app_manifest below). An iPhone has no other way
# to give a game the whole screen (js/common/screen.js), so every page says this, the editions included.
APP_NAME = 'What the Ai'
APP = '<link rel="manifest" href="/app.webmanifest" />\n<link rel="apple-touch-icon" href="/images/app/touch-180.png" />\n<meta name="apple-mobile-web-app-title" content="%s" />' % APP_NAME
PAPER = '#eef0f7'  # the page's colour in its light look (css/site.css, --page)
INK = '#14162b'
SHARE = '/images/whattheai-share.jpg'
REPO = 'https://github.com/Rockochamp/WhatTheAi'
NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split()
FAMILIES = [('claude', 'Claude', 'Anthropic'), ('gpt', 'GPT', 'OpenAI'), ('gemini', 'Gemini', 'Google'), ('grok', 'Grok', 'xAI')]

def family(model):
    m = model.lower()
    return 'claude' if m.startswith('claude') else 'gpt' if m.startswith(('gpt', 'chatgpt')) else 'gemini' if m.startswith('gemini') else 'grok' if m.startswith('grok') else 'other'

def number(n, capital=False):
    word = NUMBERS[n] if n < len(NUMBERS) else str(n)
    return word.capitalize() if capital else word

def plural(n, word, capital=False):
    return f'{number(n, capital)} {word}{"" if n == 1 else "s"}'

def ink_on(color):
    """Dark ink or white, whichever reads better on a game's colour. The same rule as inkOn() in js/rankings/panel.js."""
    r, g, b = (int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
    lin = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    light = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    return INK if (light + 0.05) / 0.0589 > 1.05 / (light + 0.05) else '#ffffff'

def tone(g):
    """A game's colour and the ink that reads on it, as the style of the block that wears them."""
    return '--c: %s; --on-c: %s' % (g['color'], ink_on(g['color']))

VERSIONS = [(g, v) for g in CATALOG for v in g['versions']]
language = lambda v: v.get('language', 'en')
is_app = lambda g: not g['category'].lower().endswith('game')
verb = lambda g: 'Open' if is_app(g) else 'Play'

def shared(name):
    """The picture a shared link to a page shows: 1200×630, drawn by scripts/share-images.cjs. None while it is not drawn."""
    path = f'/images/share/{name}.jpg'
    return path if (ROOT/path.lstrip('/')).is_file() else None

def meta(title, description, path, image=None, schema=None, language='en', share=None):
    """`share` is a picture made for link previews (1200×630); without one the page's own `image` is named."""
    url = ORIGIN + ('/' if path == '/index.html' else path)
    locale = {'de': 'de_DE', 'de-CH': 'de_CH'}.get(language, 'en_US')
    tags = [f'<title>{e(title)}</title>', f'<meta name="description" content="{e(description, quote=True)}" />',
        f'<link rel="canonical" href="{url}" />', '<meta property="og:type" content="website" />',
        '<meta property="og:site_name" content="What the Ai" />',
        f'<meta property="og:title" content="{e(title, quote=True)}" />',
        f'<meta property="og:description" content="{e(description, quote=True)}" />',
        f'<meta property="og:url" content="{url}" />',
        f'<meta property="og:locale" content="{locale}" />',
        '<meta name="twitter:card" content="summary_large_image" />',
        f'<meta name="twitter:title" content="{e(title, quote=True)}" />',
        f'<meta name="twitter:description" content="{e(description, quote=True)}" />']
    if share:
        tags += ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />']
    if share or image:
        tags += [f'<meta property="og:image" content="{ORIGIN + (share or image)}" />', f'<meta name="twitter:image" content="{ORIGIN + (share or image)}" />']
    if schema:
        tags += ['<script type="application/ld+json" id="page-structured-data">' + json.dumps(schema, ensure_ascii=False).replace('<', '\\u003c') + '</script>']
    return '\n'.join(tags)

def breadcrumbs(name, path, parent=None):
    parts = [('What the Ai', '/')]
    if parent: parts.append(parent)
    parts.append((name, path))
    return {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':n,'item':ORIGIN+p} for i,(n,p) in enumerate(parts)]}

def software(g, name, url, description, image, language='en'):
    """Schema.org description of a game or app. Facts only: no ratings, no reviews."""
    game = not is_app(g)
    out = {'@type': 'VideoGame' if game else 'WebApplication', 'name': name, 'url': ORIGIN + url, 'description': description,
           'image': ORIGIN + image.split('?')[0], 'inLanguage': language, 'isAccessibleForFree': True,
           'applicationCategory': 'GameApplication' if game else 'BrowserApplication', 'operatingSystem': 'Any (web browser)',
           'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'publisher': {'@id': ORIGIN + '/#publisher'}}
    if game:
        out.update({'genre': g['category'].replace(' game', '').strip().capitalize(), 'gamePlatform': 'Web browser', 'playMode': 'SinglePlayer'})
    return out

METHODOLOGY = """<section id="methodology"><h2>Methodology and limitations</h2>
<p>The Grokbot Edition uses one formula for every lab and for the combined total: <code>max(0, 1 − latest / peak)</code>, called the hiring-drop index. It loads live listing counts from <a href="/apps/agi_barometer/grokbot/data/listings.json">listings.json</a>, each with a source URL and retrieval time. Labs without a verified latest count show “no data” and are left out of the combined index. Earlier Q1–Q3 points come from the older editions and remain unverified.</p>
<p>The Claude Fable 5.2 edition uses the same per-lab formula and the same recorded counts. Its dial shows one minus the labs’ latest counts added together over their highest counts added together. Tapping the glass asks the public job-board feeds of OpenAI, Anthropic and xAI for today’s totals from your browser; Google DeepMind and Meta have no feed a browser can read, so they keep their recorded counts. Live readings are stored only in your browser.</p>
<p>The Gemini 3.1 Pro edition calculates <code>max(0, 100 × (1 − Q2 / Q1))</code> for each lab. The Flash edition uses <code>max(0, 100 × (1 − Q3 / max(Q1, Q2, Q3)))</code>. Its combined gauge applies the same decline-from-peak idea to the quarterly totals.</p>
<p>These formulas express a percentage decline in the stored inputs. They are not calibrated against AGI outcomes, do not establish causation and do not estimate a reliable arrival date.</p>
<p>The Flash screen originally labelled a June 22, 2026 cutoff while including Q3 2026 values. That timing is inconsistent with a completed Q3 observation. The values remain unchanged for reproducibility; their provenance and timing are unverified.</p>
<h3>Stored inputs, not a live feed</h3><div class="table-wrap"><table><caption>Values embedded in the source; Q1 and Q2 are shared by both editions.</caption><thead><tr><th scope="col">Lab label</th><th scope="col">Q1</th><th scope="col">Q2</th><th scope="col">Q3 (Flash)</th></tr></thead><tbody><tr><th scope="row">OpenAI</th><td>452</td><td>660</td><td>712</td></tr><tr><th scope="row">Anthropic</th><td>309</td><td>431</td><td>374</td></tr><tr><th scope="row">DeepMind</th><td>102</td><td>92</td><td>25</td></tr><tr><th scope="row">xAI</th><td>285</td><td>247</td><td>211</td></tr></tbody></table></div>
<p>Before using this as a research dashboard, the dataset needs dated source URLs, an explanation of how listings were counted, consistent observation windows and a way to distinguish open roles from actual hires. Neither version currently supplies those things.</p></section>"""

THEME_SCRIPT = """<script>
(() => {
  let saved;
  try { saved = localStorage.getItem("darkMode"); } catch {}
  const dark = saved === "true" || (saved !== "false" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark-mode", dark);
})();
</script>"""
ANALYTICS = """<!-- Cloudflare Web Analytics -->
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"7e23bb1be08e4d83bb66013aab939d1e"}'></script>
"""
# A page a visitor points at is fetched before the click, where the browser knows how (Chromium). Nothing runs ahead of time.
PREFETCH = '<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"selector_matches":"[target=_blank]"}}]},"eagerness":"moderate"}]}</script>'
PLAY_ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.2v9.6L10.6 6z" /></svg>'
DICE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><circle cx="8.5" cy="8.5" r="1.3" /><circle cx="15.5" cy="15.5" r="1.3" /><circle cx="15.5" cy="8.5" r="1.3" /><circle cx="8.5" cy="15.5" r="1.3" /><circle cx="12" cy="12" r="1.3" /></svg>'
TOGGLE = '<button class="theme-toggle" id="darkModeToggle" type="button" aria-label="Switch to dark mode" aria-pressed="false" hidden><svg class="moon-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z" /></svg><svg class="sun-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></svg></button>'

def shell(head, body, current='', footer_more=True, path='', scripts=''):
    links = [('/', 'Play', 'games and apps'), ('/models.html', 'Compare', 'the models'), ('/about.html', 'About', '')]
    nav = ''.join('<a href="%s"%s>%s%s</a>' % (href, ' aria-current="page"' if href == current else '', label, '<span class="visually-hidden"> %s</span>' % more if more else '') for href, label, more in links)
    more = ''.join('<li><a href="%s">%s</a></li>' % (g['hub'], e(g['name'])) for g in CATALOG if g['hub'] != path)
    more = '<nav aria-label="All games and apps"><h2>All games and apps</h2><ul>%s</ul></nav>' % more if footer_more else ''
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<meta name="theme-color" content="#eef0f7" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#0c0e1c" media="(prefers-color-scheme: dark)" />
{head}
<link rel="icon" type="image/x-icon" href="/images/favicon.ico?v=1.2" />
{APP}
<link rel="preload" href="/fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
<link rel="preload" href="/fonts/hanken-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
{THEME_SCRIPT}
<link rel="stylesheet" href="/css/site.css?v={ASSETS}" />
<script defer src="/js/site.js?v={ASSETS}"></script>{scripts}
{PREFETCH}
</head>
<body>
<a class="skip-link" href="#content">Skip to content</a>
<header class="site-header">
<a class="brand" href="/" aria-label="What the Ai home"><img id="spin-emoji" src="/images/favicon.ico?v=1.2" alt="" width="30" height="30" /><span class="visually-hidden">What the Ai</span><span id="dynamic-title" aria-hidden="true">What the Ai</span></a>
<nav aria-label="Main">{nav}</nav>
{TOGGLE}
</header>
<main id="content" tabindex="-1">
{body}
</main>
<footer class="site-footer">
{more}
<div class="foot-line"><p>© <span id="copyright-year">2026</span> What the Ai. Made and maintained by <a href="https://github.com/Rockochamp">Rockochamp</a>.</p><p><a href="/about.html">About and data use</a> <a href="/models.html">Compare models</a> <a href="{REPO}">Source on GitHub</a> <a href="https://jam.pieter.com" target="_blank" rel="noopener noreferrer">Vibe Jam 2025<span class="visually-hidden"> (opens in a new tab)</span></a></p></div>
</footer>
{ANALYTICS}</body>
</html>
"""

def page(title, description, path, body, image=None, extra=None, kind='CollectionPage', current='', crumb=None, scripts='', share=None):
    name = crumb or title.split(' | ')[0]
    schema = {'@context':'https://schema.org','@graph':[
        {'@type':kind,'@id':ORIGIN+path+'#page','url':ORIGIN+path,'name':title,'description':description,'inLanguage':'en','isPartOf':{'@id':ORIGIN+'/#website'}, **(extra or {})},
        breadcrumbs(name,path)]}
    crumbs = f'<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>{e(name)}</span></nav>\n'
    return shell(meta(title, description, path, image, schema, share=share or SHARE), crumbs + body, current=current, path=path, scripts=scripts)

def key(v):
    """An edition's short name, as the site's service knows it: its board, or for an edition without one the two folders of its address."""
    return v.get('board') or '/'.join(v['path'].strip('/').split('/')[-3:-1])

def title_key(g):
    """A title's short name: what the short names of all its editions begin with."""
    names = {key(v).split('/')[0] for v in g['versions']}
    assert len(names) == 1, f"{g['name']}: its editions' short names begin differently: {sorted(names)}"
    return names.pop()

def editions_module():
    """js/common/editions.js: every edition under its short name, for the site's service, which counts and takes votes only for what is listed."""
    assert len({title_key(g) for g in CATALOG}) == len(CATALOG), 'two titles share a short name'
    assert len({key(v) for _, v in VERSIONS}) == len(VERSIONS), 'two editions share a short name'
    for _, v in VERSIONS: assert re.fullmatch(r'[a-z0-9_]+/[a-z0-9_]+', key(v)), f"{v['path']}: {key(v)} is not a short name"
    lines = ''.join('  "%s": "%s",\n' % (key(v), family(v['model'])) for _, v in VERSIONS)
    (ROOT/'js/common/editions.js').write_text(f"""// Every edition on whatthe.ai under a short name ("title/edition"), with the
// model family that built it.
//
// Written by scripts/build-guides.py from seo/catalog.json: change the
// catalogue and run the script, not this file. The site's service (api/) reads
// it. It counts visits and takes votes only for what is listed here, so an
// edition added to the catalogue is known to it the moment the site is
// deployed.
//
// No imports and no browser APIs: the service loads this file as it is.

/** The model families, in the order the comparison lists them. */
export const FAMILIES = {json.dumps([k for k, _, _ in FAMILIES])};

/** "title/edition": the family that built it. */
export const EDITIONS = {{
{lines}}};
""")

def board(v):
    """What js/played.js needs to know about an edition with rankings: its board and its model family."""
    return ' data-board="%s" data-family="%s"' % (v['board'], family(v['model'])) if v.get('board') else ''

def tongue(v):
    """An edition that is not in English says so on its picture, in its own language."""
    names = {'de': 'Deutsch'}
    lang = language(v)
    return '<span class="tongue" lang="%s">%s</span>' % (lang, names[lang[:2]]) if lang[:2] in names else ''

def clip(v):
    """Where an edition's moving picture lies, for the pictures js/moving.js brings to life: three seconds of it
    being played, recorded by scripts/moving-pictures.cjs under the name of its tile picture. An edition
    without a recording keeps its still."""
    path = 'images/clips/%s.mp4' % Path(v['thumb']).stem
    return ' data-clip="/%s"' % path if (ROOT / path).is_file() else ''

def take(g, v, eager=False):
    """One edition as a tile: its screenshot, the model that built it, room for how often it was played,
    and for what this device knows about it (js/mine.js): a tick, the visitor's best, "New"."""
    count = '<span class="count" data-count></span>' if v.get('board') else ''
    return ('<li class="take"><a href="%s"%s data-added="%s"%s><span class="screen"%s><img src="%s" alt="" width="480" height="480" decoding="async" loading="%s" />%s</span>'
            '<span class="visually-hidden">%s, </span><span class="who">%s</span>%s<span class="mine" data-mine></span></a></li>') % (
        v['path'], board(v), v['added'], ' data-lang="%s"' % language(v) if language(v) != 'en' else '', clip(v), e(v['thumb'], quote=True),
        'eager' if eager else 'lazy', tongue(v), e(g['name']), e(v['model']), count)

def today():
    """The shared daily runs, as the first row of the homepage: the same game for everyone, a new one each day.
    js/mine.js adds the time until the next one, the best result so far and the visitor's streak."""
    daily = [(g, v) for g, v in VERSIONS if v.get('daily')]
    if not daily: return ''
    tickets = ''.join(
        '<li style="%s"><a class="ticket" href="%s?today" data-daily="%s"><span class="screen"><img src="%s" alt="" width="480" height="480" decoding="async" loading="lazy" /></span>'
        '<span class="words"><strong>%s</strong><span class="line">%s. %s</span><span class="best" data-best></span></span></a></li>' % (
            tone(g), v['path'], v['board'], e(v['thumb'], quote=True), heading(g['name']), e(v['daily']['name']), e(v['daily']['line'])) for g, v in daily)
    week = '<i></i>' * 7
    return f"""<section class="today" id="today" aria-labelledby="today-title">
<div class="about">
<h2 id="today-title">Today’s runs</h2>
<p>{plural(len(daily), 'game', True)} set one challenge a day, the same for everyone who plays. <span data-reset>A new one starts at midnight UTC.</span></p>
<p class="streak" data-streak hidden><span class="week" aria-hidden="true">{week}</span><span data-streak-text></span></p>
</div>
<ul class="tickets">{tickets}</ul>
</section>
"""

def distinct(g):
    """A game's editions without those that share a picture with an earlier one."""
    seen, out = set(), []
    for v in g['versions']:
        if v['thumb'] not in seen:
            seen.add(v['thumb'])
            out.append(v)
    return out

def pile(g):
    """A game's versions as a pile of cards: one card per version with the model's name on its top edge.
    They overlap, the first-listed version in front, so the largest picture is the last one in the list."""
    cards = distinct(g)[::-1]
    # A card shows only the model's name; its link also names the game, for someone who hears the page.
    items = ''.join('<li style="--i: %d"><a href="%s" aria-label="%s by %s"%s><span>%s</span><img src="%s" alt="" width="480" height="480" decoding="async"%s /></a></li>' % (
        i, v['path'], e(g['name'], quote=True), e(v['model'], quote=True), clip(v), e(v['model']), e(v['thumb'], quote=True), ' fetchpriority="high"' if i == len(cards) - 1 else '') for i, v in enumerate(cards))
    return items, len(cards)

def heading(name):
    """A name as a heading: a dash stays with the words before it when the line breaks."""
    return e(name).replace(' – ', '&nbsp;– ')

def times(n):
    return 'once' if n == 1 else 'twice' if n == 2 else number(n) + ' times'

def built(v):
    """The day a version joined the collection."""
    return datetime.strptime(v['added'], '%Y-%m-%d').date()

def between(a, b):
    """The time from one build to the next, as the line between them says it: "14 months"."""
    days = (b - a).days
    if days == 0: return 'The same day'
    if days < 14: return plural(days, 'day', capital=True)
    if days < 56: return plural(round(days / 7), 'week', capital=True)
    months = round(days / 30.44)
    return plural(months, 'month', capital=True) if months < 24 else plural(round(months / 12), 'year', capital=True)

def prompt(text, label):
    """The prompt a title or a version was built from, where the catalogue has it."""
    if not text: return ''
    return '<details class="prompt"><summary>%s</summary><blockquote>%s</blockquote></details>' % (label, ''.join('<p>%s</p>' % e(part.strip()) for part in text.split('\n\n') if part.strip()))

def timeline(g):
    """A title's versions in the order they were built, oldest first, with the time between them."""
    stops = sorted(reversed(g['versions']), key=built)
    first, last = stops[0], stops[-1]
    month = lambda v: f'{built(v):%B %Y}'
    if len(stops) < 2:
        # One build so far: there is nothing to put in order, but this is where its prompt is shown, if the catalogue has it.
        if not (g.get('prompt') or first.get('prompt')): return ''
        item = '<li><a href="%s"><span class="shot"><img src="%s" alt="" width="480" height="480" loading="lazy" decoding="async" /></span><span class="what"><strong>%s</strong><time datetime="%s">%d %s</time></span></a>%s</li>' % (
            first['path'], e(first['thumb'], quote=True), e(first['model']), first['added'], built(first).day, month(first), prompt(first.get('prompt'), 'The prompt for this version'))
        return f"""<section class="timeline" id="timeline" style="{tone(g)}"><h2>The first build</h2><p>{e(g['name'])} has been built once so far, by {e(first['model'])} in {month(first)}. The date is the day it joined the collection.</p>{prompt(g.get('prompt'), 'The prompt it was built from')}<ol class="builds" style="--n: 1">{item}</ol></section>
"""
    span = between(built(first), built(last))
    lead = 'All %s on the same day' % number(len(stops)) if span == 'The same day' else '%s lie between the first and the latest' % span
    items = ''
    for i, v in enumerate(stops):
        since = '<span class="since">%s<span class="visually-hidden"> later</span></span>' % between(built(stops[i - 1]), built(v)) if i else ''
        items += '<li>%s<a href="%s"><span class="shot"><img src="%s" alt="" width="480" height="480" loading="lazy" decoding="async" /></span><span class="what"><strong>%s</strong><time datetime="%s">%d %s</time></span></a>%s</li>' % (
            since, v['path'], e(v['thumb'], quote=True), e(v['model']), v['added'], built(v).day, month(v), prompt(v.get('prompt'), 'The prompt for this version'))
    return f"""<section class="timeline" id="timeline" style="{tone(g)}"><h2>From the first build to the latest</h2><p>{e(g['name'])} was built {times(len(stops))}: first by {e(first['model'])} in {month(first)}, most recently by {e(last['model'])} in {month(last)}. {lead}. A date is the day a version joined the collection.</p>{prompt(g.get('prompt'), 'The prompt every version started from')}<ol class="builds" style="--n: {len(stops)}">{items}</ol></section>
"""

def pair(g):
    """Where a title's two newest versions open next to each other (js/side.js)."""
    a, b = g['versions'][:2]
    return '/side-by-side.html?left=%s&amp;right=%s' % (key(a), key(b))

def shot(v):
    return '<a class="shot" href="%s" tabindex="-1" aria-hidden="true"%s><img src="%s" alt="" width="480" height="480" loading="lazy" decoding="async" /></a>' % (v['path'], clip(v), e(v['thumb'], quote=True))

def family_groups():
    groups = [(key, label, maker, [(g, v) for g, v in VERSIONS if family(v['model']) == key]) for key, label, maker in FAMILIES]
    groups = [f for f in groups if f[3]]
    names = [label for _, label, _, _ in groups]
    return groups, ', '.join(names[:-1]) + ' and ' + names[-1]

def home():
    groups, listed = family_groups()
    title = 'What the Ai — Free AI-Built Browser Games, Compared by Model'
    description = f'Play {number(len(CATALOG))} free browser games and apps, each built by several AI models: {listed}. No download, no account. Pick a version and compare.'
    # The pile shows the game that changed last, as each model built it.
    star = max(CATALOG, key=lambda g: (datetime.strptime(g.get('updated', 'October 2, 2026'), '%B %d, %Y'), len(distinct(g))))
    hand, dealt = pile(star)
    most = max(len(distinct(g)) for g in CATALOG)
    lineups = []
    for i, g in enumerate(CATALOG):
        n = len(g['versions'])
        counted = any(v.get('board') for v in g['versions'])
        lineups.append(f"""<article class="game-item" data-game-id="{g['id']}" data-lineup style="{tone(g)}">
<div class="about">
<p class="kind">{e(g['category'])}</p>
<h3 class="game-title"><a href="{g['hub']}">{heading(g['name'])}</a></h3>
<p class="game-description">{e(g['card'])}</p>
<p class="tally"><span class="built">Built {times(n)}</span>{'<span class="played" data-played></span>' if counted else ''}</p>
<a class="guide-link" href="{g['hub']}">How to {'use it' if is_app(g) else 'play'} and {'how the versions differ' if n > 1 else 'what it was built from'}</a>
</div>
<ol class="takes" aria-label="{e(g['name'], quote=True)}, version by version">{''.join(take(g, v, eager=i == 0) for v in g['versions'])}</ol>
</article>""")
    # One mark per edition, in its game's colour: js/mine.js fills in the ones this device has played.
    marks = ''.join('<span style="--c: %s">%s</span>' % (g['color'], ''.join('<i data-mark="%s"></i>' % v['path'] for v in g['versions'])) for g in CATALOG)
    fam = ''.join('<li><a href="/models.html#%s"><strong>%s</strong><span>%s across %s</span><span class="plays" data-family-plays="%s"></span></a></li>' % (key, label, plural(len(items), 'edition', True), plural(len({g['id'] for g, _ in items}), 'title'), key) for key, label, _, items in groups)
    body = f"""<section class="hero home-hero" aria-labelledby="catalog-title">
<div class="hero-text">
<h1 id="catalog-title">The same games, built by different AIs</h1>
<p class="lead">What the Ai is a free arcade of browser games and small apps. Each idea was handed to several AI models, mostly as a single prompt, and every version they built is here to play.</p>
<ul class="facts"><li><strong>{len(CATALOG)}</strong> titles</li><li><strong>{len(VERSIONS)}</strong> versions</li><li><strong>{len(groups)}</strong> model families</li><li data-total-plays><strong></strong> games played<span data-since-note></span></li></ul>
<p class="hero-links"><a class="button" id="surprise" href="{star['versions'][0]['path']}">{DICE_ICON}Surprise me</a><a href="/models.html">Compare the models</a></p>
</div>
<figure class="hand" id="hand" style="{tone(star)}; --n: {dealt}; --most: {most}">
<ol>{hand}</ol>
<figcaption><span id="hand-caption"><a href="{star['hub']}">{e(star['name'])}</a>, as {number(dealt) + ' models' if dealt > 1 else e(star['versions'][0]['model'])} built it</span><button class="deal" id="deal" type="button" hidden>Deal another game</button></figcaption>
</figure>
</section>
<aside class="app-hint" data-app-hint hidden><p><strong>A tip for your iPhone.</strong> Put What the Ai on your Home Screen (Share, then “Add to Home Screen”) and every game has the whole screen, with no browser around it.</p><button type="button" data-app-hint-close>Got it</button></aside>
{today()}<section class="collection" id="games" aria-labelledby="games-title" style="--cols: {max(len(g['versions']) for g in CATALOG)}">
<header class="section-head"><h2 id="games-title">Pick a game, then pick the AI</h2><p>Every picture is a version you can play right now. The name under it is the model that built it, and the first one in a row is the newest. Nothing to download and no account.</p>
<p class="progress" data-progress hidden><span class="marks" aria-hidden="true">{marks}</span><span data-progress-text></span></p></header>
{chr(10).join(lineups)}
</section>
<section class="champions" id="champions" aria-labelledby="champions-title" data-champions hidden>
<header class="section-head"><h2 id="champions-title">Last week’s champions</h2><p>The best result on each board from <span data-week>Monday to Sunday</span>. This week’s places are still open: a new week starts every Monday, and everyone starts it level.</p></header>
<ol class="champs"></ol>
</section>
<section class="families" aria-labelledby="families-title">
<header class="section-head"><h2 id="families-title">Compare by model</h2><p>Every edition carries the name of the model that built it. See everything one model family made, next to the others. <a href="/models.html">Open the comparison</a></p></header>
<ul>{fam}</ul>
</section>
<section class="answers" aria-labelledby="answers-title">
<h2 id="answers-title">Good to know</h2>
<div>
<h3>Is it free?</h3>
<p>Yes. Every game and app opens in your browser, on a phone or a computer. There is nothing to install and no account to make.</p>
<h3>What does “built by an AI model” mean here?</h3>
<p>The code of each edition, and usually its artwork and sound, was generated by the model named on it. Most started from a single prompt; some were refined with follow-up requests. The labels describe the editions in this collection. They are not benchmark scores.</p>
<h3>Which version should I try first?</h3>
<p>The first one listed under each title is the newest, and “Surprise me” picks among the newer ones you have not played. Each guide, such as the one for <a href="{CATALOG[0]['hub']}">{e(CATALOG[0]['name'])}</a>, explains the controls and what the other versions do differently.</p>
<h3 id="full-screen">Can a game have the whole screen?</h3>
<p>Yes. On a computer, an Android phone or an iPad, the sign in the corner of every edition has a button for it. No browser on an iPhone can do that, so there the way is the Home Screen: tap Share, then “Add to Home Screen”, and What the Ai opens as an app with no browser around it.</p>
<h3>Are scores and posts shared?</h3>
<p>Every game has shared rankings and the opinion board is public, so a nickname, score or post can be seen by other visitors. Everything else stays in your browser. <a href="/about.html">Read about data use</a>.</p>
<h3>Can I read the code?</h3>
<p>All of it is public in the <a href="{REPO}">GitHub repository</a>, one folder per edition.</p>
</div>
</section>"""
    head = meta(title, description, '/index.html', share=SHARE)
    # scripts/update-seo.py fills this in from the line-ups above
    head += '\n<script type="application/ld+json" id="site-structured-data">{}</script>'
    (ROOT/'index.html').write_text(shell(head, body, current='/', footer_more=False, scripts=PLAYED + MINE + BLOCKLIST + CROWD + MOVING))

def guide(g):
    versions = g['versions']
    app = is_app(g)
    n = len(versions)
    counted = any(v.get('board') for v in versions)
    rows = ''.join('<li>%s<div><h3><a href="%s"%s data-added="%s" data-edition="%s">%s</a>%s</h3><p>%s</p>%s<p class="mine" data-mine></p><p class="picks" data-picks></p></div></li>' % (
        shot(v), v['path'], board(v), v['added'], key(v), e(v['model']), tongue(v), e(v['detail']), '<p class="count" data-count></p>' if v.get('board') else '') for v in versions)
    # Whoever has played two versions can say which did it best (js/crowd.js). Hidden until then.
    poll = f'''<div class="pick" id="pick" data-poll="best/{title_key(g)}" hidden><h3>Which one did it best?</h3><p>You have played more than one version. Pick the one you liked most. It is one pick per browser, and you can change it.</p><p class="choices" data-choices></p><p class="pick-note" data-pick-note role="status"></p></div>''' if n > 1 else ''
    # Two versions next to each other (js/side.js), offered where the screen has room for two.
    side = f'<p class="side-link"><a href="{pair(g)}">Open two versions side by side</a></p>' if n > 1 else ''
    built_by = [label for key, label, _ in FAMILIES if any(family(v['model']) == key for v in versions)]
    glance = [('Type', e(g['category'])), ('Versions', '%d, by %s' % (n, e(', '.join(built_by[:-1]) + ' and ' + built_by[-1] if len(built_by) > 1 else built_by[0])))]
    glance.append(('Rankings', 'One shared board per version' if counted else 'None'))
    if counted: glance.append(('Finished games', '<span data-total-plays>–</span><span data-since-note></span>'))
    glance += [('Cost', 'Free, no account'), ('Updated', e(g.get('updated', 'October 2, 2026')))]
    glance = ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % item for item in glance)
    methodology = METHODOLOGY if g['id'] == 6 else ''
    hand, dealt = pile(g)
    body = f"""<section class="hero guide-hero" style="{tone(g)}"><div class="hero-text"><p class="kind">{e(g['category'])}, built {times(n)}</p><h1>{heading(g['name'])}</h1><p class="lead">{e(g['summary'])}</p><p class="hero-links"><a class="button" href="{versions[0]['path']}">{PLAY_ICON}{verb(g)} the {e(versions[0]['model'])} edition</a><a href="#versions">{'Compare all versions' if n > 1 else 'About this version'}</a></p></div><figure class="hand" style="--n: {dealt}; --most: {dealt}"><ol>{hand}</ol><figcaption>{'Every card is a version. Pick one' if n > 1 else 'One version so far. Pick it'} to {'open' if app else 'play'} it.</figcaption></figure></section>
<section class="overview"><div><h2>What is {e(g['name'])}?</h2><p>{e(g['intro'])}</p></div><dl class="glance" style="{tone(g)}" aria-label="{e(g['name'], quote=True)} at a glance">{glance}</dl></section>
<section id="versions" style="{tone(g)}" data-lineup><h2>{'Choose a version' if n > 1 else 'The version'}</h2><p>{'Each one opens that edition directly. These describe the implementations in this collection; they are not rankings of the underlying AI models.' if n > 1 else 'There is one so far, and it opens directly. This describes the implementation in this collection; it is not a rating of the underlying AI model.'}</p>{side}{poll}<ol class="version-list">{rows}</ol></section>
{timeline(g)}<div class="columns"><section><h2>{'How to use it' if app else 'How to play'}</h2><ol>{''.join('<li>'+e(x)+'</li>' for x in g['controls'])}</ol></section><section><h2>{'Before you begin' if app else 'A few useful tips'}</h2>{''.join('<p>'+e(x)+'</p>' for x in g['tips'])}</section></div>
{methodology}
<section><h2>Free to try in your browser</h2><p>No installation or account is needed. The interactive {'board needs JavaScript and an internet connection' if g['id']==4 else 'experience needs JavaScript'}. Browser storage and network access may be used for preferences, records or shared features. <a href="/about.html">Read about the project and its data use</a>.</p><p class="byline">Guide maintained by <a href="https://github.com/Rockochamp">Rockochamp</a>. Updated {e(g.get('updated', 'October 2, 2026'))}. <a href="{REPO}/tree/main{g['hub'].rsplit('/',1)[0]}">View this title’s source</a>.</p></section>"""
    extra = {'about': software(g, g['name'], g['hub'], g['summary'], g['image']),
             'mainEntity': {'@type':'ItemList','numberOfItems':n,'itemListElement':[{'@type':'ListItem','position':i+1,'name':g['name']+' — '+v['model'],'url':ORIGIN+v['path']} for i,v in enumerate(versions)]}}
    (ROOT/g['hub'].lstrip('/')).write_text(page(g['name']+' Guide & Versions | What the Ai', g['summary']+' Learn the controls and choose a model version.', g['hub'], body, g['image'], extra, crumb=g['name'], scripts=(PLAYED if counted else '') + MINE + CROWD + MOVING, share=shared('guide-' + Path(g['hub']).parent.name)))

def edition_note(g, v):
    """What the site's sign needs to know inside an edition: the game, its colour and every version of it."""
    versions = []
    for x in g['versions']:
        item = {'key': key(x), 'model': x['model'], 'path': x['path'], 'thumb': x['thumb']}
        if x.get('board'): item['board'] = x['board']
        if language(x) != 'en': item['lang'] = language(x)
        versions.append(item)
    note = {'title': g['name'], 'hub': g['hub'], 'color': g['color'], 'app': is_app(g), 'here': v['path'], 'versions': versions}
    # Where the visitor can say which version did it best: the guide, once two of them were played.
    if len(versions) > 1: note['poll'] = 'best/' + title_key(g)
    return '<script type="application/json" id="whattheai-edition">' + json.dumps(note, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + '</script>'

def app_manifest(description='A free arcade of browser games and small apps, each built by several AI models.'):
    """app.webmanifest: what a browser needs to know to put the site on a Home Screen and open it from there as an app, without its own bars."""
    icon = lambda name, size, **more: {'src': f'/images/app/{name}', 'sizes': f'{size}x{size}', 'type': 'image/png', **more}
    for name in ('touch-180.png', 'icon-192.png', 'icon-512.png', 'maskable-512.png'):
        assert (ROOT/'images/app'/name).is_file(), f'images/app/{name} is not drawn yet: node scripts/app-icons.cjs'
    note = {'id': '/', 'name': APP_NAME, 'short_name': APP_NAME, 'description': description, 'lang': 'en',
            # Wherever it was put on the Home Screen from, it opens with the collection, and every page of the site belongs to it.
            'start_url': '/', 'scope': '/', 'display': 'standalone',
            'background_color': PAPER, 'theme_color': PAPER, 'categories': ['games', 'entertainment'],
            'icons': [icon('icon-192.png', 192), icon('icon-512.png', 512), icon('maskable-512.png', 512, purpose='maskable')]}
    (ROOT/'app.webmanifest').write_text(json.dumps(note, indent=2, ensure_ascii=False) + '\n')

def editions():
    """The head only: metadata, what the site's sign needs, and the visit counter. Every edition's own scripts, styles and body stay exactly as they are."""
    for g, v in VERSIONS:
        path = ROOT/v['path'].lstrip('/')
        content = path.read_text()
        head, body = content.split('</head>', 1)
        head = re.sub(r'<title\b[^>]*>[\s\S]*?</title>\s*', '', head, flags=re.I)
        head = re.sub(r'<meta\b(?=[^>]*(?:name\s*=\s*[\'\"](?:description|twitter:[^\'\"]+)[\'\"]|property\s*=\s*[\'\"]og:[^\'\"]+[\'\"]))[^>]*>\s*', '', head, flags=re.I)
        head = re.sub(r'<link\b(?=[^>]*rel\s*=\s*[\'\"]canonical[\'\"])[^>]*>\s*', '', head, flags=re.I)
        # Replace JSON-LD only, never executable scripts.
        head = re.sub(r'<script\b[^>]*type=[\'\"]application/ld\+json[\'\"][^>]*>[\s\S]*?</script>\s*', '', head, flags=re.I)
        # What this script wrote last time: the note for the sign, the sign itself and the visit counter.
        head = re.sub(r'<script\b[^>]*id=[\'\"]whattheai-edition[\'\"][^>]*>[\s\S]*?</script>\s*', '', head)
        head = re.sub(r'<script\b[^>]*src=[\'\"]/js/sign/sign\.js[^\'\"]*[\'\"][^>]*></script>\s*', '', head)
        head = re.sub(r'<script\b[^>]*src=[\'\"]/js/common/sound\.js[^\'\"]*[\'\"][^>]*></script>\s*', '', head)
        head = re.sub(r'<!-- Cloudflare Web Analytics -->\s*<script\b[^>]*cloudflareinsights[^>]*></script>\s*', '', head)
        head = re.sub(r'<link\b(?=[^>]*rel\s*=\s*[\'\"](?:manifest|apple-touch-icon)[\'\"])[^>]*>\s*', '', head, flags=re.I)
        head = re.sub(r'<meta\b(?=[^>]*name\s*=\s*[\'\"]apple-mobile-web-app-title[\'\"])[^>]*>\s*', '', head, flags=re.I)
        lang = language(v)
        title = g['name']+' — '+v['model']+' | What the Ai'
        image = v.get('image', g['image'])
        entity = software(g, g['name']+' — '+v['model'], v['path'], v['description'], image, lang)
        entity['isPartOf'] = {'@type':'CollectionPage','@id':ORIGIN+g['hub']+'#page','name':g['name'],'url':ORIGIN+g['hub']}
        schema = {'@context':'https://schema.org','@graph':[entity, breadcrumbs(v['model'], v['path'], (g['name'], g['hub']))]}
        # A game made for small children loads nothing from another site, the visit counter included.
        # An edition that already counts its visits in its own page is not counted twice.
        counter = '' if g.get('audience') == 'children' or 'cloudflareinsights' in head + body else ANALYTICS
        head = head.rstrip()+'\n'+meta(title, v['description'], v['path'], image, schema, lang, share=shared(Path(v['thumb'].split('?')[0]).stem))+'\n'+APP+'\n'+SOUND+'\n'+edition_note(g, v)+'\n'+SIGN+'\n'+counter
        path.write_text(head+'</head>'+body)

def models():
    groups, listed = family_groups()
    head_cells = ''.join(f'<th scope="col" role="columnheader"><a href="#{key}">{label}</a><span>{plural(len(items), "edition")}</span></th>' for key, label, _, items in groups)
    rows = ''
    for g in CATALOG:
        cells = ''
        for key, label, _, _ in groups:
            mine = [v for v in g['versions'] if family(v['model']) == key]
            cells += '<td role="cell" data-label="%s">' % label + (''.join('<div class="ed%s"><a href="%s"%s><img src="%s" alt="" width="480" height="480" loading="lazy" decoding="async" /><span class="visually-hidden">%s, </span><span class="who">%s</span></a></div>' % (
                ' counted' if v.get('board') else '', v['path'], board(v), e(v['thumb'], quote=True), e(g['name']), e(v['model'])) for v in mine) or '<span class="none">none</span><button class="wish" type="button" data-wish="%s/%s" aria-label="Ask for %s by %s" aria-pressed="false" hidden><span>Ask for it</span></button><span class="wished" data-wished></span>' % (title_key(g), key, e(g['name'], quote=True), label)) + '</td>'
        rows += '<tr role="row" style="%s"><th scope="row" role="rowheader"><a href="%s">%s</a><span>%s</span></th>%s</tr>' % (tone(g), g['hub'], heading(g['name']), e(g['category']), cells)
    totals = ''.join(f'<td data-family-plays="{key}" role="cell"></td>' for key, _, _, _ in groups)
    uncounted = [g['name'] for g in CATALOG if not any(v.get('board') for v in g['versions'])]
    apps = f' {e(" and ".join(uncounted))} {"has" if len(uncounted) == 1 else "have"} no rankings, so nothing is counted there.' if uncounted else ''
    sections = ''
    for key, label, maker, items in groups:
        labels = sorted({v['model'] for _, v in items})
        lis = ''.join('<li style="%s">%s<div><h3><a href="%s">%s</a></h3><p class="kind">%s</p><p>%s</p></div></li>' % (tone(g), shot(v), v['path'], e(g['name']), e(v['model']), e(v['detail'])) for g, v in items)
        sections += f'<section id="{key}" class="family"><h2>{label} editions</h2><p>{plural(len(items), "edition", True)} in this collection {"carries" if len(items) == 1 else "carry"} a {label} label ({maker}): {e(", ".join(labels))}.</p><ol class="version-list">{lis}</ol></section>\n'
    body = f"""<section class="hero plain"><div class="hero-text"><h1>Compare AI models by the games they built</h1><p class="lead">{number(len(CATALOG), True)} ideas, {len(VERSIONS)} playable editions, grouped by the model family that wrote them: {listed}. Open two versions of the same game and see what each model made of it.</p></div></section>
<section aria-labelledby="matrix-title"><h2 id="matrix-title">Every title by model family</h2><p>Read across a row to see one idea as each family built it, or down a column to see everything one family made. Every picture opens that edition.</p><p data-wish-note hidden>An empty cell is a version nobody has built yet. Ask for the ones you would like to play: the numbers show what visitors are waiting for.</p><div class="table-wrap"><table class="matrix" role="table"><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Title</th>{head_cells}</tr></thead><tbody role="rowgroup">{rows}</tbody><tfoot data-played hidden role="rowgroup"><tr role="row"><th scope="row" role="rowheader">Games played<span>finished, on every board</span></th>{totals}</tr></tfoot></table></div>
<p class="note" data-played hidden>The numbers are finished games, counted on each edition’s rankings since <time data-since></time>. They say what visitors played, not which model is better.{apps}<span data-uncounted hidden></span></p>
<p class="note">The model names are the labels each edition carries in this collection. Editions can include later edits and follow different rules, so this is not a controlled same-prompt test, a benchmark or an endorsement by any model provider. <a href="/about.html">How to compare fairly</a>.</p></section>
{sections}"""
    extra = {'mainEntity': {'@type':'ItemList','numberOfItems':len(VERSIONS),'itemListElement':[{'@type':'ListItem','position':i+1,'name':g['name']+' — '+v['model'],'url':ORIGIN+v['path']} for i,(g,v) in enumerate(VERSIONS)]}}
    (ROOT/'models.html').write_text(page('Compare AI Models by the Games They Built | What the Ai', f'See what {listed} each made of the same game ideas: {len(VERSIONS)} free, playable browser editions listed by model family.', '/models.html', body, SHARE, extra, current='/models.html', crumb='Compare models', scripts=PLAYED + MINE + CROWD + MOVING))

def about():
    by_id = {g['id']: g for g in CATALOG}
    eg = lambda i, text: '<a href="%s">the %s %s</a>' % (by_id[i]['hub'], number(len(by_id[i]['versions'])), text)
    body = f"""<section class="hero plain"><div class="hero-text"><h1>Small ideas, different AI takes</h1><p class="lead">What the Ai is a free collection of AI-built browser games and apps, maintained by Rockochamp. It exists to make one thing easy: playing what different models built from the same idea.</p><p class="hero-links"><a class="button" href="/#games">Browse the collection</a><a href="/models.html">Compare by model</a></p></div></section>
<section><h2>What you can try</h2><p>The collection holds {number(len(CATALOG))} titles in {len(VERSIONS)} editions: arcade, rhythm, strategy, survival, racing, adventure, physics and boxing games, a life simulation, an anonymous discussion board and an experimental dashboard. Choose a model name to open its edition, or read a guide to compare controls and features first.</p><p>The model names describe the editions as labelled in this repository. They are not independent benchmark scores, endorsements by model providers or evidence that one model is universally better. Versions can include later edits and different rules; do not assume a controlled same-prompt comparison.</p></section>
<section><h2>Who is behind it?</h2><p><a href="https://github.com/Rockochamp">Rockochamp</a> maintains the project and its public <a href="{REPO}">GitHub repository</a>. You can inspect the code, read the history and <a href="{REPO}/issues">report a bug or suggest an improvement</a>. The guides describe features present in the code and are updated alongside the collection.</p><p>AI-generated artwork and music are part of the experiments too. Several game folders document their artwork, sound and implementation in their README files. The wizard in the site’s corner is the “man mage” emoji of <a href="https://github.com/twitter/twemoji">Twemoji</a>, © Twitter, Inc and other contributors, used under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p></section>
<section><h2>Playing, storage and public contributions</h2><p>The games and apps are free to open without an account. JavaScript powers their interactive features. Browser storage can retain preferences, drafts, votes, scores or the name you play under on your device; clearing it can reset those features.</p><p>A game can have the whole screen. On a computer, an Android device or an iPad, the sign in the corner of every edition has a button that gives it the screen and takes it back. No browser on an iPhone can do that, so there the site can be put on the Home Screen (Share, then “Add to Home Screen”), where it opens as an app with no browser around it. That app keeps a storage of its own: the name you play under and your results in the browser stay in the browser.</p><p>Shared rankings and the opinion board are kept by the site’s own service, which runs on Cloudflare. A name you enter in one game is the name the others use. The service keeps what you send it (a name with a result, a post, a reply or a vote) and does not store who sent it: there is no account and no cookie, and your address is only used to limit how fast one visitor can write and, on the opinion board, for the check that a person is writing. Nicknames, scores and contributions can be visible to other visitors. Avoid posting private or identifying information. When you write on the opinion board, Cloudflare Turnstile checks that a person is writing: mostly unnoticed, now and then with a box to tick. For that your browser talks to Cloudflare; a visitor who only reads is not checked. Every page except the editions of the {number(sum(g.get('audience') == 'children' for g in CATALOG))} games made for small children includes Cloudflare Web Analytics, which counts visits without cookies and without identifying anyone, and some editions load fonts or libraries from external services. The homepage also reads what your own browser has stored (which versions you opened, your best results, the days you finished a daily run) to tick off what you have played. That note never leaves your device.</p><p>The site counts how it is used, and only that. When a visit begins (and whether that page was as narrow as a phone’s), when an edition is opened or played, when a second version of the same game follows, and when a dare (“Beat my 1,240”) is sent or followed, your browser tells the site’s service, and the service adds one to that day’s number. Nothing else is kept with it: no visitor, no address and no order of events, so the numbers cannot be put together into what one person did. Whether a visit is a first one or a return is something only the note in your browser knows. The same goes for a pick: when you say which version of a game did it best, or ask for a version nobody has built yet, the service moves a number, and which one you chose is remembered on your device.</p><p>Scoreboards are casual, client-driven features. They are not verified competition results. The <a href="/apps/agi_barometer/index.html#methodology">AGI Barometer’s fixed inputs and assumptions</a> should be read before interpreting its gauges.</p></section>
<section><h2>How to compare fairly</h2><p>Try the same type of task in each edition: a short survival run, a ten-year reign or a conversation thread. Compare the clarity of controls, feedback and recovery from mistakes. Different mechanics and separate leaderboards mean raw scores are often not directly comparable.</p><p>For concrete differences, start with {eg(1, 'Cosmic Dodge editions')}, {eg(5, 'combat styles of Banana Survivors')} or {eg(4, 'interfaces for Yes! I Said It.')} The <a href="/models.html">model comparison</a> lists every edition by model family.</p></section>"""
    (ROOT/'about.html').write_text(page('About What the Ai | AI Games & Browser Experiments', 'Meet the What the Ai project: free AI-built games and apps maintained by Rockochamp. Learn how versions differ, inspect the source and understand shared features.', '/about.html', body, SHARE, kind='AboutPage', current='/about.html', crumb='About', scripts=MINE))

def numbers():
    """How the site is used: the counts the service keeps (api/src/counts.js), read by js/numbers.js. For the owner; not linked and not indexed."""
    rows = ''.join('<tr data-edition="%s"><th scope="row"><a href="%s">%s</a> <span>%s</span></th><td>–</td><td>–</td><td>–</td><td>–</td></tr>' % (key(v), v['path'], e(g['name']), e(v['model'])) for g, v in VERSIONS)
    body = f"""<section class="hero plain"><div class="hero-text"><h1>How the site is used</h1><p class="lead">The last four weeks in numbers: who came, what was opened, what was played, and how often a second version of the same game followed.</p></div></section>
<section class="numbers" aria-labelledby="numbers-total"><h2 id="numbers-total">The last 28 days</h2><p class="note" data-numbers-state role="status">Reading the numbers.</p>
<dl class="glance"><div><dt>Visits</dt><dd data-total="visits">–</dd></div><div><dt>Of them from a browser that was here before</dt><dd data-total="back">–</dd></div><div><dt>Visits that began on a phone</dt><dd data-total="phone">–</dd></div><div><dt>Editions opened</dt><dd data-total="opened">–</dd></div><div><dt>Of them played</dt><dd data-total="played">–</dd></div><div><dt>Of them a second version of the same game</dt><dd data-total="second">–</dd></div><div><dt>Dares sent</dt><dd data-total="dares">–</dd></div><div><dt>Editions opened through a dare</dt><dd data-total="dared">–</dd></div></dl>
<p class="note">A visit ends after half an hour without a page being opened. It counts as begun on a phone when its first page was no wider than 640 pixels, which is where the site changes to its narrow layout; that has been counted for a shorter time than visits, so it says of how many. An edition is counted once per visit as opened, and as played when something in it was pressed or a game was finished. A dare is a link that says “Beat my 1,240”: it is counted when someone sends one, and again when an edition is opened through one. The service keeps these numbers per day and nothing else: no visitor, no address and no order of events, so they cannot be traced back to anyone. The editions of the {number(sum(g.get('audience') == 'children' for g in CATALOG))} games for small children count like the others; it is the site’s own service that counts.</p></section>
<section class="numbers" aria-labelledby="numbers-days"><h2 id="numbers-days">Day by day</h2><div class="table-wrap"><table class="figures"><thead><tr><th scope="col">Day (UTC)</th><th scope="col">Visits</th><th scope="col">Came back</th><th scope="col">Opened</th><th scope="col">Played</th><th scope="col">Second version</th></tr></thead><tbody data-days></tbody></table></div></section>
<section class="numbers" aria-labelledby="numbers-editions"><h2 id="numbers-editions">Edition by edition</h2><p>The one opened most stands first. “Played” next to “Opened” says how many of those who opened an edition did something in it.</p><div class="table-wrap"><table class="figures"><thead><tr><th scope="col">Edition</th><th scope="col">Opened</th><th scope="col">Played</th><th scope="col">Share played</th><th scope="col">As a second version</th></tr></thead><tbody data-editions>{rows}</tbody></table></div></section>"""
    head = '<title>How the site is used | What the Ai</title>\n<meta name="robots" content="noindex" />'
    (ROOT/'numbers.html').write_text(shell(head, body, footer_more=False, scripts=COUNTS))

def side_by_side():
    """Two versions of one title in two frames (js/side.js). Without an address that names a pair, the page lists a pair per title."""
    titles = [{'name': g['name'], 'hub': g['hub'], 'color': g['color'], 'on': ink_on(g['color']),
               'versions': [{'key': key(v), 'model': v['model'], 'path': v['path']} for v in g['versions']]} for g in CATALOG if len(g['versions']) > 1]
    picks = ''.join('<li style="%s"><a href="%s"><strong>%s</strong><span>%s next to %s</span></a></li>' % (
        tone(g), pair(g), e(g['name']), e(g['versions'][0]['model']), e(g['versions'][1]['model'])) for g in CATALOG if len(g['versions']) > 1)
    pane = lambda side, label: f'<div class="pane" data-pane="{side}"><header><label><span class="visually-hidden">{label} version</span><select></select></label><a data-alone>Open on its own</a></header><iframe allow="fullscreen; gamepad; autoplay"></iframe></div>'
    body = f"""<div class="side-bar"><h1 data-side-title>Side by side</h1><p class="side-tools"><button type="button" data-swap>Swap sides</button><a data-side-guide href="/">How the versions differ</a></p></div>
<p class="side-narrow">Two versions next to each other need a wider screen than this one. <span data-side-alone hidden>Open one on its own: <a data-alone-left></a> or <a data-alone-right></a>.</span></p>
<section class="side" data-side hidden aria-label="Two versions">{pane('left', 'Left')}{pane('right', 'Right')}</section>
<section class="side-pick"><p class="lead">Two versions of one game or app, next to each other, each as its model built it. Pick a title to begin; either side can change to another version.</p><ul>{picks}</ul></section>
<script type="application/json" id="whattheai-titles">{json.dumps(titles, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')}</script>"""
    head = '<title>Two versions side by side | What the Ai</title>\n<meta name="robots" content="noindex" />'
    (ROOT/'side-by-side.html').write_text(shell(head, body, footer_more=False, scripts=SIDE))

def not_found():
    picks = ''.join('<li><a href="%s">%s</a></li>' % (g['hub'], e(g['name'])) for g in CATALOG)
    body = f"""<section class="hero plain"><div class="hero-text"><h1>That page is not here</h1><p class="lead">The address may have changed, or the game may have moved to a new edition. Everything that exists is one step from the homepage.</p><p class="hero-links"><a class="button" href="/">Go to the games</a><a href="/models.html">Compare by model</a></p></div></section>
<section><h2>All titles</h2><ul class="plain-list">{picks}</ul></section>"""
    head = '<title>Page not found | What the Ai</title>\n<meta name="robots" content="noindex" />'
    (ROOT/'404.html').write_text(shell(head, body, footer_more=False))

def build():
    editions_module()
    app_manifest()
    home()
    for g in CATALOG: guide(g)
    editions()
    models()
    about()
    numbers()
    side_by_side()
    not_found()
    print(f'Built the homepage, {len(CATALOG)} guides, model comparison, About, the numbers page, side by side, 404 and metadata for {len(VERSIONS)} versions.')

if __name__=='__main__': build()
