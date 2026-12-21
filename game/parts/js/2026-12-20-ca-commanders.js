/* ───────── Citadel Ares: commanders with preset ranks, and the slot rule (#801; docs/ca-commanders.md; ideas 163, 164, 166 and 478) ─────────
   Every division has a commanding officer: a generated name and a rank of the Classic preset, Colonel (OF-5) to General
   (OF-9). The rank caps the division's battalions (a Colonel four, a General eight; functions/ca-div-core.js divSlots),
   and battalions beyond it wait in the base's reserve. A commander is promoted through victories, training (a readiness
   grade raised) and time; the server checks the merit and seals the promotion (functions/ca-cmd.js, civic op caCmdUp).
   The division cards on the Cities page (game/lazy/cadivs.js) draw the commander from the rules' lazy page, cacmdcore,
   written from functions/ca-cmd-core.js (which the server runs) by node tools/ca-cmd-lazy.mjs. This part lends it
   nothing: the card asks for it, and is drawn again when it arrives.
   Dark: only where Citadel Ares 1 is on (caHere('ca1')), as the divisions are: the Forbidden Reach while the switch is
   off. A real region never fetches it. */
LZ_API.cacmdcore=()=>({});
