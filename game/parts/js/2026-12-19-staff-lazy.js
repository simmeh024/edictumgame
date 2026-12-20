/* ───────── the staff pages, a lazy section (19 December 2026) ─────────
   The admin portal, the bug desk, the Ambassador's Desk, the portal's statistics and the other pages only staff open
   sit between "@lazy staff" and "@lazy-end" comments in their parts, and the build moves them, with their styles, into
   a file of their own, assets/lazy-staff.<hash>.js (scripts/lazy-split.mjs; docs/game-source.md › Lazy sections), so
   no player downloads them before they can play. The game keeps what it needs before a page is opened (the menus and
   their counts, the checks of who may see what), and a stand-in for each page marked "@lazy-view" that shows
   "Loading…" until the file is in.
   A staff member's tab asks for the file as soon as it knows who they are, so the portal's own buttons (the menu's
   folds and pins, a Take it in the chat) work from the start. LZ_API.staff exists only in a built game (the build
   writes it): the parts as written, which the unit tests run, keep the pages in the game and ask for nothing.
   It asks as each page is drawn (shell: render's own wrappers end with the render hold and the pass, which stay the
   outermost, test/scroll-speed.test.mjs); once the file is in, lzMod only returns it. */
shell=(f=>function(){if(LZ_API.staff&&(portalRole()||S.isDesk))lzMod('staff');return f.apply(this,arguments);})(shell);
