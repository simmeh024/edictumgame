/* ───────── the Mentor Desk's pages, a lazy page (14 December 2026) ─────────
   Get help, the Mentor Desk's own tabs and the admin portal's Support › Mentors are game/lazy/mentor.js, fetched the
   first time one of them is shown (docs/game-source.md › Lazy pages), so the players who never open them do not
   download them with the game. 1190-mentor-desk.js keeps everything else and asks for the module where the pages are
   drawn (mtrHelpView, mtrDeskView, mtaView). This is what the file may use, here because the loader
   (1250-lazy-pages.js) makes LZ_API after that part. The functions the game wraps after making them (render, go, toast,
   findNation) are lent as calls, so the file always reaches the newest. */
LZ_API.mentor=()=>({S,MTR,SUP,RGC,REG,REG_BY_ID,DAY,PV,OBS,AMB_PILL,MOD_PILL,STAFF_PILL,MT_TOPICS,MT_TEAM,MT_TOPIC,MT_OPEN_MAX,MT_OPEN_ST,MT_ST,MT_X,MT_LANGS,MT_ONLINE,MT_TABS,MT_AMB_TABS,
  esc,rel,fmtDate,fmtTime,uiLang,myId,findNation:(...a)=>findNation(...a),regName,rgsOf,rgcRoleIc,isAmbId,isMentorId,mentorPillOf,
  render:(...a)=>render(...a),go:(...a)=>go(...a),toast:(...a)=>toast(...a),admShell,admSkel,civicRegistered,supApi,supRefresh,supRedraw,
  mtrNow,mtrName,mtrLangW,mtrMonthKey,mtrLastMonth,mtrMonthW,mtrAmb,mtrOnline,mtrQueue,mtrHeld,mtrSecond,mtrChatQs,mtrFrame,mtrDo,mtrDeskLoad,mtaLoad,
  NWM,NWM_BOX,mtrCall,nwmLoad,nwmFigLoad,nwmCoverLoad,nwmZone,nwmLangW,nwmSent,nwmWords,nwmRedraw,flagSVG,flagNorm,fmtPop,dmOpen,uxVisit:(...a)=>uxVisit(...a)});
