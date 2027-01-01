# How to play: the guide

Rebuilt on 1 January 2027. Until then the guide was one page of 116 folded topics. Now `#help` is a front page, and every
topic, technology and building has a page and an address of its own. The topics are still written beside the feature they
explain (docs/game-source.md, "How to play is such a section").

## The pages

| Address | What |
| --- | --- |
| `#help` | The front page: search, four tools, "For <nation> now", the chapters, the newest changes, Support last (first when the team has replied) |
| `#help/ch-<chapter>` | A chapter: its topics, a line each |
| `#help/<topic>` | A topic: In short, a picture, the text, a table or drawing, the checks that belong to it, Read next, Was this useful? |
| `#help/research-tree` | The whole tree, 6 categories by 24 tiers; a tier opens under it |
| `#help/<technology id>` | A technology: what it does, costs, needs, opens, and what it takes from where the nation stands |
| `#help/research-opens` | Everything research opens |
| `#help/buildings`, `#help/b-<building>` | Every building, all in one shape |
| `#help/why`, `#help/why-<check>` | "Why can't I …?": looks at the nation now and says what is in the way |
| `#help/new` | What changed lately |
| `#help/all` | The whole guide on one page, folded, as it was |

The "?" beside a page's title opens the topic in a panel beside that page; under 700 px it opens the topic's page.

## Where it is

All in `game/parts/js/`, in the guide's own lazy file but for a few lines:

- `0970-how-to-play-rebuilt.js`: the chapters (`HELP_CH`), the one-line summaries (`HELP_SUM`), the addresses, "?", game
  words, `#help/all`.
- `2027-01-09-help-pages.js`: the pages, the front page, the search, the panel; long topics cut in parts (`HELP_PART`, with
  `<!--part:key-->` in the text), short ones put together (`HELP_GROUP`).
- `-help-research.js`, `-help-buildings.js`: the tree, the technologies, the buildings. They read `RS`, `BUILDINGS` and
  `BTIER`, so a new technology or building has its page by itself.
- `-help-goal.js`: a technology as a goal (kept on the device, no save) and `/tech <name>` in the chat.
- `-help-why.js`: the checks. `-help-tables.js`: tables and small drawings. `-help-short.js`: In short, Read next and the
  questions a topic answers (`HELP_TIPS`). `-help-news.js`: what is new, and when each topic last changed.
- `-help-votes.js`: Was this useful?, and searches that found nothing. Admins read both on Support › Help queries › The
  guide (docs/staff-roles.md).
- `-help-pictures.js`: the list of pictures, written by a tool.

## A new topic

1. Write it beside its feature: `HELP_EXT.push({k:'key',t:'Title',body:n=>myHelp(n)})`.
2. Give it a chapter: add the key to one in `HELP_CH`. The test fails on a topic without one.
3. Give it a line in `HELP_SUM` and an entry in `HELP_TIPS`: `s` two or three short sentences, `q` the questions a player
   would type, `r` what to read next. The test fails on a page without In short.
4. Tell it under What's new: a line at the top of `HELP_NEW`.
5. `node tools/help-dates.mjs` writes the dates ("Updated on") from the git history.

What is not out yet, or only staff can see, is not in the guide, its search or its pictures.

## The pictures

Taken in the game itself, light and dark, of a nation the tool makes (`tools/help-scene.mjs`); no real player is in them.

```
python3 build.py && node tools/help-shots.mjs              all of them, about a minute and a half
node tools/help-shots.mjs cities,ch-war                    only these
```

`tools/help-shots.mjs` has the list: the page, what to photograph, the words for a screen reader, and the numbered points
with what each says. The numbers and words are drawn by the page, not in the picture, so they can be read, searched and
translated. Take a picture again when its page changes. The files are in `src/help` and served as `/help/<name>-light.webp`
and `-dark.webp`, fetched only when in view.

## The search

`helpSeek(q)` ranks every topic, technology, building and check: small words go (`HELP_STOP`), words of the same meaning
count for less (`HELP_SYN`), a hit in a name counts most, then in a question the topic answers, its line, its text, and a
rare word counts more than a common one. The game's own search (Ctrl/Cmd + K), `/help` and `/tech` use it too.

## Tests

- `test/help-page.mjs` (`npm run test:help-page`): every page opened, every link, the search, the panel, the checks, the
  file fetched once, a phone. `node test/help-page.mjs research` runs one part: founding, research, file, nation or phone.
- `test/help-pictures.test.mjs`, `test/help-why.test.mjs`, `test/help-votes.test.mjs`, `test/help-on-demand.test.mjs`.
