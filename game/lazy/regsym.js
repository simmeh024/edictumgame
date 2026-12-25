/* ───────── A region's symbols (24 December 2026; a lazy page; docs/region-symbols.md) ─────────
   What a region's seal and flag look like, and every place where its members choose them: the ballot over the Assembly's
   vote, the suggestions on its Proposals tab, the Delegate's list for the ballot, the Region page's card and the lines in the
   region's chat. The rules here (the things, the colours, what may go together) are the server's, which decides
   (functions/region-symbols-core.js); test/region-symbols.test.mjs compares them. The game asks for this file only on the
   Assembly page, and where a region has symbols, a vote on them or a line about them (2026-12-24-region-symbols.js). */
(window.EdictumLazy || (window.EdictumLazy = {})).regsym = function (G) {
  'use strict';
  const { S, esc, fmtDate, fmtTime, fmtWait, flagSVG, asmFlag, findNation, regName, rgcRxs, rgcAsk, RGC, ASMX, go, call, me, reg, region, ident, raw, identLoad, redraw, paint, away, obs, tab, closeChat, busyText, toast } = G;
  const HOUR = 3600e3, DAY = 864e5;

  /* ── the drawings ── */
  /* each thing in a 100 by 100 box, as a list of shapes. A shape is a colour letter (a the thing's own, d the field behind it,
     l the third colour, or the thing's own in a set of two), then a number when it is a line of that width, then path data;
     "a:d3" fills with a and outlines with d. In the data O x y r is a circle and E x y rx ry an ellipse; a leading ~ draws
     the shape and its mirror image. A list inside the list is a group: its transform, then its shapes. */
  const THINGS={
  /* animals */
  owl:['Owl','aM19 9c7 8 18 9 31 9s24-1 31-9c5 11 5 22 2 32 4 25-9 47-33 52C26 88 13 66 17 41 14 31 14 20 19 9Z','~dO36 37 13','~aO36 37 6.5','l:d2M50 42l5.5 8-5.5 9-5.5-9Z','d2.6M33 64l5.7 5 5.6-5M44.4 64l5.6 5 5.6-5M55.7 64l5.6 5 5.7-5M38.7 75l5.7 5 5.6-5M50 75l5.6 5 5.7-5','~l3.6M36 91v6M42 93v5'],
  turtle:['Sea turtle','~aM33 41C23 27 10 28 2 44c-1 4 1 6 4 4 8-5 15-3 21 5ZM33 74c-9 1-15 8-16 17 0 3 2 4 5 3 8-2 14-6 18-13Z','aM50 3c7 0 11 6 11 13 0 6-3 12-11 12s-11-6-11-12C39 9 43 3 50 3ZM46 88l4 10 4-10Z','~dO45 13 1.8','a:d3E50 57 26 32','d2.8M50 42l11 7v15l-11 7-11-7V49ZM50 42V27M61 49l12-6M61 64l12 7M50 71v16M39 64l-12 7M39 49l-12-6'],
  swordfish:['Swordfish',['rotate(-20 50 50)','aM43 38C45 25 52 15 64 9c-3 10-1 20 5 29ZM48 60c0 9 4 16 12 21 0-7 2-14 7-20ZM-3 53 27 47C36 33 60 30 82 46c5-3 11-10 17-19-3 10-5 18-5 24s2 14 5 24c-6-9-12-16-17-19C62 71 40 71 27 57L-3 55Z','dO34 48 3','d2.6M43 40c4 7 4 15 0 22M51 52c10 3 19 3 29 0']],
  fox:['Fox','aM10 8 35 27q15-5 30 0L90 8c5 22 3 38-6 52L59 89q-9 8-18 0L16 60C7 46 5 30 10 8Z','~dM17 21l12 10c-5 3-8 7-10 12-3-7-3-15-2-22Z','~dM19 60c10-1 22 5 26 18l1 8-3-1C33 77 25 69 19 60Z','~dM29 49c5-4 11-2 14 4-6 2-11 1-14-4Z','dM43 80h14c0 5-4 8-7 8s-7-3-7-8Z'],
  stag:['Stag','~a5M43 46C41 36 31 33 23 25 17 19 15 11 16 4M31 31C33 23 32 15 29 8M23 25C15 25 9 21 5 14M42 38C45 30 44 23 41 17','~aM36 55C27 46 17 45 10 49c5 9 14 13 25 12Z','aM50 97c-6 0-9-5-10-13L35 61c-2-9 4-15 15-15s17 6 15 15l-5 23c-1 8-4 13-10 13Z','~dO42 63 2.4','dE50 89 5 3.4'],
  bear:['Bear','~aO25 25 15','aE50 54 38 35','~dO25 25 6.5','~dO36 46 3.8','dE50 69 18 14','aM42 61h16c0 6-4 9-8 9s-8-3-8-9Z','a2.8M50 69v5M43 76c3 3 11 3 14 0'],
  hare:['Hare','~aM47 46C35 40 26 22 29 3c11 5 19 21 20 41Z','aM50 40c14 0 23 10 23 24 0 17-10 31-23 31S27 81 27 64c0-14 9-24 23-24Z','~dM42 35C36 28 33 20 33 12c5 5 9 14 10 23Z','~dO40 60 3.2','l:d2M44 70h12l-6 7Z','d2.4M50 77v6M44 86c3 2 9 2 12 0','~a2M31 74 14 71M31 79l-16 3'],
  bull:['Bull','~lM34 33C18 34 6 26 5 6c9 11 19 13 34 14Z','aM33 24c9-3 25-3 34 0 5 12 3 24-2 36l-3 24c-2 10-22 10-24 0l-3-24c-5-12-7-24-2-36Z','~aM30 37C21 34 12 38 8 45c8 5 17 5 25 1Z','~dM36 46l9 4c-2 4-8 4-9-4Z','dM50 22c4 5 4 14 0 22-4-8-4-17 0-22Z','~dE43.5 80 3.4 2.6','l3.4M43 88c0 11 14 11 14 0'],
  ram:['Ram','aM38 20h24c5 9 4 22 1 34l-6 30c-2 7-12 7-14 0l-6-30c-3-12-4-25 1-34Z','~l9M39 22C21 9 6 25 9 45c3 16 22 19 28 7 4-9-2-18-10-15','~d2M30 12l-3 9M17 17l3 9M9 30l8 4M8 45l9-1M17 60l4-8','~dM39 46l8 4c-2 4-7 4-8-4Z','d2.6M45 78l5 4 5-4M50 82v5'],
  elephant:['Elephant','~aM34 24C20 8 2 16 3 40c1 20 15 29 31 22Z','a:d2.4M33 28C34 10 66 10 67 28c2 14-2 26-7 34l-2 14c-1 9-1 13-4 17-5 5-14 4-16-3l5-3c2 4 6 2 6-3V76L40 62c-5-8-9-20-7-34Z','~l:d2M41 66c-4 9-11 13-19 12 3-5 7-9 9-16Z','~dO40 42 2.8','d2M44 68h12M45 75h10','~d2.4M12 30c0 8 2 15 7 20'],
  camel:['Camel','aM5 27c1-6 7-9 13-8 6 0 10 4 9 9-1 3-4 4-6 5 0 10 4 18 10 18 6-1 8-8 11-16 4-13 19-13 23 0 3 9 8 13 14 16 6 4 8 10 8 17l3 12-4-1-4-10-2 5 3 22h-7l-6-20-5-6c-8 3-20 3-28 0l-1 9 2 17h-7l-4-19-2-10C16 62 12 50 13 36l-6-2c-3-1-3-4-2-7Z','dO16 25 1.8'],
  penguin:['Penguin','~aM24 42C13 52 8 64 9 76c7-2 12-8 15-17Z','aM50 4c13 0 19 10 19 22 0 10 11 19 11 38 0 17-12 28-30 28S20 81 20 64c0-19 11-28 11-38C31 14 37 4 50 4Z','dM50 38c12 0 18 13 18 27 0 13-8 20-18 20s-18-7-18-20c0-14 6-27 18-27Z','~dO42 19 3','l:d2M42 26h16l-8 10Z','~l:d2M46 88v8H24c0-5 4-8 9-8Z'],
  whale:['Whale','aM4 56C4 38 20 28 42 28c20 0 27 13 37 19 4-5 3-12-3-20 7 0 11 3 13 8 1-6 4-9 10-11 1 13-4 23-11 29 1 19-17 31-44 31C20 84 4 74 4 56Z','d2.6M7 64c16 7 36 8 54 2M14 73c13 5 28 6 42 2','dO24 51 3','l4.4M40 23C40 13 33 9 25 11M40 23C40 13 47 9 55 11'],
  dolphin:['Dolphin','aM3 63c7-4 11-9 15-15C27 33 41 25 56 25c2-7 7-12 16-15-2 7-1 13 1 19 12 8 17 22 16 37 4 4 9 7 10 13-7-2-11-2-15 0-3 4-8 7-15 7 1-7 4-11 9-13C76 60 66 52 53 54c-2 8-7 14-15 16 0-5 0-10 2-14-8 2-13 6-20 9-6 2-13 2-17-2Z','dO27 47 2.6','d2.4M10 61c6-1 11-3 15-6'],
  octopus:['Octopus','~a8.5M34 50C34 66 25 73 15 70 7 67 7 59 13 57M43 52c1 18-4 30-15 34-7 3-12-1-11-6M48.5 54c0 14 0 24-4 34-1 4-5 6-8 5','aM50 3c18 0 28 12 28 28 0 9-5 15-7 23H29c-2-8-7-14-7-23C22 15 32 3 50 3Z','~dO39 34 5.5','~aO40 35 2.4','d2.6M45 46c3 2 7 2 10 0'],
  crab:['Crab','~a5M25 60 9 63 4 74M29 68 16 75l-3 12M36 73l-8 9v11','~aM24 45C12 42 4 31 6 18 8 10 16 5 24 7L18 20l14-5c3 9-1 16-8 19 1 4 3 6 7 8Z','~a3.6M42 32V20','~aO42 17 5','~dO42 17 2','aM18 54c0-17 14-26 32-26s32 9 32 26c0 14-14 22-32 22S18 68 18 54Z','d2.8M39 60c6 6 16 6 22 0','~dO34 45 2.4'],
  seahorse:['Seahorse','a8M57 70C50 79 41 83 43 91c3 7 15 6 15-2 0-6-8-6-9-1','aM47 7l7 4 6-7 3 8 7 1-2 7c4 4 5 10 3 15-1 4-4 7-6 10 13 7 17 23 8 35-4 5-8 7-13 9L46 77c8-7 10-13 7-19-3-6-11-9-11-18 0-5 3-8 5-11-5 1-12 1-19 3-5 1-6-6-1-7l14-5c0-6 2-9 6-13Z','l:d2M72 47c9-2 15 2 17 9-5 5-12 6-19 3Z','dO55 20 2.8','d2.4M46 45c6 2 11 1 17-2M53 55c6 1 11-1 17-4M56 65c5 1 10 0 14-3'],
  rooster:['Rooster','lM31 15c-5-3-5-9 0-10 1-4 7-4 8 0 4-3 9 0 7 5 4 0 5 5 1 7l-3 5H31ZM27 33c5 2 6 8 3 12-5 0-7-6-3-12Z','aM18 26l12-4c2-6 14-7 17 1 3 13 6 20 15 22 9 1 11-9 11-20 2-12 9-17 18-15-4 3-5 6-3 9 5 1 8 5 8 10-5-1-8 0-9 3 4 3 5 8 3 13-4-3-7-3-9 0-3 17-12 27-25 30v10l10 1v6H44v-5l7-2V73C36 70 27 58 29 42c0-5-1-8-3-11Z','dO36 25 2.4','d2.8M44 52c4 11 15 14 27 8'],
  swan:['Swan','l:d2M23 21 6 28c0 4 3 6 7 5l12-4Z','aM22 22C24 12 33 8 41 13c10 7 7 19 0 29-4 6-6 10-4 14 7-9 20-13 33-11 12 1 19-4 26-12 3 28-10 51-38 52-28 1-41-12-38-29 2-10 11-17 13-26 1-6-3-8-6-5-2 2-4 3-5-3Z','d2.8M45 65c12 5 27 2 37-10M50 74c9 2 18 0 26-6','l3.6M10 95c7-4 13-4 20 0s13 4 20 0 13-4 20 0 13 4 20 0'],
  bee:['Bee','~l:d2M46 46C34 28 14 22 5 32c-6 12 14 24 40 22Z','~l:d2M46 56C32 56 18 64 18 73c4 9 22 4 30-9Z','~a2.8M46 20C44 12 39 8 33 8','aO50 27 11','aM50 38c11 0 16 9 16 20 0 16-9 30-16 37-7-7-16-21-16-37 0-11 5-20 16-20Z','d5M34 55h32M35 67h30M40 79h20'],
  butterfly:['Butterfly','~aM48 46C42 20 20 6 7 14c-7 10 0 32 19 37-13 1-19 11-15 23 5 15 27 15 37-12Z','~lO25 31 7.5','~lO28 69 6','~d2.4O25 31 9','~d2.4O28 69 7.5','a:d2E50 54 4.5 27','~a2.6M49 28C48 18 43 12 36 9'],
  snail:['Snail','aM9 32c3 0 5 3 5 8 0 14 4 25 15 27h54c9 0 14 6 14 14H27C10 81 3 67 4 49 4 39 5 32 9 32Z','a2.8M8 36 4 22M11 35l6-11','aO4 21 2.6O17 23 2.6','a:d3O59 41 30','d4.4M59 41c1-5 8-5 10 0 2 8-5 15-14 13-11-2-16-14-11-24 6-12 23-14 32-4'],
  frog:['Frog','~aO30 26 15','aM50 26c26 0 42 16 42 33S74 88 50 88 8 76 8 59s16-33 42-33Z','~dO30 25 8.5','~aO30 25 4','d3.6M20 58c10 15 50 15 60 0','~dO44 45 1.8'],
  horse:['Horse','aM60 7l3 11c14 8 21 24 21 43 0 15-3 26-8 34H33c0-14 8-22 17-31 3-4 4-7 3-11-8 4-15 6-21 11-4 5-8 8-13 6-6-2-8-8-5-14l13-22c3-8 8-13 15-16l7-3Z','d3M66 26c8 9 11 21 10 36M69 44c4 9 4 21 1 34','dM38 31c4-2 8-1 9 2-3 2-7 2-9-2Z','dO20 54 2'],
  /* plants */
  lemon:['Lemon',['translate(-3 2)',['rotate(-24 50 56)','aM9 56c5-3 8-7 11-12 7-12 18-19 31-19 14 0 25 7 31 19 2 5 5 9 10 12-5 3-8 7-10 12-6 12-17 19-31 19-13 0-24-7-31-19-3-5-6-9-11-12Z','d4M31 49c4-7 11-12 19-13','dO60 70 1.8O68 62 1.8O51 75 1.8'],'lM55 27C57 13 71 6 88 9 86 24 74 33 55 27Z','d2.4M59 25C67 21 74 17 80 13']],
  acorn:['Acorn','lM46 18C46 12 43 9 40 6l9-3c4 4 6 9 6 15Z','aM25 45h50c1 22-10 38-22 46l-3 5-3-5C35 83 24 67 25 45Z','d3.6M35 54c1 11 5 19 11 25','l:d3M15 40c0-15 15-24 35-24s35 9 35 24c0 5-4 8-9 8H24c-5 0-9-3-9-8Z','d2.2M27 23 47 46M42 18l25 28M59 18 78 41M73 23 53 46M58 18 33 46M41 18 22 41'],
  olive:['Olive branch',['translate(3 7) scale(.9)','a3.6M13 94C32 80 57 55 73 27','a2.4M56 53 66 59M50 59 38 46M31 79l9 8',...[[73,28,-62],[68,36,4],[62,45,-128],[46,64,14],[38,71,-138]].map(([x,y,r])=>[`translate(${x} ${y}) rotate(${r})`,'aM0 0C6-10 20-13 33-7 25 5 11 8 0 0Z','d1.8M6-1C13-4 19-5 26-5']),'l:a2.4E66 59 6.4 7.6E38 46 6.4 7.6E40 87 6.4 7.6']],
  pine:['Pine tree','aM45 82h10v15H45Z','aM50 2 70 28H60L78 52H66L87 84H13L34 52H22L40 28H30Z','d2.6M38 42c8 4 16 4 24 0M31 67c12 5 26 5 38 0'],
  palm:['Palm tree','aM50 34c4 0 7 1 7 1-4 20-3 40 3 60H44C48 73 50 54 50 34Z','d2.2M50 52h6M50 62h6M49 72h8M48 82h10','aM52 35C46 18 28 12 12 22c16-1 28 3 40 13ZM52 35C36 28 16 36 10 54c14-13 27-18 42-19ZM52 35C36 38 28 52 32 68c4-14 9-24 20-33ZM53 35C54 18 68 6 86 9 71 14 61 22 53 35ZM53 35C66 22 86 26 94 42 80 34 68 32 53 35ZM53 35C70 36 80 50 78 66 72 52 65 43 53 35Z','l:d2O46 40 5O58 41 5'],
  wheat:['Ear of wheat','a4M50 98V26','aM50 2c6 7 6 15 0 22-6-7-6-15 0-22Z',...[22,37,52,67].map(y=>[`translate(0 ${y})`,'~aM48 14C46 3 38-4 27-5c0 11 8 19 21 19Z','~d1.8M46 11C42 5 37 1 32-1'])],
  grapes:['Bunch of grapes','aO26 42 11O50 42 11O74 42 11O38 61 11O62 61 11O50 80 11','d2.6M20 38c1-3 3-4 6-4M44 38c1-3 3-4 6-4M68 38c1-3 3-4 6-4M32 57c1-3 3-4 6-4M56 57c1-3 3-4 6-4M44 76c1-3 3-4 6-4','a4M50 30C50 20 46 12 40 6','lM52 24C54 8 72 0 92 8 90 22 76 32 52 24Z','d2.2M57 22C66 18 76 14 84 11'],
  pomegranate:['Pomegranate','aM38 5l7 8 5-9 5 9 7-8 1 15c18 5 28 18 28 36 0 23-18 40-41 40S9 79 9 56c0-18 10-31 28-36Z','dM50 36c13 4 19 14 17 27-2 11-9 17-17 20-8-3-15-9-17-20-2-13 4-23 17-27Z','lO50 46 4.5O42 55 4.5O58 55 4.5O50 62 4.5O42 69 4.5O58 69 4.5O50 76 3.4'],
  thistle:['Thistle','aM47 60h6v38h-6Z','aM47 86C38 86 30 80 26 69l8 2V64c8 3 12 11 13 22ZM53 93c9 0 17-6 21-17l-8 2V71c-8 3-12 11-13 22Z','lM36 34 22 9 36 17 38 1 46 13 50-1 54 13 62 1 64 17 78 9 64 34Z','a:d2.4M30 38c6-6 34-6 40 0 5 13-5 26-20 26S25 51 30 38Z','d2.2M31 47c12 5 26 5 38 0M37 57 63 36M63 57 37 36'],
  tulip:['Tulip','aM47.5 54h5v44h-5Z','aM48 96C28 92 18 76 19 56c15 6 26 20 29 40ZM52 96c20-4 30-20 29-40-15 6-26 20-29 40Z','lM50 4c9 8 14 18 14 28 0 14-6 24-14 24s-14-10-14-24C36 22 41 12 50 4Z','~a:d2.6M27 8c10 6 17 14 20 24 2 8 2 18 3 26-15 0-26-10-27-26 0-9 1-17 4-24Z'],
  sunflower:['Sunflower',['translate(50 50)',...Array.from({length:14},(_,i)=>[`rotate(${(i*360/14).toFixed(1)})`,'aM0-22C9-28 9-40 0-48-9-40-9-28 0-22Z'])],'l:d3O50 50 21','d2M37 40l24 24M44 34l22 22M34 47l19 19M63 40 39 64M56 34 34 56M66 47 47 66'],
  mushroom:['Mushroom','aM40 54h20c0 14 3 26 8 36 0 5-36 5-36 0 5-10 8-22 8-36Z','a:d3M4 50C6 24 26 8 50 8s44 16 46 42c0 9-92 9-92 0Z','l:d2O32 32 8O58 23 9O76 40 7O48 43 5.6'],
  cactus:['Cactus','aM40 90V20c0-14 20-14 20 0v70Z','a10M25 34v14c0 9 5 13 15 13M75 26v16c0 9-5 13-15 13','d2.2M46 20v64M54 20v64','l:d2M50 0l3 5 6-1-3 5 3 5-6-1-3 5-3-5-6 1 3-5-3-5 6 1Z','aM22 88h56l-3 9H25Z'],
  pumpkin:['Pumpkin','lM45 28c1-9-1-14-7-18l9-6c7 6 9 14 8 24Z','aM50 26c6-5 14-5 20-1 17-1 27 13 27 33S85 92 70 90c-6 5-14 5-20 2-6 3-14 3-20-2C15 92 3 78 3 58s10-34 27-33c6-4 14-4 20 1Z','~d2.8M41 32c-9 14-9 42 0 54M26 32C14 45 14 72 26 84'],
  cherry:['Cherry','a3.6M30 60C32 40 44 20 62 8M72 62C74 42 70 24 62 8','lM62 9C46 2 28 6 18 22c18 6 36 2 44-13Z','d2.2M56 11C44 11 34 14 26 19','aO28 76 19O72 78 19','d3.4M17 74c1-5 4-8 9-9M61 76c1-5 4-8 9-9'],
  chilli:['Chilli pepper','a5M66 22C66 14 71 8 78 5','aM50 30C54 20 78 18 84 30c5 14-2 34-20 48C48 90 26 96 8 90c20-5 32-14 38-28 4-11 1-22 4-32Z','l:d2.4M47 32c0-14 36-17 39 0-5 4-10 0-13 3-4 3-8 1-11 1-5 0-9 1-15-4Z','d3M72 46c-2 14-10 25-22 33'],
  /* made by hand */
  windmill:['Windmill','aM36 96 42.5 42h15L64 96Z','a:d1.6M29 71h42v4H29Z','dM45.5 96V85a4.5 4.5 0 0 1 9 0v11ZM47 60h6v6h-6Z','a:d1.6M40.5 43c0-8 4-13 9.5-13s9.5 5 9.5 13Z',...[45,135,225,315].map(r=>[`rotate(${r} 50 37)`,'aM48.6 36V-1h2.8v37ZM52.4 3h9.6v25h-9.6Z','d1.5M52.4 9.2H62M52.4 15.4H62M52.4 21.6H62M57.2 3v25']),'dO50 37 3.6','aO50 37 1.8'],
  lantern:['Lantern','a3.4M50 2v12','aM35 13h30v7H35Z','aM35 22h30c16 5 23 16 23 25s-7 20-23 25H35C19 67 12 56 12 47s7-20 23-25Z','d2.4M50 22v50M40 22c-14 13-14 37 0 50M60 22c14 13 14 37 0 50M31 24C15 36 15 58 31 70M69 24c16 12 16 34 0 46','aM35 74h30v6H35ZM47 80h6v4h4l2 14H41l2-14h4Z','d1.8M47 88v10M53 88v10'],
  amphora:['Amphora','~a5M37 25C20 19 11 34 27 47','aM34 6h32v8H34Z','aM38 16h24v10c0 5 3 9 8 13 9 8 12 17 8 29-4 11-12 17-20 22v6H42v-6c-8-5-16-11-20-22-4-12-1-21 8-29 5-4 8-8 8-13Z','l2.6M38 24h24M23 50h54M22 67h56','d2.6M26 63l6-9 6 9 6-9 6 9 6-9 6 9 6-9 6 9','d2.4M31 76c5 5 12 9 19 9s14-4 19-9'],
  anchor:['Anchor','a6O50 15 9','aM46 24h8v66h-8Z','aM26 32h48v8H26Z','~aM50 88C36 88 24 80 18 68l-5 7-7-23 23 6-6 6c6 10 15 15 27 15Z'],
  lighthouse:['Lighthouse','lM34 18 4 8v24l30-8ZM66 18l30-10v24l-30-8Z','aM50 1l15 11H35ZM39 14h22v14H39ZM33 29h34v6H33ZM38 37h24l7 55H31Z','dM46 17h8v11h-8Z','dM37 47h26l1.5 11h-29ZM34.5 69h31l1.5 11H33Z','aM22 91h56v6H22Z'],
  ship:['Sailing ship','aM48 4h4v62h-4Z','aM46 10v50H12C28 46 40 30 46 10Z','lM55 16c12 10 24 26 30 44H55Z','d2.2M40 30c-6 10-12 18-18 25M61 30c6 8 11 16 15 25','aM6 66h88c-2 12-9 20-18 24H22C13 86 7 78 6 66Z','d3M14 75h72','dO30 82 2O44 82 2O58 82 2O72 82 2'],
  bell:['Bell','a5O50 11 6','aM50 16c18 0 25 13 26 32 1 14 4 21 12 29v5H12v-5c8-8 11-15 12-29 1-19 8-32 26-32Z','l:d2.4O50 88 9','aM10 79h80v7H10Z','d3M36 34c-3 6-4 14-5 24','d2.6M20 71h60'],
  key:['Key','aM45 40h10v56H45ZM55 70h16v8H55ZM55 84h12v8H55Z','a9M50 6c7 0 12 5 12 11 6-1 12 4 12 11S68 41 60 39c-3 5-17 5-20 0-8 2-14-4-14-11s6-12 12-11C38 11 43 6 50 6Z','aM42 42h16v6H42Z','lO50 26 5'],
  compass:['Compass rose','a3.4O50 50 33',['rotate(45 50 50)','lM50 16l8 34-8 34-8-34ZM16 50l34-8 34 8-34 8Z'],'a:d2M50 0l10 40 40 10-40 10-10 40-10-40L0 50l40-10Z','dM50 4v46l-8-8ZM96 50H50l8-8ZM50 96V50l8 8ZM4 50h46l-8 8Z','a:d1.6O50 50 5'],
  helm:['Ship’s wheel',...[0,45,90,135].map(r=>[`rotate(${r} 50 50)`,'aM47.5 6h5v88h-5ZM46 1h8l1 13H45ZM45 86h10l-1 13h-8Z']),'a9O50 50 29','d1.8O50 50 29','a:d2.4O50 50 11','lO50 50 5'],
  hourglass:['Hourglass','aM20 3h60v9H20ZM20 88h60v9H20Z','a4.5M27 12c0 20 8 28 20 38C35 60 27 68 27 88M73 12c0 20-8 28-20 38C65 60 73 68 73 88','lM34 28h32c-2 8-8 14-16 21-8-7-14-13-16-21ZM50 60c10 8 17 14 18 25H32c1-11 8-17 18-25Z','l2.4M50 46v18'],
  teapot:['Teapot','a6.5M76 44c14-6 20 4 14 14-4 7-10 11-18 12','aM30 58C18 58 14 44 4 38l10-4c10 3 13 10 20 12Z','aM28 36h44c10 8 14 18 14 26 0 16-14 26-36 26S14 78 14 62c0-8 4-18 14-26Z','aM30 28c4-8 36-8 40 0v5H30Z','lO50 16 5.5','aM32 88h36v6H32Z','l3M20 56c10 7 50 7 60 0','d2.4M24 71c4 5 9 8 15 9'],
  book:['Open book','aM48 24C38 14 22 12 4 15v64c18-3 34-1 44 8ZM52 24c10-10 26-12 44-9v64c-18-3-34-1-44 8Z','~d2.6M13 29c10-1 19 1 27 6M13 41c10-1 19 1 27 6M13 53c10-1 19 1 27 6M13 65c10-1 19 1 27 6','lM62 12h12v30l-6-6-6 6Z'],
  anvil:['Anvil','aM24 26h72v11c-14 0-24 6-26 18 1 9 7 13 14 15v12H26V70c9-3 13-8 13-15C24 54 10 46 4 30h20Z','aM18 86h72v9H18Z','l5M60 15H30','l:d2M58 6h26v18H58Z','d2.4M32 34h54'],
  cogwheel:['Cogwheel',...[0,45,90,135].map(r=>[`rotate(${r} 50 50)`,'aM42 1h16l3 18H39ZM39 81h22l-3 18H42Z']),'aO50 50 38','dO50 50 24','lO50 50 13','dO50 50 5'],
  castle:['Castle','aM6 20h8v8h6v-8h8v8h6v-8h8v34h16V20h8v8h6v-8h8v8h6v-8h8v76H6Z','aM42 44h4v-8h8v8h4v12H42Z','~dM21 46h6v14h-6Z','dM40 96V76c0-13 20-13 20 0v20Z','~d2.4M6 38h36','lM22 2l14 5-14 5ZM74 2l14 5-14 5Z','l2M23 2v18M75 2v18'],
  lyre:['Lyre','~a7M44 80C26 78 20 62 27 46 34 32 34 20 22 8','aM20 20h60v6H20Z','l2.4M41 26v52M47 26v52M53 26v52M59 26v52','aM34 74h32c4 0 6 4 4 8L62 92H38l-8-10c-2-4 0-8 4-8Z','aM34 91h32v6H34Z'],
  drum:['Drum','l5M92 4 62 24M8 4l30 20','lO93 4 4O7 4 4','aM12 34v44c0 24 76 24 76 0V34Z','a:d3E50 34 38 14','d2.6M14 48l12 38 12-34 12 37 12-37 12 34 12-38','lE50 34 26 7'],
  kite:['Kite','aM54 1 84 34 48 70 22 28Z','lM54 1 84 34 50 32ZM50 32 48 70 22 28Z','d2.4M54 1 48 70M22 28l62 6','a2.6M48 70c-4 9-14 6-15 13-1 6 9 5 9 11 0 3-3 4-6 4','l:d1.4M39 77l-9-7-2 9ZM39 77l5 9-9 2ZM40 92l11-4-3 10Z'],
  barrel:['Barrel','aM22 4h56c10 20 14 34 14 46S88 76 78 96H22C12 76 8 62 8 50S12 24 22 4Z','d2.4M38 4c-5 16-7 30-7 46s2 30 7 46M62 4c5 16 7 30 7 46s-2 30-7 46','l:d2M16 18h68l4 10H12ZM12 72h76l-4 10H16Z','dO50 50 4.5'],
  balloon:['Hot-air balloon','aM50 2c23 0 38 16 38 35 0 16-14 28-26 36H38C26 65 12 53 12 37 12 18 27 2 50 2Z','lM50 2c10 0 16 16 16 35 0 16-5 28-9 36H43c-4-8-9-20-9-36C34 18 40 2 50 2Z','d2.4M50 2c-10 0-16 16-16 35 0 16 5 28 9 36M50 2c10 0 16 16 16 35 0 16-5 28-9 36','a2.2M39 72l3 11M61 72l-3 11','aM40 82h20l-2 16H42Z','d2M41 88h18'],
  candle:['Candle','lM50 2c8 10 13 16 13 23 0 8-6 13-13 13s-13-5-13-13C37 18 42 12 50 2Z','dM50 18c4 5 6 8 6 11 0 4-3 6-6 6s-6-2-6-6c0-3 2-6 6-11Z','aM48 34h4v9h-4Z','aM38 42h24v36H38Z','dM43 42c0 8-1 12 0 16 1 3 4 3 5 0 1-5 0-9 0-16Z','aM18 76h64c0 8-6 13-14 14v6H32v-6c-8-1-14-6-14-14Z','a5M80 80c12-4 16 8 4 10'],
  shell:['Scallop shell','aM50 6c26 0 46 18 46 40 0 14-12 26-34 40l6 10H32l6-10C16 72 4 60 4 46 4 24 24 6 50 6Z','d2.8M50 12v72M36 14c-3 24 1 48 9 70M64 14c3 24-1 48-9 70M22 23c1 22 8 42 20 60M78 23c-1 22-8 42-20 60M10 38c4 18 14 32 29 44M90 38c-4 18-14 32-29 44'],
  snowflake:['Snowflake',...[0,60,120].map(r=>[`rotate(${r} 50 50)`,'a5M50 3v94M38 11l12 12 12-12M38 89l12-12 12 12','l4M41 28l9 9 9-9M41 72l9-9 9 9']),'a:d2M50 40l9 5v10l-9 5-9-5V45Z']
  };
  /* the shapes of a thing as SVG, in the colours a, d and l */
  function symDraw(L,a,d,l){
    const C={a,d,l},f=x=>{
      if(Array.isArray(x))return `<g transform="${x[0]}">${x.slice(1).map(f).join('')}</g>`;
      const m=/^(~?)([adl])([\d.]*)(?::([adl])([\d.]+))?(.*)$/.exec(x);if(!m)throw new Error('bad shape '+x);
      const p=m[6].replace(/O(-?[\d.]+) (-?[\d.]+) ([\d.]+)/g,(q,x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`).replace(/E(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)/g,(q,x,y,r,s)=>`M${x-r} ${y}a${r} ${s} 0 1 0 ${2*r} 0a${r} ${s} 0 1 0 ${-2*r} 0Z`);
      const s=m[3]!==''?`fill="none" stroke="${C[m[2]]}" stroke-width="${m[3]}" stroke-linecap="round" stroke-linejoin="round"`:`fill="${C[m[2]]}"`+(m[4]?` stroke="${C[m[4]]}" stroke-width="${m[5]}" stroke-linejoin="round"`:'');
      const e=`<path d="${p}" ${s}/>`;return m[1]?e+`<g transform="matrix(-1 0 0 1 100 0)">${e}</g>`:e;};
    return L.map(f).join('');
  }
  /* the groups the maker shows them in */
  const GROUPS = [['Animals', 'owl', 'horse'], ['Plants', 'lemon', 'chilli'], ['Objects', 'windmill', 'snowflake']];
  const COLS = { red: ['Red', '#C8102E'], crimson: ['Crimson', '#8E1B2F'], coral: ['Coral', '#F08D70'], amber: ['Amber', '#E07A2F'], gold: ['Gold', '#F2C230'],
    primrose: ['Primrose', '#F6E58D'], sand: ['Sand', '#CFAE72'], brown: ['Brown', '#6B4226'], green: ['Green', '#1E7B3C'], pine: ['Pine', '#15523C'], sage: ['Sage', '#87A37E'],
    mint: ['Mint', '#A9DCC3'], teal: ['Teal', '#0F6E67'], turq: ['Turquoise', '#35A79C'], sky: ['Sky blue', '#57A6DE'], ice: ['Ice', '#D3E7F2'], blue: ['Blue', '#1C4D9E'],
    navy: ['Navy', '#152450'], purple: ['Purple', '#5A2D82'], lilac: ['Lilac', '#B79AD6'], pink: ['Pink', '#E58FB0'], slate: ['Slate', '#44535F'], white: ['White', '#FFFFFF'],
    black: ['Black', '#1A1A1A'] };
  const RULE = { last: 12 * HOUR, call: 3 * DAY, picks: 4, min: 2, own: 4, line: 100 }, READ = 3, SHOW = 1.25;
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const contrast = (a, b) => { const x = lum(COLS[a][1]), y = lum(COLS[b][1]); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  function why(th, co) {
    if (!own(THINGS, th)) return 'th';
    if (!Array.isArray(co) || co.length < 2 || co.length > 3 || !co.every(c => own(COLS, c))) return 'co';
    if (new Set(co).size !== co.length) return 'same';
    if (contrast(co[0], co[1]) < READ) return 'read';
    return co[2] && contrast(co[0], co[2]) < SHOW ? 'show' : '';
  }
  const ok = s => !!s && !why(s.th, s.co), key = co => co.slice().sort().join('-');
  const name = th => THINGS[th][0], the = th => 'the ' + name(th).charAt(0).toLowerCase() + name(th).slice(1);
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1), and = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
  const colWords = co => cap(and(co.map(c => COLS[c][0].toLowerCase())));
  const hex = co => { const c = co.map(k => COLS[k][1]); return [c[0], c[1], c[2] || c[1]]; };
  const draw = (th, f, a, l) => symDraw(THINGS[th].slice(1), a, f, l);
  const label = (what, s) => `${what}: ${the(s.th)}, in ${colWords(s.co).toLowerCase()}`;
  /* w: the width in pixels. alt '' where the words beside the picture say it */
  const svg = (w, h, vb, alt, body, cls) => `<svg class="${cls}" width="${w}" height="${h}" viewBox="${vb}" ${alt ? `role="img" aria-label="${esc(alt)}"` : 'aria-hidden="true"'} focusable="false">${body}</svg>`;
  function flag(s, w, alt) {
    const [f, a, l] = hex(s.co);
    return svg(w, Math.round(w * 2 / 3), '0 0 300 200', alt, `<path fill="${f}" d="M0 0h300v200H0z"/><path fill="${l}" d="M0 14h300v12H0zM0 174h300v12H0z"/><g transform="translate(84 34) scale(1.32)">${draw(s.th, f, a, l)}</g>`, 'sym-flag');
  }
  function disc(s, w, alt) {
    const [f, a, l] = hex(s.co);
    return svg(w, w, '0 0 200 200', alt, `<circle cx="100" cy="100" r="99" fill="${l}"/><circle cx="100" cy="100" r="90" fill="${f}"/><g transform="translate(37 36) scale(1.26)">${draw(s.th, f, a, l)}</g>`, 'sym-disc');
  }
  /* slot: names the arcs the words run along, a different one for each seal on the page */
  function seal(s, w, slot, alt, nm) {
    const [f, a, l] = hex(s.co), n = String(nm || regName(reg().id)).toUpperCase(), z = n.length > 20 ? 11 : n.length > 17 ? 12.5 : n.length > 14 ? 14.5 : n.length > 13 ? 15.5 : n.length > 12 ? 16 : n.length > 11 ? 16.5 : 17, i = 'sym-' + slot;
    return svg(w, w, '0 0 200 200', alt, `<defs><path id="${i}-a" d="M25 100a75 75 0 0 1 150 0"/><path id="${i}-b" d="M13 100a87 87 0 0 0 174 0"/></defs><circle cx="100" cy="100" r="99" fill="${l}"/><circle cx="100" cy="100" r="95" fill="${f}"/><circle cx="100" cy="100" r="68" fill="none" stroke="${l}" stroke-width="2"/>`
      + `<circle cx="18.5" cy="100" r="2.6" fill="${l}"/><circle cx="181.5" cy="100" r="2.6" fill="${l}"/><g fill="${a}" text-anchor="middle" class="sym-ring" data-no-tr><text font-size="${z}" letter-spacing="${z < 14 ? 1.4 : 2.2}"><textPath href="#${i}-a" startOffset="50%">${esc(n)}</textPath></text><text font-size="11.5" letter-spacing="1.8"><textPath href="#${i}-b" startOffset="50%">REGIONAL ASSEMBLY</textPath></text></g>`
      + `<g transform="translate(43 42) scale(1.14)">${draw(s.th, f, a, l)}</g>`, 'sym-seal');
  }
  const dots = (co, n) => co.map(c => `<i class="sym-dot" style="background:${COLS[c][1]}${n ? `;width:${n}px;height:${n}px` : ''}"></i>`).join('');

  /* ── what the server says: the suggestions, the vote and this member's own part in it ── */
  const Y = { reg: '', at: 0, st: null, busy: '', load: false, err: '', msg: '', msgIn: '', pick: null, form: null, pk: null, q: '', ask: false, seen: new Set(), over: '' };
  const VOTE_MS = 45e3;
  const fresh = () => { if (Y.reg !== reg().id) Object.assign(Y, { reg: reg().id, at: 0, st: null, busy: '', err: '', msg: '', pick: null, form: null, pk: null, q: '', ask: false, over: '' }); return Y.st; };
  /* the region's identity (its flag, the vote open now) is read apart from the ballot. When the two differ, the identity is
     asked for again until they agree, and the ballot once, twenty seconds at most, and the page is drawn then: a slow line
     may take a while */
  const level = () => { const I = raw(), st = Y.st; return (I.sv && I.sv.id || '') === (st.v ? st.v.id : '') && (I.sy && I.sy.t || 0) === (st.sy ? st.sy.t : 0); };
  let following = false;
  function follow() {
    if (following) return;
    following = true; let n = 0; const r = Y.reg;
    const step = () => {
      if (r !== reg().id || !Y.st) { following = false; return; }
      if (level() || n >= 40) { following = false; if (n) draws(); return; }
      if (n % 10 === 0) identLoad(true);
      /* two seconds on and still apart: the ballot may be the one behind */
      if (++n === 5) load(true);
      setTimeout(step, 500);
    };
    step();
  }
  function took(st) {
    const was = JSON.stringify(Y.st && Object.assign({}, Y.st, { now: 0 }));
    if (Y.st && Y.st.v && (!st.v || st.v.id !== Y.st.v.id)) Y.pick = null;
    Y.st = st; Y.at = Date.now(); Y.err = '';
    if (!level()) setTimeout(follow, 0);
    return was !== JSON.stringify(Object.assign({}, st, { now: 0 }));
  }
  function draws() { redraw(); if (RGC.open) paint(); }
  /* asked at most every 45 seconds, and only where something of it shows */
  function load(now) {
    fresh();
    if (Y.load || Y.busy || !now && Date.now() - Y.at < VOTE_MS) return;
    const r = reg().id; Y.load = true;
    call(obs() ? { op: 'symState', obs: r } : { op: 'symState' }).then(st => { Y.load = false; if (r !== reg().id || !st || st.reg !== r) return; if (took(st)) draws(); },
      e => { Y.load = false; Y.at = Date.now(); if (!Y.st) { Y.err = busyText(e); draws(); } });
  }
  async function send(data, k, said) {
    if (Y.busy || obs()) return false;
    Y.busy = k; Y.msg = ''; Y.msgIn = k === 'vote' ? 'vote' : 'prop'; draws();
    try { const st = await call(data); Y.busy = ''; took(st); Y.msg = said || ''; draws(); return true; }
    catch (e) { Y.busy = ''; Y.msg = busyText(e); Y.at = 0; draws(); load(true); return false; }
  }
  setInterval(() => { try { if (!document.hidden && Y.st && Y.st.v && Y.reg === reg().id && (S.view === 'assembly' || RGC.open && tab() === 'region' && !away())) load(); } catch (e) { /* the next round */ } }, 60e3);

  const live = t1 => `<b data-live="asmclose" data-t="${+t1}">${esc(fmtWait(Math.max(0, t1 - Date.now())))}</b>`;
  const votes = n => n === 1 ? '1 vote' : n + ' votes';
  const who = (u, nm, w) => { const x = u && (u === me() ? { n: S.nation } : findNation(u)); return `${x && x.n && x.n.flag ? asmFlag(x.n) : ''}<span>${w}${u === me() ? w ? 'you' : 'You' : nm ? `<span data-no-tr>${esc(nm)}</span>` : 'a former member'}</span>`; };
  const note = where => Y.msg && Y.msgIn === where ? `<p class="sym-note" role="status">${esc(Y.msg)}</p>` : '';
  /* what "None of these" leaves the region with */
  function stays() {
    const st = Y.st, I = ident();
    if (st && ok(st.sy)) return { th: st.sy.th, pic: disc(st.sy, 54), t: `Keep ${the(st.sy.th)}`, h: 'The symbols the region has now' };
    if (I.fl && I.fl.flag) return { pic: `<span class="sym-old">${flagSVG(I.fl.flag, '')}</span>`, t: 'None of these', h: `Keep the flag borrowed from ${esc(I.fl.nm || 'a member')}` };
    return { pic: '<span class="sym-old none"></span>', t: 'None of these', h: 'Go on without a seal and a flag' };
  }

  /* ── the ballot, over the Assembly's own vote ── */
  function ballot() {
    const I = raw(), st = fresh();
    if (!st) { load(); return I.sv ? `<section class="sym-bal paper"><p class="form-code">At the vote · Regional symbols</p><p class="hint" role="status">${Y.err ? esc(Y.err) : 'Opening the ballot…'}</p></section>` : ''; }
    load();
    const v = st.v; if (!v) return '';
    const now = Date.now(), shut = now >= v.t1, can = st.seat && !obs() && !shut, cast = v.mine, pick = Y.pick === null ? cast : Y.pick, top = Math.max(1, ...v.n, v.nn);
    if (shut && Y.over !== v.id) { Y.over = v.id; setTimeout(() => load(true), 1500); }
    const none = stays(), what = i => i < 0 ? none.th ? 'keeping ' + the(none.th) : 'none of these' : the(v.o[i].th);
    const btn = (i, cls, body) => `<button type="button" class="${cls}${pick === i ? ' on' : ''}" data-sym="pick" data-i="${i}" aria-pressed="${pick === i}"${can ? '' : ' disabled'}>${body}</button>`;
    const card = (o, i) => btn(i, 'sym-opt', `<span class="sym-pics">${seal(o, 124, 'b' + i, '')}${flag(o, 126, '')}</span><span class="sym-n"><span class="sym-t">${esc(name(o.th))}</span><i class="sym-r"></i></span><span class="sym-m">${dots(o.co)}<span>${esc(colWords(o.co))}</span></span><span class="sym-m">${who(o.u, o.nm, 'Suggested by ')}</span><span class="sym-b"><span class="sym-bar"><i style="width:${Math.round(v.n[i] / top * 100)}%"></i></span><span class="num">${votes(v.n[i])}</span></span>`);
    const cta = Y.busy === 'vote' ? 'Sending…' : pick === null ? 'Choose one first' : pick === cast ? 'Your vote is in' : cast === null ? pick < 0 ? `Vote for ${what(-1)}` : `Vote for ${what(pick)}` : `Change to ${what(pick)}`;
    const said = shut ? 'The vote has closed. The votes are being counted.' : !st.seat ? 'Only members with a seat in the Assembly vote.' : cast === null ? `${v.k} of ${st.m} have voted. Your vote is not in yet.` : `You voted for ${what(cast)}. You can change it until the vote closes.`;
    return `<section class="sym-bal paper" id="sym-ballot" aria-labelledby="sym-h"><div class="sym-top"><p class="form-code">At the vote · Regional symbols</p><p class="sym-left">${shut ? 'Closed' : 'Closes in ' + live(v.t1)}</p></div>
      <h2 class="asm-res-t" id="sym-h">Which symbol shall stand for ${esc(region())}?</h2>
      <p class="sym-by">${who(v.u, v.nm, '')}<span>put these ${['', '', 'two', 'three', 'four'][v.o.length]} to the vote.</span></p>${v.q ? `<blockquote class="sym-q" data-no-tr>“${esc(v.q)}”</blockquote>` : ''}
      <p class="sym-c" id="sym-c">Choose one</p>
      <div class="sym-opts" role="group" aria-labelledby="sym-c">${v.o.map(card).join('')}${btn(-1, 'sym-opt sym-none', `${none.pic}<span class="sym-nt"><b>${esc(none.t)}</b><span>${none.h}</span></span><span class="num">${votes(v.nn)}</span><i class="sym-r"></i>`)}</div>
      ${st.seat && !obs() ? `<div class="sym-go"><button type="button" class="btn${pick === null || pick === cast ? ' ghost' : ''}" data-sym="vote"${!can || pick === null || pick === cast || Y.busy ? ' disabled' : ''}>${esc(cta)}</button><p role="status">${esc(said)}</p></div>` : `<p class="sym-go" role="status">${esc(said)}</p>`}${note('vote')}
      <p class="sym-rules">The one with the most votes wins, and on a tie the Delegate decides. The winner stays for at least 60 days. After that the region can vote again, with the old symbols on the ballot too.</p></section>`;
  }

  /* ── the suggestions, on the Proposals tab: everyone's own, and the Delegate's list for the ballot ── */
  const mine = st => st.sg.filter(x => x.u === me()), pkKey = x => x.u + ':' + x.th;
  const same = (a, b) => a.th === b.th && key(a.co) === key(b.co);
  function lastLine(st) {
    const l = st.last; if (!l || !l.k || Date.now() - l.t > 30 * DAY) return '';
    return `<p class="hint">The last vote closed on ${esc(fmtDate(l.t))}: ${l.w < 0 ? l.had && own(THINGS, l.had.th) ? the(l.had.th) + ' stayed' : 'none of the suggestions was chosen' : the(l.o[l.w].th) + ' won'} with ${l.w < 0 ? l.nn : l.n[l.w]} of ${votes(l.k)}.</p>`;
  }
  function round() {
    const st = fresh(); load();
    const head = `<section class="section sym-round" id="sym-round"><h2 class="h2">Symbols for the region</h2>`;
    if (!st) return `${head}<p class="hint" role="status">${Y.err ? esc(Y.err) : 'Loading the suggestions…'}</p></section>`;
    const now = Date.now(), sy = ok(st.sy) ? st.sy : null, M = mine(st), act = st.seat && !obs();
    if (st.v) return `${head}<p>The region is choosing between ${esc(and(st.v.o.map(o => the(o.th))))}. New suggestions wait until the vote has closed.</p><p><button type="button" class="btn ghost" data-act="asm-tab" data-v="vote">See the ballot</button></p></section>`;
    if (sy && now < st.ag) return `${head}<div class="sym-have">${seal(sy, 92, 'r', label('The seal', sy))}<p>${esc(cap(the(sy.th)))} stands for ${esc(region())} until at least ${esc(fmtDate(st.ag))}. After that the region can send in suggestions and vote again.</p></div>${lastLine(st)}</section>`;
    const intro = `<p>A region can have symbols of its own: a thing and two or three colours, which make its seal and its flag. Any member can send in a suggestion. The Delegate puts two to four of them to the vote, and the region chooses one.</p>`;
    const row = x => { const on = Y.pk && Y.pk.includes(pkKey(x)), i = Y.pk ? Y.pk.indexOf(pkKey(x)) : -1;
      return `<li class="sym-sg${on ? ' on' : ''}">${disc(x, 64, '')}<div class="sym-sgt"><b>${esc(name(x.th))}</b><span class="sym-m">${dots(x.co, 11)}<span>${esc(colWords(x.co))}</span></span><span class="sym-m">${who(x.u, x.nm, 'By ')}</span></div>
        <div class="sym-sgb">${st.run && !obs() && now >= st.ag ? `<button type="button" class="btn ghost small-btn" data-sym="list" data-k="${esc(pkKey(x))}" aria-pressed="${on}" aria-label="${on ? 'Take' : 'Put'} ${esc(the(x.th))} ${on ? 'off' : 'on'} the ballot"${!on && Y.pk && Y.pk.length >= RULE.picks ? ' disabled' : ''}>${on ? `On the ballot, no. ${i + 1}` : 'Put on the ballot'}</button>` : ''}${x.u === me() && act ? `<button type="button" class="btn ghost small-btn" data-sym="drop" data-th="${esc(x.th)}"${Y.busy ? ' disabled' : ''}>Take back</button>` : ''}</div></li>`; };
    const list = st.sg.length ? `<ul class="sym-sgs">${st.sg.map(row).join('')}</ul>` : '<p class="muted">No suggestions yet.</p>';
    const more = act && (!M.length || st.run && M.length < RULE.own), send1 = act && !Y.form ? `<button type="button" class="btn${M.length && !st.run ? ' ghost' : ''}" data-sym="make">${more ? M.length ? 'Add another suggestion' : 'Suggest a symbol' : 'Change your suggestion'}</button>` : '';
    const wait = now < st.ag ? `<p class="hint">The next vote can open on ${esc(fmtDate(st.ag))}. Suggestions can come in already.</p>` : '';
    return `${head}${intro}${lastLine(st)}${wait}${list}${note('prop')}${act && !(M.length >= RULE.own) ? Y.form ? maker(st) : `<div class="row">${send1}</div>` : !st.seat && !obs() ? '<p class="hint">Only members with a seat in the Assembly send in suggestions.</p>' : ''}${st.run && !obs() ? desk(st, now) : ''}</section>`;
  }
  /* the Delegate's part: asking the region, and the ballot it has put together */
  function desk(st, now) {
    const P = (Y.pk || []).map(k => st.sg.find(x => pkKey(x) === k)).filter(Boolean), again = st.rd ? st.rd.t + RULE.call : 0, twice = new Set(P.map(x => x.th)).size !== P.length;
    const askB = now < again ? `<p class="hint">You asked the region on ${esc(fmtDate(st.rd.t))}. You can ask again on ${esc(fmtDate(again))}.</p>` : `<div class="row"><button type="button" class="btn ghost" data-sym="call"${Y.busy ? ' disabled' : ''}>${Y.busy === 'call' ? 'Sending…' : 'Ask the region for suggestions'}</button><span class="hint">Posts a message in the region chat.</span></div>`;
    const n = P.length, w = n < RULE.min ? `Put ${RULE.min} to ${RULE.picks} suggestions on the ballot first. On it now: ${n}.` : twice ? 'Two on the ballot show the same thing. Take one off.' : '';
    const go1 = now < st.ag ? '' : `<p class="sym-c">The ballot</p>${n ? `<ol class="sym-pk">${P.map(x => `<li>${disc(x, 34)}<span>${esc(name(x.th))}</span></li>`).join('')}</ol>` : ''}
      <label class="field"><span class="lbl">A sentence of your own <span class="asm-opt">optional, shown in the chat and on the ballot</span></span><input class="input" id="sym-q" data-sym="q" maxlength="${RULE.line}" value="${esc(Y.q)}" autocomplete="off" placeholder="Four good ideas and only one flag."></label>
      ${Y.ask && !w ? `<div class="sym-ask" role="group" aria-label="Open the vote"><p>The vote runs for three days, and a message goes out in the region chat. It cannot be called back.</p><div class="row"><button type="button" class="btn" data-sym="open"${Y.busy ? ' disabled' : ''}>${Y.busy === 'open' ? 'Opening…' : 'Yes, open the vote'}</button><button type="button" class="btn ghost" data-sym="ask-no">Not yet</button></div></div>` : `<div class="row"><button type="button" class="btn" data-sym="ask"${w || Y.busy ? ' disabled' : ''}>Open the vote</button>${w ? `<span class="hint">${esc(w)}</span>` : ''}</div>`}`;
    return `<div class="sym-desk"><p class="lbl-h">For the Delegate</p>${askB}${go1}</div>`;
  }

  /* ── making a suggestion: a thing, two or three colours, and what they look like together ── */
  const readable = f => Object.keys(COLS).filter(c => c !== f && contrast(f, c) >= READ);
  function openMaker(st) {
    const M = mine(st), x = M.length && !st.run ? M[0] : null, tk = new Set(Object.values(st.tk).map(s => s.th));
    const th = x ? x.th : Object.keys(THINGS).find(k => !tk.has(k) && !st.sg.some(s => s.th === k)) || 'owl';
    Y.form = { th, co: x ? x.co.slice() : ['blue', 'gold', 'white'] };
  }
  function maker(st) {
    const F = Y.form, tk = {}, w = why(F.th, F.co);
    for (const [r, s] of Object.entries(st.tk)) tk[s.th] = r;
    const colOf = Object.entries(st.tk).find(([, s]) => key(s.co) === key(F.co)), twin = st.sg.some(x => x.u !== me() && same(x, F)), again = mine(st).some(x => same(x, F));
    const bad = w ? 'Choose colours that show on each other.' : own(tk, F.th) ? `${cap(the(F.th))} already stands for ${region(tk[F.th])}.` : colOf ? `${cap(region(colOf[0]))} already has these colours. Change one of them.` : twin ? 'Another member has already sent in this one.' : again ? 'You have sent in this one already.' : '';
    const ks = Object.keys(THINGS), grp = ([g, a, b]) => `<p class="lbl" id="sym-g-${g}">${g}</p><div class="sym-ths" role="group" aria-labelledby="sym-g-${g}">${ks.slice(ks.indexOf(a), ks.indexOf(b) + 1).map(k => { const t = own(tk, k); return `<button type="button" class="sym-th" data-sym="th" data-k="${k}" aria-pressed="${F.th === k}" aria-label="${esc(name(k))}${t ? ', taken by ' + esc(region(tk[k])) : ''}" title="${esc(name(k))}${t ? ': taken by ' + esc(region(tk[k])) : ''}"${t ? ' disabled' : ''}>${svg(38, 38, '-4 -4 108 108', '', draw(k, 'var(--sheet)', 'var(--ink)', 'var(--ink-3)'), 'sym-ic')}</button>`; }).join('')}</div>`;
    const sw = (i, k, off) => `<button type="button" class="sym-sw" data-sym="co" data-i="${i}" data-k="${k}" aria-pressed="${F.co[i] === k}" aria-label="${COLS[k][0]}" title="${COLS[k][0]}" style="--c:${COLS[k][1]}"${off ? ' disabled' : ''}></button>`;
    const line = (i, t, f, extra) => `<div class="sym-cr"><p class="lbl" id="sym-cl${i}">${t} <span class="asm-opt">${F.co[i] ? COLS[F.co[i]][0] : 'none'}</span></p><div class="sym-sws" role="group" aria-labelledby="sym-cl${i}">${extra || ''}${Object.keys(COLS).map(k => sw(i, k, f(k))).join('')}</div></div>`;
    return `<div class="sym-mk"><div class="sym-mkp"><div class="sym-pics">${ok(F) ? seal(F, 132, 'm', label('The seal', F)) + flag(F, 132, label('The flag', F)) : ''}</div><p class="sym-t">${esc(name(F.th))}</p><p class="sym-m">${dots(F.co)}<span>${esc(colWords(F.co))}</span></p></div>
      <div class="sym-mkf">${line(0, 'The field', () => false)}${line(1, 'The thing', k => k === F.co[0] || contrast(F.co[0], k) < READ)}${line(2, 'The trim', k => k === F.co[0] || k === F.co[1] || contrast(F.co[0], k) < SHOW, `<button type="button" class="chip-btn" data-sym="co" data-i="2" data-k="" aria-pressed="${!F.co[2]}">No third colour</button>`)}</div>
      <div class="sym-mkt">${GROUPS.map(grp).join('')}</div>
      <div class="sym-go"><button type="button" class="btn" data-sym="send"${bad || Y.busy ? ' disabled' : ''}>${Y.busy === 'send' ? 'Sending…' : `Send in ${esc(the(F.th))}`}</button><button type="button" class="btn ghost" data-sym="make-no">Cancel</button>${bad ? `<p role="status">${esc(bad)}</p>` : ''}</div></div>`;
  }
  function setCol(i, k) {
    const co = Y.form.co.slice();
    if (i === 2) { if (k) co[2] = k; else co.length = 2; } else co[i] = k;
    /* a new field, or a new thing: what no longer shows on it changes along */
    if (co[1] === co[0] || contrast(co[0], co[1]) < READ) co[1] = ['white', 'black', 'gold', 'navy'].find(c => readable(co[0]).includes(c));
    if (co[2] && (co[2] === co[0] || co[2] === co[1] || contrast(co[0], co[2]) < SHOW)) co.length = 2;
    Y.form.co = co;
  }

  /* ── the Delegate's tab: where to begin ── */
  function chair() {
    const st = fresh(); load();
    if (!st || !st.run && !(st.D && obs())) return '';
    const n = st.sg.length, sy = ok(st.sy) ? st.sy : null, now = Date.now();
    const x = st.v ? `The vote is open until ${esc(fmtDate(st.v.t1))}. ${st.v.k} of ${st.m} have voted.` : now < st.ag ? `${sy ? `${esc(cap(the(sy.th)))} stands for the region. ` : ''}The next vote can open on ${esc(fmtDate(st.ag))}.` : `Put two to four of the members’ suggestions to the vote: the winner becomes the region’s seal and flag. ${n ? `${n} ${n === 1 ? 'suggestion is' : 'suggestions are'} in.` : 'No suggestions are in yet, so ask the region for them first.'}`;
    return `<section class="section sym-chair"><h2 class="h2">Symbols for the region</h2><p>${x}</p><p><button type="button" class="btn ghost" data-act="asm-tab" data-v="${st.v ? 'vote' : 'prop'}">${st.v ? 'See the ballot' : 'Open the suggestions'}</button></p></section>`;
  }

  /* ── the region's symbols where its banner hangs. A banner voted after them flies in the flag's place ── */
  const has = I => ok(I.sy), flies = I => has(I) && !(I.fl && I.fl.flag && I.fl.t > I.sy.t);
  /* over the chamber of the Assembly, and beside the name of the region's chat */
  function head(was) { const I = ident(); return flies(I) ? was.replace(/(<figcaption class="asm-ch-h">)[\s\S]*?(<span class="asm-ch-ht">)/, (q, a, b) => `${a}<span class="asm-ch-bn">${flag(I.sy, 300, label('The flag of ' + region(), I.sy))}</span>${b}`) : was; }
  function chatId(o) { const I = ident(); return flies(I) ? Object.assign({}, o, { fl: flag(I.sy, 300, '') }) : o; }
  function card(full, was) {
    const I = ident(), now = Date.now(), on = I.sv && now < I.sv.t1;
    const vote = on ? `<div class="sym-on"><p>The region is choosing ${has(I) ? 'its symbols again' : 'its symbols'}, until ${esc(fmtDate(I.sv.t1))}.</p><button type="button" class="btn ghost small-btn" data-sym="to-vote">${obs() ? 'See the ballot' : 'Go and vote'}</button></div>` : '';
    if (!has(I)) return was + vote;
    /* the flag borrowed before has come down */
    if (flies(I)) was = was.replace(/<div class="asm-id-fl">[\s\S]*?<\/div>/, '');
    const s = I.sy;
    return `<div class="sym-card">${seal(s, 112, full ? 'k' : 'g', label('The seal of ' + region(), s))}<div class="sym-ct"><p class="sym-t">${esc(cap(the(s.th)))}</p><p class="sym-m">${dots(s.co)}<span>${esc(colWords(s.co))}</span></p><p class="hint">Chosen by the region on ${esc(fmtDate(s.t))}${s.nm ? `, from a suggestion by <span data-no-tr>${esc(s.nm)}</span>` : ''}.</p></div>${flies(I) ? flag(s, 120, label('The flag of ' + region(), s)) : ''}</div>${was}${vote}`;
  }

  /* ── the region's chat: a call for suggestions, a vote opened, its result, and the last call, which only a member who has
     not voted sees and which no server sends ── */
  const HIDE = 'edictum.symlast';
  const hidden = id => { try { return localStorage.getItem(HIDE) === id; } catch (e) { return false; } };
  function mix(list) {
    const I = raw(), now = Date.now(); if (away() || obs() || !Array.isArray(list) || !I.sv || I.sv.t1 - now > RULE.last || now >= I.sv.t1 || hidden(I.sv.id)) return list;
    const st = fresh(); load(); const v = st && st.v; if (!v || v.id !== I.sv.id || !st.seat || v.mine !== null) return list;
    /* the last line, whenever the chat is opened: it is there to be seen */
    const end = list[list.length - 1], t = Math.max(v.t1 - RULE.last, end && end.t || 0), m = { id: 'sym-last-' + v.id, a: 'assembly', nm: 'Regional Assembly', x: '', t, sys: 'sym', tm: true, mix: 1, sy: { kd: 'last' } };
    return list.concat(m);
  }
  const strip = co => `<span class="sym-strip" aria-hidden="true">${co.map(c => `<i style="background:${COLS[c][1]}"></i>`).join('')}</span>`;
  function lineMenu(m, k, mod) {
    if (!mod) return '';
    const i = esc(m.id), on = RGC.menu === m.id;
    return `<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${on}" aria-haspopup="menu" aria-label="Options for this message"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${on ? `<div class="rgc-menu" role="menu">${k === 'open' && m.sy.q && !obs() ? `<button type="button" role="menuitem" class="rgc-danger" data-sym="hush">Take off the Delegate’s sentence</button>` : ''}<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">Remove the line</button></div>` : ''}</div>`;
  }
  function chat(m, was, mod) {
    const d = m.sy, k = d && d.kd, here = !away(), st = here ? fresh() : null, now = Date.now(), when = `${fmtDate(m.t)}, ${fmtTime(m.t)}`;
    const R = region(here ? '' : RGC.reg), sets = d && Array.isArray(d.o) ? d.o : [];
    if (!['call', 'open', 'res', 'last'].includes(k) || sets.some(o => !ok(o))) return was;
    /* a line newer than what this page knows of the region, from its identity or from its ballot: it asks again, once */
    if (here && k !== 'last' && k !== 'call' && now - m.t < DAY && !Y.seen.has(m.id)) {
      const on = v => !!v && v.id === d.id, idn = on(raw().sv), bal = on(st && st.v);
      if (k === 'open' ? now < d.t1 && !(idn && (bal || !st)) : idn || bal) { Y.seen.add(m.id); setTimeout(() => { identLoad(true); load(true); }, 0); }
    }
    const I0 = here ? raw() : {}, idle = here && !obs() && !I0.sv && !(I0.sy && now < I0.sy.un);
    const line = (cls, co, head, body) => `<li class="rgc-l rgc-sys sym-l ${cls}${RGC.goto === m.id ? ' flash' : ''}" data-id="${esc(m.id)}">${co ? strip(co) : ''}<div class="sym-lh"><p class="rgc-sh"><span>${head}</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>${lineMenu(m, k, mod && k !== 'last')}</div>${body}${k === 'last' ? '' : rgcRxs(m, me())}${RGC.ask && RGC.ask.id === m.id ? rgcAsk(m, 'Regional Assembly', false) : ''}</li>`;
    const vote = obs() || !here ? '' : '<button type="button" class="btn" data-sym="to-vote">Go and vote</button>';
    if (k === 'call') return line('', null, 'Regional symbols', `<p class="sym-lx"><b data-no-tr>${esc(d.nm)}</b> asks for symbols for ${esc(R)}: a thing and up to three colours, for the region’s seal and flag. Which would you choose?</p>${idle ? '<div class="sym-lb"><button type="button" class="btn ghost small" data-sym="to-round">Send in a suggestion</button></div>' : ''}`);
    if (k === 'last') {
      const v = st && st.v; if (!v) return '';
      const top = Math.max(...v.n, v.nn), T = v.n.map((n, i) => n === top ? i : -1).filter(i => i >= 0), two = T.slice(0, 2);
      const x = !top ? 'Nobody has voted yet.' : v.nn === top ? '' : T.length > 1 ? `${cap(and(T.map(i => the(v.o[i].th))))} are level.` : `${cap(the(v.o[T[0]].th))} is ahead.`;
      return line('sym-last', null, 'Last call', `<div class="sym-lw"><span class="sym-two" aria-hidden="true">${(two.length ? two : [0, 1]).map(i => disc(v.o[i], 50)).join('')}</span><p class="sym-lx"><b>The vote on the region’s symbols closes in ${live(v.t1)}</b><br>${x ? esc(x) + ' ' : ''}Your vote is not in yet. <span class="hint">Only you see this line.</span></p></div><div class="sym-lb">${vote}<button type="button" class="btn ghost" data-sym="hide" data-id="${esc(v.id)}">Hide</button></div>`);
    }
    if (k === 'open') {
      const v = st && st.v && st.v.id === d.id ? st.v : null, open = now < d.t1; if (open && here) load();
      const q = v ? v.q : d.q, f = who(d.u, d.nm, '');
      return line('sym-open', sets[0].co, 'Your region votes', `<h3 class="sym-lt">Which symbol shall stand for ${esc(R)}?</h3><ul class="sym-four n${sets.length}">${sets.map(o => `<li>${disc(o, 68)}<span>${esc(name(o.th))}</span></li>`).join('')}</ul>${q ? `<p class="sym-lq">${f}<i data-no-tr>“${esc(q)}”</i></p>` : ''}
        <div class="sym-lb">${open ? `${v && v.mine !== null ? '<button type="button" class="btn ghost" data-sym="to-vote">See the ballot</button>' : vote}<p>Closes in ${live(d.t1)}${v ? `<br>${v.k} of ${st.m} have voted${v.mine !== null ? ', you among them' : ''}` : ''}</p>` : '<p>This vote has closed.</p>'}</div>`);
    }
    const w = d.w >= 0 && ok(sets[d.w]) ? sets[d.w] : null, had = ok(d.had) ? d.had : null, s = w || had, n = Array.isArray(d.n) ? d.n : [], top = Math.max(1, ...n, d.nn || 0);
    const bar = (pic, nm, c, win) => `<li${win ? ' class="on"' : ''}>${pic}<span>${esc(nm)}</span><span class="sym-bar"><i style="width:${Math.round(c / top * 100)}%"></i></span><span class="num">${c}</span></li>`;
    const none = had ? `${cap(the(had.th))} stays` : 'None of these', head = !d.k ? 'Nobody voted' : w ? `${cap(the(w.th))} wins` : had ? `${cap(the(had.th))} stays` : 'None of these won';
    const tx = w ? `${colWords(w.co)} fly over ${R} from today, with ${the(w.th)} in the middle.` : !d.k ? 'So nothing changes. The Delegate can open a new vote in a week.' : had ? `The region keeps its symbols for at least 60 days more.` : 'The region goes on as it was. The Delegate can open a new vote in a week.';
    return line('sym-res', s && s.co, 'The region has chosen', `${s && d.k ? seal(s, 126, 'c' + String(m.id).replace(/\W/g, ''), label('The seal of ' + R, s), regName(here ? reg().id : RGC.reg)) : ''}<h3 class="sym-lt">${esc(head)}</h3><p class="sym-lx">${esc(tx)}</p>${d.k ? `<ul class="sym-bars">${sets.map((o, i) => bar(disc(o, 26), name(o.th), n[i] || 0, i === d.w)).join('')}${d.nn || d.w < 0 ? bar('<span></span>', none, d.nn || 0, d.w < 0) : ''}</ul>
      <p class="sym-lf">${Number(d.k) || 0} of ${Number(d.m) || 0} voted.${d.tie ? ' It was a tie, and the Delegate decided.' : ''}${d.nn || d.w < 0 ? '' : had ? ` Nobody chose to keep ${esc(the(had.th))}.` : ' Nobody chose “None of these”.'}</p>` : ''}${w && here ? '<div class="sym-lb"><button type="button" class="btn ghost" data-sym="to-region">See it on the Region page</button></div>' : ''}`);
  }

  /* ── the buttons ── */
  function toBallot(t, sel) {
    if (RGC.open) try { closeChat(); } catch (e) { /* it stays open */ }
    ASMX.tab = t; load(true); if (S.view === 'assembly') redraw(); else go('assembly');
    let n = 0; const seek = () => { const el = document.querySelector(sel); if (el && el.offsetParent) el.scrollIntoView({ block: 'start', behavior: 'instant' }); else if (++n < 20) setTimeout(seek, 150); }; setTimeout(seek, 50);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-sym]'); if (!el || el.disabled || el.tagName !== 'BUTTON') return;
    const a = el.dataset.sym, st = Y.st, D = el.dataset;
    if (a === 'to-vote') return toBallot('vote', '#sym-ballot');
    if (a === 'to-round') return toBallot('prop', '#sym-round');
    if (a === 'to-region') { if (RGC.open) try { closeChat(); } catch (x) { /* it stays open */ } go('region'); return; }
    if (a === 'hide') { try { localStorage.setItem(HIDE, D.id); } catch (x) { /* for this page only */ } paint(); return; }
    if (a === 'hush') { RGC.menu = null; call({ op: 'symHush', reg: RGC.reg || reg().id }).then(s => { if (s.reg === reg().id) took(s); toast('The Delegate’s sentence is off the ballot and out of the chat.'); draws(); }, x => toast(busyText(x))); return; }
    if (!st) return;
    if (a === 'pick') { Y.pick = +D.i; Y.msg = ''; redraw(); }
    else if (a === 'vote') { const v = Y.pick; if (v !== null && st.v) send({ op: 'symVote', id: st.v.id, v }, 'vote').then(ok1 => { if (ok1) Y.pick = null; }); }
    else if (a === 'make') { openMaker(st); Y.msg = ''; redraw(); }
    else if (a === 'make-no') { Y.form = null; redraw(); }
    else if (a === 'th') { Y.form.th = D.k; redraw(); }
    else if (a === 'co') { setCol(+D.i, D.k); redraw(); }
    else if (a === 'send') { const F = Y.form; send({ op: 'symSuggest', th: F.th, co: F.co }, 'send', `${cap(the(F.th))} is in.${st.run ? '' : ' The Delegate sees it now.'}`).then(ok1 => { if (ok1) { Y.form = null; redraw(); } }); }
    else if (a === 'drop') send({ op: 'symDrop', th: D.th }, 'drop', `${cap(the(D.th))} is off the list.`);
    else if (a === 'list') { const L = Y.pk || []; Y.pk = L.includes(D.k) ? L.filter(k => k !== D.k) : L.concat(D.k).slice(0, RULE.picks); Y.ask = false; redraw(); }
    else if (a === 'call') send({ op: 'symCall' }, 'call', 'The region has been asked. Suggestions show here as they come in.');
    else if (a === 'ask') { Y.ask = true; redraw(); }
    else if (a === 'ask-no') { Y.ask = false; redraw(); }
    else if (a === 'open') { const pk = (Y.pk || []).map(k => st.sg.find(x => pkKey(x) === k)).filter(Boolean).map(x => ({ u: x.u, th: x.th })); send({ op: 'symOpen', pk, q: Y.q }, 'open').then(ok1 => { Y.ask = false; if (ok1) { Y.pk = null; Y.q = ''; toBallot('vote', '#sym-ballot'); } else redraw(); }); }
  });
  document.addEventListener('input', e => { if (e.target && e.target.dataset && e.target.dataset.sym === 'q') Y.q = e.target.value.slice(0, RULE.line); });
  /* the chat's lines drawn plain while this file was on its way */
  setTimeout(() => { if (RGC.open) paint(); }, 0);

  return { ballot, round, chair, card, head, chatId, mix, chat, _: { THINGS, COLS, RULE, READ, SHOW, why, seal, flag, disc, the, colWords, Y } };
};
