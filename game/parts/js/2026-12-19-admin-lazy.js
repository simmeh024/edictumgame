/* ───────── the admin portal's Diplomatic relations page, a lazy page (19 December 2026) ─────────
   What game/lazy/faadmin.js may use, here because the loader (1250-lazy-pages.js) makes LZ_API after the page's part
   (1210-admin-portal-diplomatic-relations-page.js, which keeps FAA, faaCount, the menu entry and the way in). The
   functions the game wraps after making them (render, admShell, portalOk) are lent as calls, so the file always
   reaches the newest. */
LZ_API.faadmin=()=>({S,FAA,REGIONS,AL_TY_UI,AL_TY_KEYS,esc,rel,fmtDate,fmtTime,regName,faaCount,modPreview,portalOk:(...a)=>portalOk(...a),admShell:(...a)=>admShell(...a),admSkel,adminRequest,render:(...a)=>render(...a)});
