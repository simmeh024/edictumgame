/* ───────── Citadel Ares: marches (#825; docs/ca-marches.md; ideas 139, 140, 141, 435, 470 and 493) ─────────
   An attack is a march: a division leaves its base, travels a route hex by hex, and fights when it arrives. The server
   keeps every march (functions/ca-march.js), and its resolver works out the time left again when the ground changes on
   the way (functions/ca-march-due.js). The rules, routes, speeds and the time of each hex, are a lazy page, camarchcore:
   the very module the server runs (functions/ca-march-core.js, written by node tools/ca-march-lazy.mjs), so a page never
   times a march differently. Nothing asks for it yet: picking a division for a hex (#826) and the march on the map (#836)
   will, with the region's clock (regMs). */
LZ_API.camarchcore=()=>({});
