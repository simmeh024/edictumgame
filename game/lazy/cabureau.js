/* ───────── Citadel Ares: the Design Bureau page (#812; docs/ca-bureau.md; ideas 63, 65, 67 and 494; a lazy page) ─────────
   One tab for each design office the page opens (CDB_TABS: the Tank Design Office and the Small Arms Design Office), each
   laid out like the Research Lab:
     - the head: one large drawing of the model chosen, with the progress of its design under it, and its name and mark;
     - the models of the office, by tier, each with what the nation holds of it;
     - its five design phases and the finale, done or still to come;
     - its six sections, five combat sections and self-defence, each at its level from as drawn to gold.
   What the nation holds is the server's: its design records (CDB.des, followed by the game while the page is open) and,
   for a tier I model it has no record of, the blueprint every nation holds (cabureaucore's BLUEPRINTS, the server's
   own). Nothing here writes anything or sends an op: the page only shows.
   Later parts change this file at the marked places: the build of a model in five phases (#814: phaseOf and its
   button, phaseAct), section upgrades (#815: sectionAct), and the drawings from kits of parts (#817 tanks, #818 small
   arms: drawing).
   G is what the game lends this file (LZ_API.cabureau, game/parts/js/2026-12-20-ca-bureau.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).cabureau = function (G) {
  'use strict';
  const { S, CDB, CDB_TABS, esc, render, lzMod, cdbShow, roman } = G;
  const K = () => lzMod('cabureaucore');
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const ROLE_WORDS = { offensive: 'Offensive', balanced: 'Balanced', defensive: 'Defensive' };
  /* the levels' names: as drawn, then grey to gold in the colours of a rarity ladder (idea 67) */
  const LEVEL_NAMES = ['As drawn', 'Grey', 'Green', 'Blue', 'Purple', 'Gold'];

  /* the page's own styles, once: a lazy page keeps them out of app.css */
  if (typeof document !== 'undefined' && document.head && !document.getElementById('cdb-css')) document.head.insertAdjacentHTML('beforeend', `<style id="cdb-css">
.cdb-fig svg{display:block;width:100%;height:auto;border-radius:6px}
.cdb .bar{display:block;margin:6px 0 0}
.cdb-prog{margin:12px 0 0}.cdb-prog .lbl{margin:0 0 4px}.cdb-prog .hint{margin:4px 0 0}
.cdb-mk{color:var(--ink-2);font-variant-numeric:tabular-nums}
.cdb-pill{display:inline-block;margin:0 0 8px;padding:2px 9px;border:1px solid var(--rule);border-radius:999px;background:var(--sheet-2);font-size:12.5px}
.cdb-pill.on{border-color:var(--accent)}
.cdb-tier+.cdb-tier{margin-top:14px}.cdb-tier .lbl{margin:0 0 6px}
.cdb-models{display:flex;flex-wrap:wrap;gap:8px}
.cdb-model{display:flex;flex-direction:column;align-items:flex-start;gap:3px;flex:1 1 170px;max-width:280px;min-height:44px;padding:10px 12px;border:1px solid var(--rule);border-radius:5px;background:var(--sheet-2);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.cdb-model:hover{border-color:var(--ink-3)}.cdb-model.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.cdb-model.later{color:var(--ink-3)}.cdb-model .hint{margin:0}
.cdb-secs{list-style:none;margin:0;padding:0}
.cdb-sec{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:10px 0;border-top:1px solid var(--rule)}
.cdb-sn{display:flex;flex-direction:column;gap:2px;flex:1 1 180px;min-width:0}
.cdb-pips{display:inline-flex;gap:4px}
.cdb-pip{width:18px;height:18px;border:1px solid var(--rule);border-radius:3px;background:transparent}
.cdb-pip.l1{background:#8d939b;border-color:#8d939b}.cdb-pip.l2{background:#3f9a5b;border-color:#3f9a5b}.cdb-pip.l3{background:#3a78c4;border-color:#3a78c4}
.cdb-pip.l4{background:#8b5cc4;border-color:#8b5cc4}.cdb-pip.l5{background:#c9a227;border-color:#c9a227}
.cdb-lv{min-width:84px;color:var(--ink-2);font-size:13.5px}
.cdb-fig .cdb-pt.todo{opacity:.4;stroke-dasharray:5 4}
@media (max-width:760px){.cdb-model{max-width:none}.cdb-lv{min-width:0}}
</style>`);

  /* the nation's design of a model: its record, the blueprint when it has none (tier I), or null when it holds none */
  function designOf(id) {
    const k = K(), r = CDB.des && CDB.des[id];
    if (r && r.m === id && Array.isArray(r.sec) && r.sec.length === k.SECTIONS && Number.isInteger(r.mark)) return { rec: r, bp: false };
    return Object.prototype.hasOwnProperty.call(k.BLUEPRINTS, id) ? { rec: k.BLUEPRINTS[id], bp: true } : null;
  }
  const levelOf = x => Math.max(0, Math.min(K().LEVELS, x | 0));
  const bought = rec => rec.sec.reduce((a, b) => a + levelOf(b), 0);
  /* the models of an office: [{id, name, role, tier}], tier by tier */
  const modelsOf = w => K().OFFICES[w].tiers.flatMap((list, i) => list.map(M => ({ ...M, tier: i + 1 })));
  function chosen(w) {
    const L = modelsOf(w), id = CDB.sel[w];
    return L.find(M => M.id === id) || L[0];
  }

  /* #814 builds a model in five phases: here, how far its design is. A model the nation holds is drawn, every phase
     done; any other has not been started (the build under way, and its time left, come with #814) */
  function phaseOf(w, M, D) { return { done: D ? K().PHASES : 0, now: -1 }; }
  /* #814: the button that starts or pays the next phase. Nothing yet */
  function phaseAct(w, M, D, P) { return ''; }
  /* #815: the button that upgrades section i. Nothing yet */
  function sectionAct(w, M, D, i) { return ''; }

  /* #817 and #818 replace these with drawings put together from kits of parts. Until then, one drawing for each
     office, its parts in the order of the phases; a part not yet drawn is dashed */
  const PARTS = {
    tanks: [
      '<path d="M62 150h196M78 150v-22h164v22"/>',
      '<path d="M40 128 72 86h176l32 42-26 34H66Z"/><g>' + [80, 112, 144, 176, 208, 240].map(x => `<circle cx="${x}" cy="148" r="9"/>`).join('') + '</g>',
      '<path d="M206 100h34v26h-34zM226 100V78h8v22"/>',
      '<path d="M84 128V98h120v30"/><path d="M100 110h16M132 110h16"/><g>' + [92, 120, 148, 176].map(x => `<circle cx="${x}" cy="122" r="1.6"/>`).join('') + '</g>',
      '<path d="M112 98V84h40v14M152 90h52"/><path d="M124 84v-9h14v9"/><circle cx="131" cy="71" r="4"/>'
    ],
    arms: [
      '<path d="M178 96h112M178 102h112M290 93v12"/>',
      '<path d="M128 92h52v16h-52zM150 92l-6-12h-8M144 108v6"/>',
      '<path d="M128 92H70l-38 8 4 22 34-6 30-8h28z"/>',
      '<path d="M140 92v-6h10v6M282 93v-7h5v7"/>',
      '<path d="M146 108h18l-2 22h-14z"/>'
    ]
  };
  function drawing(w, M, D, P) {
    const k = K(), O = k.OFFICES[w], mk = D ? 'MK ' + D.rec.mark : 'NOT YET DRAWN', parts = PARTS[w] || [];
    const label = `${M.name}${D ? ', Mk ' + D.rec.mark : ''}: ${P.done} of ${k.PHASES} phases drawn`;
    return `<svg viewBox="0 0 320 200" role="img" aria-label="${esc(label)}"><defs><pattern id="cdb-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke="#ffffff" stroke-opacity=".09"/></pattern></defs>
<rect width="320" height="200" fill="#173a63"/><rect width="320" height="200" fill="url(#cdb-grid)"/><rect x="6" y="6" width="308" height="188" fill="none" stroke="#dce9f7" stroke-opacity=".45"/>
<g fill="none" stroke="#e8f1fb" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${parts.map((p, i) => `<g class="cdb-pt ${i < P.done ? 'done' : 'todo'}">${p}</g>`).join('')}</g>
<g fill="#e8f1fb" font-family="ui-monospace,monospace" font-size="9" letter-spacing=".08em"><text x="14" y="22">${esc(O.name.toUpperCase())}</text><text x="14" y="184">${esc(M.name.toUpperCase())}</text><text x="306" y="184" text-anchor="end">${esc(mk)} · TIER ${roman(M.tier)}</text></g></svg>`;
  }

  const tabsHTML = () => CDB_TABS.map(w => {
    const on = CDB.tab === w;
    return `<button type="button" role="tab" class="gv-tab cdb-tab${on ? ' on' : ''}" id="cdb-tab-${w}" data-cdb="tab" data-v="${w}" aria-selected="${on}" aria-controls="cdb-p-${w}" tabindex="${on ? 0 : -1}">${esc(K().OFFICES[w].name)}</button>`;
  }).join('');

  function headHTML(w, M, D, P) {
    const k = K(), O = k.OFFICES[w], top = k.SECTIONS * k.LEVELS, n = D ? bought(D.rec) : 0;
    const where = `${esc(O.name)} · Tier ${roman(M.tier)} · ${ROLE_WORDS[M.role] || esc(cap(M.role))}`;
    let pill, say;
    if (!D) {
      pill = '<span class="cdb-pill">Not designed yet</span>';
      say = M.tier === 1 ? `Your engineers have not drawn the ${esc(M.name)} yet.`
        : `Tier ${roman(M.tier)} opens once a tier ${roman(M.tier - 1)} model of this office is upgraded in full: Mk ${k.MARK_MAX}, every section at gold. Its five design phases are paid in materials, and the ${esc(O.finale.toLowerCase())} ends the build.`;
    } else if (D.bp) {
      pill = '<span class="cdb-pill on">Blueprint</span>';
      say = `Every nation holds the ${esc(M.name)} as a blueprint from the start, as drawn: Mk 1. Divisions can be formed with it now, and every level bought for one of its sections raises its mark.`;
    } else {
      pill = '<span class="cdb-pill on">Your design</span>';
      say = `Your engineers have brought the ${esc(M.name)} to Mk ${D.rec.mark}: ${n} of its ${top} levels bought. Units keep the mark they were built at.`;
    }
    const prog = D
      ? `<div class="cdb-prog"><p class="lbl">Upgrades</p><span class="bar"><i style="width:${(n / top * 100).toFixed(1)}%"></i></span><p class="hint">${n} of ${top} levels · Mk ${D.rec.mark} of ${k.MARK_MAX}</p></div>`
      : `<div class="cdb-prog"><p class="lbl">Design</p><span class="bar"><i style="width:${(P.done / k.PHASES * 100).toFixed(1)}%"></i></span><p class="hint">${P.done} of ${k.PHASES} phases drawn</p></div>`;
    return `<section class="section rs-box rs-labhead cdb-head" aria-label="${esc(M.name)}"><div class="rs-labfig cdb-fig">${drawing(w, M, D, P)}${prog}</div>
<div><p class="eyebrow">${where}</p><h2 class="h2">${esc(M.name)}${D ? ` <span class="cdb-mk">Mk ${D.rec.mark}</span>` : ''}</h2>${pill}<p>${say}</p>${CDB.err ? `<p class="hint dn" role="alert">${esc(CDB.err)}</p>` : CDB.des === null ? '<p class="hint">Reading your designs…</p>' : ''}</div></section>`;
  }

  function modelsHTML(w, cur) {
    const L = modelsOf(w), tiers = [...new Set(L.map(M => M.tier))];
    return `<section class="section rs-box"><h2 class="h2">Models</h2>${tiers.map(t => `<div class="cdb-tier"><p class="lbl">Tier ${roman(t)}</p><div class="cdb-models">${L.filter(M => M.tier === t).map(M => {
      const D = designOf(M.id), on = M.id === cur.id;
      const st = !D ? 'Not designed yet' : D.bp ? 'Blueprint · Mk 1' : 'Mk ' + D.rec.mark;
      return `<button type="button" class="cdb-model${on ? ' on' : ''}${D ? '' : ' later'}" data-cdb="model" data-w="${w}" data-m="${esc(M.id)}" aria-pressed="${on}"><b>${esc(M.name)}</b><span class="hint">${ROLE_WORDS[M.role] || esc(cap(M.role))} · ${st}</span></button>`;
    }).join('')}</div></div>`).join('')}</section>`;
  }

  function phasesHTML(w, M, D, P) {
    const k = K(), O = k.OFFICES[w], all = P.done >= k.PHASES;
    const steps = O.phases.map((nm, j) => {
      const c = j < P.done ? 'done' : j === P.now ? 'now' : 'later';
      return `<li class="${c}"><span class="rs-sn num">${j < P.done ? '✓' : j + 1}</span><span><b>${esc(nm)}</b><span class="hint">Phase ${j + 1} of ${k.PHASES}</span></span></li>`;
    }).join('') + `<li class="${all ? 'done' : 'later'}"><span class="rs-sn num">${all ? '✓' : '★'}</span><span><b>${esc(O.finale)}</b><span class="hint">The finale: the model is ready to build</span></span></li>`;
    const stage = all
      ? `<div class="rs-stage"><p class="lbl">All ${k.PHASES} phases drawn</p><span class="bar"><i style="width:100%"></i></span><p class="hint">The ${esc(M.name)} is ready to build.</p></div>`
      : `<div class="rs-stage"><p class="lbl">${P.done} of ${k.PHASES} phases drawn</p><span class="bar"><i style="width:${(P.done / k.PHASES * 100).toFixed(1)}%"></i></span><p class="hint">Designing a new model opens soon: five phases, each paid in materials.</p>${phaseAct(w, M, D, P)}</div>`;
    return `<section class="section rs-box"><h2 class="h2">Design phases</h2><ol class="rs-steps">${steps}</ol>${stage}</section>`;
  }

  function sectionsHTML(w, M, D) {
    const k = K(), O = k.OFFICES[w], list = O.sections.concat([k.SELF_DEFENCE_SECTION]);
    const rows = list.map((s, i) => {
      const lv = D ? levelOf(D.rec.sec[i]) : 0;
      const pips = Array.from({ length: k.LEVELS }, (_, j) => `<span class="cdb-pip${j < lv ? ' l' + (j + 1) : ''}"></span>`).join('');
      return `<li class="cdb-sec" data-sec="${i}"><span class="cdb-sn"><b>${esc(s.name)}</b><span class="hint">${esc(cap(s.aim))}</span></span><span class="cdb-pips" role="img" aria-label="${esc(s.name)}: level ${lv} of ${k.LEVELS}, ${LEVEL_NAMES[lv].toLowerCase()}">${pips}</span><span class="cdb-lv">${lv ? 'Level ' + roman(lv) + ' · ' + LEVEL_NAMES[lv] : LEVEL_NAMES[0]}</span>${sectionAct(w, M, D, i)}</li>`;
    }).join('');
    return `<section class="section rs-box"><h2 class="h2">Sections</h2><p class="hint">Five combat sections and self-defence, each with five levels from grey to gold. Every level bought raises the mark by one, up to Mk ${k.MARK_MAX}; only units built after an upgrade carry the new mark. Upgrades open soon.</p><ol class="cdb-secs">${rows}</ol></section>`;
  }

  function view() {
    const k = K();
    if (!CDB_TABS.includes(CDB.tab) || !k.OFFICES[CDB.tab]) CDB.tab = CDB_TABS[0];
    const w = CDB.tab, M = chosen(w), D = designOf(M.id), P = phaseOf(w, M, D);
    return `<div class="cdb" id="cdb" data-ca="ca1" data-tab="${w}"><header class="vh"><p class="eyebrow">Armed forces</p><h1>Design Bureau</h1><p>Your engineers draw the army’s equipment here, in one design office for each branch. Every nation holds its first tank and its first rifle as blueprints from the start.</p></header>
<div class="gv-tabs cdb-tabs" role="tablist" aria-label="Design offices">${tabsHTML()}</div>
<div class="cdb-pane" id="cdb-p-${w}" role="tabpanel" aria-labelledby="cdb-tab-${w}" data-office="${w}" data-model="${esc(M.id)}">${headHTML(w, M, D, P)}${modelsHTML(w, M)}${phasesHTML(w, M, D, P)}${sectionsHTML(w, M, D)}</div></div>`;
  }

  /* the clicks the game passes on ([data-cdb]): an office's tab, a model */
  function on(e, el) {
    const a = el.dataset.cdb;
    if (a === 'tab') { cdbShow(el.dataset.v); return; }
    if (a === 'model') {
      const w = el.dataset.w, id = el.dataset.m;
      if (!CDB_TABS.includes(w) || !modelsOf(w).some(M => M.id === id)) return;
      CDB.sel[w] = id; render();
    }
  }
  /* the tabs by keyboard: arrows, Home and End */
  function key(e, t) {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const L = CDB_TABS.length, i = CDB_TABS.indexOf(t.dataset.v), j = e.key === 'Home' ? 0 : e.key === 'End' ? L - 1 : (i + d + L) % L;
    cdbShow(CDB_TABS[j]);
    const b = typeof document !== 'undefined' && document.getElementById('cdb-tab-' + CDB_TABS[j]); if (b) b.focus();
  }

  return { view, on, key, designOf, phaseOf, modelsOf, drawing };
};
