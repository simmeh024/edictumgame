# The Edicts page

Redrawn on 31 December 2026. `js/0450-nation-page-in-tabs.js` draws the list (`issuesView`), the open edict (`issueView`) and
the decision (`resultView`); `js/2026-12-31-edict-page.js` holds what they lean on and goes over them last; the styles are in
`css/2026-12-31-edict-page.css`.

## The list

From the top: the heading with a slot for every place on the desk and the next edict's clock, the desk in one box
(`ddCard`, 0550: a row for today and one for the week, each with its tasks and their ticks; a row's heading opens its
details under it and shuts the other's, and stays open for whoever likes it so), the edict to decide first, the filters, the others one to a row, what was decided in the last day, the
stories, and a last line with the pace.

The edict to decide first is the first of the desk's own order (`edictVisible`): a crisis, then a pinned one, then the
oldest. It is drawn large only while nothing is filtered.

`--k` is an edict's colour (`edTc`): its topic's, or its story's, or that of the place in the game that sent it
(`edPlaceOf`: the Office crimson, the Anthem Studio royal blue, the Great Dam blue, the Hall of Edicts purple, a summons
laurel green). Letters from Mission Control and the edicts of National Research are gold, with a gold frame. **The bright red
is a crisis and nothing else on these pages.** The pictures are in [edict-pictures.md](edict-pictures.md).

## The open edict

Opening one draws it first and saves that it was read just after (`edictOpen`, `edReadNow`), since a save works the whole
nation out again. *Show the effects* is the setting of Settings › Display (`edictum.fxchips`). On a phone a bar at the foot
of the screen votes (`edBar`): choose a motion or the veto, then confirm. Its last button is an ordinary `data-act="answer"`
or `"dismiss"` button, so whatever listens to a vote hears it. An edict that is answered in another way (the founding map, a
sacking, the Christmas parcel) has no bar.

A motion that settles a colour asks for it under its words ([edict-colours.md](edict-colours.md)).

After a decision the menu's counts of the other pages follow a moment later (`NVX.hold`, `nvxLater` in 0820). *Next edict* is
the first of the desk in the list's own order.

Other parts add to these pages by finding their marks in the HTML, so the marks stay: `</header>`, `<div
class="issue-meta">`, `<article class="paper edict">`, `<article class="paper result edict">`, `<p class="form-code">`, the
first `<h2 class="lbl-h">`, `<p class="issue-q">`, `<ol class="opts">` with its `<li class="opt">`, `<div class="issue-foot">`,
`<p class="result-fx">` and the last `<div class="row">` of a result.

## The stories

A story is a run of edicts of three chapters or more. The Edicts page shows the four to look at first, *More stories* opens
`#stories` with all of them, ongoing and finished, and each has a page of its own, `#stories/<id>`, with every chapter, what
was decided, what it gave and what comes next.

Willow Street (`n.ws`), Nobody United (`n.nu`, [nobody-united.md](nobody-united.md)), Mission Control (`n.mc`), Gerald (`n.gr`), the
hammer (`n.bhr`) and the snail (`n.snl`) keep records of their own. Nobody United is on the page from its first letter on, not
before: it is a surprise. Christmas and the Club's cases open their own pages. The other stories are the chains among the edicts, found by
their motions' follow-ups (`estChains`), so a new chain of three chapters or more needs nothing to be on the page.

A nation keeps its last eighty decisions only, so what it decides in a chain is written down at the save it happens in:
`n.sto = {z, c}`, `z` the time of the last decision looked at and `c` the chains, `{<first edict>: {o, t}}` with a digit of `o`
for each chapter (the motion, `-` for a veto, `?` for one decided before the record began). It is private (`NX_KEYS` in
src/shim.js). A chain that ended before 31 December 2026 and beyond the last eighty decisions is not on the page.
