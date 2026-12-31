/* ───────── the Cities page, redrawn (15 November 2026): building icons, a skyline over each city, every city at a
   glance, calmer building rows, a shorter Build tab, mayors' portraits, a mood gauge, the defence in all, and a phone
   layout that swipes between cities ─────────
   Icons (bldIco): one line drawing per building on the menu icons' grid (24 units, 1.7 stroke, round ends), in a disc
   tinted by the building's kind. The skyline (cxSky*): the map's own city view (dcCitySpec → dcSceneCity, dcSceneWonder,
   dcRender) drawn into a canvas at the top of the city card, over the land around the city (its hills, forest, marsh,
   steppe or fields, and the sea when it is coastal); its upgrades show as coloured footings under each building. It is
   drawn after every render, on resize and when the colour scheme changes. Folds (Coming later, Built already, a
   building's Details, the overview) carry ids, so the page's own fold memory (uxDetails) keeps them as the player left
   them. The ⋯ menu on a building row is state (S.cxMenu), not a fold, so it never reopens on its own. */
const BLD_ICO={
  tslodge:'<path d="M3 20.5h18M4 20.5v-6l4-3 4 3v6M6.5 20.5v-3h3v3"/><path d="M16.5 20.5v-5M13 15.5l3.5-6 3.5 6ZM14 11l2.5-4 2.5 4"/>',
  tsoasis:'<path d="M3 20.5c3-2 6-2 9 0s6 2 9 0M12 18V7M12 8C9 4 6 5 5 7c3-1 5 0 7 2M12 8c3-4 6-3 7-1-3-1-5 0-7 2"/><circle cx="19" cy="4" r="1.5"/>',
  tsbeacon:'<path d="M3 20.5h18M8 20.5l1-11h6l1 11M8 9.5h8M10 9.5V6h4v3.5M9 6h6l-3-3Z"/><path d="M3 8l3 1M21 8l-3 1M11 16h2"/>',
  tsobserv:'<path d="M3 20.5h18M5 20.5v-6a7 7 0 0 1 14 0v6M5 14.5h14M12 7.5l4-4"/><path d="M4 5l1 1M20 4v2M19 5h2"/>',
  tsmason:'<path d="M3 20.5h18M5 20.5v-9h14v9M5 15h14M10 11.5V15M14 15v5.5"/><path d="M8 8l3-3 2 2-3 3M13 7l3-3 2 2-3 3"/>',
  tsgrain:'<path d="M3 20.5h18M5 20.5v-9l7-4 7 4v9M9 20.5v-5h6v5"/><path d="M12 7V3M12 5C10 5 9 4 9 3M12 5c2 0 3-1 3-2"/>',
  farm:'<path d="M3.5 20.5h17"/><path d="M5 20.5V11l7-5 7 5v9.5"/><path d="M9.5 20.5v-6h5v6M9.5 14.5l5 6M14.5 14.5l-5 6"/>',
  sawmill:'<circle cx="12" cy="9" r="5.5"/><circle cx="12" cy="9" r="1.4"/><path d="M12 2.5v1M17.6 5.8l-.8.6M18.5 9h-1M6.4 5.8l.8.6M5.5 9h1"/><rect x="3.5" y="16" width="17" height="4.5" rx="2.2"/><path d="M8 16v4.5"/>',
  mine:'<path d="M4.5 9.8C8 6.2 14.5 5.2 19.5 7.6"/><path d="M12 6.6 7.5 20.5"/><path d="M3.5 20.5h17"/>',
  oilwell:'<path d="M8 20.5 12 3.5l4 17"/><path d="M9.2 15.5h5.6M10.3 10.5h3.4M3.5 20.5h17"/>',
  orepit:'<path d="M3 8.5h3.5l1.5 3h8l1.5-3H21"/><path d="M8 11.5l1.5 3h5l1.5-3"/><path d="M9.5 14.5 11 17.5h2l1.5-3"/><path d="M3.5 20.5h17"/>',
  factory:'<path d="M3.5 20.5h17"/><path d="M4.5 20.5V12l5 3v-3l5 3v-3l5 3v5.5"/><path d="M16.5 13.8V4.5H19v10.8"/><path d="M7 18h1.5M11.5 18H13"/>',
  harbour:'<circle cx="12" cy="5.2" r="2"/><path d="M12 7.2v13.3M8.5 10.5h7"/><path d="M4.5 13.5c0 4 3.4 7 7.5 7s7.5-3 7.5-7"/><path d="M3 15.5l1.5-2 2 1.5M21 15.5l-1.5-2-2 1.5"/>',
  market:'<path d="M4 9.5 5.5 4.5h13L20 9.5"/><path d="M4 9.5a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/><path d="M5.5 11.5v9h13v-9"/><path d="M10 20.5v-5h4v5"/>',
  university:'<path d="M2.5 9 12 4.5 21.5 9 12 13.5Z"/><path d="M6.5 11v4.5c1.5 1.5 3.5 2.2 5.5 2.2s4-.7 5.5-2.2V11"/><path d="M20.5 9.5v5"/>',
  hospital:'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 8v8M8 12h8"/>',
  housing:'<path d="M3.5 20.5h17"/><path d="M5 20.5V9.5l4.5-3.5 4.5 3.5v11"/><path d="M14 20.5V12h5.5v8.5"/><path d="M8 13h3M8 16.5h3M16 15h1.5M16 18h1.5"/>',
  theatre:'<path d="M3.5 4.5h17M4.5 4.5v16M19.5 4.5v16M3.5 20.5h17"/><path d="M4.5 4.5c0 4 2.5 7 6 7.5M19.5 4.5c0 4-2.5 7-6 7.5"/>',
  barracks:'<path d="M5 4h2.5L18 14.5M19 4h-2.5L6 14.5"/><path d="M15.5 13l3 3M8.5 13l-3 3M17 17.5l2.5 2.5M7 17.5 4.5 20"/>',
  fortress:'<path d="M5.5 20.5V8.5H8V6h2v2.5h4V6h2v2.5h2.5v12"/><path d="M3.5 20.5h17"/><path d="M10 20.5v-4a2 2 0 0 1 4 0v4"/>',
  cathedral:'<path d="M3.5 20.5h17M12 2.5v3M10.5 4h3"/><path d="M9 20.5V10l3-4 3 4v10.5"/><path d="M4.5 20.5v-7l4.5-3M19.5 20.5v-7l-4.5-3"/><path d="M11 20.5v-3a1 1 0 0 1 2 0v3"/>',
  library:'<path d="M12 6.5c-2-1.5-5-2-8.5-1.5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5v-13C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5v13"/>',
  colossus:'<circle cx="11" cy="6.5" r="1.7"/><path d="M11 8.5v6.5M8 20.5l3-5.5 3 5.5"/><path d="M11 10.5 7.5 13M11 10.5l4-4.5"/><path d="M15.2 5.8c.8-1 .4-2.2 0-3 1 .4 1.8 1.6 1 3Z"/><path d="M6 20.5h12"/>',
  wall:'<path d="M3 20.5V11h2.5v2H8v-2h2.5v2H13v-2h2.5v2H18v-2h3v9.5"/><path d="M3 16.5h18M8 16.5v4M13.5 16.5v4M18 16.5v4"/>',
  spaceport:'<path d="M12 3c3 2.2 4.5 5.4 4.5 9.2V16h-9v-3.8C7.5 8.4 9 5.2 12 3Z"/><circle cx="12" cy="10" r="1.8"/><path d="M7.5 12.5 4.8 15.6v3l2.7-1.6M16.5 12.5l2.7 3.1v3l-2.7-1.6M10.3 19l1.7 2.4 1.7-2.4"/>',
  rail:'<path d="M7.5 3.5 5 20.5M16.5 3.5 19 20.5M6.9 8h10.2M6.2 12.5h11.6M5.6 17h12.8"/>',
  stadium:'<ellipse cx="12" cy="12" rx="9" ry="6.5"/><ellipse cx="12" cy="12" rx="5" ry="3"/><path d="M12 9v6"/>',
  power:'<path d="M13 3 6.5 13H11l-1 8 7.5-11H13Z"/>',
  airport:'<path d="M12 3c.8 0 1.3.7 1.3 1.6v4.9l7.2 4.2v1.8l-7.2-2.2v4.5l2.2 1.7v1.5L12 20l-3.5 1v-1.5l2.2-1.7v-4.5l-7.2 2.2v-1.8l7.2-4.2V4.6C10.7 3.7 11.2 3 12 3Z"/>',
  vfarm:'<rect x="7" y="3.5" width="10" height="17" rx="1"/><path d="M7 9.2h10M7 14.8h10"/><path d="M12 7.8c-1.3 0-2-.8-2-2 1.3 0 2 .8 2 2Zm0 0c1.3 0 2-.8 2-2-1.3 0-2 .8-2 2ZM12 13.4c-1.3 0-2-.8-2-2 1.3 0 2 .8 2 2Zm0 0c1.3 0 2-.8 2-2-1.3 0-2 .8-2 2Z"/>',
  fusion:'<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(-60 12 12)"/>',
  arcology:'<path d="M3.5 20.5h17"/><path d="M5 20.5 12 4l7 16.5"/><path d="M9.6 9.8h4.8M8 13.5h8M6.4 17h11.2"/>',
  hyperloop:'<path d="M8 8h8.5a4 4 0 0 1 0 8H8a4 4 0 0 1 0-8Z"/><path d="M2.5 10H5M1.8 14H5"/><circle cx="16" cy="12" r="1.3"/>',
  orbital:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 4v5.5M12 14.5V20M4 12h5.5M14.5 12H20"/>',
  elevator:'<path d="M12 20.5V7"/><circle cx="12" cy="5" r="2"/><path d="M4 20.5h16M9 20.5l3-3 3 3M10.5 13h3M10.5 9.8h3"/><path d="M3.5 6c1.5 1.8 4.8 3 8.5 3s7-1.2 8.5-3"/>',
  lunar:'<path d="M14.5 3.5a8.5 8.5 0 1 0 6 13 7 7 0 0 1-6-13Z"/><path d="M6.5 16.5a2.5 2.5 0 0 1 5 0Z"/>',
  palace:'<path d="M3.5 20.5h17M5 20.5v-8h14v8"/><path d="M8 12.5a4 4 0 0 1 8 0"/><path d="M12 8.5V5.5M10.5 5.5 12 3.5l1.5 2"/><path d="M10 20.5v-4h4v4M3.5 12.5h3M17.5 12.5h3"/>',
  mint:'<circle cx="12" cy="13" r="7.5"/><path d="M8.5 12l1-3.5 2.5 2 2.5-2 1 3.5Z"/><path d="M8.5 15.5h7"/>',
  monastery:'<path d="M3.5 20.5h17"/><path d="M8 20.5V8.5l4-4 4 4v12"/><path d="M10.5 11.5a1.5 1.5 0 0 1 3 0v2h-3Z"/><path d="M4 20.5v-6h4M20 20.5v-6h-4"/>',
  oracle:'<path d="M2.5 12c2.5-4 5.8-6 9.5-6s7 2 9.5 6c-2.5 4-5.8 6-9.5 6s-7-2-9.5-6Z"/><circle cx="12" cy="12" r="2.8"/>',
  parliament:'<path d="M3.5 20.5h17M5 17.5h14"/><path d="M6.5 17.5v-5M10 17.5v-5M14 17.5v-5M17.5 17.5v-5M5 12.5h14"/><path d="M7.5 12.5a4.5 4.5 0 0 1 9 0M12 8V5"/>',
  press:'<path d="M4.5 5.5h12v14h-10a2 2 0 0 1-2-2Z"/><path d="M16.5 9h3v8.5a2 2 0 0 1-2 2h-1"/><path d="M7.5 9h6M7.5 12.5h6M7.5 16h4"/>',
  collfarm:'<circle cx="7" cy="16.5" r="3.5"/><circle cx="17.5" cy="18" r="2"/><path d="M10.5 16.5h5M7 13V6.5h5l2 6.5h4.5v4M15.5 6.5V13"/>',
  culture:'<path d="M3.5 20.5h17M5 20.5v-9h14v9M8.5 20.5v-6M12 20.5v-6M15.5 20.5v-6"/><path d="M12 3.5l1.2 2.5 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4Z"/>',
  secpol:'<path d="M4 11.5h16"/><path d="M6.5 11.5 8 5.5c2.5 1 5.5 1 8 0l1.5 6"/><circle cx="8.5" cy="16" r="2.5"/><circle cx="15.5" cy="16" r="2.5"/><path d="M11 16h2"/>',
  parade:'<path d="M6 20.5V3.5"/><path d="M6 4.5h10l-2 3 2 3H6"/><path d="M3.5 20.5h17M11 17.5h2M15.5 17.5h2M11 14.5h2M15.5 14.5h2"/>',
  exchange:'<path d="M3.5 20.5h17M3.5 20.5V3.5"/><path d="M6.5 16l4-4.5 3 2.5 6-7"/><path d="M15.5 7h4v4"/>',
  freeport:'<path d="M3 15.5h18l-2.5 4.5h-13Z"/><path d="M6 15.5v-3h4v3M10 15.5v-5h4v5M14 15.5v-3h3.5v3"/><path d="M12 10.5V5"/>',
  outfit:'<path d="M7 8.5a5 5 0 0 1 10 0v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1Z"/><path d="M10 6V4.5a2 2 0 0 1 4 0V6"/><path d="M9.5 13.5h5v4h-5Z"/>',
  caravan:'<path d="M3.5 20.5h17M5 20.5v-9h14v9"/><path d="M9.5 20.5V16a2.5 2.5 0 0 1 5 0v4.5"/><path d="M8 11.5a4 4 0 0 1 8 0M12 7.5v-2"/>',
  maproom:'<circle cx="12" cy="12" r="8.5"/><path d="M12 5.5l2 6.5-2 6.5-2-6.5Z"/><path d="M5.5 12h2M16.5 12h2"/>',
  xclub:'<path d="M3 20.5 9.5 9l3.5 6 2-3 6 8.5Z"/><path d="M9.5 9V3.5l4 1.5-4 1.5"/>',
  diplo:'<path d="M3.5 6.5h17v11h-17Z"/><path d="M3.5 6.5 12 13l8.5-6.5"/><circle cx="12" cy="15.5" r="2"/>',
  warehouse:'<path d="M3.5 20.5V9.5L12 4.5l8.5 5v11"/><path d="M7 20.5v-7h10v7M7 16h10M7 18.3h10"/>',
  cbank:'<ellipse cx="12" cy="6.5" rx="7" ry="2.5"/><path d="M5 6.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4"/><path d="M5 10.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4"/><path d="M5 14.5v3c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-3"/>',
  court:'<path d="M12 4v16.5M7 20.5h10M5 7h14"/><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0Z"/><path d="M19 7l-2.5 6a2.5 2.5 0 0 0 5 0Z"/>',
  baths:'<path d="M3 16c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1"/><path d="M3 20c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1"/><path d="M8 12c-1-1.3 1-2.2 0-3.5s1-2.2 0-3.5M12 12c-1-1.3 1-2.2 0-3.5s1-2.2 0-3.5M16 12c-1-1.3 1-2.2 0-3.5s1-2.2 0-3.5"/>',
  aqueduct:'<path d="M3 20.5h18"/><path d="M3 8.5h18M3 11h18M4 11v5.5M20 11v5.5"/><path d="M4 20.5v-4a2.65 2.65 0 0 1 5.3 0v4M9.3 20.5v-4a2.7 2.7 0 0 1 5.4 0v4M14.7 20.5v-4a2.65 2.65 0 0 1 5.3 0v4"/><path d="M6 5.5c.7-.8 1.3-.8 2 0s1.3.8 2 0 1.3-.8 2 0 1.3.8 2 0 1.3-.8 2 0"/>',
  temple:'<path d="M3.5 20.5h17"/><path d="M5 20.5V19h14v1.5"/><path d="M6.5 19v-7M10 19v-7M14 19v-7M17.5 19v-7"/><path d="M5 12h14"/><path d="M5.5 12a6.5 5.2 0 0 1 13 0"/><path d="M12 6.8V4"/><path d="M11 3.3a1 1 0 1 0 2 0 1 1 0 1 0-2 0"/>',
  philo:'<path d="M3.5 20.5h17"/><path d="M4 18.5h16M4 11h16M3.5 9h17"/><path d="M6 18.5V11M10 18.5V11M14 18.5V11M18 18.5V11"/><path d="M12 6.8c-1.5-.9-3.5-1.1-5-.7V3.6c1.5-.4 3.5-.2 5 .7 1.5-.9 3.5-1.1 5-.7v2.5c-1.5-.4-3.5-.2-5 .7ZM12 4.3v2.5"/>',
  conserv:'<path d="M3.5 20.5h17"/><path d="M5 20.5V11h14v9.5"/><path d="M4 11c2-3.5 14-3.5 16 0"/><path d="M8 20.5V17a1.2 1.2 0 0 1 2.4 0v3.5M13.6 20.5V17a1.2 1.2 0 0 1 2.4 0v3.5"/><path d="M13.1 6V2.5l2.6.8"/><path d="M11 6a1.05 1.05 0 1 0 2.1 0 1.05 1.05 0 1 0-2.1 0"/>',
  recycle:'<path d="M19 12a7 7 0 0 1-12 4.9"/><path d="M5 12a7 7 0 0 1 12-4.9"/><path d="M17 3.5v3.6h-3.6M7 20.5v-3.6h3.6"/>',
  reserve:'<path d="M12 3 6.5 10.5h3L5.5 16h13l-4-5.5h3Z"/><path d="M12 16v4.5"/>',
  observ:'<path d="M4 20.5h16"/><path d="M5.5 20.5v-6a6.5 6.5 0 0 1 13 0v6M5.5 14.5h13"/><path d="M11 8.2 15.5 3.5"/>',
  gardens:'<path d="M3.5 20.5h17M5 20.5v-4h14v4M7.5 16.5v-4h9v4M10 12.5v-4h4v4"/><path d="M12 8.5c0-1.6 1-2.8 2.4-3.2M12 8.5c0-1.6-1-2.8-2.4-3.2M6.2 16.5c0-1 .7-1.6 1.4-1.6M17.8 16.5c0-1-.7-1.6-1.4-1.6"/>',
  digs:'<path d="M9.5 3.5h5M10.5 3.5V6c-3 1.2-4.5 4-4.5 7 0 3.5 2.4 6.5 6 7.5 3.6-1 6-4 6-7.5 0-3-1.5-5.8-4.5-7V3.5"/><path d="M6.2 11h11.6"/>',
  granary:'<path d="M6.5 20.5V9a5.5 5.5 0 0 1 11 0v11.5"/><path d="M3.5 20.5h17M6.5 11.5h11M6.5 16h11"/>',
  mctrl:'<rect x="3.5" y="4.5" width="17" height="11.5" rx="1"/><path d="M9 20.5h6M12 16v4.5"/><path d="M7 12.5c3-4 7-5 10-5"/><circle cx="17" cy="7.5" r="1"/>',
  dsts:'<path d="M5 6.5a9 9 0 0 0 12.5 12.5Z"/><path d="M11.3 12.7 16 8"/><circle cx="16.8" cy="7.2" r="1.2"/><path d="M9 17.5 7 20.5h6"/>',
  robo:'<rect x="5" y="7.5" width="14" height="11" rx="2"/><path d="M12 7.5v-3"/><circle cx="12" cy="3.8" r=".9"/><circle cx="9" cy="12.5" r="1.3"/><circle cx="15" cy="12.5" r="1.3"/><path d="M9.5 16h5M3 12v3M21 12v3"/>',
  crewc:'<circle cx="12" cy="11" r="7"/><path d="M8 10.5a4 3 0 0 1 8 0v1a4 3 0 0 1-8 0Z"/><path d="M7 17l-1.5 3.5h13L17 17"/>',
  /* not buildings: works an edict has put up (edwRows) */
  edw:'<path d="M4 15.5a8 8 0 0 1 16 0Z"/><path d="M12 7.5v-2M9.5 8.2 9 6.5M14.5 8.2 15 6.5"/><path d="M3 15.5h18M6 18.5h12"/>'
};
const BLD_ICO_DEF='<path d="M3.5 20.5h17"/><path d="M5 20.5V11h5"/><path d="M10 20.5V4.5h5.5v16"/><path d="M15.5 9H19v11.5"/>';
function bldKindOf(k){const B=BUILDINGS[k];return !B?'prod':B.w?'won':B.c||'prod';}
function bldKindName(k){const B=BUILDINGS[k];if(!B)return '';if(B.w)return 'Wonder';const c=BLD_CATS.find(c=>c[0]===B.c);return c?c[1]:'';}
function bldIco(k,cls){return `<span class="b-ic bc-${k==='edw'?'prod':bldKindOf(k)}${cls?' '+cls:''}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">${BLD_ICO[k]||BLD_ICO_DEF}</svg></span>`;}
function bldTag(k,t){const c=bldKindOf(k);return `<span class="bld-cat bld-tag cat-${c} bc-${c}">${esc(t||bldKindName(k))}</span>`;}

/* a building row's first line: what it brings here a day, in bold, or else what it does, in words */
function bldLead(ct,k){
  /* at tier II, its line's own words (a Trading House's two trade deal slots) */
  const tq=ct&&ct.tr&&ct.tr[k],B=tq&&tq.t>=2?bEff(k,tq.t,tq.ln):BUILDINGS[k];let g=null;try{g=bldGain(ct,k,ct.tT);}catch(e){}
  if(!g||g.dorm||!g.res||!g.res.length)return {h:esc(B.d),d:false};
  const amt=q=>`${q.v<0?'−':'+'}${fmtAmt(Math.abs(q.v))} ${esc(resName(q.r))}`,paid=(g.up||[]).filter(q=>!q.free).map(q=>`${fmtAmt(q.v)} ${esc(resName(q.r))}`);
  return {h:`<b>${list(g.res.map(amt))}</b> a day${paid.length?`; uses ${list(paid)} a day`:''}`,d:true};
}
/* the laws that boost a building (bldTop's "Boosted by …" line), for the short lines and a row's Details */
function bldBoostHtml(k,n){try{return (bldTop(k,n).match(/<p class="hint nb-boost">[\s\S]*?<\/p>/g)||[]).join('');}catch(e){return '';}}
/* the ⋯ menu on a building row: Demolish… (then the row asks to confirm, as before) */
function bldMenu(ct,k){
  const key=ct.id+':'+k,open=S.cxMenu===key,B=BUILDINGS[k];
  return `<span class="bld-mx"><button type="button" class="bld-mx-b" data-act="cx-menu" data-id="${esc(ct.id)}" data-k="${k}" aria-haspopup="menu" aria-expanded="${open}" aria-label="More for ${esc(B.n)}" title="More"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg></button>${open?`<span class="bld-mx-p" role="menu"><button type="button" class="bld-mx-i" role="menuitem" data-act="ct-demo-ask" data-id="${esc(ct.id)}" data-k="${k}">Demolish ${esc(B.n)}…</button></span>`:''}</span>`;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="cx-menu"]');
  if(el){S.cxMenu=S.cxMenu===el.dataset.id+':'+el.dataset.k?null:el.dataset.id+':'+el.dataset.k;render();
    /* render() has drawn the menu already: focus its item now, not a frame later (the click's own focus is done) */
    if(S.cxMenu){const i=document.querySelector('.bld-mx-p .bld-mx-i');if(i)i.focus({preventScroll:true});}return;}
  if(S.cxMenu&&!(e.target.closest&&e.target.closest('.bld-mx-p'))){S.cxMenu=null;render();}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.cxMenu){const k=S.cxMenu;S.cxMenu=null;render();const [id,b]=k.split(':');const t=document.querySelector(`[data-act="cx-menu"][data-id="${CSS.escape(id)}"][data-k="${CSS.escape(b)}"]`);if(t)t.focus();}});

/* the Build tab's stockpile, kept in view while the plans scroll by */
function cxMiniStock(n){
  const st=stockNow(n,Date.now()),cap=stockCap(n);
  return `<div class="cx-mini" aria-label="Stockpile">${RES.map(r=>`<button type="button" class="cx-mn stk-${r}${st[r]>=cap?' full':''}" data-act="res-bd" data-r="${r}" aria-haspopup="dialog" title="${esc(RES_INFO[r][0])}: see where it comes from">${resIco(r,'s')}<span class="u-sr">${esc(RES_INFO[r][0])} </span><span data-live="stock" data-r="${r}">${fmtStock(st[r])}</span></button>`).join('')}</div>`;
}

/* ── every city at a glance (two or more): a table to sort, a row to open ── */
const CX_OVW_COLS=[['nm','City'],['pop','People'],['ti','Title'],['blk','Blocks'],['mood','Mood'],['bld','Builders'],['my','Mayor']];
function cxOvwRow(ct,T,now){
  const b=blkOf(ct,T),u=blkUsed(ct),mine=ct.fid===myId(),occ=!ct.active||(mine&&!cxOk(ct,T)),cur=ct.prog.find(x=>x.s<=now)||ct.prog[0],band=ct.mood!=null&&ct.active?cxBand(ct.mood):null;
  const my=ct.rec&&cxCityExtras(ct.rec).my,idle=!occ&&mine&&!ct.prog.length&&u<b.n,ev=mine&&!occ&&cxEvDue(ct,now);
  const pv=cxPrvOf(ct),up=!occ&&mine?cxUpNow(ct,now):null;
  return {ct,nm:ct.nm,ti:ct.rec?blkTi(ct.rec):0,pop:ct.active?b.pop:0,blk:b.n?u/b.n:1,u,n:b.n,mood:band?ct.mood:-1,band,bld:occ?3:idle?0:cur||up?1:2,cur,up,idle,occ,my,ev,prv:pv?pv.nm:'',pid:pv?pv.id:0,seat:!!pv&&pv.seat===ct.c};
}
function cxOverview(T,all,sel,now){
  if(all.length<2)return '';
  const s=S.cxSort||{k:'',d:1},rows=all.map(ct=>cxOvwRow(ct,T,now)),cols=cxOvwCols(),pc=cols.some(c=>c[0]==='prv');
  if(s.k){const v=r=>s.k==='my'?(r.my?r.my.nm:'~'):s.k==='prv'?(r.prv||'~'):r[s.k];rows.sort((a,b)=>{const x=v(a),y=v(b);return (typeof x==='string'?x.localeCompare(y):x-y)*s.d;});}
  const th=([k,l])=>`<th scope="col"${s.k===k?` aria-sort="${s.d>0?'ascending':'descending'}"`:''} class="cx-ov-${k}"><button type="button" class="cx-sort" data-act="cx-sort" data-k="${k}">${l}<span class="cx-sort-a" aria-hidden="true">${s.k===k?(s.d>0?'▲':'▼'):''}</span></button></th>`;
  const bl=r=>cxBlks(r.ct,r.n,r.up),upL=r=>r.up?`<span class="cx-ov-up">${cxUpLine(r.up,now)}</span>`:'';
  const row=r=>`<tr class="${r.ct.id===sel?'on':''}${r.idle?' idle':''}"><th scope="row" class="cx-ov-nm"><button type="button" class="cx-ov-go" data-act="cx-sel" data-id="${esc(r.ct.id)}" aria-current="${r.ct.id===sel}">${r.ct.rec&&r.ct.fn?ccSVG(r.ct,'cc-s'):''}<b>${esc(r.nm)}</b>${r.ct.rec&&r.ct.rec.cq?` <span class="chip" title="Taken from ${esc(r.ct.rec.cq)}; it does not count against your cities">Captured</span>`:''}${r.ct.cap?' <span class="chip">Capital</span>':''}${r.ev?'<span class="cx-dot" title="A matter waits for you" aria-label="A matter waits for you">!</span>':''}</button></th>${pc?`
    <td class="cx-ov-prv">${r.pid?`<button type="button" class="linkish cx-ov-pl" data-act="prv-go" data-id="${r.pid}">${esc(r.prv)}</button>${r.seat?' <span class="cx-ov-n">seat</span>':''}`:'—'}</td>`:''}
    <td class="cx-ov-pop">${r.pop?cpFmt(r.pop):'—'}</td>
    <td class="cx-ov-ti">${r.ti?blkTiChip(r.ct.rec):'—'}</td>
    <td class="cx-ov-blk"><span class="cx-ov-b">${r.u}/${r.n}</span><span class="cx-blks" aria-hidden="true">${bl(r)}</span></td>
    <td class="cx-ov-mood">${r.band?`<span class="cx-mood-t ${r.band[3]}">${r.band[1]}</span> <span class="cx-ov-n">${r.ct.mood}</span>`:'—'}</td>
    <td class="cx-ov-bld">${r.occ?'<span class="cx-ov-occ">Occupied</span>':r.cur?`${bldIco(r.cur.k,'b-ic-xs')}${esc(BUILDINGS[r.cur.k].n)} · ${fmtDur(Math.max(0,r.cur.d-now))}${upL(r)}`:r.idle?`<span class="cx-ov-idle">Idle · ${r.n-r.u===1?'one empty block':(r.n-r.u)+' empty blocks'}</span>${upL(r)}`:r.ct.fid!==myId()?'Captured':r.up?cxUpLine(r.up,now):'Every block in use'}</td>
    <td class="cx-ov-my">${r.my?esc(r.my.nm):r.ct.fid===myId()&&!r.occ?'<span class="cx-ov-none">None yet</span>':'—'}</td></tr>`;
  return `<details class="cx-ovw" id="cx-ovw" open><summary>All ${all.length} cities at a glance</summary><div class="cx-ovw-w"><table class="cx-ovw-t"><thead><tr>${cols.map(th).join('')}</tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div><p class="hint cx-ovw-h">Sort by any column; a city's name opens it below.</p></details>`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cx-sort"]');if(!el)return;const k=el.dataset.k,s=S.cxSort||{k:'',d:1};
  S.cxSort=s.k===k?{k,d:-s.d}:{k,d:k==='nm'||k==='bld'||k==='prv'?1:-1};render();requestAnimationFrame(()=>{const b=document.querySelector(`[data-act="cx-sort"][data-k="${k}"]`);if(b)b.focus({preventScroll:true});});});

/* ── the skyline over a city's card ── */
function cxSkyHTML(ct){return `<div class="cx-sky" aria-hidden="true"><canvas class="cx-sky-cv" data-cx-sky="${esc(ct.fid+'|'+ct.id)}" width="1" height="1"></canvas></div>`;}
function cxSkyCols(){const cs=getComputedStyle(document.documentElement),C=k=>cs.getPropertyValue(k).trim();
  return {sea:C('--sea'),sea2:C('--sea-2'),land:C('--land'),hill:C('--hill'),mount:C('--mount'),forest:C('--forest'),marsh:C('--marsh'),arid:C('--arid'),polder:C('--polder'),coast:C('--coast'),ink:C('--ink'),sheet:C('--sheet'),stamp:C('--stamp'),down:C('--down'),accent:C('--accent')};}
/* what the land around a city is mostly like: shares of its worked hexes */
function cxSkyLand(ct){
  const cells=(ct.dist&&ct.dist.length?ct.dist:[ct.c]).filter(c=>c>=0),o={mount:0,hill:0,forest:0,marsh:0,arid:0,farm:0,coast:false,side:1};
  for(const c of cells){const t=MAP.T[c],bi=typeof BIOME!=='undefined'?BIOME[c]:0;if(t>=4)o.mount++;else if(t===3)o.hill++;if(bi===2)o.forest++;else if(bi===3)o.marsh++;else if(bi===4)o.arid++;else if(bi===1||bi===7)o.farm++;}
  for(const k of ['mount','hill','forest','marsh','arid','farm'])o[k]/=Math.max(1,cells.length);
  try{o.coast=isCoastal(ct.c);}catch(e){}
  if(o.coast)for(let d=0;d<6;d++){const nb=MAP.nbr[ct.c*6+d];if(nb>=0&&MAP.T[nb]<2){o.side=MAP.cx[nb]<MAP.cx[ct.c]?-1:1;break;}}
  return o;
}
const CX_UG_HEX={grey:['#8a9693','#a3aeab'],green:['#2e9a52','#5cc882'],blue:['#2f6fd0','#6aa5f0'],purple:['#8a4cd0','#b38cf2'],gold:['#cf9a12','#f0c445']};
/* What each canvas shows, in one string: everything the picture is made from. A canvas the redraw of the page kept
   (rpAttrsSame) is drawn again only when that string changes; the ten minutes in it draw each afresh now and then.
   at: the frame's size, the screen's density and the colours, asked for all pictures before the first is drawn */
const CX_SKY=new WeakMap();
function cxSkyDraw(cv,ct,T,at){
  const {W,H,dpr,col}=at,g=cv.getContext('2d');if(!g)return;
  const dk=rlfDark(col),now=Date.now(),r=rng(hash(ct.fid+':sky:'+ct.c)),gy=Math.round(H*0.82),L=cxSkyLand(ct);
  /* the city and its wonders, laid out first so the land can leave room for them */
  const x=ct.hi>=0&&T.list[ct.hi]?T.list[ct.hi]:{n:ct.fn,me:false},tier=ct.active?cityTier(ct,T):0,row=dcRowOf(ct,null,now);
  const wl=ct.rec?cxWallLv(ct.rec,now):0,wu=ct.rec&&cxCityExtras(ct.rec).wu;
  if(wl||(wu&&wu.d>now&&wu.s<=now))row.push({ic:'walls',p:wl?1:Math.round(dcProg(wu,now)*10)/10});
  const sp=dcCitySpec(ct,x,tier,!!ct.cap||DC_LOOK.two(ct),row),won=ct.done.filter(k=>BUILDINGS[k]&&BUILDINGS[k].w).map(k=>({k,p:1})).concat(ct.prog.filter(b=>BUILDINGS[b.k]&&BUILDINGS[b.k].w&&b.s<=now).map(b=>({k:b.k,p:Math.round(dcProg(b,now)*10)/10})));
  const role=x.me?'me':'other',fl=x.n&&x.n.flag&&x.n.flag.c&&x.n.flag.c[0],pal=dcPal(col,role,fl,x.n?DC_LOOK.f(x,ct):null),foot=it=>ct.tr&&ct.tr[it.k]?5:ct.ug[it.k]|0;
  const sig=JSON.stringify([W,H,dpr,col,L,sp.key,won,ct.ug?row.map(foot):0,pal.key,ct.fid,ct.c,Math.floor(now/600000)]);if(CX_SKY.get(cv)===sig)return;CX_SKY.set(cv,sig);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
  cv.style.width=W+'px';cv.style.height=H+'px';g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  /* round line ends for ridges, waves and trees in the wide picture over a city, plain ones on the small cards: said
     here, since a canvas keeps what dcRender set the time before */
  {const wide=!cv.closest('.cx-card');g.lineJoin=wide?'round':'miter';g.lineCap=wide?'round':'butt';}
  const city=dcSceneCity(sp),scenes=[{sc:city,city:1}];
  won.forEach((w,i)=>{const s={sc:dcSceneWonder(w.k,w.p,false)};if(i%2)scenes.unshift(s);else scenes.push(s);});
  const gap=1.4,wu2=scenes.reduce((s,o)=>s+o.sc.b[2]-o.sc.b[0],0)+gap*(scenes.length-1),hu=Math.max(...scenes.map(o=>o.sc.b[3]-o.sc.b[1]));
  const u=Math.min((W*0.84)/wu2,(gy-8)/hu,W<480?7:9.5),cw=wu2*u,c0=(W-cw)/2,c1=c0+cw;
  /* the sky */
  const sk=g.createLinearGradient(0,0,0,gy);sk.addColorStop(0,col.sea2);sk.addColorStop(1,col.sheet);g.fillStyle=sk;g.fillRect(0,0,W,gy+1);
  /* far land: mountains or hills */
  const ridge=(c,amp,base,f)=>{g.beginPath();g.moveTo(0,gy);for(let px=0;px<=W;px+=6){const y=base-amp*(0.55+0.45*Math.sin(px*f+r()*0.15+1.7)*Math.cos(px*f*0.37+0.4));g.lineTo(px,y);}g.lineTo(W,gy);g.closePath();g.fillStyle=c;g.fill();};
  if(L.mount>0.12){g.beginPath();g.moveTo(0,gy);let px=-20;while(px<W+20){const w=40+r()*70,h=(0.3+r()*0.32)*gy;g.lineTo(px+w/2,gy-h);g.lineTo(px+w,gy-h*0.25*r());px+=w*0.8;}g.lineTo(W,gy);g.closePath();g.fillStyle=col.mount;g.fill();
    g.globalAlpha=dk?0.25:0.55;g.strokeStyle=col.sheet;g.lineWidth=1;g.stroke();g.globalAlpha=1;}
  if(L.hill>0.12||L.mount>0.12)ridge(col.hill,gy*0.16,gy-gy*0.06,0.018);
  else ridge(dcMix(col.land,col.forest,0.35)||col.land,gy*0.08,gy-gy*0.02,0.011);
  /* the ground, and the sea beside a coastal city */
  g.fillStyle=col.land;g.fillRect(0,gy,W,H-gy);
  if(L.farm>0.2){g.globalAlpha=dk?0.5:0.7;g.fillStyle=col.polder;for(let px=6;px<W;px+=30){if(px+24>c0-8&&px<c1+8)continue;g.beginPath();g.moveTo(px,gy+4);g.lineTo(px+18,gy+4);g.lineTo(px+22,H-3);g.lineTo(px+2,H-3);g.closePath();g.fill();}g.globalAlpha=1;}
  if(L.arid>0.2){g.fillStyle=col.arid;for(let px=10;px<W;px+=90){if(px+70>c0&&px<c1)continue;g.beginPath();g.ellipse(px+35,gy+2,40,7,0,Math.PI,Math.PI*2);g.fill();}}
  if(L.coast){const sx=L.side>0?Math.max(c1+18,W*0.78):0,ex=L.side>0?W:Math.min(c0-18,W*0.22);if(ex-sx>20){g.fillStyle=col.sea;g.fillRect(sx,gy+1,ex-sx,H-gy);g.strokeStyle=col.coast;g.lineWidth=1;g.globalAlpha=0.8;
    for(let y=gy+5;y<H;y+=5){g.beginPath();for(let px=sx+4;px<ex-4;px+=12){g.moveTo(px,y);g.quadraticCurveTo(px+3,y-2,px+6,y);}g.stroke();}g.globalAlpha=1;}}
  g.strokeStyle=col.ink;g.globalAlpha=0.35;g.lineWidth=1;g.beginPath();g.moveTo(0,gy+0.5);g.lineTo(W,gy+0.5);g.stroke();g.globalAlpha=1;
  /* trees and reeds either side of the city */
  const side=(fn,n)=>{for(let i=0;i<n;i++){const px=r()<0.5?r()*(c0-14):c1+14+r()*(W-c1-14);if(px<4||px>W-4)continue;if(L.coast&&(L.side>0?px>Math.max(c1+18,W*0.78)-6:px<Math.min(c0-18,W*0.22)+6))continue;fn(px);}};
  if(L.forest>0.15)side(px=>{const h=10+r()*12;g.fillStyle=col.forest;g.strokeStyle=col.ink;g.globalAlpha=0.9;g.beginPath();g.ellipse(px,gy-h*0.62,h*0.34,h*0.4,0,0,Math.PI*2);g.fill();g.globalAlpha=0.4;g.lineWidth=0.8;g.stroke();g.beginPath();g.moveTo(px,gy);g.lineTo(px,gy-h*0.3);g.stroke();g.globalAlpha=1;},Math.round(6+L.forest*18));
  if(L.marsh>0.15)side(px=>{g.strokeStyle=dcMix(col.marsh,col.ink,0.45)||col.ink;g.lineWidth=1;g.beginPath();for(let j=0;j<4;j++){const xx=px+j*2.2-3;g.moveTo(xx,gy);g.lineTo(xx+(j-1.5)*0.8,gy-5-r()*5);}g.stroke();},Math.round(5+L.marsh*14));
  /* the city, its wonders beside it, standing on the ground line */
  const D=Object.assign({},pal,{px:1/u});
  let cur=c0;
  for(const o of scenes){const [x0,,x1,y1]=o.sc.b,ox=cur-x0*u,oy=gy-y1*u+(o.city?0:0.5);
    g.setTransform(dpr*u,0,0,dpr*u,dpr*ox,dpr*oy);dcRender(g,o.sc,D,'hi');
    if(o.city&&ct.ug){/* coloured footings: each upgraded building's colour under it */
      const items=row.filter(it=>it.ic!=='walls'),rk=[1,1,1.08,1.22,1.36,1.5,1.5][Math.max(0,tier)]||1;
      let xx=-(items.reduce((s,it)=>s+DC_GLYPH[it.ic].w*rk,0)+(items.length-1)*0.4)/2;
      for(const it of items){const w=DC_GLYPH[it.ic].w*rk,gd=foot(it);
        if(gd>0&&it.p>=1){const c=CX_UG_HEX[CX_UG[gd-1].c][dk?1:0];g.fillStyle=c;if(gd>=5){g.shadowColor=c;g.shadowBlur=6*dpr;}g.fillRect(xx+0.15,DC_ROWY+0.02,w-0.3,0.5);g.shadowBlur=0;}
        xx+=w+0.4;}}
    g.setTransform(dpr,0,0,dpr,0,0);cur+=(x1-x0)*u+gap*u;}
}
function cxSkyPaint(){
  if(S.view!=='cities')return;const cvs=document.querySelectorAll('canvas[data-cx-sky]');if(!cvs.length)return;
  let T,CS;try{T=territory();CS=cityState(T);}catch(e){return;}
  /* every frame's size is asked before the first canvas is set, so the page is laid out once and not once a picture */
  const col=cxSkyCols(),dpr=Math.min(2,window.devicePixelRatio||1),at=[...cvs].map(cv=>{const w=cv.parentElement,W=w?w.clientWidth:0;return W?{W:Math.round(W),H:Math.round(w.clientHeight)||110,dpr,col}:null;});
  cvs.forEach((cv,i)=>{const [fid,id]=cv.dataset.cxSky.split('|'),ct=at[i]&&CS.all.find(c=>c.fid===fid&&c.id===id);if(ct)try{cxSkyDraw(cv,ct,T,at[i]);}catch(e){CX_SKY.delete(cv);}});
}
render=(f=>function(){const r=f.apply(this,arguments);try{cxSkyPaint();}catch(e){}return r;})(render);
{let t=0;window.addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(cxSkyPaint,120);});
  try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>setTimeout(cxSkyPaint,30));}catch(e){}}

/* ── the People tab: a mood gauge, its reasons as bars, and mayors with faces ── */
function cxGauge(v){
  const R=40,cx=50,cy=50,pt=t=>{const a=Math.PI*(1-t/100);return [cx+R*Math.cos(a),cy-R*Math.sin(a)];},arc=(a,b)=>{const [x0,y0]=pt(a),[x1,y1]=pt(b);return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;};
  const segs=[[0,30,'down'],[30,50,'warn'],[50,75,'mid'],[75,100,'up']],[nx,ny]=(()=>{const a=Math.PI*(1-clamp(v,0,100)/100);return [cx+(R-9)*Math.cos(a),cy-(R-9)*Math.sin(a)];})();
  return `<svg class="cx-gauge" viewBox="0 0 100 58" aria-hidden="true" focusable="false">${segs.map(([a,b,c])=>`<path class="cg-${c}${v>=a&&(v<b||b===100)?' on':''}" d="${arc(a+0.6,b-0.6)}"/>`).join('')}<line class="cg-n" x1="${cx}" y1="${cy}" x2="${nx.toFixed(2)}" y2="${ny.toFixed(2)}"/><circle class="cg-c" cx="${cx}" cy="${cy}" r="3.4"/></svg>`;
}
function cxMoodParts(parts){
  const mx=Math.max(10,...parts.map(([d])=>Math.abs(d)));
  /* t: the words, or a matter's ripple, whose words are written only here */
  return parts.map(([d,t])=>`<li><span class="cx-mp-t">${esc(typeof t==='string'?t:t.lbl)}</span><span class="cx-mp-bar" aria-hidden="true"><i class="${d>0?'up':'down'}" style="width:${(Math.abs(d)/mx*50).toFixed(1)}%"></i></span><b class="${d>0?'up':'down'}">${d>0?'+':'−'}${Math.abs(d)}</b></li>`).join('');
}
/* a mayor's face: the Government page's medallion, in the cabinet's dress code under the mayor's own look (chosen in
   Customise › Portraits, x.l), of an age fixed by the name */
function cxMayorMed(ct,x,cls){try{const age=38+hash(ct.id+':'+x.nm)%30,o=ptCand(ct.fn||S.nation,{nm:x.nm},age,{cls,small:1,ink:'var(--accent)',...ptTerm(x.t)}),l=x.l&&ptLookNorm(x.l);
  if(l){o.look=Object.assign({},o.look,l);o.old=ptOld(o.look,age);}return cvMed(o);}catch(e){return '';}}

/* ── the Defence tab: the city's defence in all, and its walls as rings ── */
function cxDefTotal(ct,T){if(!(ct.hi>=0))return 1;let m=1;try{m*=cityDefMult(T,ct.hi,ct.c);}catch(e){}try{m*=cxDefAt(T,ct.hi,ct.c).m;}catch(e){}return m;}
function cxRings(lv,wip){
  const hex=(r)=>{let d='';for(let i=0;i<6;i++){const a=Math.PI/3*i-Math.PI/2;d+=(i?'L':'M')+(60+r*Math.cos(a)).toFixed(2)+' '+(60+r*Math.sin(a)).toFixed(2);}return d+'Z';};
  let s='';for(let l=3;l>=1;l--){const st=l<=lv?'on':l===wip?'wip':'off';s+=`<path class="cr-${st}" d="${hex(24+l*11)}"/>`;}
  return `<svg class="cx-rings" viewBox="0 0 120 120" aria-hidden="true" focusable="false">${s}<path class="cr-city" d="${hex(18)}"/><path class="cr-tw" d="M52 70V54h3v-3h3v3h4v-3h3v3h3v16Z"/></svg>`;
}

/* ── the phone: a pager under the city's name, and a swipe across the card for the next city ── */
function cxOrder(){try{const {T,mine,held}=myCityStates();return cxJoinSorted(mine).concat(cpSorted(held,T));}catch(e){return [];}}
function cxStep(d){
  const all=cxOrder();if(all.length<2)return;const i=all.findIndex(c=>c.id===S.cxSel),nx=all[((i<0?0:i)+d+all.length)%all.length];
  const wasBuild=!!S.cityOpen;S.cxSel=nx.id;S.cityMsg='';S.confirmDemo=null;S.cxMenu=null;S.c3Ren=null;S.c3Ab=null;S.cityOpen=wasBuild?nx.id:null;render();
  const m=document.getElementById('cx-main');if(m&&m.getBoundingClientRect().top<0)cxShow();
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="cx-step"]');if(el)cxStep(+el.dataset.d);});
{let sw=null;
  document.addEventListener('touchstart',e=>{sw=null;if(S.view!=='cities'||e.touches.length!==1||window.innerWidth>860)return;const t=e.target;
    if(!t.closest||!t.closest('#cx-main')||t.closest('.stabs,.cx-cats,.cx-mini,.cx-ovw-w,.sites,.prv-tiles,.prv-sw,input,textarea,select,[contenteditable]'))return;
    sw={x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()};},{passive:true});
  document.addEventListener('touchend',e=>{if(!sw)return;const p=e.changedTouches[0],dx=p.clientX-sw.x,dy=p.clientY-sw.y,dt=Date.now()-sw.t;sw=null;
    if(dt>800||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*0.5)return;cxStep(dx<0?1:-1);},{passive:true});}
/* ───────── Settings, regrouped (18 November 2026) ─────────
   The tabs grew one at a time; here they sit in five groups (SG_GROUPS): Your nation · Play · Contact and privacy ·
   Look and feel · Account, with three new tabs: Map (the layers the map opens with), Pages (start page, What's next,
   the stockpile, Ask before…) and Privacy (online status, read receipts, blocked nations, who can reach me).
   On a wide screen the groups head the list down the side. Below 1180px Settings opens on that list (SG.home), each
   tab with its line of what is set; a tab then opens on its own under an "All settings" button, and the browser's Back
   goes back to the list. The search box above the list shows, as you type, every card in every tab that matches
   (SG.q, sgFilter). Each card carries one badge for where it is kept (SG_SCOPE). Cards are moved between tabs by id
   once the page is drawn (sgArrange), so the functions that draw them stay where they were. A change that applies at
   once can be undone from its toast (sgUndo replays the control as it was before), and most tabs have Reset this tab.
   Pages that have settings of their own carry a gear in their heading (SG_GEAR). */
SG_TABS.push(['map','Map'],['pages','Pages'],['privacy','Privacy']);
const SG_GROUPS=[['you','Your nation',['nation']],['play','Play',['edicts','land','map','pages']],['talk','Contact and privacy',['notif','letters','chat','privacy']],['look','Look and feel',['display','access','sound','nav']],['acct','Account',['account']]];
{const by=new Map(SG_TABS.map(t=>[t[0],t])),o=SG_GROUPS.flatMap(g=>g[2]).filter(k=>by.has(k)).map(k=>by.get(k));for(const t of SG_TABS)if(!o.includes(t))o.push(t);SG_TABS.splice(0,SG_TABS.length,...o);}
Object.assign(SG,{home:false,jump:false,q:'',pushed:false});
const sgNarrow=()=>{try{return matchMedia('(max-width:1179px)').matches;}catch(e){return false;}};
const sgLS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}return null;};
const sgJSON=k=>{try{const o=JSON.parse(sgLS(k)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}};

/* where each card is kept: this device, every device of your nation, seen by other players, or your account */
const SG_SCOPE_L={dev:'This device',nat:'All your devices',pub:'Seen by others',acc:'Your account'};
const SG_SCOPE={'set-name':'pub','set-leader':'pub','set-particulars':'pub','set-culture':'pub','set-mapc':'pub','set-look':'pub',
  'away-box':'nat','set-edicts':'nat','sg-topics':'nat','set-land':'nat','set-land-auto':'nat','set-map-layers':'dev',
  'set-start':'dev','set-tasks':'dev','set-rates':'dev','set-ask':'dev','set-ntf-grid':'','set-notif':'dev','set-letters-push':'dev','set-mail':'acc',
  'set-letters-off':'nat','set-letters-mu':'nat','set-chat-btn':'dev','set-chat-on':'nat','set-chat-world':'nat','set-chat-fr':'nat','set-chat-es':'nat','set-chat-pp':'nat',
  'set-reach':'pub','set-online':'pub','set-letters-rr':'pub','set-letters-bl':'nat','set-lang':'dev','set-gloss':'dev','set-appearance':'dev','set-access':'dev','set-fmt':'dev','set-saver':'dev',
  'set-sound':'dev','set-sound-kinds':'dev','set-haptics':'dev','set-nav-style':'nat','set-nav-presets':'nat','set-nav-pages':'nat','set-nav-tabs':'nat','set-nav-reset':'nat',
  'set-acct':'acc','set-social':'acc'};
/* words the search knows a card by, besides what it says */
const SG_WORDS={'set-name':'name rename change name nation name formerly known as title new name',
  'set-appearance':'theme dark mode light night accent colour color text size font large density compact motion animation',
  'set-lang':'language langue idioma french francais spanish espanol español english anglais ingles','set-gloss':'glossary game words explain definitions meaning underline dotted tooltip','set-access':'accessibility contrast colour blind color blind colorblind bigger buttons tap targets touch',
  'set-fmt':'numbers format million thousand short full clock time 24 hour 12 hour am pm','set-saver':'data saver slow connection 3g 2g mobile data bandwidth battery',
  'set-sound':'sound audio volume mute','set-sound-kinds':'sound seal dice games drill drum beat letter mention','set-haptics':'vibration vibrate haptics buzz phone',
  'set-ntf-grid':'notifications alerts pop-ups popups bell email push phone sound','set-notif':'pop-ups bell badge count news dots',
  'set-reach':'privacy who can contact write letters supply caches trade offers alliance invitations border proposals strangers',
  'set-online':'online status green dot presence invisible','set-letters-rr':'read receipts seen','set-letters-bl':'block blocked unblock ignore',
  'set-start':'start page home first page open login','set-ask':'confirm ask before spending seal edict tap twice hold mistakes accident',
  'set-tasks':'tutorial tasks whats next what’s next','set-rates':'stockpile per hour per day resource gains','set-map-layers':'map layers lens weather trade routes news night day tilt finds',
  'set-land':'land credits pause keep small','set-land-auto':'land credits spend automatically','away-box':'holiday vacation away',
  'set-look':'flag arms coat of arms banknotes currency coins portrait decrees signature signed','set-mail':'email e-mail letters by post digest',
  'set-chat-btn':'chat button floating','set-chat-on':'chat region mentions','set-chat-world':'world chat','set-chat-fr':'french chat français francophone','set-chat-es':'spanish chat español hispano','set-chat-pp':'par pari chat ranked matches results','set-letters-push':'push notifications phone closed',
  'set-danger':'delete dissolve start over restart account','set-acct':'sign in sign-in google discord recovery key sign out','set-social':'recruit invite friend link'};

/* the tabs that are new, and the ids each one owns */
sgTabOfId=(f=>function(id){const s=String(id||'').replace(/^#/,'');
  if(/^(set-map|sgm-)/.test(s))return 'map';
  if(/^(set-start|set-ask|set-tasks|set-rates|set-l-rt|sgp-|ask-)/.test(s))return 'pages';
  if(/^(set-online|set-letters-rr|set-letters-bl|set-reach|rch-)/.test(s))return 'privacy';
  if(/^(set-ntf-grid|ng-|set-letters-push)/.test(s))return 'notif';
  if(/^(set-access|set-fmt|set-saver|acc-|fmt-|sv-)/.test(s))return 'display';
  if(/^(set-sound|set-haptics|snd-)/.test(s))return 'sound';
  if(/^(set-look|set-name|nm-|cz-l-ds)/.test(s))return 'nation';
  return f.apply(this,arguments);})(sgTabOfId);
sgTabSub=(f=>function(k,n){
  if(k==='map'){const L=sgMapOn();return `${lensKey()==='pol'?'No lens':(LENS_INFO[lensKey()]||{n:'A'}).n+' lens'} · ${L} ${L===1?'layer':'layers'} on`;}
  if(k==='pages'){const a=ASK.sp!=='off'||ASK.seal!=='1';return `Opens on ${sgStartName()}${a?' · asks first':''}`;}
  if(k==='privacy'){const x=dmx(n),r=Object.keys(rchOf(n)).length;return `${x.on===0?'Online dot hidden':'Online dot shown'}${r?` · ${r} ${r===1?'kind':'kinds'} limited`:''}`;}
  const s=f.apply(this,arguments);
  if(k==='display')return s+(sgSaverOn()?' · data saver':'');
  if(k==='sound')return sfxOn()?`Sounds on, ${SND.v}%`:'Sounds off';
  return s;})(sgTabSub);

/* ── the new tabs ── */
function sgMapOn(){let c=0;try{for(const v of [nwsOn(),trOn(),wxShown(),flOn(),mfxNightOn,mfxTilt])if(v)c++;}catch(e){}return c;}
function sgMapPane(){
  let ctl='';try{ctl=mfxToggles()+MAP_CONTROLS.map(f=>{try{return f()||'';}catch(e){return '';}}).join('');}catch(e){}
  return `${sgHead('map','','The layers and the lens the map opens with. They are the same switches as on the map, so a change on either shows on both.')}
    <section class="sg-card" id="set-map-layers"><h3 class="sg-ch">Layers and lens</h3>
      <div class="sgm-ctl">${ctl}<label class="mig-tog mfx-tog"><input type="checkbox" id="sgm-tilt" data-act="sgm-tilt"${mfxTilt?' checked':''}> Tilt</label></div>
      <p class="hint">Weather, routes and news count in the game whether they are shown or not. <button type="button" class="linkish small" data-act="go" data-v="map">Open the map</button></p></section>`;
}
const SG_STARTS=[['nation','Your nation'],['issues','Edicts'],['map','The map'],['cities','Cities'],['region','Region'],['messages','Messages'],['last','The page I had open last']];
const sgStartPref=()=>{const v=sgLS('statehood.start');return SG_STARTS.some(s=>s[0]===v)?v:'nation';};
const sgStartName=()=>(SG_STARTS.find(s=>s[0]===sgStartPref())||SG_STARTS[0])[1].replace(/^The /,'the ').replace(/^Your /,'your ');
const ASK=(()=>{const d=sgJSON('statehood.ask');return {sp:['half','quarter','any'].includes(d.sp)?d.sp:'off',seal:d.seal==='2'||d.seal==='h'?d.seal:'1'};})();
function askSave(){sgLS('statehood.ask',JSON.stringify(ASK));document.documentElement.setAttribute('data-seal',ASK.seal);}
document.documentElement.setAttribute('data-seal',ASK.seal);
function sgPagesPane(){
  return `${sgHead('pages','','Which page opens first, what the Nation page and the stockpile show, and when the game asks before it acts.')}
    <section class="sg-card" id="set-start"><h3 class="sg-ch">Start page</h3>
      <div class="fields sg-one"><div class="field"><label for="sgp-start">When you come back, open</label><select class="input" id="sgp-start" data-act="sgp-start">${SG_STARTS.map(([k,l])=>`<option value="${k}"${k===sgStartPref()?' selected':''}>${esc(l)}</option>`).join('')}</select></div></div>
      <p class="hint">A link to a page, from a letter, an email or a bookmark, still opens that page.</p></section>
    <div data-sg-slot="set-tasks"></div><div data-sg-slot="set-rates"></div>
    <section class="sg-card" id="set-ask"><h3 class="sg-ch">Ask before…</h3>
      <div class="cz-disp">${czSeg('Spending','ask-sp',[['off','Never ask'],['half','More than half of a resource'],['quarter','More than a quarter'],['any','Any spending']],ASK.sp,'sg-ask','sp')}
      ${czSeg('Sealing an edict takes','ask-seal',[['1','One tap'],['2','Two taps'],['h','Press and hold']],ASK.seal,'sg-ask','seal')}</div>
      <p class="hint">Spending: the game asks before a build, a trade or anything else that takes that much of your food, timber, iron, oil or goods at once. Two taps or a hold keep a stray tap on a phone from sealing an edict. Declaring war always asks.</p></section>`;
}

/* ── who can reach me: kept in the nation record so other players' games can tell before they send ── */
const RCH_KINDS=[['l','Letters'],['s','Supply Caches'],['t','Trade offers'],['a','Alliance invitations'],['b','Border proposals']];
const RCH_OPTS=[['','Everyone'],['f','Allies and neighbours'],['n','Nobody']];
function rchOf(n){const o=n&&n.rch;return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}
NORM_HOOKS.push((n,d)=>{const o=d&&d.rch;if(!o||typeof o!=='object'||Array.isArray(o))return;const r={};for(const [k] of RCH_KINDS)if(o[k]==='f'||o[k]==='n')r[k]=o[k];if(Object.keys(r).length)n.rch=r;});
/* allies (an alliance, a computer-nation bloc) or nations whose land touches */
function rchNear(a,b){
  try{if(sameAlliance(a,b))return true;}catch(e){}
  try{const T=territory(),i=T.byId[a],j=T.byId[b];if(i===undefined||j===undefined)return false;const s=bordersOf(T,i);return s.has?s.has(j):s.includes(j);}catch(e){return false;}
}
function rchLets(toN,toId,fromId,k){const v=rchOf(toN)[k];if(!v)return true;try{if(isStaff(fromId)||isStaff(toId))return true;}catch(e){}return v==='n'?false:rchNear(toId,fromId);}
/* this player writing, sending or offering k to nation id: the reason it may not, or '' */
function rchWhy(id,k){
  const x=id?findNation(id):null;if(!x||x.me||x.npc||rchLets(x.n,id,myId(),k))return '';
  const v=rchOf(x.n)[k],w={l:'letters',s:'Supply Caches',t:'trade offers',a:'alliance invitations',b:'border proposals'}[k];
  return v==='n'?`${x.n.name} takes no ${w}.`:`${x.n.name} takes ${w} only from its allies and neighbours.`;
}
function rchCard(n){
  const r=rchOf(n);
  return `<section class="sg-card" id="set-reach"><h3 class="sg-ch">Who can reach me</h3>
    <p class="hint fs-hint">Allies are nations in an alliance with you; neighbours are nations whose land touches yours. The Edictum team can always write to you.</p>
    <div class="rch-l">${RCH_KINDS.map(([k,l])=>`<div class="field rch-r"><label for="rch-${k}">${l}</label><select class="input" id="rch-${k}" data-act="rch" data-k="${k}">${RCH_OPTS.map(([v,o])=>`<option value="${v}"${(r[k]||'')===v?' selected':''}>${o}</option>`).join('')}</select></div>`).join('')}</div>
    <p class="hint">Other players see this before they write or send, and their offers wait no longer in your lists. Letters already written stay where they are.</p></section>`;
}
function sgPrivacyPane(n){
  return `${sgHead('privacy','','Who sees that you are online or have read their letters, who you have blocked, and who may write to you, send you gifts or make you offers.')}
    ${rchCard(n)}<div data-sg-slot="set-online"></div><div data-sg-slot="set-letters-rr"></div><div data-sg-slot="set-letters-bl"></div>`;
}

/* ── the notifications grid: each kind of news against each way of hearing it ── */
function ngCard(n){
  const x=dmx(n),ml=ML.st&&ML.st.ok?ML.st:null,p=(ml&&ml.p)||{},chatOff=x.rc===0,push=PUSH.st==='on',snd=sfxOn();
  const cb=(attrs,on,lab,dis)=>`<input type="checkbox" ${attrs}${on?' checked':''}${dis?' disabled':''} aria-label="${esc(lab)}">`;
  const NA='<span class="ng-na" aria-label="Not available">–</span>',AL='<span class="ng-al">Always</span>';
  const cell=(c,h)=>`<td class="ng-c"><span class="ng-cl" aria-hidden="true">${c}</span>${h}</td>`;
  const mail=(k,l)=>ml?cb(`data-ml-pref="${k}"`,!!p[k],l+': email'):NA;
  const sd=(k,l)=>cb(`data-sgs="${k}"`,!!SND.k[k],l+': sound',!snd);
  const bell=(k,l)=>cb(`data-ntf-mute="${k}"`,!NTF.mute.includes(k),l+': bell');
  const rw=l=>cb('data-ng="rw"',NTF.rw!=='off',l+': pop-up');
  const rows=[
    ['Letters from other nations',cb('data-act="sl-nt"',x.nt!==0,'Letters: pop-up'),AL,`<span class="ng-al">${push?'On':'Off'}</span>`,mail('msg','Letters'),sd('letter','Letters')],
    ['Mentions in the chat',cb('data-rgc="set-named"',x.rcn!==0,'Chat mentions: pop-up',chatOff),NA,NA,NA,sd('mention','Chat mentions')],
    ['Wars and land taken',NA,AL,NA,mail('war','Wars'),NA],
    ['Trade, alliances and treaties',NA,AL,NA,mail('dip','Diplomacy'),NA],
    ['Achievements and rank',rw('Achievements'),bell('ach','Achievements'),NA,NA,NA],
    ['Museum finds and digs',rw('Museum finds'),bell('museum','Museum finds'),NA,NA,NA],
    ['Tutorial steps',cb('data-ng="tut"',NTF.tut!==0,'Tutorial steps: pop-up'),NA,NA,NA,NA],
    ['Development news',cb('data-ng="nws"',NTF.nws!=='off','Development news: pop-up'),NA,cb('data-act="sl-np"',x.np!==0,'Development news: phone'),mail('news','Development news'),NA],
    ['Sealing an edict',NA,NA,NA,NA,sd('stamp','Sealing an edict')],
    ['Gambles',NA,NA,NA,NA,sd('dice','Gambles')],
    ['Skill drills in the Games',NA,NA,NA,NA,sd('games','Skill drills in the Games')],
    ...NTF_GROUPS.filter(g=>g[0]!=='ach'&&g[0]!=='museum').map(([k,l])=>[l,NA,bell(k,l),NA,NA,NA]),
    ['A reminder when you are away',NA,NA,NA,mail('away','Away reminder'),NA]];
  const C=['Pop-up','Bell','Phone','Email','Sound'];
  return `<section class="sg-card" id="set-ntf-grid"><h3 class="sg-ch">What tells you what</h3>
    <p class="hint fs-hint">One row for each kind of news, one column for each way of hearing of it. Email follows your account, notices of letters and mentions follow your nation, and the rest is set on this device.${ml?'':' Email needs an address, under Letters by post below.'}${push?'':' Phone notifications can be switched on below.'}${snd?'':' Sounds are off in Sound.'}</p>
    <div class="ng-wrap"><table class="ng"><thead><tr><th scope="col">News</th>${C.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([l,...cs])=>`<tr><th scope="row">${esc(l)}</th>${cs.map((h,i)=>cell(C[i],h)).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.ng;if(!k)return;
  if(k==='rw')NTF.rw=t.checked?(NTF.rw==='off'?'auto':NTF.rw):'off';else if(k==='tut')NTF.tut=t.checked?1:0;else if(k==='nws')NTF.nws=t.checked?'on':'off';else return;ntfSave();render();});
document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.sgs;if(!k||!(k in SND.k))return;SND.k[k]=!!t.checked;sndSave();if(t.checked)sfx(k==='dice'?'win':k==='games'?'drum':k,0);render();});

/* ── Display: accessibility, numbers and time, data saver ── */
const ACC=(()=>{const d=sgJSON('statehood.access');return {hc:d.hc===1?1:0,big:d.big===1?1:0,cb:d.cb===1?1:0};})();
function accApply(){const r=document.documentElement;const set=(a,v)=>{if(v)r.setAttribute(a,v);else r.removeAttribute(a);};set('data-contrast',ACC.hc?'high':'');set('data-targets',ACC.big?'big':'');}
accApply();
function sgAccessCard(){
  const row=(k,l,h)=>`<label class="tog"><input type="checkbox" id="acc-${k}" data-acc="${k}"${ACC[k]?' checked':''}> ${l}</label><p class="hint">${h}</p>`;
  return `<section class="sg-card" id="set-access"><h3 class="sg-ch">Accessibility</h3>
    ${row('hc','High contrast','Darker text and lines, underlined links and a stronger focus ring.')}
    ${row('big','Bigger buttons','Every button, switch and link at least the size of a fingertip.')}
    ${row('cb','Colour-blind safe map','Nations are coloured from a set that people with colour blindness can tell apart, chosen so that no two neighbours share a colour. Your own map colour is kept for everyone else.')}</section>`;
}
document.addEventListener('change',e=>{const t=e.target,k=t&&t.dataset&&t.dataset.acc;if(!k||!(k in ACC))return;ACC[k]=t.checked?1:0;sgLS('statehood.access',JSON.stringify(ACC));accApply();if(k==='cb'){cbRecolourAll();try{redrawMaps();}catch(err){}}render();});
/* colour-blind safe territory colours: a greedy colouring of the map's neighbours from the Okabe-Ito set */
const CB_PAL=['#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7','#8C6D31','#7FB7BE'];
const CB_DONE=new WeakSet();
function cbRecolour(T){
  const L=T.list.length,adj=Array.from({length:L},()=>new Set());
  for(let c=0;c<MAP.N;c++){const i=T.owner[c];if(i<0)continue;for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0)continue;const o=T.owner[nb];if(o>=0&&o!==i){adj[i].add(o);adj[o].add(i);}}}
  const ord=[...Array(L).keys()].sort((a,b)=>adj[b].size-adj[a].size),pick=new Array(L).fill(-1);
  for(const i of ord){const used=new Set([...adj[i]].map(j=>pick[j]));let k=0;while(used.has(k)&&k<CB_PAL.length)k++;pick[i]=k<CB_PAL.length?k:i%CB_PAL.length;}
  T.list.forEach((x,i)=>{if(x.col0===undefined)x.col0=x.col;x.col=CB_PAL[pick[i]];});CB_DONE.add(T);
}
const CB_SEEN=new Set();
function cbRecolourAll(){for(const T of CB_SEEN){if(ACC.cb)cbRecolour(T);else{for(const x of T.list)if(x.col0!==undefined){x.col=x.col0;delete x.col0;}CB_DONE.delete(T);}}}
territory=(f=>function(){const T=f.apply(this,arguments);try{if(T&&T.list&&T.owner){if(CB_SEEN.size>12)CB_SEEN.clear();CB_SEEN.add(T);if(ACC.cb&&!CB_DONE.has(T))cbRecolour(T);}}catch(e){}return T;})(territory);

function sgFmtCard(){
  const ex=NUMP.n==='s'?'4.37M':NUMP.n==='f'?'4,370,000':'4.37 million';
  return `<section class="sg-card" id="set-fmt"><h3 class="sg-ch">Numbers and time</h3>
    <div class="cz-disp">${czSeg('Big numbers','fmt-n',[['w','4.37 million'],['s','4.37M'],['f','4,370,000']],NUMP.n,'sg-fmt','n')}
    ${czSeg('Clock','fmt-c',[['24','14:05'],['12','2:05 PM']],NUMP.c,'sg-fmt','c')}</div>
    <p class="hint">Populations, cities and money read like ${ex}; times like ${fmtTime(Date.UTC(2026,0,1,14,5)+new Date().getTimezoneOffset()*60000)}.</p></section>`;
}
function sgSaverCard(){
  const v=sgLS('statehood.saver'),cur=v==='1'?'1':v==='a'?'a':'0',on=sgSaverOn();
  return `<section class="sg-card" id="set-saver"><h3 class="sg-ch">Data saver</h3>
    <div class="cz-disp">${czSeg('Data saver','sv',[['0','Off'],['1','On'],['a','Automatic']],cur,'sg-saver','')}</div>
    <p class="hint">For a slow or costly connection. The region and world chats connect only while the chat is open; the game stops listening for other nations' changes sooner when you leave it idle; the World page skips its region previews; maps draw at a lighter resolution; and animations are reduced. Automatic switches it on when your browser asks to save data or the connection is 2G or 3G.</p>
    ${cur==='a'?`<p class="hint" role="status">${on?'Your connection counts as slow, so data saver is on now.':'Your connection is fast enough, so data saver is off now.'}</p>`:''}</section>`;
}
function sgSaverSet(v){
  sgLS('statehood.saver',v==='1'||v==='a'?v:null);const was=sgSaverOn();window.__edSaver=sgSaverCalc();
  if(window.__edSaver&&!window.EDICTUM_QUIET_HIDDEN){window.EDICTUM_QUIET_HIDDEN=60000;window.EDICTUM_QUIET_IDLE=180000;window.__edQuiet=1;}
  else if(!window.__edSaver&&window.__edQuiet){delete window.EDICTUM_QUIET_HIDDEN;delete window.EDICTUM_QUIET_IDLE;window.__edQuiet=0;}
  if(was!==sgSaverOn()){try{czApplyDisplay();}catch(e){}try{rgcConnect();}catch(e){}try{redrawMaps();}catch(e){}}
  render();
}
wrDrawSoon=(f=>function(){if(sgSaverOn())return;return f.apply(this,arguments);})(wrDrawSoon);
rgcOpen=(f=>function(){const r=f.apply(this,arguments);if(sgSaverOn())setTimeout(()=>{try{rgcConnect();}catch(e){}},0);return r;})(rgcOpen);

/* numbers: the short and the full way of writing populations, cities and money */
function numShort(v){
  const a=Math.abs(v),u=a>=1e12?[1e12,'T']:a>=1e9?[1e9,'B']:a>=1e6?[1e6,'M']:a>=1e4?[1e3,'k']:null;
  if(!u)return Math.round(v).toLocaleString('en-US');
  const x=v/u[0],ax=Math.abs(x);let s=ax>=100?String(Math.round(x)):x.toFixed(ax>=10?1:2);if(s.includes('.'))s=s.replace(/0+$/,'').replace(/\.$/,'');return s+u[1];
}
const numFull=v=>Math.round(v).toLocaleString('en-US');
const numAlt=v=>NUMP.n==='s'?numShort(v):numFull(v);
fmtPop=(f=>function(p){return NUMP.n==='w'||!isFinite(p)?f.apply(this,arguments):numAlt(p*1e6);})(fmtPop);
fmtBig=(f=>function(x){return NUMP.n==='w'||!isFinite(x)?f.apply(this,arguments):numAlt(x);})(fmtBig);
cpFmt=(f=>function(v){return NUMP.n==='w'||!isFinite(v)?f.apply(this,arguments):numAlt(v*1e6);})(cpFmt);
popAmt=(f=>function(v){return NUMP.n==='w'||!isFinite(v)?f.apply(this,arguments):numAlt(v*1e6);})(popAmt);
function sgFmtSet(k,v){if(k==='n'&&['w','s','f'].includes(v))NUMP.n=v;else if(k==='c'&&(v==='12'||v==='24'))NUMP.c=v;else return;
  sgLS('statehood.fmt',JSON.stringify(NUMP));fpFmtD=null;render();}

/* ── Your nation: the Studios and the decree's signature ── */
function sgLookCard(n){
  return `<section class="sg-card sg-look" id="set-look"><h3 class="sg-ch">Designs and signature</h3>
    <p class="hint fs-hint">Your flag, coat of arms, banknotes and portraits are drawn in the Studios, and the signature on your decrees is set here. These save as you change them; Save changes above is only for the fields above.</p>
    <div class="sg-look-b"><button type="button" class="btn ghost" data-fst="open">Flag Studio</button><button type="button" class="btn ghost" data-ars="open">Arms Studio</button><button type="button" class="btn ghost" data-cst="open">Note Studio</button><button type="button" class="btn ghost" data-act="pt-edit" data-v="lead">Portraits</button></div>
    <div class="cz-disp sg-ds">${czDsBody(n)}</div></section>`;
}

/* ── Sound: what each sound is ── */
const SND_KINDS=[['stamp','Sealing an edict','The thump of your seal.'],['dice','Gambles','The roll of the dice, and how it fell.'],['games','Skill drills in the Games','The drum that keeps the beat, and how your run went.'],['letter','A letter arrives','Two soft notes, with the notice of a new letter.'],['mention','A mention in the chat','A short chime when a line in the chat names your nation.']];
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.snd!=='v')return;const o=document.getElementById('snd-vol-o');if(o)o.textContent=t.value+'%';});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;
  if(t.dataset.snd==='v'){SND.v=Math.min(100,Math.max(10,Math.round((+t.value||100)/10)*10));sndSave();sfx('stamp',0);const s=document.querySelector('[data-sg-sub="sound"]');if(s)s.textContent=sgTabSub('sound',S.nation);}
  else if(t.dataset.snd==='hap'){SND.hap=t.checked?1:0;sndSave();if(t.checked)try{navigator.vibrate&&navigator.vibrate(14);}catch(err){}}
  else if(t.dataset.act==='sg-sfx')render();});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="snd-try"]');if(!el)return;const k=el.dataset.v;if(!sfxOn())return;
  const was=SND.k[k];SND.k[k]=true;if(k==='dice'){sfx('tick',0);sfx('win',200);}else if(k==='games'){for(let i=0;i<4;i++)sfx(i<3?'count':'drum',i*310);}else sfx(k,0);SND.k[k]=was;});
/* a letter or a mention that shows a notice plays its sound too */
const SGX={tw:null};
toast=(f=>function(){if(SGX.tw)SGX.tw.hit=true;return f.apply(this,arguments);})(toast);
ltArrived=(f=>function(){const w={hit:false};SGX.tw=w;try{return f.apply(this,arguments);}finally{SGX.tw=null;if(w.hit)sfx('letter',0);}})(ltArrived);
rgcNamed=(f=>function(){const t0=RGC.toastAt,r=f.apply(this,arguments);if(RGC.toastAt!==t0)sfx('mention',0);return r;})(rgcNamed);

/* ── the language, from the foot of the menu ── */
function langChip(){
  return `<button type="button" class="side-lang linkish small" data-act="sg-jump" data-to="#set-lang" data-no-tr><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c2 2 2.6 4.3 2.6 6.5S10 12.5 8 14.5M8 1.5C6 3.5 5.4 5.8 5.4 8S6 12.5 8 14.5"/></svg>${({fr:'Langue · Language',es:'Idioma · Language'})[uiLang()]||'Language · Langue · Idioma'}</button>`;
}

/* ── the page put together: cards moved to their tabs, badges, the grouped list, the search ── */
const sgFold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
const SG_CARDS='.sg-card,.sg-fs,#away-box,.danger-zone,.sg-pv';
const SG_RESET=new Set(['edicts','land','map','pages','notif','letters','chat','privacy','display','sound']);
function sgArrange(R,n){
  const q=s=>R.querySelector(s),sg=q('#sg'),body=sg&&sg.querySelector('.sg-body');if(!body)return;
  for(const [k,fn] of [['map',sgMapPane],['pages',sgPagesPane],['privacy',sgPrivacyPane]]){if(q('#sg-p-'+k))continue;
    const d=document.createElement('div');d.className='sg-pane';d.id='sg-p-'+k;d.dataset.sg=k;d.setAttribute('role','tabpanel');d.setAttribute('aria-labelledby','sg-tab-'+k);
    try{d.innerHTML=fn(n);}catch(e){console.error(e);}body.appendChild(d);}
  /* Notifications: the grid first, then pop-ups and the bell, phone notifications, letters by post */
  const nh=q('#sg-p-notif .sg-head');if(nh)try{nh.insertAdjacentHTML('afterend',ngCard(n));}catch(e){console.error(e);}
  const sn=q('#set-notif');if(sn){sn.insertAdjacentHTML('afterend','<div data-sg-slot="set-letters-push"></div>');
    for(const id of ['ntf-tut','ntf-nws','ntf-mute-l']){const r=sn.querySelector('#'+id);const row=r&&r.closest('.cz-drow');if(row)row.remove();}
    const h=sn.querySelector('.sg-ch');if(h&&h.firstChild)h.firstChild.textContent='Pop-ups and the bell ';
    const p=sn.querySelector('.fs-hint');if(p)p.textContent='Everything still goes in the bell. These choose when pop-ups show and what the bell and the menu count.';}
  const lp=q('#set-letters-push');if(lp){for(const a of ['sl-nt','sl-np']){const i=lp.querySelector(`[data-act="${a}"]`),l=i&&i.closest('label');if(l)l.remove();}const h=lp.querySelector('.sg-ch');if(h)h.textContent='Phone and computer notifications';}
  for(const a of R.querySelectorAll('#sg-p-chat [data-act="sg-tab"][data-v="letters"]'))a.dataset.v='privacy';
  const sm=q('#set-mail');if(sm)for(const i of sm.querySelectorAll('[data-ml-pref]'))if(i.dataset.mlPref!=='now'){const l=i.closest('label');if(l)l.remove();}
  /* Display: the language first, then appearance, accessibility, numbers and time, data saver */
  const dh=q('#sg-p-display .sg-head'),lg=q('#set-lang');if(dh&&lg)dh.after(lg);
  const ap=q('#set-appearance');if(ap)ap.insertAdjacentHTML('afterend',sgAccessCard()+sgFmtCard()+sgSaverCard());
  const fm=q('#settings-form');if(fm)try{fm.insertAdjacentHTML('afterend',sgLookCard(n));}catch(e){console.error(e);}
  for(const s of [...R.querySelectorAll('[data-sg-slot]')]){const c=q('#'+s.dataset.sgSlot);if(c&&!c.contains(s))s.replaceWith(c);else s.remove();}
  /* one badge per card for where it is kept; the tab headings lose theirs */
  for(const x of R.querySelectorAll('.sg-head .sg-scope'))x.remove();
  for(const [id,k] of Object.entries(SG_SCOPE)){const c=q('#'+id);if(!c)continue;const h=c.querySelector('.sg-ch,.sub-h');if(!h)continue;for(const x of h.querySelectorAll('.sg-scope'))x.remove();
    if(k)h.insertAdjacentHTML('beforeend',` <span class="sg-scope sg-sc-${k}">${SG_SCOPE_L[k]}</span>`);}
  for(const k of SG_RESET){const r=q('#sg-p-'+k+' .sg-hrow');if(r)r.insertAdjacentHTML('beforeend',`<button type="button" class="linkish small sg-rst" data-act="sg-reset" data-v="${k}">Reset this tab</button>`);}
  /* the list, in its groups, with the search above it */
  const rail=sg.querySelector('.sg-rail');
  if(rail){const tabs=new Map([...rail.querySelectorAll('.sg-tab')].map(b=>[b.dataset.v,b]));rail.textContent='';rail.setAttribute('aria-orientation','vertical');
    for(const [g,l,ks] of SG_GROUPS){const w=document.createElement('div');w.className='sg-grp';w.setAttribute('role','none');w.innerHTML=`<p class="sg-gh" aria-hidden="true">${esc(l)}</p>`;
      for(const k of ks){const b=tabs.get(k);if(!b)continue;b.insertAdjacentHTML('beforeend','<span class="sg-chev" aria-hidden="true"></span>');w.appendChild(b);tabs.delete(k);}
      if(w.children.length>1)rail.appendChild(w);}
    for(const b of tabs.values())rail.appendChild(b);
    const side=document.createElement('div');side.className='sg-side';rail.before(side);
    side.innerHTML=`<div class="sg-find" role="search"><svg class="sg-find-i" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="7" cy="7" r="4.8"/><path d="m10.6 10.6 3.6 3.6"/></svg><input type="search" class="input sg-q" id="sg-q" placeholder="Search settings" aria-label="Search settings" value="${esc(SG.q)}" autocomplete="off" spellcheck="false" maxlength="60"></div>`;
    side.appendChild(rail);}
  body.insertAdjacentHTML('afterbegin','<div class="sg-bar"><button type="button" class="sg-back" data-act="sg-home"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>All settings</button></div><p class="sg-none" id="sg-none" role="status" hidden></p>');
  sg.dataset.home=SG.home?'1':'';
  sgFilter(R);
}
function sgFilter(root){
  const sg=root.querySelector('#sg');if(!sg)return;const w=sgFold(SG.q).split(/\s+/).filter(Boolean);let hits=0;
  for(const p of sg.querySelectorAll('.sg-pane')){let any=0;const tl=sgFold((SG_TABS.find(t=>t[0]===p.dataset.sg)||['',''])[1]);
    for(const c of p.querySelectorAll(SG_CARDS)){if(c.parentElement&&c.parentElement.closest(SG_CARDS))continue;
      const ok=!w.length||((t=>w.every(x=>t.includes(x)))(sgFold(c.textContent+' '+(SG_WORDS[c.id]||'')+' '+tl)));c.classList.toggle('sg-miss',!ok);if(ok&&w.length)any++;}
    p.classList.toggle('sg-hit',!!any);hits+=any;}
  if(w.length)sg.setAttribute('data-q','1');else sg.removeAttribute('data-q');
  const none=sg.querySelector('#sg-none');if(none){const nm=!!w.length&&!hits;none.hidden=!nm;none.textContent=nm?`No setting matches “${SG.q.trim()}”. The search at the top of the menu looks through the whole game.`:'';}
}
settingsView=(f=>function(){
  const h=f.apply(this,arguments);if(!S.nation)return h;
  try{const T=document.createElement('template');T.innerHTML=h;sgArrange(T.content,S.nation);return T.innerHTML;}catch(e){console.error(e);return h;}
})(settingsView);
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id!=='sg-q')return;SG.q=t.value.slice(0,60);sgFilter(document);});
document.addEventListener('keydown',e=>{const t=e.target;if(t&&t.id==='sg-q'&&e.key==='Escape'&&t.value){e.preventDefault();t.value='';SG.q='';sgFilter(document);}});

/* ── the list on a phone: Settings opens on it, a tab opens on its own, Back returns ── */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-sg-tab]');if(el&&SG_TABS.some(t=>t[0]===el.dataset.sgTab)){SG.jump=true;SG.home=false;SG.q='';}},true);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="sg-tab"]');if(!el||!SG.q)return;SG.q='';const i=document.getElementById('sg-q');if(i)i.value='';sgFilter(document);},true);
tutGo=(f=>function(v,b,to){if(v==='settings'&&to){SG.jump=true;SG.home=false;SG.q='';}return f.apply(this,arguments);})(tutGo);
uxOpen=(f=>function(view,setup,target){if(view==='settings'&&typeof target==='string'&&target){SG.jump=true;SG.home=false;SG.q='';}return f.apply(this,arguments);})(uxOpen);
/* an address that names Settings decides the list or a tab itself; the mark lasts only for the drawing it starts,
   so a later tap on Settings in the menu opens the list again */
uxHashView=(f=>function(h){const r=f.apply(this,arguments),mark=()=>{SG.jump=true;setTimeout(()=>{SG.jump=false;},0);};
  if(h==='settings'){SG.home=!ML_LINK;mark();}else if(/^settings\/\w+$/.test(h||'')){SG.home=false;mark();}return r;})(uxHashView);
go=(f=>function(v){
  /* opening Settings from the menu starts at the list; on a phone, so does tapping Settings again while in a tab */
  if(v==='settings'&&!SG.jump&&(S.view!=='settings'||(sgNarrow()&&!SG.home))){SG.home=true;SG.q='';}SG.jump=false;
  const r=f.apply(this,arguments);if(SG.leave&&SG.home){SG.home=false;render();}return r;})(go);
sgShow=(f=>function(t){if(SG_TABS.some(x=>x[0]===t)){SG.home=false;const w=document.getElementById('sg');if(w)w.dataset.home='';}return f.apply(this,arguments);})(sgShow);
sgSetTab=(f=>function(t){
  const was=SG.home&&sgNarrow()&&S.view==='settings';
  if(was){try{history.pushState(history.state,'','#settings/'+t);SG.pushed=true;}catch(e){}}
  const r=f.apply(this,arguments);if(was)window.scrollTo({top:0,left:0,behavior:'instant'});return r;})(sgSetTab);
sgHash=(f=>function(){if(S.view!=='settings')return;const nar=sgNarrow();
  if(nar&&SG.home){try{if(location.hash!=='#settings')history.replaceState(history.state,'','#settings');}catch(e){}return;}
  if(nar&&SG.tab==='nation'){try{if(location.hash!=='#settings/nation')history.replaceState(history.state,'','#settings/nation');}catch(e){}return;}
  return f.apply(this,arguments);})(sgHash);
function sgHome(){
  if(SG.pushed&&/^#settings\/\w+$/.test(location.hash)){SG.pushed=false;try{history.back();return;}catch(e){}}
  SG.home=true;SG.q='';render();sgHash();window.scrollTo({top:0,left:0,behavior:'instant'});
  const b=document.getElementById('sg-tab-'+SG.tab);if(b)b.focus({preventScroll:true});
}
/* a jump to one card of Settings from anywhere (the gears, the language at the foot of the menu, Customise) */
function sgJump(to){if(!S.nation||typeof to!=='string'||!to)return;SG.q='';SG.home=false;SG.jump=true;
  if(S.view==='settings'){SG.tab=sgTabOfId(to);render();sgShow(SG.tab);try{uxJump(to);}catch(e){}return;}uxOpen('settings',null,to);}
const SG_GEAR={issues:['#set-edicts','Edict settings'],map:['#set-map-layers','Map settings'],trade:['#set-reach','Who can make you offers'],diplomacy:['#set-reach','Who can reach you'],
  region:['#set-chat-on','Chat settings'],census:['#set-fmt','How numbers are written'],cities:['#set-rates','Stockpile settings'],customise:['#set-look','Designs in Settings']};
const SG_GEAR_I='<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="2.6"/><path d="M10 1.8v2.4M10 15.8v2.4M1.8 10h2.4M15.8 10h2.4M4.2 4.2l1.7 1.7M14.1 14.1l1.7 1.7M4.2 15.8l1.7-1.7M14.1 5.9l1.7-1.7"/><circle cx="10" cy="10" r="5.4"/></svg>';
shell=(f=>function(){const h=f.apply(this,arguments),g=!OBS&&SG_GEAR[S.view];if(!g)return h;
  return h.replace(/<header class="vh(?: [^"]*)?">/,m=>`${m}<button type="button" class="sg-gear" data-act="sg-jump" data-to="${g[0]}" title="${g[1]}" aria-label="${g[1]}">${SG_GEAR_I}</button>`);})(shell);

/* ── Undo, and Reset this tab: a control is put back by doing it again, so each one's own handler does the work ── */
const SGU={last:null,busy:false};
function sgSel(el){if(el.id)return '#'+CSS.escape(el.id);
  return el.localName+[...el.attributes].filter(a=>/^data-/.test(a.name)&&a.name!=='data-sg-prev').map(a=>`[${a.name}="${String(a.value).replace(/["\\]/g,'\\$&')}"]`).join('');}
function sgUndoable(el){
  const p=el.closest&&el.closest('.sg-pane');if(!p||SGU.busy||['nation','nav','account'].includes(p.dataset.sg))return false;
  return !el.closest('#set-lang,#set-mail,.danger-zone,#away-box,.sl-push,#sg-q');
}
function sgLabel(el){
  const g=el.closest('[role="group"]'),gl=g&&g.getAttribute('aria-labelledby'),l=gl&&document.getElementById(gl);
  if(l)return l.textContent.trim();const lb=el.closest('label')||(el.id&&document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
  return ((lb&&lb.textContent)||el.getAttribute('aria-label')||'Setting').trim().replace(/\s+/g,' ').slice(0,60);
}
function sgReplay(list){SGU.busy=true;try{for(const u of list){const el=document.querySelector(u.sel);if(!el)continue;
  if(u.k==='click'){if(el.getAttribute('aria-pressed')!=='true'&&!el.disabled)el.click();}
  else if(u.k==='check'){if(el.checked!==u.v){el.checked=u.v;el.dispatchEvent(new Event('change',{bubbles:true}));}}
  else if(el.value!==u.v){el.value=u.v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}}}finally{SGU.busy=false;}}
function sgSnap(p){const out=[];
  for(const b of p.querySelectorAll('[role="group"] button[aria-pressed="true"]'))if(!b.closest('.sg-nouno'))out.push({k:'click',sel:sgSel(b)});
  for(const c of p.querySelectorAll('input[type="checkbox"]'))if(!c.closest('#set-mail,.sl-push'))out.push({k:'check',sel:sgSel(c),v:c.checked});
  for(const s of p.querySelectorAll('select,input[type="range"]'))out.push({k:'val',sel:sgSel(s),v:s.value});return out;}
/* the newest change's Undo goes ahead of any other notice waiting, and replaces an older Undo */
function sgOffer(undo,m){SGU.last=undo;const U=x=>x&&x.act&&x.act.a==='sg-undo';
  TOASTQ.q=TOASTQ.q.filter(x=>!U(x));if(U(TOASTQ.cur)){try{toastClose();}catch(e){}}
  toast({m,act:{a:'sg-undo',l:'Undo'}});const i=TOASTQ.q.findIndex(U);if(i>0){TOASTQ.q.unshift(...TOASTQ.q.splice(i,1));toastNext();}}
/* the change's own handler runs after these; if it said something itself (a toast), that stands in for ours */
function sgAfter(fn){const w={hit:false},t0=SGX.tw;SGX.tw=w;setTimeout(()=>{if(SGX.tw===w)SGX.tw=t0;if(!w.hit)fn();},0);}
document.addEventListener('click',e=>{if(S.view!=='settings'||!e.isTrusted)return;const b=e.target.closest&&e.target.closest('button[aria-pressed]');
  if(!b||b.getAttribute('aria-pressed')==='true'||!sgUndoable(b))return;const g=b.closest('[role="group"]');
  const prev=g&&[...g.querySelectorAll('button[aria-pressed="true"]')].find(x=>x!==b);if(!prev)return;
  const u=[{k:'click',sel:sgSel(prev)}],m=`${sgLabel(b)}: ${b.textContent.trim()}.`;sgAfter(()=>sgOffer(u,m));},true);
document.addEventListener('focusin',e=>{const t=e.target;if(t&&(t.localName==='select'||t.type==='range'))t.dataset.sgPrev=t.value;},true);
document.addEventListener('change',e=>{if(S.view!=='settings'||!e.isTrusted)return;const t=e.target;if(!t||!sgUndoable(t))return;let u=null;
  if(t.type==='checkbox')u={k:'check',sel:sgSel(t),v:!t.checked};
  else if((t.localName==='select'||t.type==='range')&&t.dataset.sgPrev!=null&&t.dataset.sgPrev!==t.value){u={k:'val',sel:sgSel(t),v:t.dataset.sgPrev};t.dataset.sgPrev=t.value;}
  if(!u)return;const m=t.type==='checkbox'?`${sgLabel(t)}: ${t.checked?'on':'off'}.`:`${sgLabel(t)}: changed.`;sgAfter(()=>sgOffer([u],m));},true);
/* what each tab goes back to: the controls to press, tick or set, in order */
function sgDefaults(k){
  const c=(s)=>({k:'click',sel:s}),x=(s,v)=>({k:'check',sel:s,v}),v=(s,val)=>({k:'val',sel:s,v:val}),all=(s,val)=>[...document.querySelectorAll('#sg-p-'+k+' '+s)].map(el=>x(sgSel(el),val));
  switch(k){
    case 'edicts':return [v('#s-freq',String(FREQ_DEF)),...ISSUE_TOPICS.map(([t])=>c(`[data-act="topic"][data-k="${t}"][data-v="0"]`))];
    case 'land':return [x('#lh-pause',false),x('#lh-auto',false)];
    case 'map':return [v('#sg-p-map [data-lens]','pol'),x('#sg-p-map [data-nws="on"]',true),x('#sg-p-map [data-trmap]',true),x('#sg-p-map [data-wx]',true),x('#sg-p-map [data-flmap]',true),x('#sg-p-map [data-mfx="night"]',true),x('#sgm-tilt',false)];
    case 'pages':return [v('#sgp-start','nation'),c('#ask-sp-off'),c('#ask-seal-1'),x('#sg-p-pages [data-act="sg-tut"]',true),x('#sg-p-pages [data-act="sg-tuthon"]',true),c('#set-l-rt-b')];
    case 'notif':return [c('#ntf-rw-auto'),c('#ntf-badge-act'),c('#ntf-nwc-1'),c('#ntf-nvd-1'),...all('[data-ntf-mute]',true),...all('[data-ng]',true),x('#sg-p-notif [data-act="sl-nt"]',true),x('#sg-p-notif [data-act="sl-np"]',true)];
    case 'letters':return [...all('[data-act="sl-off"]',true),x('#sg-p-letters [data-act="sl-npc"]',true)];
    case 'chat':return [c('#rgcs-p-h'),x('#sg-p-chat [data-rgc="set-on"]',true),x('#sg-p-chat [data-rgc="set-named"]',true),x('#sg-p-chat [data-rgc="set-world"]',true)];
    case 'privacy':return [...RCH_KINDS.map(([r])=>v('#rch-'+r,'')),x('#sg-p-privacy [data-act="sg-online"]',true),x('#sg-p-privacy [data-act="sl-rr"]',true)];
    case 'display':return [c('#sg-p-display [data-act="theme"][data-v="auto"]'),c('#cz-acc-teal'),c('#cz-l-dn-n'),c('#fmt-n-w'),c('#fmt-c-24'),c('#sv-0')];
    case 'sound':return [x('#sg-p-sound [data-act="sg-sfx"]',true),v('#snd-vol','100'),x('#sg-p-sound [data-sgs="stamp"]',true),x('#sg-p-sound [data-sgs="dice"]',true),x('#sg-p-sound [data-sgs="games"]',true),x('#sg-p-sound [data-sgs="letter"]',false),x('#sg-p-sound [data-sgs="mention"]',false),x('#sg-p-sound [data-sgs="chat"]',false),x('#sg-p-sound [data-snd="hap"]',true)];
  }return [];
}
function sgReset(k){const p=document.getElementById('sg-p-'+k);if(!p||!SG_RESET.has(k))return;const was=sgSnap(p);
  sgReplay(sgDefaults(k));const nm=(SG_TABS.find(t=>t[0]===k)||['',''])[1];render();sgOffer(was,`${nm} is back as it started.`);}

/* ── the start page ── */
const SG_BOOT_HASH=(location.hash||'').replace(/^#/,'');let sgStarted=false;
go=(f=>function(v){const r=f.apply(this,arguments);if(S.nation&&typeof v==='string'&&!['settings','visit'].includes(v))sgLS('statehood.lastv',v);return r;})(go);
render=(f=>function(){
  if(!sgStarted&&S.nation&&!OBS&&!PV){sgStarted=true;
    if(!SG_BOOT_HASH&&S.view==='nation'){let v=sgStartPref();if(v==='last'){v=sgLS('statehood.lastv')||'nation';try{if(!navModel().lab[v])v='nation';}catch(e){v='nation';}}
      if(v!=='nation'){try{S.noPush=true;go(v);history.replaceState(history.state,'','#'+(VIEW_HASH[v]||v));return;}catch(e){S.noPush=false;}}}}
  return f.apply(this,arguments);})(render);

/* ── Ask before spending: the save that would take that much asks first; No stops what was being done ── */
const SG_ABORT={sgAbort:true};
window.addEventListener('error',e=>{if(e.error===SG_ABORT)e.preventDefault();});
window.addEventListener('unhandledrejection',e=>{if(e.reason===SG_ABORT)e.preventDefault();});
commit=(f=>function(n){
  if(ASK.sp!=='off'&&n&&S.nation&&n!==S.nation&&!OBS){const ev=window.event;
    if(ev&&ev.isTrusted&&/^(click|submit|keydown|change|pointerup)$/.test(ev.type)){
      const now=Date.now(),lim={half:.5,quarter:.25,any:0}[ASK.sp];let a=null,b=null;try{a=stockNow(S.nation,now);b=stockNow(n,now);}catch(e){}
      if(a&&b){const parts=[];for(const r of RES){const h=num0(a[r]),d=h-num0(b[r]);if(d>=1&&d>lim*h)parts.push(`${fmtStock(d)} ${resName(r)}${h>0?` (${Math.round(d/h*100)}% of what you hold)`:''}`);}
        if(parts.length&&!window.confirm(`This spends ${parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0]}. Go ahead?`)){setTimeout(()=>render(),0);throw SG_ABORT;}}}}
  return f.apply(this,arguments);})(commit);

/* ── Sealing an edict with two taps, or by pressing and holding ── */
const SEAL={arm:'',t:0,tm:0,el:null,pass:false};
function sealMark(b,txt){sealClear();SEAL.el=b;b.dataset.sealWas=b.innerHTML;b.classList.add('seal-arm');b.textContent=txt;SEAL.tm=setTimeout(sealClear,5000);}
function sealClear(){clearTimeout(SEAL.tm);const b=SEAL.el;SEAL.el=null;SEAL.arm='';if(b&&b.isConnected&&b.dataset.sealWas!=null){b.innerHTML=b.dataset.sealWas;delete b.dataset.sealWas;b.classList.remove('seal-arm','seal-hold');}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="answer"]');if(!b||ASK.seal==='1'||SEAL.pass)return;
  const k=b.dataset.id+'|'+b.dataset.o;
  if(ASK.seal==='2'){if(SEAL.arm===k&&Date.now()-SEAL.t<5000){sealClear();return;}e.preventDefault();e.stopImmediatePropagation();sealMark(b,'Tap again to seal');SEAL.arm=k;SEAL.t=Date.now();return;}
  if(e.detail===0)return;/* a key press: deliberate */
  e.preventDefault();e.stopImmediatePropagation();if(!SEAL.el)sealMark(b,'Press and hold to seal');},true);
let sealHold=0;
document.addEventListener('pointerdown',e=>{if(ASK.seal!=='h')return;const b=e.target.closest&&e.target.closest('[data-act="answer"]');if(!b)return;
  if(SEAL.el!==b)sealMark(b,'Keep holding…');else b.textContent='Keep holding…';b.classList.add('seal-hold');clearTimeout(sealHold);
  sealHold=setTimeout(()=>{sealClear();SEAL.pass=true;try{b.click();}finally{SEAL.pass=false;}},700);});
for(const t of ['pointerup','pointercancel','pointerleave'])document.addEventListener(t,e=>{if(ASK.seal!=='h'||!sealHold)return;const b=e.target.closest&&e.target.closest('[data-act="answer"]');if(t==='pointerleave'&&!b)return;clearTimeout(sealHold);sealHold=0;if(SEAL.el){SEAL.el.classList.remove('seal-hold');if(SEAL.el.textContent==='Keep holding…')SEAL.el.textContent='Press and hold to seal';}},true);

/* ── who can reach me, kept to: before sending, and in what arrives ── */
sendDm=(f=>function(){const p=S.msgPeer;if(p&&!dmIsGroup(p)){const w=rchWhy(p,'l');if(w){S.msgErr=w;render();return;}}return f.apply(this,arguments);})(sendDm);
proposeDeal=(f=>function(){const w=S.trade&&rchWhy(S.trade.w,'t');if(w){S.tradeMsg=w;render();return;}return f.apply(this,arguments);})(proposeDeal);
inviteAllyBase=(f=>function(id){const w=rchWhy(id,'a');if(w){toast(w);return;}return f.apply(this,arguments);})(inviteAllyBase);
scWhyNot=(f=>function(id){return rchWhy(id,'s')||f.apply(this,arguments);})(scWhyNot);
bdAct=(f=>function(op,d){if(op==='bdOffer'&&d&&Array.isArray(d.p)){for(const id of d.p){const w=id!==myId()&&rchWhy(id,'b');if(w){toast(w);return Promise.resolve(null);}}}return f.apply(this,arguments);})(bdAct);
SC_BACK.add('sc_closed');
/* offers that wait for this nation from nations it does not take them from no longer show */
collectDeals=(f=>function(){const o=f.apply(this,arguments),n=S.nation,me=myId();if(!n||!rchOf(n).t)return o;
  return {...o,pending:o.pending.filter(p=>p.to!==me||rchLets(n,me,p.from,'t'))};})(collectDeals);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.act!=='rch'||!S.nation||OBS)return;const k=t.dataset.k,v=t.value;if(!RCH_KINDS.some(r=>r[0]===k))return;
  sgApply(n=>{const r={...rchOf(n)};if(v==='f'||v==='n')r[k]=v;else delete r[k];if(Object.keys(r).length)n.rch=r;else delete n.rch;});});

/* ── the rest of the new controls ── */
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='sg-ask'){const f=el.dataset.f,v=el.dataset.v;if(f==='sp'&&['off','half','quarter','any'].includes(v))ASK.sp=v;else if(f==='seal'&&['1','2','h'].includes(v))ASK.seal=v;else return;askSave();render();}
  else if(a==='sg-fmt')sgFmtSet(el.dataset.f,el.dataset.v);
  else if(a==='sg-saver')sgSaverSet(el.dataset.v);
  else if(a==='sg-home')sgHome();
  else if(a==='sg-jump'){e.preventDefault();sgJump(el.dataset.to);}
  else if(a==='sg-reset')sgReset(el.dataset.v);
  else if(a==='sg-undo'){const u=SGU.last;SGU.last=null;try{toastClose();}catch(err){}if(!u)return;if(S.view!=='settings'){toast('Open Settings to change it back.');return;}sgReplay(u);render();}
});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;const a=t.dataset.act;
  if(a==='sgp-start'){sgLS('statehood.start',t.value==='nation'?null:t.value);const s=document.querySelector('[data-sg-sub="pages"]');if(s)s.textContent=sgTabSub('pages',S.nation);}
  else if(a==='sgm-tilt'){mfxTilt=!!t.checked;mfxSetPref('tilt',mfxTilt);const s=document.querySelector('[data-sg-sub="map"]');if(s)s.textContent=sgTabSub('map',S.nation);}});
/* the map's own switches, changed in Settings, keep the tab's line up to date */
document.addEventListener('change',e=>{if(S.view!=='settings')return;const t=e.target;if(!t||!t.closest||!t.closest('#sg-p-map'))return;setTimeout(()=>{const s=document.querySelector('[data-sg-sub="map"]');if(s)s.textContent=sgTabSub('map',S.nation);},0);});

/* the search knows the new parts of Settings */
UX_SETTINGS.push(
  {v:'focus:set-lang',l:'Language',g:'Settings',words:'language langue idioma french français francais spanish español espanol english anglais translate traducir',view:'settings',target:'#set-lang'},
  {v:'focus:set-access',l:'Accessibility: contrast, bigger buttons, colour-blind map',g:'Settings',words:'accessibility high contrast bigger buttons colour blind color blind colorblind',view:'settings',target:'#set-access'},
  {v:'focus:set-fmt',l:'Numbers and time',g:'Settings',words:'numbers million short full clock 12 hour 24 hour am pm',view:'settings',target:'#set-fmt'},
  {v:'focus:set-saver',l:'Data saver',g:'Settings',words:'data saver slow connection 3g mobile data',view:'settings',target:'#set-saver'},
  {v:'focus:set-ntf-grid',l:'What tells you what (notifications)',g:'Settings',words:'notifications pop-ups bell email phone push sound alerts',view:'settings',target:'#set-ntf-grid'},
  {v:'focus:set-reach',l:'Who can reach me',g:'Settings',words:'privacy who can write letters supply caches trade offers alliance invitations border proposals block strangers',view:'settings',target:'#set-reach'},
  {v:'focus:set-start',l:'Start page',g:'Settings',words:'start page home first page open',view:'settings',target:'#set-start'},
  {v:'focus:set-ask',l:'Ask before spending or sealing',g:'Settings',words:'ask before confirm spending seal edict two taps hold',view:'settings',target:'#set-ask'},
  {v:'focus:set-map-layers',l:'Map layers and lens',g:'Settings',words:'map layers lens weather trade routes news night tilt',view:'settings',target:'#set-map-layers'},
  {v:'focus:set-land',l:'Pause land credits',g:'Settings',words:'land credits pause stop growing keep small',view:'settings',target:'#set-land'},
  {v:'focus:set-land-auto',l:'Spend land credits automatically',g:'Settings',words:'land credits automatic auto spend',view:'settings',target:'#set-land-auto'},
  {v:'focus:set-sound-kinds',l:'Sound volume and which sounds',g:'Settings',words:'sound volume seal dice games drill drum beat letter mention vibration',view:'settings',target:'#set-sound'},
  {v:'focus:set-look',l:'Designs and decree signature',g:'Settings',words:'flag arms banknotes portraits decrees signed signature',view:'settings',target:'#set-look'},
  {v:'focus:set-online',l:'Online status',g:'Settings',words:'online status green dot presence invisible hide',view:'settings',target:'#set-online'}
);
/* the new words in French (Settings › Display › Language), where the dictionary has none yet */
for(const [k,v] of Object.entries({'Your nation':'Votre nation','Play':'Jeu','Contact and privacy':'Contacts et vie privée','Look and feel':'Apparence et confort','Account':'Compte',
  'Map':'Carte','Privacy':'Vie privée','Search settings':'Rechercher un paramètre','All settings':'Tous les paramètres','Reset this tab':'Réinitialiser cet onglet',
  'This device':'Cet appareil','All your devices':'Tous vos appareils','Seen by others':'Visible par les autres','Your account':'Votre compte',
  'What tells you what':'Ce qui vous prévient de quoi','News':'Nouvelles','Pop-up':'Fenêtre','Bell':'Cloche','Phone':'Téléphone','Email':'E-mail','Sound':'Son','Always':'Toujours',
  'Accessibility':'Accessibilité','High contrast':'Contraste élevé','Bigger buttons':'Boutons plus grands','Colour-blind safe map':'Carte adaptée au daltonisme',
  'Numbers and time':'Nombres et heure','Big numbers':'Grands nombres','Clock':'Horloge','Data saver':'Économiseur de données','Off':'Désactivé','On':'Activé','Automatic':'Automatique',
  'Start page':'Page de départ','When you come back, open':'À votre retour, ouvrir','Ask before…':'Demander avant…','Spending':'Dépenses','Never ask':'Ne jamais demander','Any spending':'Toute dépense',
  'Sealing an edict takes':'Sceller un édit demande','One tap':'Un toucher','Two taps':'Deux touchers','Press and hold':'Appui long','Tap again to seal':'Touchez encore pour sceller','Press and hold to seal':'Appuyez longuement pour sceller','Keep holding…':'Continuez d’appuyer…',
  'Who can reach me':'Qui peut me contacter','Everyone':'Tout le monde','Allies and neighbours':'Alliés et voisins','Nobody':'Personne','Letters':'Lettres','Trade offers':'Offres commerciales','Alliance invitations':'Invitations d’alliance','Border proposals':'Propositions de frontière',
  'Layers and lens':'Calques et filtre','Tilt':'Inclinaison','Designs and signature':'Dessins et signature','Flag Studio':'Atelier du drapeau','Arms Studio':'Atelier des armoiries','Note Studio':'Atelier des billets',
  'Which sounds':'Quels sons','Hear it':'Écouter','Pop-ups and the bell':'Fenêtres et cloche','Phone and computer notifications':'Notifications du téléphone et de l’ordinateur','Undo':'Annuler',
  'Edict settings':'Paramètres des édits','Map settings':'Paramètres de la carte','Chat settings':'Paramètres du chat'}))if(!(k in FR_UI))FR_UI[k]=v;

/* the Flag Studio's round four (27 November 2026) in French */
for(const [k,v] of Object.entries({'More ▾':'Plus ▾','Less ▴':'Moins ▴','✦ Guide me':'✦ Guidez-moi','⌨ Keys':'⌨ Raccourcis','Parts and layers':'Éléments et calques',
  'Pick the emblem, the canton or a layer to place it exactly.':'Choisissez l’emblème, le canton ou un calque pour le placer précisément.',
  'Drag the emblem or a layer on the flag; the corner square resizes it and the round handle turns it. Shift-click picks several layers to move, line up or group. It snaps to the centre, the thirds, the canton, the edges and the other layers (hold Alt to place freely); arrow keys nudge it (Shift for 5). Press ? for every shortcut.':'Faites glisser l’emblème ou un calque sur le drapeau ; le carré d’angle le redimensionne et la poignée ronde le fait tourner. Maj+clic choisit plusieurs calques à déplacer, aligner ou grouper. Il s’aimante au centre, aux tiers, au canton, aux bords et aux autres calques (Alt pour le placer librement) ; les flèches le déplacent (Maj pour 5). Appuyez sur ? pour tous les raccourcis.',
  'Group':'Grouper','Ungroup':'Dégrouper','Left edges':'Bords gauches','Centres across':'Centres en largeur','Right edges':'Bords droits','Tops':'Hauts','Centres down':'Centres en hauteur','Bottoms':'Bas',
  'Space evenly across':'Répartir en largeur','Space evenly down':'Répartir en hauteur','Colour of them all':'Couleur de tous','Delete them':'Les supprimer','Copy':'Copier','Paste':'Coller','Copy style':'Copier le style','Paste style':'Coller le style',
  'Shape':'Forme','Stands':'Position','Usual':'Habituel','Quarter':'Quart','Square':'Carré','Small':'Petit','Full height':'Toute la hauteur','Canton shape':'Forme du canton','Its charges are on the Style tab.':'Ses meubles sont dans l’onglet Style.',
  'The box holds every charge of the arrangement.':'Le cadre englobe tous les meubles de la disposition.','⌖ Pick a colour':'⌖ Prélever une couleur','Click the flag where the colour is.':'Cliquez sur le drapeau à l’endroit de la couleur.','⌖ Pick a colour from the flag':'⌖ Prélever une couleur sur le drapeau',
  'Merge the two closest':'Fusionner les deux plus proches','Set them apart':'Les distinguer','A colour that shows':'Une couleur visible','Darken the second':'Assombrir la deuxième','Remove them':'Les retirer','Make it bigger':'L’agrandir','Compare':'Comparer','Stop comparing':'Arrêter de comparer',
  'Stripes and bands':'Bandes et rayures','Crosses':'Croix','Triangles and chevrons':'Triangles et chevrons','Quarters and cantons':'Quartiers et cantons','Borders and more':'Bordures et autres',
  'Every colour in this flag':'Toutes les couleurs du drapeau','change one to change it everywhere it is used':'changez-en une pour la changer partout où elle sert',
  'Saved versions':'Versions enregistrées','Save this as a version':'Enregistrer comme version','The oldest makes room for it.':'La plus ancienne lui cède la place.','Open':'Ouvrir','Keep up to six designs to come back to, or to compare beside the flag.':'Gardez jusqu’à six dessins pour y revenir ou les comparer au drapeau.','Flown before':'Arborés auparavant',
  'New to flag design?':'Novice en drapeaux ?','✦ Guide me in five steps':'✦ Guidez-moi en cinq étapes','No thanks':'Non merci','Start from a tradition':'Partir d’une tradition','Pick a starting point from the world’s flags, or keep the flag you have and go on.':'Partez d’un drapeau du monde, ou gardez le vôtre et continuez.',
  'Choose your colours':'Choisissez vos couleurs','Two or three colours that stand apart are easiest to recognise.':'Deux ou trois couleurs bien distinctes se reconnaissent le mieux.','Pick an emblem':'Choisissez un emblème','One simple emblem, or none: it must still read when the flag is small.':'Un emblème simple, ou aucun : il doit rester lisible quand le drapeau est petit.',
  'Check it':'Vérifiez-le','The check looks for what vexillologists warn about. Fix what it finds with one click.':'La vérification cherche ce que redoutent les vexillologues. Corrigez ce qu’elle trouve en un clic.','Fly it':'Hissez-le','Raise your new flag, or keep it as a version to come back to.':'Hissez votre nouveau drapeau, ou gardez-le comme version.',
  '← Back':'← Retour','Next →':'Suivant →','Leave the guide':'Quitter le guide','Keep it as a version':'Le garder comme version','How it looks at 16 pixels':'Son allure à 16 pixels',
  'Lagoon':'Lagon','Ember':'Braise','Meadow':'Prairie','Regal':'Majesté','Harbour':'Port','Old earth':'Vieille terre',
  'Keyboard shortcuts':'Raccourcis clavier','Redo':'Rétablir','Move what is picked 1%':'Déplacer la sélection de 1 %','Move it 5%':'La déplacer de 5 %','Place freely, without snapping':'Placer librement, sans aimantation','Pick several layers':'Choisir plusieurs calques','Pick every layer':'Choisir tous les calques',
  'Copy and paste layers':'Copier et coller des calques','Duplicate':'Dupliquer','Delete the picked layers':'Supprimer les calques choisis','Group the picked layers':'Grouper les calques choisis','Ungroup them':'Les dégrouper','Zoom in and out':'Zoomer et dézoomer','Back to 100%':'Retour à 100 %',
  'Pick a colour from the flag':'Prélever une couleur sur le drapeau','Show or hide this list':'Afficher ou masquer cette liste','Close this list, or the Studio':'Fermer cette liste, ou l’Atelier','On a Mac, Cmd works as Ctrl.':'Sur Mac, Cmd remplace Ctrl.',
  'Arrow keys':'Flèches','Shift+arrow keys':'Maj+flèches','Alt while dragging':'Alt en glissant','Shift+click':'Maj+clic','+ and −':'+ et −','Ctrl+Y or Ctrl+Shift+Z':'Ctrl+Y ou Ctrl+Maj+Z','Ctrl+Shift+G':'Ctrl+Maj+G',
  'Bendy':'Bandé','Dancetty fess':'Fasce vivrée','Orle':'Orle','Hoist sun':'Soleil à la hampe','Bordure compony':'Bordure componée',
  '+ Cross':'+ Croix','+ Saltire':'+ Sautoir','+ Ring':'+ Anneau','+ Crescent':'+ Croissant','+ Star':'+ Étoile','+ Rays':'+ Rayons','Line':'Trait','Points':'Pointes','Rays':'Rayons'}))if(!(k in FR_UI))FR_UI[k]=v;

