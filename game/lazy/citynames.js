// City names in the flavour of the region and the type of state (19 December 2026): a lazy page (docs/game-source.md ›
// Lazy pages), fetched the first time a player is offered a name for a new city, so its name lists cost nothing at
// start-up. The game keeps cityNameIdea (game/parts/js/2026-12-19-city-names.js) and hands idea() everything it needs.
//
// A name is drawn from:
//   - the naming family: the nation's own language when it names one, otherwise its region's (fkFam, the same family its
//     citizens' names come from). A family has one or more variants (Irish, Scots and Cornish for the Celtic regions,
//     Russian and Finnish for the Northern Pale…), each with its roots, endings, coast and hill forms and patterns;
//   - the type of state (fdFam: imp, sul, the, peo, col, bor, crn, rep; a crown as king, queen, prince or duke from the
//     pretitle and the leader): about one name in three wears it, in the family's own words where it has them
//     (Kongsvik, Saint-Ros, San Ferrino, Miyazaki) or the game's (Royal %, % Landing, Little %);
//   - the site: a coastal hex leans to ports and bays, a hill or mountain hex to heights;
//   - a region whose family is mixed (the Meridian Reach, the Forbidden Reach, Terra) gives each nation a family of its
//     own, English half the time, so a nation's cities still sound like one country.
// The same seed, hex, count of cities and draw number (k, Suggest's) always give the same name. A name already in the
// region (taken, lowercase), one longer than 24 letters, or one the game's word filter (G.bad) catches is drawn again.
//
// Patterns: % is a whole name of the family (root and ending, or for a family without endings one of its land
// patterns), $ is a bare root, & is one of the family's endings. Glued after a letter, % and $ start in lowercase
// (Novo% gives Novobelovo). An item of a coast or hill list without any of the three is an ending.
(window.EdictumLazy||(window.EdictumLazy={})).citynames=function(G){
'use strict';
const {bad} = G;

const L=s=>s?s.split('|'):[];
/* families: v = variants. r roots, e endings, c coast, h hills, p land patterns, g the type of state in the family's own
   words, kv = keep two vowels where root and ending meet (Japanese, Polynesian, Finnish, Tupi), pw = a pattern's % is
   the bare root, for names that already end in a word of their own (Copper Springs: Fort Copper, not Fort Copper Springs) */
const F={
  en:{v:[{r:'Ash|Bram|Cald|Dun|Elm|Fen|Gale|Holt|Kel|Lark|Mor|Oak|Pell|Rook|Sel|Thorn|Wil|Yar|Brack|Cress|Hask|Lind|Marl|Ost|Tarn|Wend|Alder|Bex|Hare|Wych|Stour|Brad|Ather|Hob|Bly|Ketter|Mallow|Sax|Ellen|Wy',
    e:'ford|bury|field|wick|stead|gate|bridge|ton|dale|combe|well|ham|ley|worth|thorpe|hurst|stow|borough|cester|by|cote|sey',
    c:'haven|mouth|port|hithe|cliffe|Port $|% Bay|% Sands|% Quay|% Head',h:'fell|tor|crag|edge|head|High %|% Heights',
    p:'Great %|East %|West %|North %|South %|% Cross|Old %'}],
    g:{the:'St %|$minster|Abbots&'}},
  nor:{v:[{r:'Skerr|Lund|Hald|Brekk|Ask|Bjorn|Grim|Hval|Kval|Sol|Stav|Tor|Ulv|Vin|Rog|Sand|Elv|Frost|Hamar|Mos|Kvist|Lerk|Rav|Sild|Orm|Varg|Hjal|Stor|Rein|Gran|Lyng|Bjerk|Ein|Sval|Torv',
    e:'by|heim|dal|stad|berg|rud|mark|land|voll|aker|set|lia|vang|mo|bo',c:'vik|sund|havn|nes|strand|fjord|holm|vag|oy|sjo',h:'fjell|tind|berg|li|haug',
    p:'Nord&|Sor&|Vest&|Ost&|Gamle&'}],
    g:{kg:'Kongs&',qn:'Dronnings&',the:'Kirke&|Prest&',col:'Ny&|Nye %',bor:'Lille&|Litle&',peo:'Rod&',rep:'Fri&',imp:'Keiser&'}},
  sla:{v:[{r:'Bel|Vol|Kras|Mir|Nov|Ozer|Sosn|Lip|Bor|Gor|Yar|Zar|Vyaz|Kamen|Zelen|Ples|Dub|Lug|Ber|Sever|Tikh|Svet|Rod|Bobr|Gus|Kur|Lys|Med|Ryb|Sokol',
    e:'ovo|evo|ino|ovsk|insk|ograd|ets|ovka|ichi|ovets|yansk',c:'omorsk|ozersk|Ust-%',h:'ogorsk|Gorny %',p:'Novo%|Staro%|Verkhne%|Nizhne%',
    g:{the:'Svyato%',kg:'Tsar%|Tsarskoye %',imp:'Tsar%|Imperatorsk',peo:'Krasno%|Oktyabrsk|Pervomaysk|Krasny %',rep:'Svobodny|Svobodnoye %',col:'Novo%',bor:'Malo%'}},
    {r:'Kuusi|Koivu|Lumi|Sammal|Tammi|Kivi|Paju|Haapa|Marja|Ilma|Revon|Jarvi|Kaarna|Halla|Usva|Tuuli|Routa|Aalto|Kallio|Metsa|Pihla|Leppa',
    e:'la|lahti|koski|joki|salmi|niemi|vaara|linna|vesi|maki|kyla|harju|lampi',c:'lahti|salmi|niemi|saari|ranta',h:'vaara|maki|tunturi|harju',kv:1,
    g:{the:'Kirkko%',bor:'Pikku%',col:'Uusi%',kg:'Kuninkaan%'}}]},
  cel:{v:[{r:'Bally|Dun|Carrick|Ennis|Glen|Inish|Drum|Lis|Tully|Kin|Clon|Rath|Knock|Derry',
    e:'more|mena|garvan|corran|dara|lea|moyle|kerry|bawn|ross|doon|keel|beg|ard|shannon|na|gar',c:'ross|keel|lough',h:'ard|cairn|knock',g:{the:'Kil&|Temple&',kg:'Rath&',bor:'%beg'}},
    {r:'Inver|Aber|Strath|Kin|Auch|Dal|Bal|Craig|Pit|Ard|Kirk|Loch',e:'ness|more|lochy|dee|gowan|cairn|brae|ochy|lie|mond|tay|gair|keith|ward',
    c:'ness|ross|deen|haven',h:'cairn|brae|tay',g:{the:'Kirk&|Kil&'}},
    {r:'Tre|Pen|Pol|Lan|Porth|Ros|Car|Bod|Nant|Caer|Mor|Bryn',e:'wyn|gennis|ruan|dowr|vean|wartha|zance|hale|venna|gwith|kerris|nance|dinas|mawr|ryn|tallon',
    c:'dowr|zance|mor|Porth&',h:'dinas|bryn|mawr',g:{the:'Llan&|Eglos&',bor:'% Fach',kg:'Caer&'}}]},
  ger:{v:[{r:'Alt|Ober|Unter|Rot|Schwarz|Weiss|Linden|Eich|Tann|Wald|Stein|Hohen|Rosen|Mar|Hirsch|Fels|Ross|Wolf|Adler|Hain|Brunn|Falken|Greifen|Lauter|Sonnen|Kalt|Birk|Hasel|Wart|Kron',
    e:'burg|berg|heim|dorf|hausen|stadt|bach|feld|tal|au|ingen|brunn|hof|wald|wil|ikon|egg|furt|bruck',c:'hafen|munde|sund|werder|% am See',h:'berg|stein|horn|egg|fels',
    p:'Bad %|Markt %'}],
    g:{the:'Sankt %|$kirchen|Kloster %',kg:'Koenigs&',qn:'Koenigin&',prn:'Fuersten&',duk:'Herzogen&',imp:'Kaisers&',peo:'Roten&|Eisenhuettenstadt',rep:'Frei&',col:'Neu%',bor:'Klein%'}},
  ara:{v:[{r:'Rawda|Zahra|Rimal|Tamr|Nakhl|Marj|Bayda|Hamra|Safa|Ghadir|Manar|Sharq|Wahat|Nur|Qamar|Najma|Samra|Fayha|Dhahab|Yasmin|Rumman|Zaytun|Ward|Sahil|Hilal|Fajr|Sawsan|Nada',
    p:'Al-$|Ain $|Bir $|Tell $|Wadi $|$iya|Umm $',c:'Ras $|Marsa $|Jazirat $',h:'Jebel $|Qalat $',
    g:{sul:'Qasr $|Madinat $|Bab $|Dar al-$',the:'Mazar $|Dar al-$',imp:'Qasr $|Madinat al-$',col:'Al-$ al-Jadida',kg:'Qasr $'}},
    {r:'Shir|Gol|Nur|Kar|Dar|Zar|Mehr|Tak|Bahar|Nik|Sabz|Ab|Mah|Navab|Firuz|Khor|Tir|Dasht|Anar|Behesht',
    e:'abad|shahr|kand|dasht|gerd|vand|rud|bagh|sar|zar',c:'Bandar-e $|sar|rud',h:'kuh|Kuh-e $|kand',g:{sul:'Shah&|$abad',kg:'Shah&',imp:'Shah&|$shahr'}}]},
  wst:{v:[{r:'Copper|Silver|Dusty|Cedar|Elk|Antelope|Pine|Sage|Buffalo|Coyote|Eagle|Bear|Rattle|Juniper|Cotton|Willow|Granite|Iron|Redstone|Bitter|Prairie|Badger|Horse|Gold|Mustang|Tumble|Crow|Rawhide|Saddle|Wagon|Bison|Mesquite|Yucca|Flint',
    e:' Springs| Creek| Gulch| Junction| Flats| Falls| Bend| Wells| Crossing| Gap|ville|ton| Hollow| Fork| Station',c:' Landing| Harbor| Point| Bay| Cove',h:' Ridge| Peak| Pass| Bluff| Mesa',
    p:'Fort $',pw:1}],
    g:{the:'Bethel|Shiloh|Canaan|Goshen|Hebron|Eden|Mission %',col:'Fort %|Camp %|% Landing|% Station',rep:'Liberty|Independence|Union %|% City',bor:'Little %|% Corners'}},
  stp:{v:[{r:'Ak|Kara|Kok|Sary|Kyzyl|Taldy|Ust|Shu|Talas|Altyn|Zhel|Esil|Bayan|Temir|Saryk|Tuz|Ayak|Zhasyl|Aral|Zhetysu',
    e:'tau|kol|bulak|su|sai|kent|tobe|ozek|kum|aryk|tal|kuduk|bel|tas|bek',c:'kol|su|ozek|zhar',h:'tau|tobe|tas|bel',
    g:{kg:'Khan&',imp:'Khan&|% Orda',sul:'$kent|Sarai %',col:'Zhana&',peo:'Kyzyl&',the:'Aulie&'}},
    {r:'Ulaan|Bayan|Tsagaan|Khar|Erdene|Altan|Mandal|Tuul|Orkhon|Sain|Ikh|Dalan|Khongor|Bulgan|Darkhan|Tsetseg|Mongon|Khust|Selenge|Tamir',
    e:'baatar|nuur|gol|khongor|govi|tolgoi|shand|khot|bulag|ovoo|uul|tsogt|khaan|zuil',c:'nuur|gol|bulag',h:'uul|tolgoi|ovoo',
    g:{peo:'Ulaan&',kg:'Khaan&',imp:'Khaan&',the:'% Khiid'}}]},
  ita:{v:[{r:'Ros|Cast|Ferr|Marz|Bell|Mont|Torr|Vill|Ced|Fior|Lucc|Pesc|Garg|Sal|Vigan|Bors|Coll|Font|Rocc|Spin|Oliv|Carr|Mel|Tern|Vald|Sorr|Cort|Arcev|Pian|Brac|Lun|Serr|Ombr|Grig|Cer',
    e:'ano|ello|ina|etta|ona|ese|ate|iglia|ola|ico|ara|ino|orio|iano|ezzo|ena|eto|occhio|aglia',c:'Porto %|Marina di %|% al Mare|Lido di %',h:'Monte %|Rocca %|Castel %|% in Colle',
    p:'Villa %|Torre %|Pieve di %'}],
    g:{the:'San %|Santa %|Badia %',kg:'% Reale|Reggio %',imp:'Augusta %|Colonia %|Forum %|Castra %',peo:'Torre Rossa|Stella Rossa',rep:'Libera %',col:'Nuova %|Forte %',bor:'Borgo %|Casale %'}},
  por:{v:[{r:'Ita|Ara|Pira|Jaca|Uba|Mara|Cara|Guara|Ibi|Para|Tiju|Japi|Anhan|Cuia|Apu|Iguat|Itaqu|Mogi|Taqua|Juru',
    e:'pema|juba|pora|tuba|quara|cana|tiba|buna|nema|guacu|mirim|tinga|puera|caba|ranga',c:'tuba|pema|Praia de %|Porto %',h:'Serra %|Alto %|Morro %',kv:1},
    {r:'Pinh|Barr|Ribeir|Serr|Pedr|Font|Oliv|Cerr|Lam|Carv|Figu|Vin|Mor|Cast|Lag|Bel|Arei|Campin|Palm|Rosar',
    e:'ais|eira|eiras|ao|inha|ada|edo|al|elo|ense|inhos|ega|alva',c:'Porto %|Praia %|% do Mar',h:'Alto %|Serra %|Monte %',p:'Vila %|Campo %|Ponte %'}],
    g:{the:'Sao %|Santa %|Santo %',kg:'Vila Real de %|% Real',imp:'$opolis|Imperatriz',rep:'Liberdade|Republica',col:'Nova %|Vila Nova de %|Porto Novo',bor:'Vila %|Arraial %'}},
  pol:{v:[{r:'Wai|Moa|Kai|Hono|Puna|Mau|Tama|Rangi|Ahu|Hau|Ika|Kahu|Papa|Vai|Fale|Ora|Mana|Roto|Pae|Koro|Hina|Taka|Ue|Lea|Tapa|Manu',
    e:'nui|lani|kea|hau|mano|roa|tea|loa|nalu|moana|ruru|pua|kura|mahi|nga|whenua|tai|lua|riki',c:'Motu %|tai|moana|nalu',h:'Mauna %|Puke&',kv:1}],
    g:{the:'Marae %|Tapu&',kg:'Ariki&',qn:'Ariki&',col:'% Hou',bor:'% Iti'}},
  fre:{v:[{r:'Bell|Beau|Mont|Ros|Font|Val|Clair|Chamb|Pierre|Mar|Bois|Riv|Grand|Cour|Mir|Jacm|Gonav|Jer|Lagr|Vauc|Chaum|Aub|Belv|Trou|Dam|Fleur',
    e:'ville|court|mont|bourg|ac|ais|ange|elle|iere|oy|eau|ignac|ens|ieux',c:'Port-%|Pointe-%|Cap-%|%-sur-Mer|Anse-%',h:'Morne-%|Mont-%|%-les-Hauts',
    p:'Grand-%|Val-%'}],
    g:{the:'Saint-%|Sainte-%',kg:'%-le-Roi',qn:'%-la-Reine',prn:'%-le-Prince',duk:'%-le-Duc',imp:'Fort-%|%-Imperial',col:'Nouvelle-%|Fort-%|Port-%',bor:'%-le-Bourg|Bourg-%'}},
  sea:{v:[{r:'Chan|Suphan|Phet|Lop|Non|Sing|Siri|Kham|Ubon|Udon|Wari|Chai|Sukho|Phrom|Nakha|Kanchana|Prachin|Pathum|Lamphun|Sakon|Roi|Yala|Sawan|Phichit',
    e:'buri|thani|rat|sawan|chai|wong|phon',c:'Hat %|Ko %|Laem %',h:'Doi %|Phu %',p:'Muang %',g:{kg:'Ratcha&',the:'Wat %',bor:'Ban %'}},
    {r:'Thanh|Long|Phu|Tan|Quang|Hai|Ha|Ninh|Vinh|Kien|Lam|Son|Bao|Hoa|Dong|Nam|Tay|Bac|My|Cam|Tien|Hung',
    e:' An| Binh| Long| Hoa| Lam| Son| Ninh| Phong| Thanh| Giang| Yen| Dien| Khe| Tri',c:'Vung %|Cua %',h:'Nui %|Deo %',g:{bor:'Lang %',the:'Chua %'}},
    {r:'Pahat|Pinang|Petani|Intan|Merah|Puteh|Kemuning|Jaya|Indah|Sari|Mas|Raya|Tinggi|Damai|Mulia|Permai|Gading|Melati|Cahaya|Bayu|Lestari|Kenanga|Delima|Embun',
    p:'Batu $|Sungai $|Padang $|Seri $|Taman $|Pekan $',c:'Tanjung $|Kuala $|Teluk $|Pulau $|Muara $',h:'Bukit $|Gunung $',
    g:{sul:'Kota $|Bandar $|Bandar Seri $',kg:'Istana $|Kota $',bor:'Kampung $',col:'Pekan $ Baru|$ Baru'}}]},
  jpn:{v:[{r:'Taka|Naga|Kita|Mina|Hiro|Kuro|Shira|Fuku|Matsu|Toyo|Ichi|Haya|Aki|Nishi|Ota|Hana|Tsuru|Kame|Ishi|Kiri|Yoshi|Ume|Sugi|Kaga|Asa|Tama|Uta|Mizu|Sakura|Hoshi',
    e:'shima|gawa|yama|saki|hara|zawa|oka|kura|sawa|mori|no|da|ta|ba|naka|tsuka|sato|hata|kawa',c:'hama|ura|saki|shima|tsu|minato',h:'yama|dake|mine|zaka|toge',kv:1}],
    g:{imp:'$kyo',the:'Miya&|$miya|$dera',kg:'Shiro&|$jo',bor:'$mura|$machi',col:'Shin&',peo:'Aka&'}},
  him:{v:[{r:'Nam|Tham|Lang|Kham|Shi|Gyan|Lho|Nyal|Dhar|Gor|Pokh|Jom|Mus|Tsum|Dol|Pang|Khum|Sang|Ding|Rong|Tsa|Ngar|Phal|Thu|Nyang|Ser|Dzam',
    e:'che|kot|pur|gang|tse|ling|khar|tang|dzong|po|sa|som|bu|ri|chu|thok|kha|nang',c:'tsho|chu',h:'gang|ri|tse|kang|la'}],
    g:{the:'% Gompa|Lha&',kg:'Gyal&',imp:'Gyal&'}},
  gre:{v:[{r:'Kalam|Thess|Kerk|Nafp|Lefk|Mel|Kast|Kor|Pyrg|Arg|Delph|Elaf|Ithak|Sam|Xir|Myl|Kym|Lyk|Thir|Orest|Pel|Mavr|Ast|Diak|Kalv|Mesol|Skop|Vath|Plat|Stav',
    e:'os|ia|ida|i|ion|olis|ades|eio|ari|aki|ada|ena|itsa|ousa',c:'Paralia %|Porto %|ada|ousa',h:'Ano %',p:'Kato %|Palaio %'}],
    g:{the:'Agios %|Agia %|Moni %',imp:'$oupoli',rep:'Eleftheroupoli',col:'Nea %',bor:'Mikro %',peo:'Kokkino %'}},
  dut:{v:[{r:'Zwol|Gron|Leeu|Rot|Dor|Hil|Bred|Del|Ooster|Wester|Zand|Hout|Mol|Lin|Eik|Berk|Wit|Zwart|Rij|Vos|Bloem|Haar|Leer|Mid|Aar|Schoon|Hoog|Lang|Ven|Beek|Esch',
    e:'dam|wijk|veen|horst|dijk|hoven|drecht|zijl|sloot|burg|berg|huizen|lo|holt|broek|woude|warden|rode|recht|meer|beek',c:'haven|zijl|dam|dijk|sluis|% aan Zee',h:'berg|heuvel',
    p:'Oud-%|Groot-%'}],
    g:{the:'Sint-%|$kerk|Monniken&',kg:'Konings&',qn:'Koninginne&',prn:'Prinsen&',duk:'Hertogen&',imp:'Keizers&',col:'Nieuw-%',bor:'Klein-%',rep:'Vrij&',peo:'Rood&'}}
};
/* the type of state in the game's own words, for every family: glued ones (with no space or dash) only where the family
   is English-speaking, so a Japanese kingdom is Royal Takashima, never Kingsyama */
const GOV={
  imp:'Augusta %|Castra %|Forum %|Imperial %|Fort %|$opolis',
  kg:'Kings&|Royal %|% Regis|Crown&|Kingsport',qn:'Queens&|Royal %|% Regina|Crown&',prn:'Princes&|Royal %|Crown&',duk:'Dukes&|Ducal %|Crown&',
  sul:'Qasr %|Madinat %|Bab %|$abad|Dar %',
  the:'Saint $|Holy %|$minster|Abbots&|Bishops&|Temple %|Priors&',
  peo:'Red %|$grad|October %|Unity %|% Commune|Progress|Victory %',
  rep:'New %|Liberty|Concord|Union %|% City|Independence|Freeport',
  col:'New %|Fort %|% Landing|% Station|Camp %|% Settlement|Mission %|% Crossing',
  bor:'Little %|% Green|% End|% Market|Lower %|Upper %|Much %|% Parva|% Magna|% Cross'
};
const ENGLISH={en:1,wst:1};
const FAMS=Object.keys(F);
const QUEEN=/^(Queen|Empress|Duchess|Grand Duchess|Princess|Sultana|Tsarina)$/i,PRINCE=/^(Prince|Princess)$/i,DUKE=/^(Duke|Duchess|Grand Duke|Grand Duchess)$/i;

function hash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(a){return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const V=/[aeiouy]/i;
/* the family a nation names its cities in: its own, or for a mixed region one of its own (English half the time) */
function famOf(o){
  if(F[o.fam])return o.fam;
  const h=hash(String(o.seed||'')+':ctn-fam');return h%2?'en':FAMS[(h>>>1)%FAMS.length];
}
/* king, queen, prince or duke for a crown; the rest as fdFam gives them */
function govOf(o){
  const g=String(o.gov||''),pt=String(o.pt||''),ld=String(o.lead||'').trim();
  if(g!=='crn')return GOV[g]?g:'';
  if(pt==='Queendom'||QUEEN.test(ld))return 'qn';
  if(pt==='Principality'||PRINCE.test(ld))return 'prn';
  if(/Duchy/.test(pt)||DUKE.test(ld))return 'duk';
  return 'kg';
}
/* two pieces glued: a doubled letter is written once (Holm + mere = Holmere), two vowels lose the first unless the family
   keeps them (Rawda + iya = Rawdiya; Taka + oka stays Takaoka) */
function join(a,b,kv){
  if(!a||!b||!/[A-Za-z]$/.test(a)||!/^[A-Za-z]/.test(b))return a+b;
  if(a.slice(-1).toLowerCase()===b[0].toLowerCase())return a+b.slice(1);
  if(!kv&&V.test(a.slice(-1))&&V.test(b[0]))return a.slice(0,-1)+b;
  return a+b;
}
const low=s=>s.charAt(0).toLowerCase()+s.slice(1);
/* one name of the variant v: root and ending, or for a variant without endings one of its land patterns */
function plain(r,v,root){
  const E=L(v.e);if(E.length)return join(root,pick(r,E),v.kv);
  const P=L(v.p).filter(p=>p.indexOf('%')<0);return P.length?fill(r,v,pick(r,P),root):root;
}
/* a pattern filled: % a whole name, $ the root, & an ending; null where the variant has no endings for an & */
function fill(r,v,pat,root){
  let out='';
  for(const t of pat.split(/([%$&])/)){
    if(!t)continue;
    const glued=/[A-Za-z]$/.test(out);
    if(t==='%'||t==='$'){const w=t==='%'&&!v.pw?plain(r,v,root):root;out=glued?join(out,low(w),v.kv):out+w;}
    else if(t==='&'){const E=L(v.e);if(!E.length)return null;out=join(out,pick(r,E),v.kv);}
    else out=glued&&/^[a-z]/.test(t)?join(out,t,v.kv):out+t;
  }
  return out;
}
/* an item of a coast or hill list: a pattern, or an ending for the root */
const item=(r,v,it,root)=>/[%$&]/.test(it)?fill(r,v,it,root):join(root,it,v.kv);
function draw(r,o,fam,gov){
  const Fm=F[fam],v=pick(r,Fm.v),root=pick(r,L(v.r));
  const own=gov?L((v.g&&v.g[gov])||(Fm.g&&Fm.g[gov])||(gov==='qn'||gov==='prn'||gov==='duk'?(v.g&&v.g.kg)||(Fm.g&&Fm.g.kg):'')):[];
  if(gov&&r()<(own.length||ENGLISH[fam]?0.32:0.15)){
    const gen=L(GOV[gov]).filter(p=>ENGLISH[fam]||(/[ -]/.test(p)&&!/[A-Za-z][%$&]|[%$&][A-Za-z]/.test(p)));
    const list=own.length&&(!gen.length||r()<(ENGLISH[fam]?0.5:0.8))?own:gen;
    if(list.length){const s=fill(r,v,pick(r,list),root);if(s)return s;}
  }
  if(o.coast&&v.c&&r()<0.45)return item(r,v,pick(r,L(v.c)),root);
  if(o.high&&v.h&&r()<0.4)return item(r,v,pick(r,L(v.h)),root);
  if(v.p&&(!v.e||r()<0.18)){const s=fill(r,v,pick(r,L(v.p)),root);if(s)return s;}
  return plain(r,v,root);
}
const tidy=s=>String(s||'').replace(/\s+/g,' ').replace(/\s+-|-\s+/g,'-').trim();
const okName=(s,taken)=>s.length>=3&&s.length<=24&&!(taken&&taken.has(s.toLowerCase()))&&!(bad&&bad.test(s.toLowerCase()));
/* a name for a new city: o = {seed, cell, k, nc, fam, gov, pt, lead, coast, high, taken} */
function idea(o){
  o=o||{};const fam=famOf(o),gov=govOf(o),taken=o.taken&&typeof o.taken.has==='function'?o.taken:new Set([].concat(o.taken||[]).map(s=>String(s).toLowerCase()));
  const r=rng(hash([o.seed||'',o.cell|0,o.k|0,o.nc|0].join(':')+':ctn'));
  let last='';
  for(let t=0;t<40;t++){const s=tidy(draw(r,o,fam,gov));if(!s)continue;if(okName(s,taken))return s;if(s.length<=24&&!(bad&&bad.test(s.toLowerCase())))last=s;}
  return last||'New Settlement';
}
return {idea,famOf,govOf,join,F,GOV};
};
