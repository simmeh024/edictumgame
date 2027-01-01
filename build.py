#!/usr/bin/env python3
"""Build the site in public/ from the game in game/parts (joined in game_source(), like game/source.mjs).

    npm ci              # once: installs the pinned Firebase SDK, esbuild and the fonts
    python3 build.py    # writes public/

The game is one HTML fragment: head material (title and styles), then the app div and one script.
This script turns it into a small page plus long-cached files, without changing the game's source:
  - the game's code as /assets/game.<hash>.js, with static fiction cached separately so code-only updates do not
    download all the stories again (scripts/split-content.mjs): the regions' and computer nations' long texts in
    /assets/texts.<hash>.js, before the game; the edicts' text in /assets/content.<hash>.js, which the game loads once it
    is running; and each story's letters in /assets/story-<ws|mc|xm>.<hash>.js, loaded when one is first shown
    (game/parts/js/0005-late-texts.js);
    and its styles with src/shim.css and the
    fonts' @font-face rules, minified, as /assets/app.<hash>.css, which the page adds after its first frame: the few rules
    the first page itself uses are in the page (scripts/first-styles.mjs). The names change whenever the
    content does, so Hosting lets browsers keep them for a year (firebase.json) and a returning
    player downloads only the small page until the next deploy;
  - every region's map, made at build time by the game's own generators and checked against them
    (scripts/bake-maps.mjs), each as /assets/maps-<region>.<hash>.js, so a page decodes its map instead of generating
    it, and downloads only its own region's (game_loader's '@map'); its biomes and large iron deposits go with it,
    worked out and checked the same way;
  - the game's three typefaces (Bodoni Moda, Public Sans, IBM Plex Mono; SIL Open Font License), and the
    two reading fonts a player may pick in Settings › Accessibility (Atkinson Hyperlegible Next, Lexend; the same licence),
    Latin and Latin Extended only, from the pinned Fontsource packages into /assets/fonts/, so no
    visitor's browser contacts Google for them;
  - src/stub.js in <head>: defines window.claude.use() before the game's script runs;
  - the Firebase compat SDK (app, auth, firestore), bundled from the pinned node_modules as one file,
    /assets/firebase.<hash>.js (firebase_js: without re2js, which only Firestore's Pipelines use), so the site
    needs no CDN, and loaded after the first paint (game_loader);
  - src/shim.js after the game: the Firebase-backed window.claude and the account control;
  - Firebase Performance Monitoring as /assets/perf.<hash>.js, edited so it reports no player IDs (PERF_EDITS),
    which the shim loads only for a player who allowed visit statistics;
  - the build, a hash of the page, in its meta edictum-build and in /version.json, by which an open tab
    learns that a newer one has been deployed (src/shim.js reloads it), with the commit it was made from (live_commit);
  - description, theme colour, Open Graph tags, icons and schema.org data for search engines;
  - the top of the front page as plain HTML, shown while the game's script downloads (see BOOT).

Options: --site-url https://example.org (or SITE_URL) makes og:image, og:url and the
canonical link absolute, as link previews need. --no-minify keeps the code readable for
debugging. Minifying (esbuild) and baking the maps run through Node; everything else is the Python
standard library.
"""
import argparse
import base64
import gzip
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))


def live_commit():
    """The commit the build is made from, for /version.json: c, its hash, and ct, its time in ms. The admin portal's
    release-train card (game/parts/js/2026-12-11-overview-cards.js) counts the pull requests merged into main after it,
    the ones waiting for the next slot. Nothing when git cannot say (a copy of the files without .git)."""
    try:
        r = subprocess.run(['git', 'log', '-1', '--format=%H %ct'], cwd=ROOT, capture_output=True, text=True, timeout=20)
        h = r.stdout.split()
        if r.returncode == 0 and len(h) == 2 and re.fullmatch(r'[0-9a-f]{40}', h[0]) and h[1].isdigit():
            return {'c': h[0], 'ct': int(h[1]) * 1000}
    except (OSError, subprocess.SubprocessError):
        pass
    return {}


PARTS = os.path.join(ROOT, 'game', 'parts')
# lazy pages: game/lazy/<name>.js, each fetched by the game only when its page is first shown (docs/game-source.md)
LAZY = os.path.join(ROOT, 'game', 'lazy')
LAZY_NAME = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
SRC = os.path.join(ROOT, 'src')
# The Firebase SDK every page loads before play: the compat app, auth and firestore, bundled by firebase_js into one
# long-cached file. Firestore 12 carries re2js, a regular-expression engine for three functions of its Pipelines
# queries, which the game never builds: the bundle takes src/re2js-stub.js in its place (about 38 KB of brotli less,
# 14 Dec 2026, docs/load-speed.md). The compat SDK still sets window.firebase, as the three files from node_modules did.
SDK_ENTRY = ("import firebase from 'firebase/compat/app';import 'firebase/compat/auth';import 'firebase/compat/firestore';"
             "self.firebase=firebase;")
SDK_ALIAS = {'re2js': './src/re2js-stub.js'}
# Firebase Performance Monitoring, as /assets/perf.<hash>.js: src/shim.js loads it only for a player who allowed visit
# statistics. It reports the address of the page and of everything the page downloads, so two edits keep player IDs
# out of what it sends: the page's address loses its #hash (#visit/<id>), and every other address goes through
# src/perf-url.js, which keeps only the host of other sites and blanks the IDs in Firebase's paths (nations/<uid>).
# A newer Firebase that changes either line stops the build here, rather than sending addresses unmasked.
PERF_SDK = 'firebase-performance-compat.js'
PERF_EDITS = [
    ('getUrl(){return this.windowLocation.href.split("?")[0]}',
     'getUrl(){return this.windowLocation.href.split(/[?#]/)[0]}'),
    ('url:a.name&&a.name.split("?")[0],',
     'url:a.name&&self.edictumPerfUrl(a.name),'),
]
APP_MARK = '<div id="app"></div>'
# The rivers' fingerprint. A page keeps the river network it made in the browser (game/edictum.html, rvStore) and takes it
# again only under a key that begins with this: a hash of the source the network comes from, its own section, rvBuildIt,
# the map's generators (as scripts/bake-maps.mjs cuts them) and the helpers they use. So a change to any of them has
# every page make its network afresh, once.
RV_MARK = "/*RV_SIG*/''"
RV_SOURCE = [
    ('/* ───────── Round 10, A: rivers and lakes', '\nlet RV=null'),
    ('function* rvBuildIt(', '\n/* Kept between visits'),
    ('const LEG={', '/* a stable key for per-hex randomness'),
    ('/* hex geometry for a grid', '/* older Meridian records (map version 2)'),
    ('const HEX_R=10,', '\nconst MAP=bakedMap()'),
    ('function hash(str){', '\n'),
    ('function rng(seed){', '\n'),
    ('const clamp = ', '\n'),
]
# The computer nations' laws' fingerprint. A page keeps the laws its first replay worked out in the browser
# (game/parts/js/2026-12-12-npc-laws-kept.js, npcKeep) and the next takes them up only under a key that begins with this:
# a hash of the whole game script, the code and the edicts the nations choose from, so a page of any other build
# replays every day again, once.
NPC_MARK = "/*NPC_SIG*/''"
BUILD_MARK = '__EDICTUM_BUILD__'  # the page's own build, filled in once the page is complete
# (package, its CSS files, the family name the game's styles use)
FONTS = [
    ('@fontsource-variable/bodoni-moda', ['opsz.css', 'opsz-italic.css'], 'Bodoni Moda'),
    ('@fontsource-variable/public-sans', ['wght.css', 'wght-italic.css'], 'Public Sans'),
    ('@fontsource/ibm-plex-mono', ['400.css', '500.css', '600.css'], 'IBM Plex Mono'),
    ('@fontsource-variable/cinzel', ['wght.css'], 'Cinzel'),  # Roman capitals: edicts, decrees, passports
    # the Diplomata's typefaces for passports: a browser downloads one only when a passport on screen uses it
    ('@fontsource/cormorant-garamond', ['600.css'], 'Cormorant Garamond'),
    ('@fontsource/unifrakturmaguntia', ['400.css'], 'UnifrakturMaguntia'),
    ('@fontsource/great-vibes', ['400.css'], 'Great Vibes'),
    ('@fontsource/courier-prime', ['400.css', '700.css'], 'Courier Prime'),
    ('@fontsource/bebas-neue', ['400.css'], 'Bebas Neue'),
    # Settings › Accessibility › Reading font: a browser downloads one only for a player who picks it
    ('@fontsource-variable/atkinson-hyperlegible-next', ['wght.css', 'wght-italic.css'], 'Atkinson Hyperlegible Next'),
    ('@fontsource-variable/lexend', ['wght.css'], 'Lexend'),
]
PRELOAD = ['bodoni-moda-latin-opsz-normal', 'public-sans-latin-wght-normal']  # used on the first screen

TITLE = 'Edictum'
DESCRIPTION = ('Edictum is a free multiplayer nation simulator. Found a nation, rule on the edicts that reach your desk, '
               'claim land on a shared map, and trade, ally or go to war with other players.')
OG_ALT = 'The Edictum seal beside the words: Edictum, a nation simulator.'
# What #app holds until the game draws itself, which takes as long as its script takes to download. A
# newcomer sees the top of the front page as the game will draw it (hmView): its headline and counters, the founding form
# (EARLY), then what Edictum is, with the copy read from the game's HOME_H1, HOME_SUB, HOME_LEDE, HOME_FEATS and HOME_FREE; the live
# figures fill in once the game has loaded. A returning player (src/stub.js marks
# them) sees the plain loading screen instead. Anything that does not run the game's script (search
# engines, link previews, Google's review of the sign-in branding) gets what Edictum is and where its
# privacy notice and terms are.
LEGAL = ('<p class="boot-legal"><a href="/privacy">Privacy notice</a> · <a href="/terms">Terms of use</a> · '
         '<a href="/pricing">Prices</a> · <a href="/refunds">Refund policy</a> · '
         '<a href="/privacidad" lang="es">Aviso de privacidad</a> · <a href="/terminos" lang="es">Términos de uso</a></p>')
# The founding form as the game draws it (hmQuickCard, hmPreviewHTML), in the page from its first paint, so that a newcomer can
# fill it in while the game downloads (src/early-form.js, written after it; docs/load-speed.md, "Ready to play sooner").
# Hidden until that script shows it: without scripts it could do nothing, and it is for newcomers alone. What needs the
# game keeps its room: the flag's frame, the Regenerate button (there but not to be seen), the line of the capital and
# motto. The names it suggests and the types of state are the game's own lists. test/early-form.test.mjs holds the words
# and the way to each field equal to the game's, by which the game lays its page round the field being typed in (hmLay).
EARLY = ('<section class="hm-qf" id="ef" aria-labelledby="ef-h" hidden><form id="ef-form" novalidate>'
         '<div class="hm-qf-top"><h2 class="hm-qf-h" id="ef-h">Found your nation</h2>'
         '<p class="hm-qf-reg">In <b id="ef-reg">the recommended region</b> <button type="button" class="linkish" data-ef="region">Change region</button></p></div>'
         '<div class="hm-pv"><div class="hm-pv-fw"><div class="flag-frame hm-pv-flag"><svg viewBox="0 0 300 200" aria-hidden="true"></svg></div></div>'
         '<div class="hm-pv-id"><div class="hm-pv-row"><p class="hm-pv-pre">Your future nation · The <span id="ef-pre">Republic</span> of</p>'
         '<span class="hm-regen ef-gone" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14"></svg>Regenerate</span></div>'
         '<p class="hm-pv-nm"><span id="ef-nm"></span><span class="hm-lock ef-gone" aria-hidden="true"></span></p>'
         '<p class="hm-pv-reg">Its flag, capital and motto are being drawn up…</p><p class="hm-pv-mot ef-gone" aria-hidden="true">“Motto” · Leader · the currency · the animal</p>'
         '<dl class="hm-pv-fr"><div><dt>Civil rights</dt><dd>—</dd></div><div><dt>Economy</dt><dd>—</dd></div><div><dt>Political freedom</dt><dd>—</dd></div></dl></div></div>'
         '<div class="hm-qf-f"><div class="field"><label for="ef-name">Name of your nation</label><div class="name-row">'
         '<input class="input" id="ef-name" maxlength="40" autocomplete="off" required><button type="button" class="btn ghost" data-ef="suggest">Suggest</button></div></div>'
         '<div class="field"><label for="ef-type">Type of state</label><select class="input" id="ef-type" autocomplete="off">%(types)s</select></div></div>'
         '<p class="err" id="ef-err" role="alert" hidden>Give your nation a name of at least two characters.</p>'
         '<button class="btn big hm-go-q" type="submit" id="ef-go"><span class="hm-go-t">Quick Found</span><span class="hm-go-s" aria-hidden="true">Start playing in seconds →</span></button>'
         '<div class="hm-qf-alt"><button class="btn ghost hm-go-c" type="button" id="ef-own" data-ef="custom">Customize first</button><p class="hm-qf-free">Free to play · No account needed</p></div>'
         '<p class="hint hm-qf-legal found-legal">%(legal)s</p></form></section>')
LOADING = ('<p class="boot-load" role="status">Loading the game…</p>'
           '<noscript><p class="boot-load">Edictum needs JavaScript to run.</p></noscript>')
STAT = '<div class="hm-stat"><dt class="hm-stat-l">%s</dt><dd class="hm-stat-v">—</dd></div>'
BOOT = ('<div id="app"><div class="found hm home-static">'
        '<header class="found-head hm-head"><span class="wordmark">Edictum</span><span class="brand-sub">A nation simulator</span></header>'
        '<section class="hm-live" aria-label="Live activity"><p class="hm-live-l"><span class="hm-dot" aria-hidden="true"></span>Live activity</p>'
        '<p class="hm-live-t"><span class="hm-live-e hm-dim">Gathering the latest news…</span></p></section>'
        '<div class="hm-main"><div class="hm-col hm-col-a"><div class="hm-hero"><p class="eyebrow">A free multiplayer nation simulator</p>'
        '<h1 class="display hm-h1">%(h1)s</h1><p class="lede hm-sub">%(sub)s</p></div>'
        '<dl class="hm-stats" aria-busy="true">' + ''.join(STAT % l for l in ('Player nations founded', 'Nations active in the past 24 hours',
                                                                          'Edicts decided in the past 24 hours')) + '</dl>'
        + EARLY + LOADING + '<script>%(early)s</script></div>'
        '<section class="hm-more"><h2 class="hm-more-h">What you do in Edictum</h2><p class="lede">%(lede)s</p><ul class="hm-feats">%(feats)s</ul>'
        '<p class="hm-free">%(free)s</p></section></div>'
        + LEGAL + '</div>'
        '<main class="boot"><img class="boot-seal" src="/favicon.svg" alt="" width="72" height="72">'
        '<p class="boot-mark">Edictum</p><p class="boot-sub">%(desc)s</p><span class="boot-rule" aria-hidden="true"></span>'
        '<p class="boot-load" role="status">Opening your nation…</p>'
        '<noscript><p class="boot-load">Edictum needs JavaScript to run.</p></noscript>' + LEGAL + '</main></div>')


# origins every visit talks to soon after load (sign-in, then Firestore): connecting early saves a round trip each
PRECONNECT = ['https://identitytoolkit.googleapis.com', 'https://firestore.googleapis.com']

# The Content-Security-Policy of every page, as a <meta> (with_csp): the hashes of the pages' own inline scripts
# change with each build, which firebase.json's fixed headers could not follow. Scripts run only from this site,
# the inline scripts the build wrote (by hash), Google's sign-in (apis.google.com, which Firebase's pop-up sign-in
# loads), Google Analytics (only after the player allows it: src/shim.js) and Paddle (the Shop). So a player's
# words that slipped past the game's escaping still could not run as script. Styles stay open to inline ones (the
# game sets style attributes everywhere); images may come from anywhere over https (none is ever a script).
# 127.0.0.1 and localhost are the emulators' (the tests'); a page served from the site cannot use them for harm.
# A YouTube video or Spotify track in a board post plays in its own frame (youtube-nocookie.com, open.spotify.com),
# loaded only when the reader presses play (game/parts/js/2026-12-15-board-features.js).
CSP = [
    ('default-src', ["'self'"]),
    ('script-src', ["'self'", 'https://apis.google.com', 'https://www.googletagmanager.com', 'https://*.googletagmanager.com',
                    'https://cdn.paddle.com']),
    ('style-src', ["'self'", "'unsafe-inline'", 'https://cdn.paddle.com']),
    ('img-src', ["'self'", 'data:', 'blob:', 'https:']),
    ('font-src', ["'self'", 'data:']),
    ('media-src', ["'self'", 'data:', 'blob:']),
    ('connect-src', ["'self'", 'https://*.googleapis.com', 'https://*.cloudfunctions.net', 'https://*.run.app',
                     'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com',
                     'https://*.paddle.com', 'https://api.github.com', 'https://www.google.com',
                     'https://apis.google.com',  # Google sign-in's loader pings it (gen_204)
                     'http://127.0.0.1:*', 'http://localhost:*', 'ws://127.0.0.1:*', 'ws://localhost:*']),
    ('frame-src', ["'self'", 'https://*.firebaseapp.com', 'https://*.web.app', 'https://apis.google.com',
                   'https://accounts.google.com', 'https://*.paddle.com',
                   'https://www.youtube-nocookie.com', 'https://open.spotify.com',
                   'http://127.0.0.1:*', 'http://localhost:*']),  # the Auth emulator's sign-in frame
    ('worker-src', ["'self'", 'blob:']),
    ('manifest-src', ["'self'"]),
    ('object-src', ["'none'"]),
    ('base-uri', ["'self'"]),
    ('form-action', ["'self'"]),
]
INLINE_SCRIPT = re.compile(r'<script(\s[^>]*)?>(.*?)</script>', re.S | re.I)
NOT_JS = re.compile(r'''\bsrc\s*=|\btype\s*=\s*["']?application/(ld\+)?json''', re.I)


def with_csp(page):
    """The page with its Content-Security-Policy as the first thing after <meta charset>, so it covers every script
    after it: each inline script (not a data block such as the JSON-LD) by the hash of its exact text."""
    hashes = []
    for attrs, body in INLINE_SCRIPT.findall(page):
        if attrs and NOT_JS.search(attrs):
            continue
        h = "'sha256-%s'" % base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode('ascii')
        if h not in hashes:
            hashes.append(h)
    policy = '; '.join('%s %s' % (k, ' '.join(v + hashes if k == 'script-src' else v)) for k, v in CSP)
    m = re.search(r'<meta charset="utf-8">', page, re.I)
    if not m:
        fail('a page without <meta charset="utf-8"> cannot carry its Content-Security-Policy')
    return page[:m.end()] + '\n<meta http-equiv="Content-Security-Policy" content="%s">' % html.escape(policy, quote=False) + page[m.end():]


# the longest the loader holds the game's own script back for the stub's early reads (src/stub.js, early): reading the
# kept rivers is tens of milliseconds where making them again is about half a second on a phone
EARLY_MS = 600


def game_loader(scripts, wait_from=None, late=None, tests=None, sheet=None):
    """An inline script that loads the game's scripts after the front page has painted: at the first frame it
    starts their downloads (preload), and once the fonts are in (at most 1.5 s) and one more frame is painted it
    adds them, in order (async=false). Compiling the game blocks the page for seconds on a phone, so the front
    page's own text must be on screen first. A tab in the background (no frames) adds them at once, and so
    does the load event, at the latest. A failed download of one marked True shows the loader's retry message
    (window.__edictum.bootError). One with a third entry 'fr' or 'es' loads only when the game is set to French or
    Spanish (the game's LANG_KEY, statehood.lang.v1, in this browser). One with '@reach' loads only in a tab that is in the
    Forbidden Reach, decided as the game decides REG: an observing tab by the region it observes, an admin's player
    view by that player's region, otherwise a tester's tab (edictum.fr, FR_IN in the game).

    One with '@map' is a region's map (maps-<region>.<hash>.js): only the region this tab will show is loaded, decided
    as the game decides REG (0020-forbidden-reach.js: FR_IN, HOME_REG, OBS, PV): the Reach in a tester's tab (its map is
    the '@reach' file), else the region observed or seen in an admin's player view, else this browser's nation's region,
    the region chosen for founding, a recruiting link's, or FIRST_REG. Should the two ever disagree, the game generates
    its map, as it does without the file, a second or two on a phone. Which one is decided at the first frame, after the
    first paint, since it reads the saved nation. The addresses of them all are window.__edictum.mapUrls, by which the
    front page's region browser fetches another region's map when it shows it (hmGeoOf).

    One with '@regx' is a lazy region's details (regx-<region>.<hash>.js, scripts/split-regions.mjs), loaded by the same
    choice of region as the map, and needed: should it fail, the loader says so. A page whose region the loader did not
    foresee fetches its region's at once (regxFill in the game).

    late, the text files the game loads itself once it runs ({'main': content, 'ws'/'mc'/'xm'/'nu': a story's}), as
    window.__edictum.lateUrls (game/parts/js/0005-late-texts.js).

    wait_from, the game's own script: it and those after it are added once the stub's early reads are done
    (window.__edictum.early: the kept rivers and computer nations' laws from IndexedDB, the last visit's typefaces), or
    after EARLY_MS, while the ones before it (Firebase, the map, the story text) are added at once. A returning player's
    scripts all come from the browser's cache, so without the wait the game ran before those reads were in, made its
    rivers again and laid its first page out again as the faces came.

    tests, the address of the tests' copy of the game (players_game): it takes the place of wait_from where a browser test
    set window.EDICTUM_PROBE before the page loaded, and nowhere else.

    wait_from also waits for one painted frame (F), whatever started the loader: the load event can come before the first frame when
    everything is in the browser's cache, and once game.js runs nothing is painted until the game has drawn itself. A tab
    in the background, which has no frames, does not wait, and EARLY_MS caps this wait too.

    sheet, the game's stylesheet: the page carries the first page's own styles (first_styles), so app.css is added at the
    first frame too, before the scripts' downloads start, and wait_from waits for it however long it takes: the game reads
    colours and sizes from it as it draws. A failed download lets the game run without it, as a <link> in the page would."""
    # the list stays a plain "var L=[[…]]," (test/startup-e2e.mjs reads it there); the filters come after it
    return ('(function(){var L=%s,W=%s,d=document,E=window.__edictum,U={},X={},F,P,R,K=%s,Q;%sE.lateUrls=%s;L.forEach(function(x){if(x[2]==="@map")'
            'U[x[0].split("/maps-")[1].split(".")[0]]=x[0];if(x[2]==="@regx")X[x[0].split("/regx-")[1].split(".")[0]]=x[0]});E.mapUrls=U;function ok(r){return !!U[r]||r==="forbidden"}'
            'function ss(k){try{return sessionStorage.getItem(k)}catch(e){return null}}'
            'function reg(){var o=ss("edictum.observe"),p=ss("edictum.pview"),h="meridian",l,n,r,m;'
            'if(ss("edictum.fr")==="1"&&!o&&!p)return "forbidden";'
            'try{l=localStorage;n=JSON.parse(l.getItem("statehood.nation.v1")||"null");if(n&&typeof n==="object"&&n.name){if(typeof n.reg==="string"&&ok(n.reg))h=n.reg}'
            'else{r=l.getItem("statehood.region");if(!r)try{m=JSON.parse(l.getItem("edictum.recruitBy.v1")||"null");var u=new URL(location.href);'
            'r=u.searchParams.has("recruit")&&u.searchParams.get("rg")||m&&typeof m.g==="string"&&m.g||""}catch(e){r=""}'
            'h=r&&ok(r)?r:U.greywater&&!/^(127\\.0\\.0\\.1|localhost)$/.test(location.hostname)?"greywater":"meridian"}}catch(e){}'
            'if(o&&ok(o)&&o!==h)return o;m=p&&/^([\\w-]{1,128})\\|([a-z0-9-]{1,40})$/.exec(p);return m&&ok(m[2])?m[2]:h}'
            'function pick(){if(!P)P=L.filter(function(x){if(!x[2])return 1;try{if(x[2]==="@map"){if(R==null)R=reg();return U[R]===x[0]}'
            'if(x[2]==="@regx"){if(R==null)R=reg();return X[R]===x[0]}'
            'if(x[2]==="@reach"){var s=sessionStorage,'
            'o=s.getItem("edictum.observe"),p=s.getItem("edictum.pview");return o?o==="forbidden":p?/\\|forbidden$/.test(p):s.getItem("edictum.fr")==="1"}'
            'return localStorage.getItem("statehood.lang.v1")===x[2]}'
            'catch(e){return x[2]==="@map"&&x[0]===U.meridian}});return P}'
            'function css(){if(css.d||!K)return;css.d=1;var l=d.createElement("link");l.rel="stylesheet";l.href=K;'
            'l.onload=l.onerror=function(){K=0;if(Q)Q()};d.head.appendChild(l)}'
            'function pre(){if(pre.d)return;pre.d=1;css();pick().forEach(function(x){var l=d.createElement("link");'
            'l.rel="preload";l.as="script";l.href=x[0];d.head.appendChild(l)})}'
            'function add(x){var s=d.createElement("script");s.src=x[0];s.async=false;if(x[1])s.onerror=function(){E.bootError()};'
            'd.body.appendChild(s)}'
            'function go(){if(go.d)return;go.d=1;pre();E.loading=1;var A=pick(),i=0,w=0;for(;i<A.length&&A[i][0]!==W;i++)add(A[i]);'
            'function rest(){if(K){Q=rest;return}if(w)return;w=1;for(;i<A.length;i++)add(A[i])}'
            'function seen(){if(F||d.hidden||!window.requestAnimationFrame)rest();else frame(rest)}'
            'if(i<A.length){if(E.early)try{E.early(seen)}catch(e){seen()}else seen();setTimeout(rest,%d)}}'
            'function frame(f){requestAnimationFrame(function(){setTimeout(f,0)})}'
            'if(d.hidden||!window.requestAnimationFrame)go();else{frame(function(){F=1;pre()});'
            'var f=d.fonts&&d.fonts.ready?Promise.race([d.fonts.ready,new Promise(function(r){setTimeout(r,1500)})]):Promise.resolve();'
            'f.then(function(){frame(go)});setTimeout(go,3000);window.addEventListener("load",go)}})();'
            % (json.dumps([[x[0], bool(x[1])] + list(x[2:]) for x in scripts]), json.dumps(wait_from), json.dumps(sheet or 0),
               'if(typeof window.EDICTUM_PROBE==="function"){L.forEach(function(x){if(x[0]===W)x[0]=%s});W=%s}' % ((json.dumps(tests),) * 2) if tests else '',
               json.dumps(late or {}, sort_keys=True, separators=(',', ':')), EARLY_MS))


def font_preloader(urls):
    """An inline script that preloads the first screen's fonts, unless the browser reckons the connection slow (2G or
    3G, or Data Saver on). There the fonts would share the line with the page itself. They still come, a moment later,
    when the page's own styles ask for them (font-display: swap). A browser that makes no estimate (Safari, Firefox) preloads them, as every browser did."""
    return ('(function(){var c=navigator.connection;if(c&&(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType)))return;'
            '%s.forEach(function(u){var l=document.createElement("link");l.rel="preload";l.as="font";l.type="font/woff2";'
            'l.crossOrigin="anonymous";l.href=u;document.head.appendChild(l)})})();' % json.dumps(urls))


def fail(msg):
    sys.exit('build.py: ' + msg)


# the files the service worker may serve from its cache: the same rule as FIXED in src/push-sw.js (test/sw-cache.test.mjs
# holds them together). Only files whose name settles their content: hashed assets, fonts and the versioned SDK.
SW_FIXED = re.compile(r'^/assets/(?:fonts/)?[\w.-]+\.[0-9a-f]{10}\.(?:js|css|woff2)$|^/vendor/firebase/[0-9][\w.-]*/[\w.-]+\.js$', re.ASCII)


def service_worker(out, build, cache, core):
    """src/push-sw.js with this build written into its CFG: the build's id, whether it keeps a cache (SW_CACHE=off at
    deploy: the kill switch, a worker that deletes its caches and serves nothing), the files every player loads (core)
    and every file of the build it may cache (all), as addresses."""
    files = sorted('/' + os.path.relpath(os.path.join(d, f), out).replace(os.sep, '/') for d, _, fs in os.walk(out) for f in fs)
    # never the tests' copy of the game (players_game), which no player's page asks for
    files = [u for u in files if SW_FIXED.match(u) and not u.startswith('/assets/game-test.')]
    missing = [u for u in core if u not in files]
    if missing:
        fail('the service worker\'s core files are not among those it may cache: %s' % ', '.join(missing))
    src = read(os.path.join(SRC, 'push-sw.js'))
    m = re.search(r'/\*CFG\*/.*?/\*CFG\*/', src)
    if not m:
        fail('src/push-sw.js no longer marks its CFG')
    cfg = {'b': build, 'cache': bool(cache), 'core': core if cache else [], 'all': files if cache else []}
    return src[:m.start()] + '/*CFG*/' + json.dumps(cfg, separators=(',', ':')) + '/*CFG*/' + src[m.end():]


def read(path, mode='r'):
    with open(path, mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f:
        return f.read()


PART_NAME = re.compile(r'^[0-9a-z][0-9a-z.-]*$')


def game_parts(root=PARTS):
    """The game's source files in the order they are joined (game/source.mjs has the same rule and says why):
    page/head.html, css/* by name, page/mid.html, js/* by name, page/tail.html."""
    def listed(d, ext):
        out = []
        for f in os.listdir(os.path.join(root, d)):
            if f.startswith('.'):
                continue
            if not f.endswith(ext) or not PART_NAME.match(f[:-len(ext)]):
                fail('game/parts/%s/%s: a part\'s name is lowercase letters, digits, dots and dashes, ending in %s' % (d, f, ext))
            out.append(d + '/' + f)
        return sorted(out)
    return ['page/head.html'] + listed('css', '.css') + ['page/mid.html'] + listed('js', '.js') + ['page/tail.html']


def game_source(root=PARTS):
    """The whole game page (what game/edictum.html was), joined from game/parts."""
    return ''.join(read(os.path.join(root, f)) for f in game_parts(root))


def build_source():
    """The game as the build reads it: game_source() with the parts added after 19 December 2026 marked as the lazy
    section "after", unless they opt out (scripts/lazy-default.mjs; docs/game-source.md › Where a change goes). Only
    the markers are added, so it is game_source() again once they are taken out, which this checks."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'lazy-default.mjs')], capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to read the game. Run npm ci first.')
    if r.returncode:
        fail('could not read the game\'s parts:\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    src = r.stdout.decode('utf-8')
    if re.sub(r'/\*@lazy after\*/\n|\n/\*@lazy-end\*/', '', src) != re.sub(r'/\*@lazy after\*/\n|\n/\*@lazy-end\*/', '', game_source()):
        fail('scripts/lazy-default.mjs read the parts differently from game_source()')
    return src


def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb' if isinstance(data, bytes) else 'w', **({} if isinstance(data, bytes) else {'encoding': 'utf-8'})) as f:
        f.write(data)


def firebase_version():
    pkg = os.path.join(ROOT, 'node_modules', 'firebase', 'package.json')
    if not os.path.exists(pkg):
        fail('node_modules/firebase is missing. Run "npm ci" first.')
    have = json.loads(read(pkg))['version']
    want = json.loads(read(os.path.join(ROOT, 'package.json')))['dependencies']['firebase']
    if have != want:
        fail('node_modules has firebase %s but package.json pins %s. Run "npm ci".' % (have, want))
    return have


def split_game(src):
    """The game is <title>, <meta>, <link> and <style> (head material), then the app div and one script."""
    if src.count(APP_MARK) != 1:
        fail('expected exactly one %s in the game file' % APP_MARK)
    head, body = src.split(APP_MARK)
    if '<script' in head.lower():
        fail('the game has a script before the app div; build.py expects all of it after')
    if body.count('<script>') != 1 or body.count('</script>') != 1 or not body.rstrip().endswith('</script>'):
        fail('expected the game to end with exactly one inline <script>')
    return head.strip(), (APP_MARK + body).strip()


def js_text(script, name):
    """A constant of the game's that holds one string in single quotes, as text."""
    m = re.search(r"\bconst %s='((?:[^'\\\n]|\\.)*)';" % name, script)
    if not m:
        fail('the game has no %s constant; build.py writes it into the page' % name)
    return re.sub(r'\\(.)', r'\1', m.group(1))


def home_copy(script):
    """The front page's heading copy, from the game's own constants (see "the front page" in the game)."""
    m = re.search(r"\bconst HOME_FEATS=\[(.*?)\];", script)
    feats = re.findall(r"\['([a-z]+)','((?:[^'\\]|\\.)*)'\]", m.group(1)) if m else []
    if not feats:
        fail('the game has no HOME_FEATS list of [icon, text] pairs; build.py writes it into the page')
    e = lambda s: html.escape(s, quote=False)
    return {
        'lede': e(js_text(script, 'HOME_LEDE')),
        'feats': ''.join('<li><span class="hm-ic ai-%s" aria-hidden="true"></span>%s</li>' % (k, e(re.sub(r'\\(.)', r'\1', t)))
                         for k, t in feats),
        'free': e(js_text(script, 'HOME_FREE')),
        'h1': e(js_text(script, 'HOME_H1')),
        'sub': e(js_text(script, 'HOME_SUB')),
        'legal': js_text(script, 'HOME_LEGAL'),
        'types': ''.join('<option value="%s"%s>%s</option>' % (e(t), ' selected' if t == 'Republic' else '', e(t)) for t in js_list(script, 'PRETITLES')),
    }


def js_list(script, name):
    """The strings of one of the game's own lists, const NAME = ['…', '…'];"""
    m = re.search(r"\bconst %s ?= ?\[(.*?)\];" % name, script, re.S)
    got = re.findall(r"'((?:[^'\\]|\\.)*)'", re.sub(r'/\*.*?\*/', '', m.group(1), flags=re.S)) if m else []
    if not got:
        fail('the game has no list %s; build.py writes it into the page' % name)
    return [re.sub(r'\\(.)', r'\1', s) for s in got]


def early_script(script, minify):
    """src/early-form.js with one in three of the names the game suggests (NAME_IDEAS; all of them weigh 2 KB, in a page
    that has to stay under 13): the script of the form the page comes with (EARLY)."""
    names = js_list(script, 'NAME_IDEAS')
    if any(not re.fullmatch(r'[A-Z][a-z]{2,20}', n) for n in names):
        fail('a name in NAME_IDEAS is more than one plain word; src/early-form.js parts them at the spaces')
    js = inline_js(os.path.join(SRC, 'early-form.js'), minify)
    if js.count('__EF_NAMES__') != 1:
        fail('src/early-form.js no longer has __EF_NAMES__ once')
    return js.replace('__EF_NAMES__', ' '.join(names[::3]))


def rv_sig(script):
    """The rivers' fingerprint (RV_MARK): 12 hex digits of the hash of the source in RV_SOURCE."""
    parts = []
    for a, b in RV_SOURCE:
        i = script.find(a)
        j = script.find(b, i + len(a)) if i >= 0 else -1
        if i < 0 or j < 0:
            fail('the game no longer has "%s" … "%s" for the rivers\' fingerprint; update RV_SOURCE in build.py' % (a, b.strip()))
        parts.append(script[i:j])
    return hashlib.sha256('\n'.join(parts).encode('utf-8')).hexdigest()[:12]


def inline_js(path, minify):
    js = esbuild(read(path), 'js', minify)
    if '</script' in js.lower():
        fail(path + ' must not contain "</script"')
    return js.strip()


INFLATE = ("const r=require('esbuild').buildSync({stdin:{contents:\"import{inflateSync}from'fflate';"
           "self.edictumInflate=inflateSync;\",resolveDir:process.cwd()},bundle:true,format:'iife',minify:true,"
           "write:false,charset:'utf8',logLevel:'error'});process.stdout.write(r.outputFiles[0].text);")


FIREBASE = ("const [entry,alias]=JSON.parse(process.argv[1]);const r=require('esbuild').buildSync({stdin:{contents:entry,"
            "resolveDir:process.cwd()},bundle:true,format:'iife',minify:true,write:false,charset:'utf8',alias,"
            "logLevel:'error'});process.stdout.write(r.outputFiles[0].text);")


def firebase_js():
    """The Firebase compat SDK (SDK_ENTRY) as one script from the pinned node_modules/firebase, with SDK_ALIAS's stand-ins.
    It keeps the SDK's licence notices (esbuild moves them to the end of the file)."""
    for need in ('firebase', 'esbuild'):
        if not os.path.isdir(os.path.join(ROOT, 'node_modules', need)):
            fail('node_modules/%s is missing. Run "npm ci" first.' % need)
    try:
        r = subprocess.run(['node', '-e', FIREBASE, json.dumps([SDK_ENTRY, SDK_ALIAS])], capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to bundle the Firebase SDK')
    if r.returncode:
        fail('esbuild could not bundle the Firebase SDK:\n%s' % r.stderr.decode('utf-8', 'replace')[-2000:])
    js = r.stdout.decode('utf-8')
    if 'RE2JSSyntaxException' in js:
        fail('the Firebase bundle still holds re2js: did Firestore stop importing it as "re2js"? (SDK_ALIAS)')
    return js


def inflate_js():
    """fflate's synchronous inflate (about 3 KB) as self.edictumInflate, for src/shim.js: nations/ records are
    stored deflated (field z) and the game reads them synchronously."""
    if not os.path.isdir(os.path.join(ROOT, 'node_modules', 'fflate')):
        fail('node_modules/fflate is missing. Run "npm ci" first.')
    try:
        r = subprocess.run(['node', '-e', INFLATE], capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to bundle fflate')
    if r.returncode:
        fail('esbuild could not bundle fflate:\n%s' % r.stderr.decode('utf-8', 'replace')[-2000:])
    return r.stdout.decode('utf-8').strip()


ESBUILD = ("const s=[];process.stdin.on('data',d=>s.push(d)).on('end',()=>{"
           "const r=require('esbuild').transformSync(Buffer.concat(s).toString('utf8'),"
           "{loader:process.argv[1],minify:true,charset:'utf8',logLevel:'error'});process.stdout.write(r.code);});")


def ca_config_public():
    """The Citadel Ares entries players may see, as JSON for the game (game/parts/js/2026-12-12-ca-config.js)."""
    r = subprocess.run(['node', os.path.join(ROOT, 'functions', 'ca-config-core.js'), '--public'], capture_output=True, cwd=ROOT)
    if r.returncode != 0:
        fail('functions/ca-config-core.js --public failed: ' + r.stderr.decode('utf-8', 'replace')[-600:])
    pub = json.loads(r.stdout.decode('utf-8'))
    with open(os.path.join(ROOT, 'functions', 'ca-config.json'), encoding='utf-8') as f:
        secret = [k for k, e in json.load(f).get('entries', {}).items() if e.get('secret') is True]
    leak = [k for k in secret if k in pub]
    if leak or any('secret' in e for e in pub.values()):
        fail('a Citadel Ares number players must not see would reach the game: ' + ', '.join(leak or ['a secret field']))
    return json.dumps(pub, separators=(',', ':'), ensure_ascii=False)


def esbuild(text, loader, minify):
    """Minify JavaScript or CSS with the pinned esbuild (through Node, the same on every system)."""
    if not minify:
        return text
    if not os.path.isdir(os.path.join(ROOT, 'node_modules', 'esbuild')):
        fail('node_modules/esbuild is missing. Run "npm ci" first.')
    try:
        r = subprocess.run(['node', '-e', ESBUILD, loader], input=text.encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to minify (or pass --no-minify)')
    if r.returncode:
        fail('esbuild could not minify the %s:\n%s' % (loader, r.stderr.decode('utf-8', 'replace')[-2000:]))
    return r.stdout.decode('utf-8')


def hashed(out, name, ext, data):
    """Write public/assets/<name>.<hash>.<ext> and return its address."""
    raw = data if isinstance(data, bytes) else data.encode('utf-8')
    fn = '%s.%s.%s' % (name, hashlib.sha256(raw).hexdigest()[:10], ext)
    write(os.path.join(out, 'assets', fn), raw)
    return '/assets/' + fn


def perf_js(minify):
    """src/perf-url.js, then the Performance Monitoring SDK with PERF_EDITS made, as one script."""
    p = os.path.join(ROOT, 'node_modules', 'firebase', PERF_SDK)
    if not os.path.exists(p):
        fail('node_modules/firebase/%s is missing' % PERF_SDK)
    sdk = read(p)
    for old, new in PERF_EDITS:
        if sdk.count(old) != 1:
            fail('%s no longer has %r exactly once: find that line in this Firebase version and update PERF_EDITS, '
                 'so its reports keep leaving player IDs out' % (PERF_SDK, old))
        sdk = sdk.replace(old, new)
    sdk = re.sub(r'\s*//# sourceMappingURL=\S+\s*$', '', sdk)
    return inline_js(os.path.join(SRC, 'perf-url.js'), minify) + '\n' + sdk.strip() + '\n'


def split_content(script):
    """Acorn extracts only literal text in static catalogs, leaving their closures in the game: {code, content (the core
    texts, before the game), late ({group: a file's script}, loaded by the game itself)}. LATE_AUDIT=1 lists every
    top-level binding as a place a placeholder may have been copied to (a test build: see 0005-late-texts.js)."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'split-content.mjs')] + (['--audit'] if os.environ.get('LATE_AUDIT') == '1' else []),
                           input=script.encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to split the game content. Run npm ci first.')
    if r.returncode:
        fail('could not split the game content (run npm ci first):\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    return json.loads(r.stdout)


def players_game(script):
    """The game's finished script without the browser tests' windows into it (scripts/test-windows.mjs;
    docs/game-source.md, "The players' file and the tests' file"): what a player downloads."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'test-windows.mjs')],
                           input=script.encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to take the test windows out of the game. Run npm ci first.')
    if r.returncode:
        fail('could not take the test windows out of the game:\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    res = json.loads(r.stdout)
    print('build.py: %d test windows and the %d functions only they use (%d KB as written) left out of the players\' game' % (
        res['windows'], len(res['functions']), res['chars'] // 1024))
    return res['code']


def first_styles(css, body, minify):
    """The rules of the game's stylesheet that the page can show before the game runs (scripts/first-styles.mjs), for the
    page itself: the front page and the loading screen are painted as soon as the page is in, not once app.css is."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'first-styles.mjs')],
                           input=json.dumps({'css': css, 'html': body}).encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to pick the first page\'s styles. Run npm ci first.')
    if r.returncode:
        fail('could not pick the first page\'s styles:\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    got = json.loads(r.stdout)
    if '</style' in got['css'].lower():
        fail('the first page\'s styles hold a </style, which would end them in the page')
    picked = esbuild(got['css'], 'css', minify).strip()
    print('build.py: the page carries %d of the stylesheet\'s %d rules (%.1f KB)' % (got['kept'], got['of'], len(picked.encode('utf-8')) / 1000))
    return picked


def split_regions(script):
    """The lazy regions (scripts/split-regions.mjs; docs/game-source.md, "Lazy regions"): {code: the game's script with
    only what a page may show of a region it is not in, files: {region: the file with the rest}}."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'split-regions.mjs')],
                           input=script.encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to split the lazy regions')
    if r.returncode:
        fail('could not split the lazy regions:\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    return json.loads(r.stdout)


def bake_maps(script, reach=False):
    """Every region's map, made by the game's own generators and checked hex for hex against them
    (scripts/bake-maps.mjs), as {region: a script that adds its map to window.__edictum.maps}, one file each (a page
    loads its own region's before the game runs: game_loader's '@map'). With reach, the Forbidden Reach's map alone, as
    such a script (loaded only by a page in the Reach: game_loader's '@reach')."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'bake-maps.mjs'), '--reach' if reach else '--split'],
                           input=script.encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to bake the maps')
    if r.returncode:
        fail('could not bake the maps:\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    out = r.stdout.decode('utf-8')
    return out if reach else json.loads(out)


def fonts_css(out):
    """The @font-face rules for the game's typefaces, Latin and Latin Extended, with each font file
    copied to /assets/fonts/ under a name that carries its hash. Returns (css, preload addresses)."""
    rules, preload = [], []
    for pkg, files, family in FONTS:
        base = os.path.join(ROOT, 'node_modules', *pkg.split('/'))
        if not os.path.isdir(base):
            fail('node_modules/%s is missing. Run "npm ci" first.' % pkg)
        for f in files:
            for name, body in re.findall(r'/\*\s*([a-z0-9-]+)\s*\*/\s*@font-face\s*\{([^}]*)\}', read(os.path.join(base, f))):
                m = re.search(r'url\(\./files/([^)]+\.woff2)\)', body)
                if not m or not re.search(r'-latin(-ext)?-', name):
                    continue
                url = hashed(out, 'fonts/' + m.group(1)[:-len('.woff2')], 'woff2', read(os.path.join(base, 'files', m.group(1)), 'rb'))
                body = re.sub(r"font-family:\s*'[^']*'", "font-family: '%s'" % family, body)
                body = re.sub(r",\s*url\(\./files/[^)]+\.woff\)\s*format\('woff'\)", '', body)  # the woff2 is enough
                rules.append('@font-face {%s}' % body.replace(m.group(0), 'url(%s)' % url).strip())
                if name in PRELOAD:
                    preload.append(url)
    if len(preload) != len(PRELOAD):
        fail('the fonts to preload were not found: %s' % ', '.join(PRELOAD))
    return '\n'.join(rules), preload


LAZY_CSS = re.compile(r'/\*@lazy ([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\*/(.*?)/\*@lazy-end\*/', re.S)


def lazy_section_styles(styles):
    """The styles of the lazy sections: what stands between /*@lazy <name>*/ and /*@lazy-end*/ in the game's styles
    leaves app.css and goes with that section's file (lazy_sections). Returns (the styles left, {name: css})."""
    taken = {}

    def take(m):
        taken.setdefault(m.group(1), []).append(m.group(2))
        return ''
    left = [LAZY_CSS.sub(take, s) for s in styles]
    if any('/*@lazy' in s for s in left):
        fail('a /*@lazy <name>*/ in the styles without its /*@lazy-end*/ (or the other way round)')
    return left, {k: '\n'.join(v) for k, v in taken.items()}


def lazy_sections(script, css, minify):
    """The lazy sections (scripts/lazy-split.mjs; docs/game-source.md › Lazy sections): the code the parts mark
    /*@lazy <name>*/ … /*@lazy-end*/ leaves the game for a lazy page of its own, with the styles lazy_section_styles
    took for it, which it adds to the page as it arrives. Returns (the game's script, {name: the file's source})."""
    try:
        r = subprocess.run(['node', os.path.join(ROOT, 'scripts', 'lazy-split.mjs')],
                           input=script.encode('utf-8'), capture_output=True, cwd=ROOT)
    except FileNotFoundError:
        fail('Node.js is needed to split the lazy sections. Run npm ci first.')
    if r.returncode:
        fail('could not split the lazy sections:\n' + r.stderr.decode('utf-8', 'replace')[-2000:])
    split = json.loads(r.stdout)
    mods = split['modules']
    for name in css:
        if name not in mods:
            fail('the styles mark a lazy section %r that no code moves to (/*@lazy %s*/ in game/parts/js)' % (name, name))
    out = {}
    for name, src in mods.items():
        if os.path.exists(os.path.join(LAZY, name + '.js')):
            fail('a lazy section and game/lazy/%s.js have the same name' % name)
        if css.get(name):
            style = esbuild(css[name], 'css', minify)
            # added once, as the file arrives (the module's function runs once per page load)
            src = src.replace("=function(__lz){\n'use strict';\n", "=function(__lz){\n'use strict';\n{const s=document.createElement('style');"
                              "s.dataset.lazy=%s;s.textContent=%s;document.head.appendChild(s);}\n" % (json.dumps(name), json.dumps(style)), 1)
        out[name] = src
        rep = split['report'][name]
        print('build.py: lazy section %s: %d statements (%d KB as written) and %d KB of styles in assets/lazy-%s; the game lends it %d names, '
              'with %d page stand-ins' % (name, rep['moved'], rep['chars'] // 1024, len(css.get(name, '')) // 1024, name, rep['lend'] + len(rep['late']), len(rep['views'])))
    return split['code'], out


def lazy_pages(out, minify, sections=None):
    """Every lazy page (game/lazy/<name>.js) as /assets/lazy-<name>.<hash>.js, and every lazy section's file (sections,
    from lazy_sections). Returns {name: address}. Each file must register itself under its own name, as
    (window.EdictumLazy||(window.EdictumLazy={})).<name>=function(G){...} (or ['<name>'] for a name with a dash), and
    parse on its own."""
    urls = {}
    for name, src in sorted((sections or {}).items()):
        urls[name] = hashed(out, 'lazy-' + name, 'js', esbuild(src, 'js', True) if minify else src)
    for f in sorted(os.listdir(LAZY)) if os.path.isdir(LAZY) else []:
        if not f.endswith('.js'):
            continue
        name = f[:-3]
        if not LAZY_NAME.match(name):
            fail('game/lazy/%s: a lazy page\'s name uses lowercase letters, digits and single dashes' % f)
        src = read(os.path.join(LAZY, f))
        key = r'\.%s' % re.escape(name) if re.match(r'^[a-z]\w*$', name) else r"\[\s*'%s'\s*\]" % re.escape(name)
        if not re.search(r'\(\s*window\.EdictumLazy\s*\|\|\s*\(\s*window\.EdictumLazy\s*=\s*\{\s*\}\s*\)\s*\)\s*' + key + r'\s*=', src):
            fail('game/lazy/%s does not register itself as (window.EdictumLazy||(window.EdictumLazy={})).%s=function(G){...}' % (f, name))
        urls[name] = hashed(out, 'lazy-' + name, 'js', esbuild(src, 'js', True) if minify else src)
    return urls


def main():
    ap = argparse.ArgumentParser(description='Build public/ for Firebase Hosting.')
    ap.add_argument('--site-url', default=os.environ.get('SITE_URL', ''),
                    help='the live address, such as https://edictum.example (also read from SITE_URL)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'public'), help='output folder (default: public)')
    ap.add_argument('--game', default='', help='a game page to build instead of the one joined from game/parts')
    ap.add_argument('--no-minify', action='store_true', help='keep the code as written (for debugging)')
    args = ap.parse_args()
    minify = not args.no_minify
    site = args.site_url.strip().rstrip('/')
    # the service worker's cache (src/push-sw.js): on unless the repository variable SW_CACHE is off at deploy
    sw_cache = os.environ.get('SW_CACHE', '').strip().lower() != 'off'
    if site and not site.startswith(('https://', 'http://')):
        fail('--site-url must start with https://')
    out = os.path.abspath(args.out)

    ver = firebase_version()
    # new parts are lazy by default: build_source() marks them (scripts/lazy-default.mjs)
    game = read(args.game) if args.game else build_source()
    # The first-month event lives separately so the temporary celebration can be retired independently.
    anniversary_marker = "if(hot&&typeof hot.snapshot"
    if game.count(anniversary_marker) != 1:
        fail('the game no longer marks the startup position for the anniversary event')
    game = game.replace(anniversary_marker, read(os.path.join(SRC, 'anniversary.js')) + '\n' + anniversary_marker, 1)
    game_head, game_body = split_game(game)

    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)

    # the Firebase SDK as one long-cached file (SDK_ENTRY): hashed, since what is in it depends on the bundler as well
    # as on the SDK's version
    fb_url = hashed(out, 'firebase', 'js', firebase_js())
    for f in ('favicon.svg', 'apple-touch-icon.png', 'og.png', 'privacy.html', 'privacidad.html', 'terms.html', 'terminos.html', 'discord.html', 'mail.html',
              'pricing.html', 'precios.html', 'refunds.html', 'reembolsos.html'):
        # served as /privacy, /privacidad, /terms, /terminos, /discord, /mail, /pricing, /precios, /refunds, /reembolsos
        if f.endswith('.html'):
            write(os.path.join(out, f), with_csp(read(os.path.join(SRC, f))))
        else:
            shutil.copyfile(os.path.join(SRC, f), os.path.join(out, f))

    # the front page's pictures of the game (the showcase, hmShowcase), served as /home/<name>.webp
    # and their larger copies for the enlarged view, /home/zoom/<name>.webp, which a visitor downloads only on opening one
    for sub in ('', 'zoom'):
        for f in sorted(os.listdir(os.path.join(SRC, 'home', sub))):
            if f.endswith('.webp'):
                write(os.path.join(out, 'home', sub, f), read(os.path.join(SRC, 'home', sub, f), 'rb'))

    # the festive logos, /logo/<name>.webp, which the wordmark shows on their days of the year (src/stub.js, festOn)
    for f in sorted(os.listdir(os.path.join(SRC, 'logo'))):
        if f.endswith('.webp'):
            write(os.path.join(out, 'logo', f), read(os.path.join(SRC, 'logo', f), 'rb'))

    # the faint pictures of the buildings behind the Build tab's cards and a city's tiles (bldArt), /bld/<name>-dark.webp
    # and /bld/<name>-light.webp, fetched only for a card in view and only for the theme shown
    for f in sorted(os.listdir(os.path.join(SRC, 'bld'))):
        if f.endswith('.webp'):
            write(os.path.join(out, 'bld', f), read(os.path.join(SRC, 'bld', f), 'rb'))

    # the pictures of the technologies on the research tree's cards (rsArt), /rsart/<id>-dark.webp and -light.webp,
    # fetched only for a card in view and only for the theme shown
    for f in sorted(os.listdir(os.path.join(SRC, 'rsart'))):
        if f.endswith('.webp'):
            write(os.path.join(out, 'rsart', f), read(os.path.join(SRC, 'rsart', f), 'rb'))

    # the pictures of How to play (helpShot; docs/help.md), taken in the game by tools/help-shots.mjs: /help/<name>-dark.webp
    # and -light.webp, fetched only for a picture in view and only for the theme shown
    for f in sorted(os.listdir(os.path.join(SRC, 'help'))):
        if f.endswith('.webp'):
            write(os.path.join(out, 'help', f), read(os.path.join(SRC, 'help', f), 'rb'))

    # the drawings made for the edicts themselves (edArt; docs/edict-pictures.md), /edart/<name>-dark.webp and -light.webp,
    # fetched only for an edict in view and only for the theme shown; the folder comes with the first of them
    if os.path.isdir(os.path.join(SRC, 'edart')):
        for f in sorted(os.listdir(os.path.join(SRC, 'edart'))):
            if f.endswith('.webp'):
                write(os.path.join(out, 'edart', f), read(os.path.join(SRC, 'edart', f), 'rb'))

    # the nations' offices (The Office, ofcPic): /office/<room>.webp, the light of the hour /office/fx_<room>_<k>.svg
    # and the leader from above /office/leader-core.json, /office/leader-<ink>.json, fetched only when a room is shown;
    # Redecorate's rooms in layers and pieces, /office/decor.json with /office/<room>_<layer>.webp, p_<piece>.webp,
    # floor_<id>.webp and their thumbnails, fetched only for a redecorated room or the editor
    for f in sorted(os.listdir(os.path.join(SRC, 'office'))):
        if f.endswith(('.webp', '.svg', '.json')):
            write(os.path.join(out, 'office', f), read(os.path.join(SRC, 'office', f), 'rb'))

    # the game's styles (with the shim's and the fonts') and its script become long-cached files
    styles = re.findall(r'<style[^>]*>(.*?)</style>', game_head, re.S | re.I)
    game_head = re.sub(r'\s*<style[^>]*>.*?</style>', '', game_head, flags=re.S | re.I).strip()
    if re.search(r'<link[^>]+fonts\.(googleapis|gstatic)\.com', game_head, re.I):
        fail('the game still loads Google Fonts; the build serves the fonts itself')
    fonts, preload = fonts_css(out)
    # the lazy sections' styles leave app.css for their sections' files (lazy_sections)
    styles, lazy_css = lazy_section_styles(styles)
    app_css = esbuild('\n'.join([fonts] + styles + [read(os.path.join(SRC, 'shim.css'))]), 'css', minify)
    css_url = hashed(out, 'app', 'css', app_css)
    script = re.search(r'<script>(.*)</script>\s*$', game_body, re.S).group(1)
    # the shop's catalogue: the very file the server sells from (functions/shop-catalogue.json)
    if '/*SHOP_CATALOGUE*/null' not in script:
        fail('the game no longer marks where the shop catalogue goes (/*SHOP_CATALOGUE*/null)')
    catalogue = json.loads(read(os.path.join(ROOT, 'functions', 'shop-catalogue.json')))
    script = script.replace('/*SHOP_CATALOGUE*/null', json.dumps(catalogue, ensure_ascii=False, separators=(',', ':')))
    # the Anthem Studio's composer and orchestra (src/anthem.js): a long-cached file of its own, which the game fetches only
    # when a player opens the Studio or plays an anthem (anLoad), so nobody else downloads it
    if script.count("/*ANTHEM_URL*/''") != 1:
        fail("the game no longer marks once where the anthem engine's address goes (/*ANTHEM_URL*/'')")
    anthem_js = read(os.path.join(SRC, 'anthem.js'))
    anthem_url = hashed(out, 'anthem', 'js', esbuild(anthem_js, 'js', True) if minify else anthem_js)
    script = script.replace("/*ANTHEM_URL*/''", json.dumps(anthem_url))
    # the recorded anthems (src/anthems/*.mp3, AN_REC in the game): each a long-cached file of its own, which a browser
    # downloads only when a player presses play on it
    if script.count('/*AN_REC_URLS*/{}') != 1:
        fail('the game no longer marks once where the recorded anthems\' addresses go (/*AN_REC_URLS*/{})')
    rec_urls = {}
    for f in sorted(os.listdir(os.path.join(SRC, 'anthems'))):
        if f.endswith('.mp3'):
            rec_urls[f] = hashed(out, 'anthems/' + f[:-4], 'mp3', read(os.path.join(SRC, 'anthems', f), 'rb'))
    script = script.replace('/*AN_REC_URLS*/{}', json.dumps(rec_urls, separators=(',', ':')))
    # the lazy pages (game/lazy/<name>.js, 1250-lazy-pages.js in the game): each a long-cached file of its own,
    # /assets/lazy-<name>.<hash>.js, which the game fetches the first time its page is shown (lzMod), so a player who never
    # opens the page never downloads it. Their addresses go where the game marks them.
    if script.count('/*LAZY_URLS*/{}') != 1:
        fail("the game no longer marks once where the lazy pages' addresses go (/*LAZY_URLS*/{})")
    # the lazy sections: the code the parts mark /*@lazy <name>*/ becomes a lazy page of its own (lazy_sections)
    script, sections = lazy_sections(script, lazy_css, minify)
    lazy_urls = lazy_pages(out, minify, sections)
    script = script.replace('/*LAZY_URLS*/{}', json.dumps(lazy_urls, separators=(',', ':')), 1)
    # The Citadel Ares numbers players may see (functions/ca-config.json, docs/ca-config.md; #785): their entries and
    # defaults, as functions/ca-config-core.js gives them, so the game and the server read one list. Never an entry
    # marked secret: the core leaves those out, and this checks it did.
    if script.count('/*CA_CFG_PUBLIC*/{}') != 1:
        fail('the game no longer marks once where the Citadel Ares numbers go (/*CA_CFG_PUBLIC*/{})')
    script = script.replace('/*CA_CFG_PUBLIC*/{}', ca_config_public(), 1)
    if script.count(RV_MARK) != 1:
        fail('the game no longer marks the rivers\' fingerprint once (%s)' % RV_MARK)
    script = script.replace(RV_MARK, "'%s'" % rv_sig(script))
    if script.count(NPC_MARK) != 1:
        fail('the game no longer marks the computer nations\' fingerprint once (%s)' % NPC_MARK)
    script = script.replace(NPC_MARK, "'%s'" % hashlib.sha256(script.encode('utf-8')).hexdigest()[:16])
    # the French (FR_MORE) and the Spanish (ES_MORE) for the everyday screens: a file of its own each, which only a page
    # in that language downloads (game_loader), so the rest of the world does not fetch them with the game
    lang_urls = {}
    for lang, name, mark in (('fr', 'French', 'FR_MORE'), ('es', 'Spanish', 'ES_MORE')):
        m = re.search(r'/\*%s\*/const %s=(.*?);/\*%s_END\*/' % (mark, mark, mark), script, re.S)
        if not m:
            fail('the game no longer marks its %s dictionary (/*%s*/const %s=…;/*%s_END*/)' % (name, mark, mark, mark))
        if minify:
            lang_urls[lang] = hashed(out, lang, 'js', esbuild('window.__edictum.%s=%s;' % (lang, m.group(1)), 'js', True))
            script = (script[:m.start()] + "const %s=typeof window!=='undefined'&&window.__edictum&&window.__edictum.%s||{d:{},p:[]};" % (mark, lang) +
                      script[m.end():])
    # the lazy regions: each one's details (its description and alliances, the names of its lands, its computer nations
    # in full) in a long-cached file of its own, regx-<region>.<hash>.js, which only a tab showing that region loads,
    # before the game (game_loader's '@regx'), so the rest of the world does not download them with the game. The game
    # learns the addresses where it marks them (/*REGX_URLS*/{}), for a page whose region the loader did not foresee
    # (regxFill) and for the World page opening another lazy region (regxLoad). The maps below bake from the whole
    # script, as every tool reads it; a debug build keeps the regions whole.
    if script.count('/*REGX_URLS*/{}') != 1:
        fail("the game no longer marks once where the lazy regions' addresses go (/*REGX_URLS*/{})")
    if script.count("/*REGN_URL*/''") != 1:
        fail("the game no longer marks once where the address of the nations in brief goes (/*REGN_URL*/'')")
    code_script, regx_urls, regn_url = script, {}, ''
    if minify:
        sp = split_regions(script)
        regn_url = hashed(out, 'regn', 'js', sp['brief'])
        for rid, js in sorted(sp['files'].items()):
            regx_urls[rid] = hashed(out, 'regx-' + rid, 'js', js)
        code_script = sp['code']
    code_script = code_script.replace('/*REGX_URLS*/{}', json.dumps(regx_urls, separators=(',', ':')), 1)
    code_script = code_script.replace("/*REGN_URL*/''", json.dumps(regn_url), 1)
    content_url = None
    late_urls = {}
    tests_url = None
    if minify:
        parts = split_content(code_script)
        # the core texts (regions, computer nations) before the game; the edicts' text (content) and each story's letters
        # (story-<id>) after it, loaded by the game (0005-late-texts.js)
        content_url = hashed(out, 'texts', 'js', esbuild(parts['content'], 'js', True))
        for g, js in sorted(parts['late'].items()):
            if not re.match(r'^[a-z]+$', g):
                fail('a text group the files cannot carry: %r' % g)
            late_urls[g] = hashed(out, 'content' if g == 'main' else 'story-' + g, 'js', esbuild(js, 'js', True))
        # two files of the same script: the players', without the tests' windows, and the tests' with them, side by side
        with ThreadPoolExecutor(2) as pool:
            tests_js = pool.submit(esbuild, parts['code'], 'js', True)
            js_url = hashed(out, 'game', 'js', esbuild(players_game(parts['code']), 'js', True))
            tests_url = hashed(out, 'game-test', 'js', tests_js.result())
    else:
        # A debug build keeps the original, unsplit source easy to inspect: one file, with the tests' windows.
        js_url = hashed(out, 'game', 'js', code_script)
    # every region's map in a file of its own, long-cached: it changes only when the generators or that region do. A page
    # loads its own region's before play (game_loader's '@map'), 6 to 8 KB of brotli where all 27 in one file were 161 KB.
    map_urls = {}
    for rid, js in sorted(bake_maps(script).items()):
        if not re.match(r'^[a-z0-9-]+$', rid) or rid == 'reach':
            fail('a region id the map files cannot carry: %r (maps-<id>.<hash>.js, and maps-reach is the Reach\'s)' % rid)
        map_urls[rid] = hashed(out, 'maps-' + rid, 'js', js)
    # the Forbidden Reach's map, in a file only a page in the Reach loads (game_loader's '@reach')
    reach_url = hashed(out, 'maps-reach', 'js', bake_maps(script, reach=True))
    # the Firebase adapter runs after the game, so it is a deferred file of its own (an inline script cannot wait)
    # speed statistics, which the shim loads for a player who allowed visit statistics (PERF_SDK); it learns the address here
    perf_url = hashed(out, 'perf', 'js', perf_js(minify))
    shim_url = hashed(out, 'shim', 'js', inflate_js() + '\n' + 'self.edictumPerfSdk=%s;\n' % json.dumps(perf_url) +
                      inline_js(os.path.join(SRC, 'shim.js'), minify))

    a = lambda path: (site + path) if site else path
    e = lambda s: html.escape(s, quote=True)
    meta = [
        '<meta name="description" content="%s">' % e(DESCRIPTION),
        '<meta name="theme-color" content="#e8eeeb" media="(prefers-color-scheme: light)">',
        '<meta name="theme-color" content="#0c1615" media="(prefers-color-scheme: dark)">',
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="%s">' % TITLE,
        '<meta property="og:title" content="%s">' % TITLE,
        '<meta property="og:description" content="%s">' % e(DESCRIPTION),
        '<meta property="og:image" content="%s">' % e(a('/og.png')),
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="%s">' % e(OG_ALT),
        '<meta property="og:locale" content="en_GB">',
        '<meta name="twitter:card" content="summary_large_image">',
    ]
    if site:
        meta += ['<meta property="og:url" content="%s/">' % e(site), '<link rel="canonical" href="%s/">' % e(site)]
    # what search engines read about the game (schema.org)
    ld = {'@context': 'https://schema.org', '@type': 'VideoGame', 'name': TITLE, 'description': DESCRIPTION,
          'genre': ['Nation simulation', 'Strategy'], 'gamePlatform': 'Web browser', 'operatingSystem': 'Any',
          'applicationCategory': 'Game', 'playMode': 'MultiPlayer', 'inLanguage': 'en-GB', 'isAccessibleForFree': True,
          'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'image': a('/og.png')}
    if site:
        ld['url'] = site + '/'
    meta.append('<script type="application/ld+json">%s</script>' % json.dumps(ld, ensure_ascii=False).replace('</', '<\\/'))

    boot = BOOT % dict(home_copy(script), desc=e(DESCRIPTION), early=early_script(script, minify))
    stamp = hashlib.sha256(game.encode('utf-8')).hexdigest()[:12]
    page = '\n'.join([
        '<!doctype html>',
        '<html lang="en-GB">',
        '<head>',
        '<meta charset="utf-8">',
        # interactive-widget: since Chrome 108 an Android keyboard shrinks only the visual viewport by default, so
        # 100dvh, position:fixed and scrolling all keep the old tall page and the keyboard covers whatever is at the
        # bottom (the chat's writing box). resizes-content shrinks the layout viewport with it, as Android used to,
        # so every box above the keyboard stays in sight without any script. iOS ignores the key: there the chat
        # drawer follows window.visualViewport itself (rgcViewport in game/edictum.html).
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">',
        '<!-- Edictum: built by build.py from game/edictum.html (sha256 %s) with Firebase %s -->' % (stamp, ver),
        '<meta name="edictum-build" content="%s">' % BUILD_MARK,
        # whether the page registers the service worker for its cache (src/shim.js, swStart): off with SW_CACHE=off
        '<meta name="edictum-sw" content="%d">' % (1 if sw_cache else 0),
        '<style>html{background:#e8eeeb;color-scheme:light}body{margin:0;background:inherit;font:14px system-ui}'
        'html[data-theme="dark"]{background:#0c1615;color-scheme:dark}'
        '@media(prefers-color-scheme:dark){html:not([data-theme="light"]){background:#0c1615;color-scheme:dark}}'
        '[hidden]{display:none!important}'
        # only the front page's "Loading the game…" line waits for the stub's 350 ms. The loading screen (.boot) never does:
        # hidden until that timer, it was painted only if the timer beat game.js to the page's one thread, else not at all
        # until the game had drawn, two seconds later on a phone (docs/load-speed.md, "The loading screen is painted first")
        '.ed-boot-pending .home-static .boot-load{visibility:hidden}</style>',
        '<script>\n%s\n</script>' % inline_js(os.path.join(SRC, 'stub.js'), minify),
    ] + ['<link rel="preconnect" href="%s" crossorigin>' % u for u in PRECONNECT] + meta + [
        game_head,
        '<script>\n%s\n</script>' % font_preloader(preload),
        # the first page's own rules of app.css, which the loader adds after the first frame. As a <link> here, app.css held the
        # first paint back until all of it was in and read: about two of the three seconds on a slow phone line
        # (docs/load-speed.md, "The first page carries its own styles")
        '<style>%s</style>' % first_styles(app_css, re.sub(r'<script>.*?</script>', '', boot, flags=re.S), minify),
        '</head>',
        '<body>',
        boot,
        # The front page above (BOOT) paints first, with its fonts: the game's scripts download from the first
        # frame and run after it, in this order, the adapter (shim) last (see game_loader). Run as plain or
        # deferred scripts, compiling 3.5 MB of game held the first paint back by seconds on a phone.
        # Without the maps (a failed download) the game generates its map, as it can. The Firebase SDK (180 KB
        # compressed) waits for the first frame too. It goes first, so it compiles
        # while the game is still downloading rather than after it; only the shim uses it. Without it (a failed
        # download) the shim plays offline, as it always has.
        '<script>\n%s\n</script>' % game_loader([(fb_url, False)] + [(u, False, '@map') for u in map_urls.values()] + [(reach_url, False, '@reach')] +
                                                [(u, True, '@regx') for u in regx_urls.values()] +
                                                ([(content_url, True)] if content_url else []) +
                                                [(u, False, lang) for lang, u in lang_urls.items()] +
                                                [(js_url, True), (shim_url, False)], wait_from=js_url, late=late_urls, tests=tests_url, sheet=css_url),
        '</body>',
        '</html>',
        '',
    ])
    # The build: a hash of the page, which names every asset and carries the shim, so any change to what a
    # player runs changes it. An open tab compares its own with /version.json to learn of a newer deploy (shim.js).
    build = hashlib.sha256(page.encode('utf-8')).hexdigest()[:12]
    page = with_csp(page.replace(BUILD_MARK, build))
    write(os.path.join(out, 'index.html'), page)
    write(os.path.join(out, 'version.json'), json.dumps(dict({'b': build}, **live_commit())) + '\n')
    # The service worker, with this build's files written in (src/push-sw.js; Operation Initium Maxima idea 17): the
    # ones every player loads (the Firebase SDK, story text, game, adapter, stylesheet and preloaded fonts) and every file
    # of the build it may cache. A region's map is not among the first: the worker fetches the one this browser used
    # last time (the same name without its hash), as it does fr.js. It changes with every build, so each deploy
    # installs it anew.
    write(os.path.join(out, 'push-sw.js'), service_worker(out, build, sw_cache,
          [fb_url] + ([content_url] if content_url else []) + ([late_urls['main']] if 'main' in late_urls else []) +
          [lazy_urls[x] for x in ('after', 'pages') if x in lazy_urls] +
          [js_url, shim_url, css_url] + preload))
    write(os.path.join(out, '404.html'), with_csp(NOT_FOUND))
    size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs)
    kb = lambda url: '%d KB, %d KB gzipped' % (os.path.getsize(os.path.join(out, url.lstrip('/'))) // 1024,
                                              len(gzip.compress(read(os.path.join(out, url.lstrip('/')), 'rb'), 9)) // 1024)
    print('build.py: wrote %s (page %d KB; game %s; styles %s; Firebase %s %s; %.1f MB in all)%s' % (
        os.path.relpath(out, ROOT), len(page.encode('utf-8')) // 1024, kb(js_url), kb(css_url), ver, kb(fb_url), size / 1e6,
        '' if site else '; no --site-url, so Open Graph links are relative'))
    if content_url:
        print('build.py: independently cached text before play (regions, computer nations): %s (%s)' % (content_url, kb(content_url)))
    for g, u in sorted(late_urls.items()):
        print('build.py: text the game loads once it runs (%s): %s (%s)' % ('the edicts' if g == 'main' else 'story ' + g, u, kb(u)))
    for lang, u in lang_urls.items():
        name = {'fr': 'French', 'es': 'Spanish'}[lang]
        print('build.py: %s for the everyday screens, loaded only in %s: %s (%s)' % (name, name, u, kb(u)))
    big = max(map_urls.values(), key=lambda u: os.path.getsize(os.path.join(out, u.lstrip('/'))))
    print('build.py: baked maps of %d regions, one file each, the largest %s (%s)' % (len(map_urls), big, kb(big)))
    if regx_urls:
        print('build.py: the details of %d lazy regions, one file each, loaded only in their own region; their nations in brief: %s (%s)' % (len(regx_urls), regn_url, kb(regn_url)))


NOT_FOUND = '''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Not on the map · Edictum</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  :root{--paper:#e8eeeb;--sheet:#f8fbf9;--ink:#12292a;--ink-2:#45605c;--rule:#cdd9d4;--accent:#1d6a5c}
  @media (prefers-color-scheme: dark){:root{--paper:#0c1615;--sheet:#12201f;--ink:#e1ebe7;--ink-2:#a0b6b1;--rule:#233634;--accent:#5ec2a9}}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--paper);color:var(--ink);font:400 16px/1.6 system-ui,sans-serif}
  main{max-width:440px;margin:16px;padding:32px 28px;background:var(--sheet);border:1px solid var(--rule);border-radius:4px}
  h1{margin:16px 0 8px;font:italic 600 34px/1.1 Georgia,"Times New Roman",serif}
  p{margin:0 0 16px;color:var(--ink-2)}
  a{color:var(--accent);font-weight:600}
</style>
</head>
<body>
<main>
  <img src="/favicon.svg" width="56" height="56" alt="">
  <h1>Not on the map</h1>
  <p>No page lives at this address. The whole of Edictum is on its front page.</p>
  <p><a href="/">Go to Edictum</a></p>
</main>
</body>
</html>
'''

if __name__ == '__main__':
    main()
