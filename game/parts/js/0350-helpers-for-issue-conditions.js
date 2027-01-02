/* ───────── helpers for issue conditions (req): the newer systems ───────── */
/* Each is safe for any nation (computer-run ones get false or ''), and cheap: issue draws call them often. */
function season(n){try{return typeof seaInfo==='function'?String(seaInfo(B1_AT).season||''):'';}catch(e){return '';}}
function inSpace(n,body){try{if(!n||n.npc)return false;if(body==='belt')return !!(n.belt&&n.belt.st!=null&&n.belt.st>=0);return !!(n.sp&&n.sp[body]);}catch(e){return false;}}
function delegate(n){try{if(!n||n.npc||!b1Mine(n)||typeof asmState!=='function')return false;const st=asmState(b1Now());return !!(st&&st.D&&st.D.id===myId());}catch(e){return false;}}
function asmMember(n){try{return !!(n&&!n.npc&&typeof asmMemberAt==='function'&&asmMemberAt(n,b1Now()));}catch(e){return false;}}
function leader(n,g){try{return typeof ldrOf==='function'&&ldrOf(n).includes(g);}catch(e){return false;}}
function popAtLeast(n,m){try{return popNow(n,B1_AT)>=m;}catch(e){return false;}}
function cityCount(n){return n&&Array.isArray(n.cities)?n.cities.length:0;}
function onRiver(n){try{if(!n||n.npc||!b1Mine(n)||typeof riverOf!=='function')return false;const T=territory(),i=T.byId[myId()];if(i===undefined)return false;for(let c=0;c<MAP.N;c++)if(T.owner[c]===i&&riverOf(c))return true;return false;}catch(e){return false;}}

/* ───────── Round 11, N: Flock, the nation's own social network ───────── */
/* Flock is the foreign platform the issues already mention (“Flock, the platform most citizens use”). This page is its
   timeline for the player's nation and region: citizens, ministers, the leader, the national animal's fan club, the
   Daily Dispatch, the Assembly and the computer nations' governments post about what really happened, worked out
   from the records and the clock, never from Math.random, so every viewer sees the same feed from the same records.
   Saved: n.flk, the leader's own peeps [{t, x}] (at most 10 in 24 hours, 200 characters, the last 40 kept).
   Kept on this device only: likes, repeeps, follows, the chosen scope (Nation, Region or All) and that the page was seen. */
const FK_WIN=48*3600e3,FK_OLD=7*DAY,FK_BUCKET=600000,FK_DAYMAX=10,FK_LEN=200,FK_KEEP=40,FK_PAGE=30,FK_HR=3600e3,FK_MIN=60000;
const FK_LS='statehood.flock.v1',FK_SEEN='statehood.flock.seen',FK_SCOPE='statehood.flock.scope';
const SOC_PAGE={id:'flock',name:'Flock',seen(){try{return !!localStorage.getItem(FK_SEEN);}catch(e){return false;}}};
EXT_PAGES.push('flock');
let fkClock=null;
function fkNow(){return fkClock!=null?fkClock:Date.now();}
/* hash with a final mix, so keys that differ only at the end still land far apart */
const fkH=(...a)=>{let h=hash(a.join('|'));h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;};
const fkU=(...a)=>fkH(...a)/4294967296;
const fkCap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const fkStrip=s=>String(s==null?'':s).replace(/[.!?…:;,]+$/,'');
const fkAscii=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'');
/* a hashtag from a title or a name: #SixQuietHours */
function fkTag(s,max){
  const w=fkAscii(s).replace(/[’'`]/g,'').split(/[^A-Za-z0-9]+/).filter(Boolean);let out='';
  for(const x of w){const y=/^[0-9]/.test(x)?x:x.charAt(0).toUpperCase()+x.slice(1);if(out&&(out+y).length>(max||22))break;out+=y;}
  if(!out||/^[0-9]/.test(out))out='N'+out;return '#'+out.slice(0,max||22);
}
function fkCamel(s,max){return fkAscii(s).replace(/[’'`]/g,'').split(/[^A-Za-z0-9]+/).filter(Boolean).map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join('').slice(0,max||30);}
/* a clock time like the game's own (24-hour, local), without the cost of toLocaleTimeString */
function fkTime(t){const d=new Date(t),p=v=>(v<10?'0':'')+v;return p(d.getHours())+':'+p(d.getMinutes());}
function fkK(v){v=Math.max(0,Math.round(v));if(v<1000)return String(v);if(v<1e4)return (v/1000).toFixed(1).replace(/\.0$/,'')+'K';if(v<1e6)return Math.round(v/1000)+'K';if(v<1e7)return (v/1e6).toFixed(1).replace(/\.0$/,'')+'M';return Math.round(v/1e6)+'M';}
/* fill {X} placeholders; a missing one leaves the template unusable (returns '') */
const FK_VOW=/^([aio]|e(?!u|w)|u(?!n[aeiou]|ni|s[aeiou]|r[aeiou]|k|t))/i;
function fkFill(t,v){let bad=false;const val=k=>{const x=v[k];if(x==null||x===''){bad=true;return '';}return String(x);};
  const s=String(t).replace(/\b([Aa]) \{(\w+)\}/g,(m,a,k)=>{const x=val(k);return (FK_VOW.test(x)?a+'n':a)+' '+x;}).replace(/\{(\w+)\}/g,(m,k)=>val(k));return bad?'':s;}

/* ── names in the flavour of the region (and of the nation's own language, when it says so) ── */
const FK_NAMES={
  en:{f:['Alfie','Bertie','Clem','Dot','Edie','Frank','Gwen','Harold','Ivy','Jack','Kath','Len','Mabel','Ned','Olive','Percy','Queenie','Ron','Sid','Tilly','Vera','Wilf','Maisie','Stan'],
    l:['Ashworth','Bramble','Cobb','Dawlish','Entwistle','Fothergill','Grimshaw','Hebden','Ingleby','Jowett','Kettlewell','Lumb','Moss','Netherwood','Oddie','Pickles','Ramsbottom','Sowerby','Thwaite','Upton','Varley','Whitworth','Yeadon','Hardcastle']},
  nor:{f:['Astrid','Bjorn','Dagny','Einar','Freya','Gunnar','Hilde','Ingrid','Jens','Kari','Leif','Magnus','Nils','Oddny','Ragnhild','Sigrid','Torvald','Ulf','Vigdis','Yngve','Solveig','Halvard','Brita','Eskil'],
    l:['Aasen','Berg','Dahl','Eide','Fjeld','Haugen','Holm','Lund','Moen','Nygaard','Rud','Strand','Sund','Vik','Bakke','Lie','Hagen','Myklebust','Lindgren','Eklund','Solberg','Brekke','Tveit','Haraldsen']},
  sla:{f:['Anja','Bogdan','Darya','Eino','Galina','Ilmari','Katya','Lauri','Mila','Nikita','Oksana','Pavel','Raisa','Sasha','Tuuli','Vasily','Yelena','Aino','Fyodor','Kalle','Liisa','Timur','Zoya','Oskari'],
    l:['Ahonen','Belov','Danilova','Heikkinen','Ivanov','Koskinen','Lebedev','Makarova','Nieminen','Orlov','Petrov','Rantanen','Sokolov','Tikhonova','Virtanen','Zaitsev','Lehto','Kuznetsov','Salonen','Volkova','Karjalainen','Morozov','Hamalainen','Gromov']},
  cel:{f:['Aisling','Bran','Ciara','Declan','Eilidh','Fionn','Grainne','Hamish','Iona','Jago','Kerra','Loveday','Morwenna','Niamh','Oisin','Padraig','Ruairi','Siobhan','Tamsin','Una','Ewan','Mairi','Conall','Bryony'],
    l:['Angove','Boscawen','Carne','Doyle','Enys','Fitzgerald','Gilroy','Hosking','Kerrigan','Lanyon','MacAskill','Nance','Donnelly','Penrose','Quinlan','Rowe','Sheehan','Treloar','Udy','Kelly','MacLeod','Trevithick','Rafferty','Polglase']},
  ger:{f:['Anneliese','Bruno','Dieter','Elke','Friedl','Gerda','Hansi','Ilse','Jurgen','Katrin','Lukas','Margit','Niklaus','Otto','Petra','Reto','Sabine','Thilo','Ursula','Vreni','Wolfgang','Heidi','Ueli','Brigitte'],
    l:['Amsler','Baumann','Dreher','Eichhorn','Fuchs','Gerber','Huber','Imhof','Jaggi','Keller','Lehmann','Moser','Neuhaus','Oberli','Pfister','Ruegg','Schmid','Tanner','Vogel','Wyss','Zimmermann','Brunner','Kessler','Muller']},
  ara:{f:['Amira','Bashir','Dalia','Faris','Ghada','Hamid','Imran','Jamila','Karim','Layla','Malik','Nadia','Omar','Parisa','Rania','Samir','Tariq','Yasmin','Zahra','Darius','Leila','Kamal','Soraya','Nabil'],
    l:['Al-Amin','Barakat','Darwish','Farouk','Haddad','Hakimi','Jaber','Kassem','Mansour','Nasser','Qasim','Rahimi','Saleh','Tahan','Yazdi','Zaidi','Khoury','Sabbagh','Amiri','Bakr','Hashemi','Nouri','Safavi','Tamimi']},
  wst:{f:['Abner','Belle','Cody','Dolly','Eli','Fern','Gus','Hattie','Jeb','Josie','Lyle','Mae','Nell','Otis','Pearl','Rufus','Silas','Tess','Virgil','Wade','Zeke','Clementine','Ada','Hank'],
    l:['Abbott','Bridger','Calloway','Dawes','Elkins','Flint','Granger','Haskell','Ives','Jessup','Kimball','Lusk','McCready','Nash','Odell','Purdy','Rawlins','Stoddard','Tatum','Vance','Whitlock','Yates','Colter','Boone']},
  stp:{f:['Aibek','Altan','Bolat','Dana','Erlan','Gulnara','Khulan','Nurlan','Oyuna','Saule','Temir','Tsetseg','Yerlan','Aruzhan','Bayar','Dinara','Ganbold','Kanat','Moldir','Sarnai','Timur','Zhanna','Arman','Enkhjin'],
    l:['Abenov','Batbayar','Dosanov','Ganzorig','Iskakov','Jumabek','Kenzhebek','Munkh','Nurpeis','Otgon','Sarsen','Tulegen','Bold','Erdene','Ospanov','Tursyn','Zhakupov','Baatar','Kassymov','Altai','Yesimov','Namsrai','Bekov','Sukhbat']},
  ita:{f:['Alessandra','Bruno','Carla','Dario','Elena','Fabio','Giulia','Luca','Marisa','Nico','Ornella','Paolo','Rosa','Sandro','Teresa','Umberto','Valeria','Vittorio','Chiara','Enzo','Franca','Matteo','Pia','Gianni'],
    l:['Albertini','Bellucci','Caruso','De Luca','Esposito','Ferrante','Galli','Lombardi','Marino','Neri','Orsini','Pellegrini','Rinaldi','Santoro','Testa','Valenti','Zanetti','Moretti','Ricci','Fontana','Greco','Conti','Barone','Mancini']},
  por:{f:['Ana','Bento','Caio','Daniela','Edson','Fernanda','Gilberto','Iara','Joao','Kaua','Lucia','Marcos','Nadia','Otavio','Paula','Raimundo','Sonia','Tiago','Ubirajara','Vitoria','Yara','Jandira','Rui','Moacir'],
    l:['Almeida','Barbosa','Cardoso','Duarte','Esteves','Ferraz','Guimaraes','Holanda','Lacerda','Macedo','Nogueira','Oliveira','Peixoto','Queiroz','Ribeiro','Siqueira','Teixeira','Vasconcelos','Xavier','Araujo','Coutinho','Moura','Pinheiro','Tavares']},
  pol:{f:['Aolani','Hemi','Ika','Kahu','Keala','Lani','Manaia','Moana','Nalu','Rangi','Sefa','Tama','Tiare','Vai','Losa','Mere','Ana','Kai','Leilani','Pua','Talia','Wiremu','Ioane','Hina'],
    l:['Afamasaga','Fale','Hapai','Kahale','Kealoha','Lauina','Mahina','Ngata','Paepae','Ruatapu','Seiuli','Tamatea','Tuilagi','Vaipulu','Akana','Faleolo','Kalani','Manu','Nohea','Tupou','Leota','Tafuna','Moeroa','Kauhane']},
  fre:{f:['Amandine','Baptiste','Celestine','Dieudonne','Eloise','Fabrice','Gaelle','Hippolyte','Ines','Jules','Lucienne','Marcel','Noemie','Olympe','Prosper','Rosalie','Severine','Thibault','Ulysse','Victorine','Yannick','Zelie','Clovis','Mireille'],
    l:['Augustin','Bellegarde','Charlery','Desrosiers','Eustache','Francillon','Gaspard','Hyppolite','Jean-Baptiste','Labadie','Moreau','Narcisse','Pierre-Louis','Rameau','Saint-Cyr','Thomasseau','Valcourt','Lafleur','Brassac','Delorme','Montrose','Fontaine','Lavaud','Beaubrun']},
  sea:{f:['Anh','Arun','Bao','Chalida','Dewi','Hanh','Intan','Kiet','Linh','Malai','Niran','Putri','Rizal','Siti','Thanh','Wira','Ayu','Kanya','Minh','Nok','Somchai','Tuan','Wulan','Yudha'],
    l:['Bunnag','Chaiyaporn','Dang','Hartono','Kittisak','Le','Nguyen','Pham','Rahayu','Santoso','Suwanno','Tran','Wibowo','Yuliani','Kusuma','Phan','Setiawan','Ratana','Vo','Prasetyo','Wongsa','Huynh','Sutanto','Boonmee']},
  jpn:{f:['Aiko','Daichi','Emi','Haru','Kaito','Kenji','Mei','Naoko','Ren','Sora','Takumi','Yuki','Hana','Jun','Kana','Mio','Riku','Saki','Taro','Yui','Asahi','Chiyo','Kota','Noriko'],
    l:['Aoki','Fujita','Hayashi','Ishikawa','Kimura','Matsuda','Mori','Nakano','Ogawa','Sakai','Takeda','Ueno','Yamada','Kondo','Arai','Endo','Hirano','Kudo','Maeda','Nishimura','Okada','Sato','Tamura','Wada']},
  him:{f:['Ang','Dawa','Dolma','Karma','Lhakpa','Mingma','Nima','Pasang','Pema','Sonam','Tashi','Tenzin','Yangchen','Dechen','Jamyang','Lobsang','Ngawang','Phurba','Rinzin','Chime','Dorje','Kunga','Norbu','Tsering'],
    l:['Sherpa','Lama','Gurung','Tamang','Thapa','Rai','Bhutia','Dolkar','Lhamo','Wangdi','Namgyal','Tsomo','Dorji','Choden','Palden','Yonten','Gyatso','Rinchen','Tobgay','Zangpo','Lhendup','Kelsang','Phuntsok','Samdup']},
  gre:{f:['Alexis','Despina','Eleni','Giorgos','Ioanna','Kostas','Lefteris','Maria','Nikos','Ourania','Panos','Rena','Spyros','Thalia','Vasso','Xenia','Yiannis','Zoe','Stavros','Katerina','Dimitra','Angelos','Fotini','Manolis'],
    l:['Andreou','Christodoulou','Dimou','Economou','Georgiou','Hatzis','Ioannou','Kallis','Lambrou','Mavros','Nikolaidis','Papadakis','Raptis','Stathis','Theodorou','Vlachos','Zervas','Karras','Galanis','Kouris','Petrakis','Pappas','Sotiriou','Tsakalos']},
  dut:{f:['Anouk','Bram','Daan','Eline','Femke','Gerrit','Hendrik','Ilse','Joost','Kees','Lotte','Maarten','Noor','Pieter','Roos','Sanne','Thijs','Wim','Joke','Fenna','Jelle','Marieke','Sjoerd','Tjitske'],
    l:['de Boer','Bakker','Dekker','van Dijk','Hoekstra','de Jong','Kuipers','Mulder','Postma','de Ruiter','Smit','Terpstra','Visser','de Vries','van der Wal','Wouters','Zijlstra','Brouwer','Jansen','Meijer','Prins','Vos','Hofstra','Veenstra']}
};
const FK_REG_FAM={frostmarch:'nor',stormwrack:'nor',northernpale:'sla',driftlands:'cel',scatteredcrown:'cel',silentmoors:'en',sunkenkingdoms:'en',longvalley:'en',greywater:'en',
  wildwood:'ger',highcrags:'ger',saffron:'ara',hollow:'wst',ashen:'wst',ironsteppe:'stp',gilded:'ita',mistral:'ita',verdantbasin:'por',coralreach:'pol',emberisles:'fre',
  lanterncoast:'sea',jadeterraces:'jpn',cloudspine:'him',obsidianrim:'gre',ambershallows:'dut',
  cedarshore:'en',inlandseas:'en',thornwood:'sla',turquoise:'ara',cypressbayou:'fre',rumcays:'en',jaguarhighlands:'por',condorheights:'por',redoutback:'en',
  windward:'por',birchlands:'nor',sardinecoast:'por',peacockhills:'him',vanillacoast:'fre',fernlands:'en'};
const FK_LANG=[[/ital/i,'ita'],[/dutch|flem|friesian|frisian/i,'dut'],[/fren|creol/i,'fre'],[/germ|swiss|alem|austr/i,'ger'],[/gree|hellen/i,'gre'],[/norw|swed|dan|norse|icel|nordic|faroe/i,'nor'],
  [/russ|finn|polish|ukrain|slav|czech|serb/i,'sla'],[/arab|pers|farsi/i,'ara'],[/portug|brazil/i,'por'],[/japan/i,'jpn'],[/irish|gael|corn|welsh|scot|celt/i,'cel'],[/mongol|kazakh|kyrg|turkm/i,'stp'],
  [/maori|hawai|samoa|tongan|polynes/i,'pol'],[/thai|malay|viet|indones/i,'sea'],[/tibet|nepal|sherpa/i,'him'],[/english|british/i,'en']];
function fkFam(n){const l=String(n&&n.lang||'');for(const [re,f] of FK_LANG)if(re.test(l))return f;return FK_REG_FAM[REG.id]||'mix';}

/* ── the cast: citizens with a temperament, a job and a home among the nation's real cities ── */
const FK_TEMPS=['grumbler','booster','wit','expert','uncle','gossip','reporter'];
const FK_TL={grumbler:'g',booster:'b',wit:'w',expert:'e',uncle:'u',gossip:'s',reporter:'r'};
const FK_TNAME={grumbler:'Grumbler',booster:'Booster',wit:'Wit',expert:'Expert',uncle:'Conspiracy uncle',gossip:'Gossip',reporter:'Local reporter'};
const FK_JOBS=['baker','bus driver','nurse','plumber','primary teacher','accountant','shopkeeper','postal worker','taxi driver','librarian','electrician','chef','florist','hairdresser','carpenter',
  'civil servant','barista','pharmacist','vet','beekeeper','lorry driver','tailor','locksmith','dentist','student','café owner','piano tuner','park keeper','cobbler','swimming coach',
  'wedding photographer','software developer','estate agent','school caretaker','dog walker','bookkeeper','crossing warden','butcher','glazier','retired headteacher'];
const FK_JOB_COAST=['fishmonger','ferry pilot','dock worker','lifeguard','boat builder'],FK_JOB_HILL=['shepherd','mountain guide','cheesemaker','forester'];
const FK_EXPJ=['Economist','Statistician','Historian','Climate scientist','Professor of public policy','Pollster','Political scientist','Epidemiologist','Transport planner','Demographer'];
const FK_BIO={
  grumbler:['Retired {job}. Opinions on everything, mostly negative.','{Job}. Has written to the council forty-one times.','{Job}. Not angry, just disappointed. Also angry.','{Job}. Remembers when all this was fields.','{Job}. Complaints department of one.'],
  booster:['{Job}. Proud {D}. Glass half full, then refilled.','{Job}. Best country in {RT}, and I will not be taking questions.','{Job}. Sunshine in human form, allegedly.','{Job}. Loves {N}, loves the {A}, loves you.'],
  wit:['{Job} by day, comedian by Thursday night.','{Job}. Mostly jokes. Some typos.','{Job}. Here for the puns.','{Job}. My mother says I am hilarious.'],
  expert:['{Job}. Will explain the chart.','{Job}. Footnotes available on request.','{Job}. Correlation is not causation, but it is a hint.'],
  uncle:['{Job}. Asking the questions THEY won’t.','{Job}. Do your own research.','{Job}. Woke up years ago. Still tired.','{Job}. Trust nobody, especially the {As}.'],
  gossip:['{Job}. Knows everyone. Tells everyone.','{Job}. You did not hear it from me.','{Job}. Tea, spilled daily.'],
  reporter:['Reporter at {PAPER}. Tips welcome.','Local news for {PAPER}. Coffee-powered.','Covering {N} for {PAPER}. Views my own, typos the subeditor’s.']
};
function fkPaper(n){return 'The '+(n.capital||n.name)+' '+seedPick(n,'paper',['Herald','Gazette','Courier','Clarion','Chronicle','Observer','Tribune']);}
const fkCastMemo=new Map();
function fkCast(x){
  const n=x.n,key=x.id+'|'+(n.seed||n.name)+'|'+n.name+'|'+(n.lang||'')+'|'+REG.id+'|'+(n.demonym||'')+'|'+(n.animal||'')+'|'+(n.capital||'');
  let v=fkCastMemo.get(key);if(v)return v;
  const r=rng(hash('flk:cast:'+key)),pk=a=>a[Math.floor(r()*a.length)],fam=fkFam(n),P=FK_NAMES[fam],used=new Set(),hs=new Set(),cit=[];
  const pop=Math.max(0.1,(()=>{try{return popNow(n);}catch(e){return 5;}})()),sz=clamp(Math.log10(1+pop)/3,0.3,2.2);
  const V={N:n.name,D:n.demonym||n.name,A:n.animal||'otter',As:plural(n.animal||'otter'),RT:REG.the,PAPER:fkPaper(n)};
  const TW={grumbler:3,booster:3,wit:3,expert:1.4,uncle:1,gossip:2,reporter:0.6};
  for(let i=0;i<30;i++){
    let tp=FK_TEMPS[i];if(i>=7){let u=r()*15,q='wit';for(const k of FK_TEMPS){u-=TW[k];if(u<0){q=k;break;}}tp=q;}
    let nm='';for(let g=0;g<12;g++){const mix=!P||r()<0.2,f=mix?pk(MIN_FIRST):pk(P.f),l=mix?pk(MIN_LAST):pk(P.l);nm=f+' '+l;if(!used.has(nm))break;}used.add(nm);
    const [f,...rest]=nm.split(' '),l=rest.join(' '),fa=fkCamel(f),la=fkCamel(l);
    const job=tp==='expert'?pk(FK_EXPJ):pk(FK_JOBS);
    let h='';const styles=tp==='reporter'?[fa+la.charAt(0)+'Reports',fa+'Reports',la+'News']:tp==='uncle'?['WakeUp'+fkCamel(plural(V.D),14),'TruthAbout'+fkCamel(n.name,12),fa+'KnowsThings']:
      tp==='expert'?['Dr'+la,fa+la.charAt(0)+'Stats','Prof'+la]:[fa.toLowerCase()+'_'+la.toLowerCase(),fa+la,la+fa.charAt(0),'the_real_'+fa.toLowerCase(),fa.toLowerCase()+(10+Math.floor(r()*89)),fkCamel(job,10).toLowerCase()+'_'+fa.toLowerCase(),fa+'Says'];
    for(let g=0;g<styles.length*2&&(!h||hs.has(h.toLowerCase()));g++)h=styles[(Math.floor(r()*styles.length)+g)%styles.length].slice(0,20);
    if(hs.has(h.toLowerCase()))h=(fa+la).slice(0,16)+i;hs.add(h.toLowerCase());
    const bio=fkFill(pk(FK_BIO[tp]),{...V,job,Job:fkCap(job)})||fkCap(job)+'.';
    const fol=Math.round((25+Math.pow(r(),3)*2600)*(1+sz)*(tp==='reporter'?5:tp==='expert'?3:1)*(i<7?2.2:1));
    cit.push({k:'c'+i,i,nm,h,tp,tl:FK_TL[tp],job,bio,fol,w:i<7?3.2:0.45+r()*0.7,seed:r(),hw:r(),av:fkInit(nm),col:Math.floor(r()*6)});
  }
  v={cit,fam,sz,byK:new Map(cit.map(c=>[c.k,c]))};
  if(fkCastMemo.size>60)fkCastMemo.clear();fkCastMemo.set(key,v);return v;
}
function fkInit(nm){const w=String(nm||'').replace(/^(The|the|of|de|van|der)\s+/g,'').split(/[\s-]+/).filter(x=>/^[A-Za-zÀ-ÿ]/.test(x));return ((w[0]||'?').charAt(0)+(w.length>1?w[w.length-1].charAt(0):'')).toUpperCase();}
/* official accounts */
/* a leader's handle (the @name other leaders mention) and display name */
function fkLeaderH(n){return (fkCamel(n.leader,10)+fkCamel(n.name,12)).slice(0,20);}
function fkLeaderNm(n){return n.ruler?n.leader+' '+n.ruler:'The '+n.leader+' of '+n.name;}
function fkLeaderAcc(x){const n=x.n,nm=fkLeaderNm(n);
  return {k:'L',nm,h:fkLeaderH(n),off:'gov',bio:`Official account of the ${n.leader} of ${fullName(n).replace(/^The /,'the ')}.`,fol:0,flag:n.flag,role:n.leader};}
const FK_MBIO={hawk:'Strong defence, strong {N}.',dove:'Peace, patience and pastries.',genius:'Numbers person. Footnotes person.',workaholic:'Answering emails since five in the morning.',honest:'Straight answers only.',loyal:'Proud to serve the {L}.',
  ambitious:'Big plans. Watch this space.',showman:'Every press conference is a performance.',eccentric:'Fond of hats. Fonder of policy.',penny:'Every {C} counts.',beloved:'Grateful for every kind message.',gaffe:'Posts checked by staff. Mostly.',corrupt:'Here to serve. Enquiries through my brother-in-law.'};
function fkMinAcc(x,pf){const m=cabOf(x.n)[pf];if(!m)return null;const p=m.nm.split(' '),tr=(m.tr||[]).find(t=>FK_MBIO[t]),extra=tr?' '+fkFill(FK_MBIO[tr],{N:x.n.name,L:x.n.leader||'Leader',C:x.n.currency||'crown'}):' Personal account, approved by the press office.';
  return {k:'M'+pf,pf,nm:m.nm,h:(fkCamel(p[0],10).charAt(0)+fkCamel(p.slice(1).join(' '),14)+'MP').slice(0,20),off:'gov',role:PF[pf][2],bio:`${PF[pf][2]} of ${x.n.name}.${extra}`,fol:0,av:fkInit(m.nm),col:hash(m.nm)%6};}
function fkFanAcc(x){const a=x.n.animal||'otter';return {k:'F',nm:'Friends of the '+fkCap(a),h:(fkCamel(a,12)+'FanClub').slice(0,20),off:'org',bio:`The official supporters’ club of the national ${a} of ${x.n.name}. Members welcome, ${plural(a)} especially.`,fol:0,av:fkInit(a+' '+a).charAt(0),col:3,fan:1};}
const FK_DSP={k:'D',nm:'The Daily Dispatch',h:'DailyDispatch',off:'org',bio:'',fol:0,av:'D',dsp:1};
function fkDspAcc(){return Object.assign({},FK_DSP,{bio:`The newspaper of ${REG.the}. Facts are sacred, opinions are cheaper.`,nid:'',reg:1});}
function fkAsmAcc(){return {k:'A',nm:`The ${REG.name.replace(/^The /,'')} Assembly`,h:(fkCamel(REG.name.replace(/^The /,''),14)+'Assembly').slice(0,20),off:'gov',bio:`Every vote, every resolution, every Delegate of ${REG.the}.`,fol:0,av:'A',asm:1,nid:'',reg:1};}
function fkNpcAcc(x){const vo=(typeof NPC_VOICE!=='undefined'&&NPC_VOICE[x.id])||null,sign=vo&&vo.sign?String(vo.sign).split(',')[0]:'Government of '+x.n.name;
  return {k:'G',nm:sign,h:(fkCamel(x.n.name,14)+'Gov').slice(0,20),off:'gov',bio:`The government of ${fullName(x.n).replace(/^The /,'the ')}, computer-run. ${vo&&vo.lines&&vo.lines[0]?vo.lines[0]:''}`.trim(),fol:0,flag:x.n.flag,npc:1};}

/* ── facts: what is true of one nation, and of its cities, at a given moment ── */
const FK_GOOD={civil:['more civil rights','fewer civil rights'],pol:['more political freedom','less political freedom'],wealth:['more prosperity','less prosperity'],equal:['fairer incomes','less equal incomes'],
  health:['better public health','worse public health'],edu:['better schools','worse schools'],safety:['safer streets','less safe streets'],crime:['more crime','less crime'],env:['cleaner air','dirtier air'],
  happy:['happier people','gloomier people'],corrupt:['more corruption','less corruption'],tax:['higher taxes','lower taxes'],culture:['more culture','less culture'],tour:['more tourists','fewer tourists'],
  sci:['more science','less science'],econ:['freer markets','tighter markets'],relig:['more religion','less religion'],cons:['more traditional values','less traditional values'],mil:['a more military mood','a less military mood'],weird:['more weirdness','less weirdness']};
const FK_PF_OF={gov:'int',rights:'int',world:'for',econ:'fin',tech:'hea',society:'int',welfare:'hea',nature:'wrk',culture:'cul',weird:'cul',sport:'cul',space:'wrk',war:'def',military:'def',trade:'fin'};
function fkHist(n){const H=Array.isArray(n.hist)?n.hist:[];const out=[];for(const h of H){if(!h||!isFinite(h.t)||!Array.isArray(h.s))continue;const s={};STAT_KEYS.forEach((k,j)=>{s[k]=+h.s[j];});out.push({t:h.t,s});}return out.sort((a,b)=>a.t-b.t);}
function fkOpt(a){const is=ISSUE_BY_ID[a.id];return is&&a.o>=0?optOf(is,a.o,a.g):null;}
function fkTitle(is,n){let t='';try{t=fill(is.t,n,null);}catch(e){t=String(is&&is.t||'').replace(/\{[^}]*\}/g,'');}return String(t).replace(/\s+/g,' ').trim();}
/* everything the generators need for one nation, worked out once per build */
const fkFactMemo=new Map(),FK_NATS=600;let fkFactT=null;
function fkFacts(x,T,now){
  const k=[x.n.updatedAt||0,Math.floor(now/FK_BUCKET),fkRiversReady()?1:0,x.me?1:0,REG.id].join('|'),m=fkFactMemo.get(x.id);if(m&&m.k===k&&fkFactT===T&&m.n===x.n)return m.F;
  /* facts hold for one land map only, so a new one clears them all (and no old map is kept alive by them) */
  const F=fkFacts0(x,T,now);if(fkFactT!==T||fkFactMemo.size>FK_NATS){fkFactMemo.clear();fkFactT=T;}fkFactMemo.set(x.id,{k,n:x.n,F});return F;
}
function fkFacts0(x,T,now){
  const n=x.n,id=x.id,i=T.byId[id],F={x,n,id,i,me:!!x.me,npc:!!x.npc,now,ut:n.updatedAt||now,founded:n.npc?0:(n.founded||0)};
  F.s=n.s;F.pol=pol(n);F.hist=x.npc?[]:fkHist(n);
  F.ans=x.npc?[]:(n.answered||[]).filter(a=>a&&a.o>=0&&isFinite(a.t)).map(a=>({a,opt:fkOpt(a)})).filter(q=>q.opt&&q.opt.e);
  const tot=BUDGET.reduce((s,[k])=>s+(+n.budget[k]||0),0)||1;F.bud=k=>(+n.budget[k]||0)/tot*100;
  F.cab=x.npc?null:cabOf(n);
  F.cities=[];F.csBy=new Map();
  try{const CS=cityState(T);for(const ct of CS.all)if(ct.fid===id)F.csBy.set(ct.c,ct);}catch(e){}
  if(!x.npc&&i!==undefined){const capC=cellOf(n.loc);
    for(const c of cityList(n)){const cs=F.csBy.get(c.c),held=T.owner[c.c]===i;if(!held)continue;
      F.cities.push({id:c.id,c:c.c,nm:cityLabel(n,c),t:c.c===capC?F.founded:(c.t||F.founded),cap:c.c===capC,b:(c.b||[]).filter(b=>b&&BUILDINGS[b.k]&&isFinite(b.d)).map(b=>({k:b.k,s:isFinite(b.s)?b.s:b.d-BUILDINGS[b.k].h*FK_HR,d:b.d})),
        coast:isCoastal(c.c),hill:MAP.T[c.c]>=3,cs});}}
  if(typeof cpPop==='function')for(const c of F.cities){try{c.pop=c.cs?cpPop(c.cs,T):0;}catch(e){c.pop=0;}}
  F.cap=F.cities.find(c=>c.cap)||F.cities[0]||null;
  F.rv=fkRiversReady();
  if(F.rv)try{rvSync(T);}catch(e){}
  if(F.rv)for(const c of F.cities)c.river=fkRiverBy(c.c);
  F.rail=!x.npc&&(()=>{try{return trRail(n);}catch(e){return false;}})();
  if(F.cities.some(c=>c.b.some(b=>b.k==='rail'&&b.d<=now)))F.rail=true;
  F.pop=(()=>{try{return popNow(n,now);}catch(e){return 5;}})();
  F.cast=x.npc?null:fkCast(x);
  F.paper=fkPaper(n);
  F.blocked=!x.npc&&(n.answered||[]).some(a=>a&&/Flock is blocked/i.test(a.fx||''))&&!!F.pol.censorship;
  return F;
}
/* the name of the widest river past a hex */
function fkRiverBy(cell){let best=null,bn='';for(const [q] of ringCells(cell,1)){const r=riverOf(q),nm=r?rvNameAt(r,q):'';if(nm&&(!best||r.cls>best.cls)){best=r;bn=nm;}}return bn;}
let fkRvLast=false;
function fkRiversReady(){try{if(typeof RIVERS!=='function'||typeof riverOf!=='function')return false;const r=RIVERS();fkRvLast=!!r;return !!r;}catch(e){return false;}}
/* the census at time t: the nearest snapshot before it, moved on by the decisions since (or the record now, moved back) */
function fkStatsAt(F,t){
  const key=Math.floor(t/(15*FK_MIN));F.sm=F.sm||new Map();let v=F.sm.get(key);if(v)return v;
  if(F.npc||t>=F.ut){v=F.s;}else{
    let snap=null;for(const h of F.hist){if(h.t<=t)snap=h;else break;}
    v={};if(snap){for(const k of STAT_KEYS)v[k]=isFinite(snap.s[k])?snap.s[k]:F.s[k];for(const q of F.ans)if(q.a.t>snap.t&&q.a.t<=t)fkAdd(v,q.opt.e,1);}
    else{for(const k of STAT_KEYS)v[k]=F.s[k];for(const q of F.ans)if(q.a.t>t)fkAdd(v,q.opt.e,-1);}
    for(const k of STAT_KEYS)v[k]=clamp(v[k],0,100);
  }
  F.sm.set(key,v);return v;
}
function fkAdd(s,e,sg){for(const k of STAT_KEYS)if(typeof e[k]==='number')s[k]+=e[k]*sg;}
/* figures from the census, as the Statistics page works them out */
function fkApproval(s){return clamp(s.happy*0.45+(100-s.corrupt)*0.25+s.pol*0.1+s.civil*0.05+(s.wealth-50)*0.15+10,3,97);}
function fkInfl(s,p){return clamp(1.2+Math.abs(s.econ-55)*0.05+s.corrupt*0.03-(p.priceCaps?0.6:0)+(p.cashless?-0.3:0),0.2,25);}
function fkRate(s,p){return Math.max(0.01,0.4+s.wealth*0.02-fkInfl(s,p)*0.02);}
function fkLife(s,p){return clamp(48+s.health*0.3+s.wealth*0.08+s.safety*0.04+s.env*0.03-(p.smokingBan?0:1.2)+(p.universalHealth?1.5:0),42,94);}
/* the cities a citizen could live in at time t, and the one they do: a stable choice that only moves when a city is founded or lost */
function fkCitiesAt(F,t){return F.cities.filter(c=>c.t<=t);}
function fkCityW(F,c){let w=c.cap?3:1;try{if(typeof cpPop==='function'&&c.cs){const p=cpPop(c.cs,territory());if(p>0)w=Math.max(0.2,Math.sqrt(p));}}catch(e){}return w+0.15*c.b.length;}
function fkHome(F,cit,t){
  const L=fkCitiesAt(F,t);if(!L.length)return null;if(L.length===1)return L[0];F.hm=F.hm||new Map();const mk=cit.k+'|'+L.length;if(F.hm.has(mk))return F.hm.get(mk);
  let best=null,bs=Infinity;for(const c of L){const u=Math.max(1e-9,fkU(F.id,cit.k,c.id,'home')),sc=-Math.log(u)/(c.w||(c.w=fkCityW(F,c)));if(sc<bs){bs=sc;best=c;}}F.hm.set(mk,best);return best;
}
/* the buildings of a city at time t: done, and going up */
function fkDone(c,t){return c.b.filter(b=>b.d<=t);}
function fkBuilding(c,t){return c.b.filter(b=>b.s<=t&&b.d>t);}
/* the weather anywhere over the nation's land in the hour of t: a sample of its hexes, cities first */
function fkLandCells(F){if(F.lc)return F.lc;const out=F.cities.map(c=>c.c);try{const T=territory();if(F.i!==undefined){const own=ownCells(T,F.i).filter(c=>MAP.T[c]>=2),st=Math.max(1,Math.floor(own.length/36));for(let k=0;k<own.length;k+=st)out.push(own[k]);}}catch(e){}return F.lc=[...new Set(out)];}
function fkNationWx(F,t){
  const h=Math.floor(t/FK_HR);F.wh=F.wh||new Map();if(F.wh.has(h))return F.wh.get(h);let best=null;
  try{if(typeof wxSys==='function'){const L=wxSys(h*FK_HR+FK_HR/2);if(L.length)for(const c of fkLandCells(F)){const o=wxOver(c,h*FK_HR+FK_HR/2,L);if(o&&o.e>0.35&&(!best||WX_TYPES[o.s.type].rank>WX_TYPES[best.o.s.type].rank))best={o,c};}}}catch(e){}
  F.wh.set(h,best);return best;
}
/* the weather over a city at time t (shared by every viewer: it follows the clock) */
function fkWx(cell,t){try{if(typeof wxOver!=='function')return null;const o=wxOver(cell,t);return o&&o.e>0.35?o:null;}catch(e){return null;}}
function fkSea(t){try{return typeof seaInfo==='function'?seaInfo(t):null;}catch(e){return null;}}
/* the land temperature of a hex at time t, and whether the sea beside it is iced over, as the map draws them */
function fkTemp(c,t){try{const cl=climateOf(c);return cl.temp+(typeof seaShift==='function'?seaShift(cl.lat,seaPhase(t)):0);}catch(e){return null;}}
function fkIced(c,t){
  try{if(typeof seaShift!=='function'||typeof SEA_STEPS==='undefined')return false;const p=(Math.floor(seaPhase(t)*SEA_STEPS)+0.5)/SEA_STEPS,lp=(p+0.96)%1;
    for(let d=0;d<6;d++){const j=MAP.nbr[c*6+d];if(j<0||MAP.T[j]!==1)continue;const lat=regLat((j/MAP.COLS)|0),ts=27-(Math.abs(lat)-22)*0.42+seaShift(lat,lp);if(ts<=-1.7)return true;}}catch(e){}
  return false;
}
/* wars: who the nation is at war with now, and since when (a post at time t sees only the ones begun by then) */
function fkWars(F){if(F.wars)return F.wars;const out=[];try{for(const y of allNations()){if(y.id===F.id)continue;const w=pairWar(F.id,y.id);if(w&&w.war)out.push({id:y.id,nm:y.n.name,since:w.since||0});}}catch(e){}return F.wars=out;}
function fkWarsAt(F,t){return fkWars(F).filter(w=>w.since<=t);}

/* ── words: each line is “who|text”, who being the temperaments that may say it (g grumbler, b booster, w wit, e expert,
   u conspiracy uncle, s gossip, r local reporter, * anyone). A line whose placeholder has no true value is skipped. ── */
const FKW={
  issRep:['r|BREAKING: {N} rules on “{T}”. Following new legislation, {fx}. {TAG}','r|Just in from {CAP}: following new legislation, {fx}. {TAG}','r|Confirmed by the {L}’s office: “{T}” is settled. In short, {fx}. {TAG}','r|New law in {N}. {Fx}. Reaction to follow. {TAG}'],
  issMinGood:['*|Proud of today’s decision on “{T}”. It means {GOOD}. {TAG}','*|Some will grumble, but “{T}” was the right call: {GOOD}. {TAG}','*|Long meeting, right answer. {Good}, and that is what counts. {TAG}'],
  issMinPlain:['*|Not every decision is popular. This one is necessary. {TAG}','*|We weighed every option on “{T}”. I stand by the choice. {TAG}','*|My door is open to anyone with questions about “{T}”. My diary is not. {TAG}'],
  issGood:['b|{Good}. Finally, a government that delivers. {TAG}','b|Say what you like about the {L}, but {GOOD}? I’ll take it. {TAG}','b|This is how you do it. {Good}. {TAG}','b|Woke up in a country with {GOOD}. Lovely morning. {TAG}','e|Credit where due: “{T}” brings {GOOD}. {TAG}'],
  issBad:['g|So we get {BAD}, and I am meant to be grateful? {TAG}','g|{Bad}. Wonderful. Who voted for this? Oh, nobody. {TAG}','g|Another day, another “{T}”. {Bad}, as usual. {TAG}','g|Writing to {PAPER} about {TAG}. Again. {Bad}.','u|{Bad}. Exactly as I said. Nobody listens. {TAG}'],
  issTax:['g|Higher taxes after {TAG}. My wallet has applied for asylum.','g|Tax up again. At this rate I’ll be paying to breathe by spring. {TAG}'],
  issWit:['w|Ten years from now my grandchildren will ask where I was when {fx}. I will lie. {TAG}','w|Nobody:\nAbsolutely nobody:\n{N}: {fx}. {TAG}','w|Updating my CV: “Was in {N} when {fx}.” {TAG}','w|{Fx}. Normal country. Normal week. {TAG}','w|Explaining {TAG} to my {PET}. It has questions. I have no answers.','w|Me this morning: what a calm day.\n{N} by lunch: {fx}. {TAG}'],
  issExp:['e|Read the small print on “{T}”: {EFFECTS}. The census will show it within days. {TAG}','e|Quick thread on {TAG}. Short version: {EFFECTS}. Long version: also that.','e|For the record, “{T}” moves {N} like this: {EFFECTS}. Draw your own conclusions. {TAG}'],
  issUncle:['u|Funny how “{T}” went through on a {DAY}. Nobody asks why it is always a {DAY}. {TAG}','u|Who benefits from {TAG}? Follow the {As}.','u|I’m not saying {TAG} is a distraction. I’m just saying, look at the {As}.','u|“{T}”. Read it backwards. Go on. {TAG}'],
  polOn:['b|So {POL} is law in {N} now. About time. {TAG}','g|{POL}? In this economy? Give it a month. {TAG}','w|{POL} is law now. I would like to thank my lawyer, who does not exist. {TAG}','e|{POL} takes effect in {N}. It sounds small. It is not. {TAG}','r|Confirmed: {POL} is now law in {N}. {TAG}'],
  polOff:['b|Goodbye, {POL}. Nobody will miss you. {TAG}','g|They scrapped {POL}. What next, the weekend? {TAG}','w|RIP {POL}. Gone too soon. Or at the right time. Hard to say. {TAG}','r|{POL} has been repealed in {N}. {TAG}'],
  budUp:['b|{DEPT} gets a bigger share of the budget after {TAG}. Good.','g|More money for {DEPT}. Whose money? Mine. {TAG}','e|After {TAG}, {DEPT} takes {SHARE} of the budget.'],
  budDown:['g|Less money for {DEPT} after {TAG}. Brilliant.','b|Leaner {DEPT} budget after {TAG}. Sensible.','e|After {TAG}, {DEPT} is down to {SHARE} of the budget.'],
  dismiss:['g|The {L} dismissed “{T}” without a word. Some of us cared about that one.','w|“{T}” has left the building. Nobody saw it go.','u|They dismissed “{T}”. Of course they did. Ask yourself why.'],
  repPos:['Good.','Finally some sense.','Love this for us.','Called it.','About time.','Best news all week.','Huge if true. It is true. Huge.','My nan will be thrilled.','Yes. Yes. Yes.','Proud of us today.'],
  repNeg:['Not again.','Who asked for this?','Can’t wait to see how this goes wrong.','My nan won’t like this.','Reading this on the bus. The whole bus groaned.','Oh no.','I give it a month.','Absolutely not.','Here we go.'],
  repNeu:['Wait, what?','Is this real?','Context, please.','Following.','Saving this for later.','This is fine.','Bookmarking for the inevitable sequel.','Big if true.','Thread?'],
  /* the land */
  city:['r|A new city for {N}: {CITY}, on {LAND}. {TAG}','b|Moving to {CITY}. New city, new me. {TAG}','w|{CITY} has existed for an hour and already has a complaints department. {TAG}','g|A whole new city and they still haven’t fixed my street. {TAG}','s|Who is moving to {CITY}? Asking for everyone. {TAG}'],
  bld:['r|The new {B} in {CITY} has opened. {TAG}','r|Ribbon cut, speeches made: {CITY} has its {B}. {TAG}','b|Went to see the new {B} in {CITY}. Worth the wait. {TAG}','b|Proud day for {CITY}: the {B} is open! {TAG}','g|The {B} in {CITY} is finally finished. Only took forever. {TAG}','w|The {B} in {CITY} is open and someone has already lost an umbrella in it. {TAG}','s|Everyone who is anyone was at the opening of the {B} in {CITY}. I was there too. {TAG}'],
  won:['r|History in {CITY}: the {B} is complete. {TAG}','b|The {B}! In {CITY}! Our {B}! {TAG}','w|The {B} in {CITY} is finished. Visitors are asked not to lick it. {TAG}','e|The {B} in {CITY} will be in the history books. Mine, anyway. {TAG}'],
  con:['g|They’ve started on a {B} in {CITY}. Goodbye, sleep. {TAG}','s|Scaffolding up in {CITY}. It’s going to be a {B}, apparently. {TAG}','r|Work has begun on a {B} in {CITY}, due by {DUE}. {TAG}','b|A {B} for {CITY}! Can’t wait. {TAG}'],
  conAmb:['g|Construction noise at the {B} site in {CITY} again.','g|The {B} in {CITY} is due by {DUE}. I will believe it when I see it.','*|Cranes everywhere in {CITY}. Apparently the {B} will be worth it.','w|Walked past the {B} going up in {CITY}. It has walls now. Exciting times.','s|Builders on the {B} in {CITY} have the best lunch breaks in the city. Long ones.'],
  /* the nation's record */
  found:['r|{N} is on the map! Settled on {LAND}, with {CAP} as its capital. {TAG}','b|First post from the new nation of {N}. Hello, world. {TAG}','w|Day one in {N}. Already nostalgic for this morning. {TAG}','g|New country, same weather. {TAG}','s|Who designed the flag of {N}? I have notes. {TAG}'],
  war:['r|{N} has declared war on {X}. {TAG}','g|War with {X}. Lovely. Who’s paying for it? Us. {TAG}','b|{X} had it coming. {TAG}','u|{X} is not the real enemy. Think about it. {TAG}','w|At war with {X}. Cancelled my holiday there. Also it was never booked. {TAG}'],
  warOn:['r|{X} has declared war on {N}. {TAG}','g|So {X} wants a war. Marvellous. {TAG}','b|{X} has picked the wrong nation. {TAG}','u|Why now, {X}? Who told you to? {TAG}'],
  peace:['r|Peace with {X}. {TAG}','b|Peace! Everyone exhale. {TAG}','g|Peace with {X}. Took them long enough. {TAG}','w|Peace with {X}. Back to arguing with each other, then. {TAG}'],
  conq:['r|Troops from {N} have taken ground on {LAND} from {X}. {TAG}','b|Good news from {LAND}. {TAG}','g|We took a bit of {LAND} from {X}. Now we have to sweep it. {TAG}'],
  lost:['r|{X} has seized ground on {LAND} from {N}. {TAG}','g|We lost part of {LAND} to {X}. Someone at the War Office should be worried. {TAG}','u|We “lost” part of {LAND}. Or was it given away? {TAG}'],
  trade:['r|Trade deal signed with {X}. {TAG}','b|A trade deal with {X}! Cheaper everything, hopefully. {TAG}','e|The new deal with {X} should steady prices. Should. {TAG}'],
  tradeend:['r|The trade deal with {X} has ended. {TAG}','g|No more deal with {X}. Prices up by Friday, mark my words. {TAG}'],
  aljoin:['r|{N} has joined {AL}. {TAG}','b|Friends at last. {AL}! {TAG}','u|Ask yourself what {AL} really wants. {TAG}'],
  alfound:['r|{N} has founded an alliance: {AL}. {TAG}','b|{AL} is born, and we are in charge. {TAG}','w|Started an alliance. {AL}. Still deciding on the snacks. {TAG}'],
  alleave:['r|{N} has left {AL}. {TAG}','g|Out of {AL}. Was anyone in it for the friendship? {TAG}'],
  mile:['r|{N} has passed {MILE} people. {TAG}','b|{MILE} of us now! {TAG}','w|{MILE} people and still one decent bakery. {TAG}','e|{MILE}. The growth curve says more to come. {TAG}'],
  title:['r|{N} is now a {TITLE}. {TAG}','b|We’re a {TITLE} now! {TAG}'],
  games:['r|{N} wins {MEDAL} at {GAMES}! {TAG}','b|{MEDAL} at {GAMES}! Absolute scenes. {TAG}','w|{MEDAL}. I watched the whole thing from the sofa, which I feel counts. {TAG}'],
  host:['r|{N} will host {GAMES}. {TAG}','b|We are hosting {GAMES}! {TAG}','g|Hosting {GAMES}. Hope they fix the roads first. {TAG}'],
  disc:['r|Explorers from {N} have discovered {SITE}. {TAG}','b|We found {SITE}! Explorers, you legends. {TAG}','u|They say {SITE} was “discovered”. It was always there. Ask why now. {TAG}'],
  sack:['r|The {ROLE}, {NAME}, has been sacked. {TAG}','s|Did not see {NAME} going. Actually, I did. {TAG}','w|{NAME}’s leaving card is going to be very short. {TAG}'],
  leader:['r|{TITLE} {NAME} takes office in {N}. {TAG}','b|New era for {N}! Welcome, {TITLE} {NAME}. {TAG}','g|New {TITLE}, same potholes. {TAG}'],
  retire:['r|The {ROLE}, {OLD}, has retired. {NEW} takes over. {TAG}','s|{OLD} retiring was the worst-kept secret in {CAP}. {TAG}'],
  resign:['r|The {ROLE}, {OLD}, has resigned. {NEW} takes over. {TAG}','s|{OLD} resigned. I have theories. {TAG}'],
  cat:['e|The Bureau of Statistics now classifies {N} as {CB}, not {CA}. Make of that what you will. {TAG}','w|We’re {CB} now, apparently. I’ll update my passport. {TAG}'],
  flag:['b|New flag! Already ordered the tea towel. {TAG}','g|New flag. Same problems. {TAG}','w|New flag. My old flag mug is now a collector’s item. {TAG}'],
  rec:['r|New land off {LAND}: {K} reclaimed from the sea. {TAG}','w|They made more land. Still can’t find a parking space. {TAG}'],
  capmove:['r|{N} has a new capital: {NEW}. {TAG}','b|{NEW} is the capital now! Somebody tell the map makers. {TAG}','g|They moved the capital out of {OLD}. The potholes stay. {TAG}','w|Helped the ministry pack in {OLD}. Found a form from before I was born. {TAG}'],
  cityren:['r|{OLD} is now called {NEW}. {TAG}','g|They renamed {OLD} to {NEW}. My post will never arrive again. {TAG}'],
  caught:['r|A spy from {N} has been caught in {X}. {TAG}','s|One of ours got caught in {X}. Awkward dinner parties ahead. {TAG}','u|A “spy”, they say. Convenient. {TAG}'],
  move:['r|{N} has moved to {RT}. {TAG}','w|New region, who dis. {TAG}'],
  museum:['r|New in the Museum of Progress: {ITEM}. {TAG}','b|Went to see {ITEM} at the Museum of Progress. Worth every minute. {TAG}','w|The Museum of Progress has {ITEM} now. I have a bag of crisps. {TAG}'],
  ach:['r|{N} has earned “{ACH}”. {TAG}','b|“{ACH}”! Frame it. {TAG}'],
  moon:['r|{N} has a colony on the Moon: {COL}. {TAG}','b|We are on the Moon. THE MOON. {TAG}','w|Moon colony founded. First complaint already filed: no atmosphere. {TAG}'],
  mars:['r|{N} has a colony on Mars: {COL}. {TAG}','b|Mars! We did it! {TAG}','g|A colony on Mars, and my bus is still late. {TAG}'],
  belt:['r|The {SHIP} has left Mars for the asteroid belt: 90 days to go. {TAG}','b|Godspeed, {SHIP}! {TAG}','w|The {SHIP} has set off for the belt. Somebody check they packed the tea. {TAG}'],
  beltArr:['r|After 90 days, the {SHIP} has reached the asteroid belt. {TAG}','b|The {SHIP} made it to the belt! {TAG}'],
  blk:['r|{BY}’s navy is blockading our sea lane to {X}: half of every cargo is lost until the war ends. {TAG}','g|Blockaded by {BY}. Half our cargo to {X} at the bottom of the sea. Marvellous. {TAG}','e|With the lane to {X} blockaded by {BY}, expect prices to climb. {TAG}'],
  blkEsc:['r|{BY}’s navy is blockading our sea lane to {X}, but escorted convoys still get three cargoes in four through. {TAG}','b|Blockade? Our escorts laugh at blockades. Three cargoes in four still reach {X}. {TAG}'],
  del:['r|{N} is the new Delegate of the {RN} Assembly. {TAG}','b|We’re the Delegate! The whole Assembly listens to us now. Well, a bit more. {TAG}','w|Delegate of the Assembly. I assume this comes with a hat. {TAG}'],
  delOff:['r|{N} is no longer the Delegate of the Assembly. {TAG}','g|Lost the Delegate’s chair. Somebody else gets the hat now. {TAG}'],
  scandal:['s|Everyone in {CAP} is whispering about the latest scandal. Somebody planted that story, mark my words. {TAG}','u|A scandal out of nowhere, the same week as everything else? Foreign hands. {TAG}','r|Questions in {CAP} over a damaging story about the government. Its source is unknown. {TAG}'],
  spyIn:['r|A spy from {X} has been caught in {N}. {TAG}','g|Spies from {X} in our own country. Lovely neighbours. {TAG}','s|They caught a spy from {X}. I knew the new man at the bakery was too charming. {TAG}'],
  plat:['r|Platinum strike on {ROCK}! The {SHIP} has hit a vein. {TAG}','b|PLATINUM. On {ROCK}. I am framing the news. {TAG}','w|Platinum on {ROCK}. Somebody tell the jewellers to clear their diaries. {TAG}'],
  flClaim:['r|Our party reached {KA} {PLACE} and claimed the {ORD} of its five places. {TAG}','b|We got there in time! {KAc}, the {ORD} place of five. {TAG}'],
  flFirst:['b|First to arrive at {KA} {PLACE}! {TAG}','r|A party from {N} was first to reach {KA} {PLACE}. {TAG}'],
  flNear:['r|{KAc} turned up {PLACE}, {D} hexes from our land. It will not be there long. {TAG}','r|Reports of {KA} {PLACE}, {D} hexes from our border. First come, first served. {TAG}','w|Apparently there is {KA} {PLACE}. My weekend plans are cancelled. {TAG}',
    'w|{KAc} {PLACE}. Finally, a reason to leave the house. {TAG}','u|“Turned up”, they say. {KAc}, {PLACE}. Nothing just turns up. {TAG}','b|{KAc} {PLACE}! Who is coming? I’ll bring sandwiches. {TAG}',
    'g|{KAc} {PLACE}, and you can bet someone else gets there first. {TAG}','s|Heard there is {KA} {PLACE}. My cousin is already packing. {TAG}'],
  /* the weather, the season, the land */
  storm:['*|{STORM} has taken my bin. If anyone in {CITY} finds a green bin, it’s mine.','*|Windows rattling in {CITY}. {STORM} is not messing about.','g|{STORM} again. Who names these things? I have some names for it.','w|{STORM} has rearranged my garden into modern art.','u|Nobody asks who decides where {STORM} goes. Nobody.','r|{STORM} is over {CITY}. Stay indoors if you can.'],
  fog:['*|Fog so thick in {CITY} I waved at a lamppost for five minutes.','*|Cannot see the end of my street in {CITY}. Assume it is still there.','w|Fog in {CITY}. Excellent day to avoid people.','u|This fog over {CITY} is very convenient for someone.','r|Thick fog in {CITY} this morning. Take it slowly.'],
  rain:['*|Raining in {CITY}. Again. Still.','*|Rain in {CITY}. The ducks are thrilled.','g|Forecast said dry. {CITY} is a puddle.','b|Rain in {CITY}! Good for the gardens.'],
  snow:['*|Snow in {CITY}! Proper snow!','*|Snow showers over {CITY}. Every child is outside, and every adult is pretending not to want to be.','g|Snow in {CITY}. The buses have given up.'],
  blizzard:['*|Blizzard in {CITY}. Day two of eating crackers.','*|Whiteout in {CITY}. Do not go out. I went out. Do not go out.','r|A blizzard is over {CITY}. Roads are closed.'],
  heat:['*|Heatwave in {CITY}. The {As} are lying in the shade and frankly so am I.','*|It is too hot in {CITY} to have opinions. Almost.','g|Heatwave. My flat in {CITY} is a sauna with a mortgage.'],
  dust:['*|Dust storm over {CITY}. Everything is beige now.','*|Dust in my teeth, dust in my tea. {CITY} in a dust storm.'],
  wxLand:['r|{WXN} over {WHERE} this hour. {WXTIP}','*|{WXNc} over {WHERE}, they say. Glad I am not out in it.','g|{WXNc} over {WHERE} again. Typical.','w|{WXNc} over {WHERE}. Somebody tell it we are busy.','u|{WXNc} over {WHERE}. Who ordered that?'],
  tCold:['*|{SUB} in {CITY}, {TEMP}. Scarf weather.','*|Dark by teatime in {CITY}. {TEMP} and falling.','g|{TEMP} in {CITY}. My radiator has filed a complaint.','w|{TEMP} in {CITY}. My breath has its own weather system.','b|Crisp {TEMP} morning in {CITY}. Love it.'],
  tCool:['*|{SUB} in {CITY}, {TEMP}. Coat on, coat off, coat on.','*|Crisp {sub} day in {CITY}. {TEMP}.','w|{TEMP} in {CITY}: officially jumper weather.','g|{TEMP} in {CITY} and the heating is not on yet. Apparently it is not “cold enough”.'],
  tMild:['*|Lovely {TEMP} in {CITY} today. {SUB} at its best.','*|Windows open in {CITY}. {TEMP}.','w|{TEMP} in {CITY}. Perfect weather for complaining about the weather.','b|{SUB} in {CITY}, {TEMP}. Cannot fault it.'],
  tHot:['*|{TEMP} in {CITY}. Ice-cream queue round the block.','*|Long evenings in {CITY}. Still {TEMP} at sunset.','g|{TEMP} in {CITY} and my office has no fan.','w|{TEMP} in {CITY}. I am now mostly sun cream.'],
  spring:['*|Blossom out in {CITY}. {SUB}, {TEMP}.','w|{SUB} in {CITY}. My hay fever has entered the chat.'],
  summer:['*|{SUB} in {CITY}. Everyone is outside pretending to like barbecues.'],
  autumn:['*|Leaves everywhere in {CITY}. {SUB}, {TEMP}.','*|Conker season in {CITY}. {TEMP}.','w|{SUB} in {CITY}. Time to wear the same jumper until spring.'],
  winter:['*|{SUB} in {CITY}. The days are short and so is my patience.'],
  snowGround:['*|Snow on the ground in {CITY}. {TEMP}.','w|Built a snowman in {CITY}. It has better posture than me.'],
  ice:['*|Sea ice along the coast at {CITY}. The gulls are skating.','*|The sea at {CITY} has frozen at the edges. Nobody fetch the skates. I am fetching the skates.'],
  river:['*|Walked along the {RIVER} in {CITY} this morning. Heron, two ducks, one shopping trolley.','*|Sat by the {RIVER} in {CITY} with a sandwich. Ten out of ten.','*|Rowing on the {RIVER} this morning. {CITY} looks better from the water.'],
  /* the census */
  taxHi:['g|Income tax at {TAXP}. I work until Thursday for the government.','g|Another payslip, another heartbreak. {TAXP} income tax.','e|Income tax in {N} averages {TAXP}. Make of that what you will.','u|{TAXP} income tax. And where does it go? Exactly.'],
  taxLo:['b|Income tax at {TAXP}. Treating myself.','e|Income tax in {N} is only {TAXP}. The roads may have noticed.'],
  crimeHi:['g|Someone stole the seat off my bicycle in {CITY}. Just the seat.','g|Locked my door twice today. That is what living in {N} does to you.','r|Busy night for the police in {CITY} again.','u|Crime like this, and they want us looking at the {As}.'],
  crimeUp:['r|Crime is up again in {N}: {DV} points on the index since yesterday.','g|Crime up again. Lovely.','e|The crime index in {N} rose {DV} points in a day.'],
  happyDown:['g|Is it me or is everyone in {CITY} grumpy this week?','w|Mood in {N} today: damp sock.','e|Happiness in {N} is down {DV} points in a day.'],
  happyUp:['b|Everyone in {CITY} is smiling today. Suspicious, but lovely.','e|Happiness in {N} is up {DV} points in a day.'],
  happyLo:['g|Nobody in {CITY} has smiled since spring.','w|Asked a stranger in {CITY} how they were. They laughed for a full minute.'],
  envLo:['g|You can taste the air in {CITY} today.','e|Eco-friendliness in {N} is {ENV} out of 100. Not great.'],
  envDown:['e|Eco-friendliness in {N} down {DV} points since yesterday.','g|Smoggier every day in {CITY}.'],
  up:['b|{STATN} is up in {N}: {DV} points in a day. Lovely.','e|{STATN} in {N} rose {DV} points in a day. Worth watching.'],
  healthHi:['b|Public health in {N} is excellent. Eat your greens anyway.'],
  wealthHi:['b|Average income in {N}: {INC} {Cs}. Treating myself to the good {DISH}.'],
  corrHi:['u|Corruption at {CORR} out of 100 and they wonder why nobody trusts them.','s|Corruption in {N} is at {CORR} out of 100. I know names. I am not saying names.'],
  /* everyday life */
  dish:['*|Had {DISH} for lunch. And dinner. No regrets.','*|Nothing fixes a bad day like a bowl of {DISH}.','*|Tried a new recipe for {DISH}. My family has asked me to stop innovating.','g|Restaurants in {CITY} charging double for {DISH} with “a twist”. The twist is the price.','e|Fun fact: {DISH} is eaten in {N} more than any other dish. That is what national means.','b|{DISHc} is the best dish in {RT} and I will fight anyone who disagrees, politely.','g|The price of {DISH} in {CITY} is criminal.','w|My doctor says less {DISH}. My doctor is not {D}.','s|Heard my neighbour puts sugar in her {DISH}. Thoughts?'],
  animal:['*|Saw a {A} in {CITY} today. Made my week.','*|A {A} crossed the road in front of me in {CITY}. Traffic stopped. Nobody minded.','b|Every country should have a national animal as good as the {A}.','s|The {A} by the park in {CITY} has a favourite bench. It is my bench. We are working it out.','b|National animal: the {A}. Correct choice.','w|A {A} just looked at me like it knew my tax code.','u|The {As} know something. Watch them.'],
  sport:['b|Big {SPORT} match tonight in {CITY}. Come on!','w|Played {SPORT} for the first time. Pulled a muscle I didn’t know I had.','g|That {SPORT} referee should be ashamed. You know who you are.','s|Our {SPORT} captain was seen at the cinema in {CITY} on a match night. I’m just saying.'],
  drink:['*|Third {DRINK} of the morning. Productivity is a myth.','w|{DRINKc}: the official fuel of {N}.'],
  money:['e|One {C} buys {RATE} Meridian standard units today.','g|The {C} is worth less every time I look at it. I have stopped looking.','w|Checked my savings. They are mostly {Cs} and hope.'],
  rail:['*|The 8.15 from {CITY} is late again. The freight, mysteriously, is not.','*|Train was on time today. Nobody in {CITY} knows what to do with themselves.','g|Standing room only on the train out of {CITY}. Again.'],
  pothole:['g|The pothole on my street in {CITY} has its own zip code now.','w|Lost a small car in a pothole in {CITY}. Will report back.','e|{N} spends {TRP} of its budget on public transport. You can feel it in your spine.'],
  bus:['*|Bus in {CITY} came early. I missed it. Of course I did.','w|The bus driver in {CITY} said good morning. Day made.'],
  pets:['*|My dog has learned to open the fridge. {CITY} is not ready.','*|My cat sat on the keyboard and sent a letter to the council. Best letter I’ve written.','e|{DOGP} of households in {N} have a dog and {CATP} have a cat.'],
  leaderL:['b|Saw the {L} on the news. Looking well.','g|Dear {L}, my street, please. Kind regards, everyone in {CITY}.','w|Does the {L} ever sleep? Asking for a nation.','u|When did you last see the {L} and a {A} in the same room? Exactly.'],
  motto:['*|“{MOTTO}”, they say. Tell that to my landlord.','w|Our motto is “{MOTTO}”. Mine is “five more minutes”.'],
  atWar:['g|Still at war with {X}. Everything costs more.','b|Proud of our troops. {X} won’t know what hit them.','e|War with {X}, day {WD}.','u|The war with {X} is about something else entirely. Wake up.'],
  deal:['e|Prices steady thanks to the trade deal with {X}, apparently.','*|Bought something from {X} today. The trade deal is real, people.'],
  migIn:['*|More people moving to {N} than leaving. We must be doing something right.','s|New neighbours just moved in from abroad. Lovely family.'],
  migOut:['g|Another friend moving abroad. {N} is getting quieter.'],
  medals:['b|Still not over our {MEDALS} at the Games.'],
  space:['*|My cousin works at {COL}. Says the view is the only free thing up there.','w|Postcard from {COL}: “weather fine, air extra”.'],
  voyage:['*|Day {VD} of 90 for the {SHIP}. Somebody send the crew more tea.','w|The {SHIP} is {VD} days out. I can’t even last that long without a biscuit.'],
  asmVote:['r|The Assembly is voting on “{AT}”. The count closes in {WHEN}.','e|Assembly vote on “{AT}”. Closer than people think.','g|“{AT}”? Is this what the Assembly does all day?'],
  life:['*|Walked the long way round {CITY} to avoid a neighbour. Met the neighbour. Twice.','*|The pharmacist in {CITY} knows more about me than my family does.','*|Somebody left a single shoe on a wall in {CITY}. It has been there a week. It is part of the community now.',
    '*|Tried to be productive. Ended up reorganising the spice rack. Again.','*|My upstairs neighbour in {CITY} is either moving furniture or training for something.','*|Every dog in {CITY} was out this morning. I said hello to all of them. No regrets.',
    '*|The traffic lights on my road in {CITY} have two settings: red, and slightly longer red.','*|Just saw a man in {CITY} carry a wardrobe on a bicycle. Hero.','*|Paid a fine I forgot I had. Clean slate. New me.','*|Heard someone in {CITY} whistle the national anthem perfectly. Then badly. Then perfectly again.','*|Lost a glove in {CITY}. If found, it misses me.','*|The queue at the post office in {CITY} has developed its own government.','*|My neighbour in {CITY} is learning the trumpet. Please send help.','*|Ate lunch on a bench in {CITY}. A pigeon judged me.','*|Overheard in {CITY}: “I’m not lost, I’m exploring.”','*|Parking in {CITY} is a contact sport.','*|Fixed the wobbly table at my local in {CITY} with a folded napkin. Never felt more powerful.','*|{DAY} in {CITY}. Enough said.','*|Someone in {CITY} has been feeding the pigeons gourmet crisps. They are insufferable now.','*|Found a parking space in {CITY} on the first try. Buying a lottery ticket.','*|My downstairs neighbour in {CITY} bakes bread at five in the morning. I have never been happier or less rested.','*|Day three of trying to return a jumper in {CITY}. The jumper is winning.','*|The man at the corner shop in {CITY} remembered my name. Best day this month.','*|Spent twenty minutes in {CITY} looking for my glasses. They were on my head.','*|Someone in {CITY} has knitted a tiny hat for the postbox. Civilisation peaked.','*|Got a parking ticket in {CITY} while paying for parking.','*|Ran for the bus in {CITY}. Made it. Did not breathe for a further ten minutes.','*|The street group chat in {CITY} is arguing about a missing garden gnome. Day four.','*|Mum called. Asked if I am eating properly. I said yes. I am eating {DISH}.','*|Took the long way home through {CITY}. No reason. Just felt like it.','*|My landlord in {CITY} has raised the rent and, somehow, lowered the ceiling.'],
  life2:['w|Started a podcast. Nobody in {CITY} is safe.','w|My houseplants have unionised.','s|Who is the new couple on my street in {CITY}? Asking for everyone.','s|The bakery in {CITY} has a new assistant and the queue has doubled. Coincidence?','u|Ever notice the clocks in {CITY} all show slightly different times? Ever ask why?','w|Bought a plant. Named it after the {L}. It is thriving.','w|I have reached the age where a new sponge is exciting.','g|Someone in {CITY} is practising the bagpipes at seven in the morning.','b|Strangers in {CITY} said good morning to me three times today. Love this place.','s|Heard the couple at number 12 in {CITY} are getting a llama. I need to know more.','u|Why are all the pigeons in {CITY} facing the same way? Just asking.','r|Lost cat in {CITY}: ginger, answers to “Sir”. Last seen judging a bin.','g|Someone in {CITY} has parked across my drive. Again.','g|The price of a sandwich in {CITY}. Daylight robbery.','b|Love this city. Love these people. {CITY} forever.','b|Shout-out to the lollipop lady in {CITY}. Legend.','r|Council meeting in {CITY} tonight. Agenda: bins, bins, and one item about bins.'],
  cpop:['r|{CITY} is home to {CPOP} people, by the latest count.','b|{CPOP} of us in {CITY} now. Still room for more.','g|{CPOP} people in {CITY}, and every one of them is in the queue ahead of me.','e|{CITY}: {CPOP} people and counting.'],
  stat:['e|Life expectancy in {N} is {LIFE} years. Spend them wisely.','e|Government approval in {N} stands at about {APP}%.','e|Inflation in {N} is running at {INFL}%.','e|{N} holds {CITIES}. Each one convinced it is the real capital.'],
  uncle:['u|The {As} are watching. Always watching.','u|Why does {CAP} have so many roundabouts? Who profits? Think.','u|They say {DISH} is good for you. Who says? THEY say.'],
  plaza:['*|The ministers post on Plaza first now. It has eleven thousand followers, mostly civil servants.'],
  vpn:['*|Still on Flock through a VPN. Like everyone. Including, I suspect, the ministers.'],
  /* the officials */
  fan:['Reminder: be kind to {As}. They remember.','Membership cards are in the post. The {A} on the front is, we are told, life-size.','Our annual {A} count starts at dawn. Bring a notebook and patience.','A reminder that the {A} is not a pet. It is a national treasure. Also not a pet.','Thank you to everyone who came to the members’ picnic. The {As} came too, uninvited.','Poll: the {A} is (a) magnificent (b) very magnificent. Results tomorrow.','Spotted a {A} looking dignified? That is the only way they look.','Spotted a {A} near {CITY}? Send us your pictures.','Fact of the day: the {A} is the national animal of {N}. You knew that. We just like saying it.','Our members’ meeting is on {DAY}. Biscuits provided. {Asc} welcome.'],
  minFin:['Income tax stands at {TAXP}. Every {C} is accounted for. Most of them.','The {C} buys {RATE} Meridian standard units today. Steady as she goes.','Met the Treasury team this morning. The spreadsheets are in good spirits.','Reminder: the tax office closes at five. Earlier on Fridays, for reasons I have asked about.'],
  minDef:['{N} fields {BRIG}. We hope never to need them.','Visited the troops today. Excellent tea, firm handshakes.','Our forces stand ready, as ever.','Thank you to every family with someone in uniform.'],
  minFor:['Productive talks with our friends in {X}.','Our door is open to every nation in {RT}.','Diplomacy is mostly listening. I have been listening all week.','Sent a polite note to every embassy in {CAP}. Several replied politely.'],
  minInt:['Crime index at {CRIME} out of 100. We are on it.','Safety in {N} stands at {SAFE} out of 100. We can do better, and we will.','Thank you to every police officer working tonight.','Please lock your bicycles. Yes, both wheels.'],
  minWrk:['Work continues on the {B} in {CITY}. On schedule, more or less.','Every city in {N} deserves good roads. We are getting there.','Inspected a drain today. It was a very good drain.','Planning permission is not a mystery. It is a process. A long one.'],
  minHea:['Life expectancy in {N}: {LIFE} years. Wash your hands.','Education in {N} scores {EDU} out of 100. Read a book this weekend.','Visited a school today. The children asked better questions than the press.','Drink water. That is the whole post.'],
  minCul:['Good luck to every {SPORT} team in {N} this weekend.','Culture in {N} scores {CUL} out of 100. Go and see something.','Tried {DISH} at a local café today. Ten out of ten, as policy requires.','A nation that sings together argues together. Go and sing something.'],
  /* guidance: a citizen's tip that points somewhere useful */
  gFood:['g|Bread is up again at the baker’s in {CITY}. {N} does not grow enough food, simple as.','e|Food supply in {N} covers only {FOODP} of demand. Somebody plant something.'],
  gLand:['*|{K} land credits unspent, apparently. The surveyors in {CITY} are sitting in the pub.','e|{N} has {K} land credits waiting. Land does not claim itself.'],
  gIssue:['g|Still no word from the {L} on “{T}”. It has been over a day.','s|“{T}” has been on the {L}’s desk for a day now. What is the hold-up?'],
  gAsm:['*|The Assembly vote on “{AT}” closes in {WHEN}, and {N} has not voted yet. Come on.'],
  gFleet:['*|{KAc} turned up {PLACE}, {D} hexes from our land. Somebody send a party before it vanishes!'],
  gBlocks:['*|{CITY} has {K} free building {PLOTS}. Build something. Anything. A bench.','b|Imagine what {CITY} could do with {K} empty building {PLOTS}.'],
  gExp:['*|Our explorers have been in the pub for days. There is a whole map out there.'],
  gReady:['*|At war with {X} and our troops are exhausted: readiness {R} of {MAX}. They need a rest before the next push.'],
  gSab:['g|Saboteurs have stalled our convoys from {X} until {TIME}. Somebody look into it.']
};
const fkBankMemo=new Map();
function fkBankHas(bank,tl){const k=bank+'|'+tl;let v=fkBankMemo.get(k);if(v===undefined){v=(FKW[bank]||[]).some(s=>{const w=s.slice(0,s.indexOf('|'));return w==='*'||w.includes(tl);});fkBankMemo.set(k,v);}return v;}
/* building lines, one per kind, said only of a building the author's city really has */
const FK_BLD={theatre:['Saw a play at the Theatre in {CITY}. Three hours, two intervals, one plot.','The Theatre in {CITY} is doing a musical about the tax code. Sold out.'],university:['Students from the University in {CITY} have taken over every café again.','Graduation day at the University in {CITY}. So many hats in the air.'],hospital:['Five stars for the Hospital in {CITY}. The jelly was excellent.','Shout-out to the night nurses at the Hospital in {CITY}. Heroes, all of them.'],
  harbour:['Fresh fish off the boats at the Harbour in {CITY} this morning.','Gulls at the Harbour in {CITY} stole my chips. All of them. In one go.'],market:['The Market Hall in {CITY} on a Saturday: elbows out.','Bought three cheeses at the Market Hall in {CITY}. Went in for bread.'],factory:['The Factory in {CITY} is running a night shift. You can tell from the smell.','Shift change at the Factory in {CITY}. The whole street smells of warm metal.'],
  farm:['The Farm Estates outside {CITY} smell of spring. Well, of something.','Fresh eggs from the Farm Estates outside {CITY}. You can taste the difference.'],sawmill:['Sawdust in my hair from the Sawmill in {CITY} again.','The Sawmill in {CITY} smells of pine all day. Better than my perfume.'],mine:['Shift change at the Iron Mine in {CITY}. Everyone looks like a chimney sweep.','Miners from the Iron Mine in {CITY} have the best pub quiz team in the country.'],
  oilwell:'The Oil Wells near {CITY} are nodding away like they agree with me.',housing:['Got the keys to my flat on the Housing Estates in {CITY}!','The Housing Estates in {CITY} have a residents’ committee. It meets daily. It agrees on nothing.'],barracks:['Bugle at six from the Barracks in {CITY}. Every. Single. Day.','Soldiers from the Barracks in {CITY} helped carry my sofa up three floors. Thank you, lads.'],
  fortress:'Walked the walls of the Fortress in {CITY}. Nobody is getting in. Or out, frankly.',cathedral:['The bells of the Grand Cathedral in {CITY} are very enthusiastic today.','Choir practice at the Grand Cathedral in {CITY}. You can hear it three streets away.'],library:'Lost an afternoon in the Great Library in {CITY}. Found a book about losing afternoons.',
  colossus:'The Colossus in {CITY} has a seagull on its head again.',wall:'The Great Wall looks lovely from {CITY} at sunset.',spaceport:'Rocket launch from the Space Port at {CITY}! Windows rattled.',
  rail:['The 8.15 from the Railway Station in {CITY} is late. The freight, mysteriously, is not.','Waved at the freight trains from the Railway Station in {CITY}. One waved back. I think.'],stadium:['The Stadium in {CITY} is sold out for the {SPORT}.','Got tickets for the Stadium in {CITY}. Row Z. Bring binoculars.'],power:['The Power Station in {CITY} keeps the lights on and my washing grey.','Another chimney day at the Power Station in {CITY}.'],
  airport:['The Airport in {CITY}: one sandwich, the price of the flight.','Planes over {CITY} every ten minutes since the Airport opened. I can tell the types apart now.'],vfarm:'Lettuce from the Vertical Farms in {CITY}. Tastes of the fortieth floor.',fusion:'The Fusion Plant in {CITY} hums like a fridge the size of a mountain.',
  arcology:'Haven’t left the Arcology in {CITY} for a week. Don’t need to. Bit worried about that.',hyperloop:'The Hyperloop Terminal in {CITY}: across the country in twenty minutes, forty at the barrier.',
  orbital:'Waved at the Orbital Habitats from {CITY}. Someone up there probably waved back.',elevator:'The Orbital Elevator at {CITY}: the lift music has reached the chorus.',lunar:'A postcard came from the Lunar Colony. It says “wish you were here”, literally.',
  palace:'Lots of waving from the Royal Palace balcony in {CITY} at noon.',mint:'The Royal Mint in {CITY} is making money. Literally. I asked.',monastery:'Bought honey from the Grand Monastery near {CITY}. The monks drive a hard bargain.',
  oracle:'Asked the Oracle in {CITY} about my love life. Got an invoice.',parliament:'Parliament House in {CITY} is debating until midnight again.',press:'The Free Press Tower in {CITY} has a new front page every hour.',
  collfarm:'The Collective Farm outside {CITY} has met its turnip quota.',culture:'Ballet at the Palace of Culture in {CITY}. Compulsory, and honestly excellent.',secpol:'Walked past the Secret Police Headquarters in {CITY}. Did not look at it. Did not look at it at all.',
  parade:'Tanks on the Parade Square in {CITY} again.',exchange:'The Stock Exchange in {CITY} is up on rumours and down on facts.',freeport:'The Free Port at {CITY} has a warehouse of watches nobody ordered.'};
/* gossip about a minister: only their real traits */
const FK_TRAIT={ambitious:'{MIN} has been very friendly with everyone lately. Very friendly. Ambitious, that one.',beloved:'Everyone loves {MIN}. Even my mother, and she loves nobody.',gaffe:'Give it a day before {MIN} says something unfortunate. Gaffe-prone is putting it kindly.',
  corrupt:'{MIN} is corrupt, everyone knows it, and still the {ROLE}. Saying nothing more.',showman:'If you want a show, follow {MIN}. Never a dull press conference.',eccentric:'{MIN} is my favourite minister and I cannot explain why. Eccentric in the best way.',
  honest:'{MIN} is the only honest one in the cabinet. Don’t tell the others.',workaholic:'{MIN} never stops working. Respect, but also: sleep.',genius:'They say {MIN} did the budget in their head. I believe it.',
  hawk:'{MIN} would declare war on the Moon if it looked at us funny.',dove:'{MIN} could make peace between two cats.',loyal:'{MIN} would follow the {L} off a cliff. Nice, in a way.',penny:'{MIN} reuses tea bags. That is the {ROLE} we deserve.'};

/* ── posts for one nation over a window of time ── */
const FK_DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const FK_ORD=['','first','second','third','fourth','fifth'];
function fkTemp1(v){return v==null?'':(v<-0.5?'−':'')+Math.abs(Math.round(v))+'°C';}
function fkPct(v){return (Math.round(v*10)/10).toFixed(v<10?1:0).replace(/\.0$/,'')+'%';}
function fkTagsOf(x){return (String(x).match(/#[A-Za-z][A-Za-z0-9]{1,30}/g)||[]).filter((v,i,a)=>a.indexOf(v)===i);}
/* the accounts of a nation */
function fkAccounts(F){
  if(F.acc)return F.acc;const x=F.x,n=F.n,acc=new Map(),pal=(n.flag&&n.flag.c)||['#1d6a5c','#f3fbf8','#12292a'],sz=F.cast?F.cast.sz:1;
  const base={nid:F.id,nn:n.name,pal,npc:F.npc};
  if(F.cast)for(const c of F.cast.cit)acc.set(c.k,Object.assign({},base,{k:c.k,nm:c.nm,h:c.h,off:'',bio:c.bio,fol:c.fol,av:c.av,col:c.col,tp:c.tp,tl:c.tl,cit:c}));
  if(!F.npc){const L=fkLeaderAcc(x);L.fol=Math.round(3000*Math.pow(10,sz*0.9));acc.set('L',Object.assign({},base,L));
    for(const pf of PF_KEYS){const m=fkMinAcc(x,pf);if(m){m.fol=Math.round(L.fol*(0.08+0.1*fkU(F.id,pf,'fol')));acc.set(m.k,Object.assign({},base,m));}}
    const f=fkFanAcc(x);f.fol=Math.round(L.fol*0.22);acc.set('F',Object.assign({},base,f));}
  else{const g=fkNpcAcc(x);g.fol=Math.round(8000+(x.n.pop||50)*400);acc.set('G',Object.assign({},base,g));}
  return F.acc=acc;
}
/* the common words for a nation at time t */
function fkVars(F,t,ex){
  const n=F.n,d=new Date(t),D=n.demonym||n.name;
  const v={N:n.name,D,Ds:plural(D),CAP:n.capital,A:n.animal||'otter',As:plural(n.animal||'otter'),DISH:n.dish||'fish stew',SPORT:n.sport||'football',L:n.leader||'Leader',C:n.currency||'crown',Cs:plural(n.currency||'crown'),
    RT:REG.the,PAPER:F.paper,DAY:FK_DAYS[d.getUTCDay()],MOTTO:n.motto||'',DRINK:seedPick(n,'drink',['tea','coffee','cider','beer','kvass','mint lemonade','hot chocolate','buttermilk','plum brandy','sparkling water']).toLowerCase()};v.DISHc=fkCap(v.DISH);v.Asc=fkCap(v.As);v.DRINKc=fkCap(v.DRINK);
  return ex?Object.assign(v,ex):v;
}
/* say a line from a bank: try the lines that suit the author until one has every fact it needs */
let fkLast=null;
function fkPickLine(L,o,vars){const n=L.length;for(let j=0;j<n;j++){const s=L[(o+j)%n],x=fkFill(s.slice(s.indexOf('|')+1),vars);if(x){fkLast={x,L:L.slice((o+j)%n+1).concat(L.slice(0,(o+j)%n)),v:vars};return x;}}return '';}
function fkSay(bank,tl,vars,...k){
  const L=(FKW[bank]||[]).filter(s=>{const w=s.slice(0,s.indexOf('|'));return !tl||w==='*'||w.includes(tl);});if(!L.length)return '';
  return fkPickLine(L,fkH(...k)%L.length,vars);
}
/* everyday lines take turns: the line moves on with every hour and every post, so the same joke does not come round again soon */
function fkSayR(F,t,bank,tl,vars,j){
  const L=(FKW[bank]||[]).filter(s=>{const w=s.slice(0,s.indexOf('|'));return !tl||w==='*'||w.includes(tl);}),n=L.length;if(!n)return '';
  return fkPickLine(L,(fkH(F.id,bank,'base')+Math.floor(t/FK_HR)+(j|0)*Math.floor(n/2))%n,vars);
}
/* a citizen of a temperament, preferring one who lives in a given city at time t */
function fkWho(C,tl,key,t,city){
  const F=C.F;if(!F.cast)return null;let L=F.cast.cit.filter(c=>!tl||c.tl===tl);if(!L.length)L=F.cast.cit;
  if(city){const here=L.filter(c=>{const h=fkHome(F,c,t);return h&&h.id===city.id;});if(here.length)L=here;}
  let tot=0;for(const c of L)tot+=c.w;let u=fkU(F.id,'who',key)*tot;for(const c of L){u-=c.w;if(u<0)return c;}return L[L.length-1];
}
function fkAcc(C,k){return fkAccounts(C.F).get(k)||null;}
function fkMinister(C,pf,t){const F=C.F;if(!F.cab||!F.cab[pf])return null;const m=F.cab[pf];if((m.t||0)>t)return null;return fkAcc(C,'M'+pf);}
/* make a post (and keep it if it falls in the window) */
function fkMk(C,o){
  if(!o||!o.x||!o.a||!isFinite(o.t))return null;const t=Math.round(o.t);if(t<C.F.founded)return null;
  const p={id:(o.nid!=null?o.nid:C.F.id)+':'+o.key,t,nid:o.nid!=null?o.nid:C.F.id,a:o.a,x:o.x,tags:o.tags||fkTagsOf(o.x),topic:o.topic||'',kind:o.kind||'amb',w:o.w||1,go:o.go||null,q:o.q||null,rp:[],ugc:!!o.ugc,city:o.city||'',ref:o.ref||null};
  if(!o.tags)p.tagT=1;if(o.alt)p.alt=o.alt;else if(fkLast&&o.x.startsWith(fkLast.x))p.alt={L:fkLast.L,v:fkLast.v,sfx:o.x.slice(fkLast.x.length)};fkLast=null;
  if(o.parent){p.parent=o.parent;return p;}
  if(t>=C.from&&t<C.to&&!C.seen.has(p.id)){C.seen.add(p.id);C.out.push(p);}
  return p;
}
function fkAt(t0,key,j,lo,hi){return t0+Math.round((lo+(hi-lo)*fkU(key,j,'dt'))*FK_MIN);}
/* replies under a post: short reactions, kept with their parent */
function fkReplies(C,p,k,bal,key){
  if(!p||!C.F.cast)return;
  const used=new Set([p.a.k]);for(let j=0;j<k;j++){let c=null;for(let g=0;g<4&&(!c||used.has(c.k));g++)c=fkWho(C,'',key+':rp'+j+':'+g,p.t);if(!c||used.has(c.k))continue;used.add(c.k);
    const u=fkU(key,'rs',j),pos=c.tl==='b'?0.85:c.tl==='g'?0.1:0.5+0.35*bal,bank=u<pos*0.8?'repPos':u>1-(1-pos)*0.8?'repNeg':'repNeu';
    const B=FKW[bank],i=fkH(key,'rl',j)%B.length,x=B[i];
    const r=fkMk(C,{key:key+':r'+j,t:fkAt(p.t,key,'r'+j,2+j*4,40+j*25),a:fkAcc(C,c.k),x,kind:'reply',parent:p.id,alt:{L:B.slice(i+1).concat(B.slice(0,i))}});if(r){r.to=p.a.h;p.rp.push(r);}}
}
/* the decisions: several reactions within minutes of each answer, more for bigger effects */
function fkEffects(e){
  const good=[],bad=[],all=[];
  for(const k of STAT_KEYS){const d=e[k];if(typeof d!=='number'||!d)continue;all.push([k,d]);const g=STATS[k].g;const ph=FK_GOOD[k][d>0?0:1];
    if(g>0?d>0:g<0?d<0:(k==='tax'?d<0:false))good.push([k,d,ph]);else if(g>0?d<0:g<0?d>0:(k==='tax'?d>0:false))bad.push([k,d,ph]);}
  const by=(a,b)=>Math.abs(b[1])-Math.abs(a[1]);good.sort(by);bad.sort(by);all.sort(by);
  return {good,bad,all};
}
function fkIssuePosts(C){
  const F=C.F,n=F.n;
  for(const a of n.answered||[]){
    if(!a||!isFinite(a.t)||a.t<C.from-12*FK_HR||a.t>=C.to||a.t<F.founded)continue;
    const is=ISSUE_BY_ID[a.id];if(!is)continue;
    const T=fkTitle(is,n),TAG=fkTag(T),key='iss:'+a.id+':'+a.t,V=fkVars(F,a.t,{T,TAG});
    if(a.o<0){C.ev.push({t:a.t,w:0.5});if(C.lite||fkU(key,'dis')>0.45)continue;const tl=['g','w','u'][fkH(key,'dt')%3],c=fkWho(C,tl,key,a.t);
      if(c)fkMk(C,{key,t:fkAt(a.t,key,0,5,90),a:fkAcc(C,c.k),x:fkSay('dismiss',tl,V,key),kind:'iss',w:1,topic:T,go:null});continue;}
    const opt=is.o[a.o];if(!opt||!a.fx)continue;
    const e=opt.e||{},E=fkEffects(e),pols=Object.keys(e.p||{}).filter(k=>POLICIES[k]),bud=Object.entries(e.b||{}).filter(([k,v])=>v&&BUDGET.some(b=>b[0]===k)).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));
    const mag=E.all.reduce((s,q)=>s+Math.abs(q[1]),0)+5*pols.length+0.5*bud.reduce((s,q)=>s+Math.abs(q[1]),0),w=clamp(2+mag/4,2,10);
    C.ev.push({t:a.t,w,tag:TAG});
    const fx=fkStrip(a.fx),gl=E.good.slice(0,2).map(q=>q[2]),bl=E.bad.slice(0,2).map(q=>q[2]);
    Object.assign(V,{fx,Fx:fkCap(fx),GOOD:list(gl),Good:fkCap(list(gl)),BAD:list(bl),Bad:fkCap(list(bl)),EFFECTS:E.all.slice(0,3).map(([k,d])=>STATS[k].n+(d>0?' up':' down')).join(', '),PET:fkH(key,'pet')%2?'dog':'cat'});
    const R=C.lite?2:clamp(2+Math.floor(mag/3),3,9),plan=[],go={act:'go',v:'nation',l:'Recent legislation'};
    const bal=(E.good.length-E.bad.length)/Math.max(1,E.good.length+E.bad.length);
    plan.push(()=>{const c=fkWho(C,'r',key,a.t);const p=c&&fkMk(C,{key:key+':rep',t:fkAt(a.t,key,1,1,4),a:fkAcc(C,c.k),x:fkSay('issRep','r',V,key),kind:'iss',w,topic:T});if(p)fkReplies(C,p,C.lite?1:clamp(Math.floor(R/2),1,4),bal,key);return p;});
    const pf=FK_PF_OF[is.c]||'int';
    plan.push(()=>{const m=fkMinister(C,pf,a.t);if(!m)return null;V.MIN=m.nm;return fkMk(C,{key:key+':min',t:fkAt(a.t,key,2,6,25),a:m,x:fkSay(gl.length?'issMinGood':'issMinPlain','',V,key,'m'),kind:'iss',w,topic:T});});
    if(gl.length)plan.push(()=>{const tl=fkH(key,'gt')%3?'b':'e',c=fkWho(C,tl,key+'g',a.t);return c&&fkMk(C,{key:key+':good',t:fkAt(a.t,key,3,3,50),a:fkAcc(C,c.k),x:fkSay('issGood',tl,V,key,'g'),kind:'iss',w,topic:T});});
    if(bl.length)plan.push(()=>{const tl=fkH(key,'bt')%4?'g':'u',c=fkWho(C,tl,key+'b',a.t),tax=(e.tax||0)>0&&tl==='g'&&fkU(key,'tx')<0.5;return c&&fkMk(C,{key:key+':bad',t:fkAt(a.t,key,4,5,70),a:fkAcc(C,c.k),x:fkSay(tax?'issTax':'issBad',tl,V,key,'b'),kind:'iss',w,topic:T});});
    plan.push(()=>{const c=fkWho(C,'w',key+'w',a.t);return c&&fkMk(C,{key:key+':wit',t:fkAt(a.t,key,5,10,120),a:fkAcc(C,c.k),x:fkSay('issWit','w',V,key,'w'),kind:'iss',w,topic:T});});
    pols.slice(0,2).forEach((pk,j)=>plan.push(()=>{const on=!!e.p[pk],tl='bgwer'.charAt(fkH(key,pk)%5),c=fkWho(C,tl,key+pk,a.t);V.POL=POLICIES[pk][0];
      return c&&fkMk(C,{key:key+':p:'+pk,t:fkAt(a.t,key,'p'+j,8,90),a:fkAcc(C,c.k),x:fkSay(on?'polOn':'polOff',tl,V,key,pk),kind:'iss',w,topic:POLICIES[pk][0],ref:{pol:pk,on}});}));
    if(E.all.length)plan.push(()=>{const c=fkWho(C,'e',key+'e',a.t);return c&&fkMk(C,{key:key+':exp',t:fkAt(a.t,key,6,20,150),a:fkAcc(C,c.k),x:fkSay('issExp','e',V,key,'e'),kind:'iss',w,topic:T});});
    plan.push(()=>{const m=F.cab&&F.cab[pf];if(!m||!m.tr||!m.tr.length||(m.t||0)>a.t)return null;const tr=m.tr[fkH(key,'tr')%m.tr.length],c=fkWho(C,'s',key+'s',a.t);if(!c||!FK_TRAIT[tr])return null;
      return fkMk(C,{key:key+':gos',t:fkAt(a.t,key,7,15,180),a:fkAcc(C,c.k),x:fkFill(FK_TRAIT[tr],{...V,MIN:m.nm,ROLE:PF[pf][2]})+' '+TAG,kind:'iss',w,topic:T});});
    if(mag>=8)plan.push(()=>{const c=fkWho(C,'u',key+'u',a.t);return c&&fkMk(C,{key:key+':unc',t:fkAt(a.t,key,8,30,200),a:fkAcc(C,c.k),x:fkSay('issUncle','u',V,key,'u'),kind:'iss',w,topic:T});});
    if(bud.length)plan.push(()=>{const [bk,bv]=bud[0],B=BUDGET.find(b=>b[0]===bk),tl=bv>0?'bge'.charAt(fkH(key,'bd')%3):'gbe'.charAt(fkH(key,'bd')%3),c=fkWho(C,tl,key+'d',a.t);
      Object.assign(V,{DEPT:B[1],SHARE:fkPct(F.bud(bk))});return c&&fkMk(C,{key:key+':bud',t:fkAt(a.t,key,9,20,160),a:fkAcc(C,c.k),x:fkSay(bv>0?'budUp':'budDown',tl,V,key,'d'),kind:'iss',w,topic:B[1]});});
    let made=0;for(const f of plan){if(made>=R)break;try{if(f())made++;}catch(err){}}
  }
}
/* the cities: founded, building, built */
function fkCityPosts(C){
  const F=C.F;if(F.npc)return;
  for(const c of F.cities){
    const V=fkVars(F,c.t,{CITY:c.nm,LAND:landName(c.c),TAG:fkTag(c.nm)});
    if(!c.cap&&c.t>=C.from-6*FK_HR&&c.t<C.to){const key='city:'+c.id+':'+c.t;C.ev.push({t:c.t,w:5,tag:V.TAG});
      ['r','b','w','g','s'].slice(0,C.lite?1:3+fkH(key)%2).forEach((tl,j)=>{const a=fkWho(C,tl,key+j,c.t);if(a)fkMk(C,{key:key+':'+j,t:fkAt(c.t,key,j,j?4:1,j?120:5),a:fkAcc(C,a.k),x:fkSay('city',tl,V,key,j),kind:'city',w:5,topic:c.nm,city:c.nm,ref:{city:c.nm}});});}
    for(const b of c.b){
      const B=BUILDINGS[b.k],won=!!B.w,key='b:'+c.id+':'+b.k+':'+b.d,Vb={...V,B:B.n,DUE:fkTime(b.d)};
      if(b.s>=C.from-6*FK_HR&&b.s<C.to&&b.d-b.s>=30*FK_MIN){C.ev.push({t:b.s,w:1.5});
        const tl='gsrb'.charAt(fkH(key,'c')%4),a=fkWho(C,tl,key+'c',b.s,c);if(a&&(!C.lite||won))fkMk(C,{key:key+':c',t:fkAt(b.s,key,'c',5,90),a:fkAcc(C,a.k),x:fkSay('con',tl,Vb,key),kind:'bld',w:1.5,topic:c.nm,city:c.nm,ref:{city:c.nm,b:b.k}});}
      if(b.d>=C.from-6*FK_HR&&b.d<C.to&&b.d<=C.now){const w=won?6:3;C.ev.push({t:b.d,w,tag:V.TAG});
        const k=C.lite?1:won?4:2;for(let j=0;j<k;j++){const tl=won?'rbwe'.charAt(j%4):'rbgws'.charAt((fkH(key)+j)%5),a=fkWho(C,tl,key+j,b.d,c);
          if(a)fkMk(C,{key:key+':'+j,t:fkAt(b.d,key,j,j?6:2,j?150:20),a:fkAcc(C,a.k),x:fkSay(won?'won':'bld',tl,Vb,key,j),kind:'bld',w,topic:c.nm,city:c.nm,ref:{city:c.nm,b:b.k}});}
        if(!C.lite){const m=fkMinister(C,'wrk',b.d);if(m&&fkU(key,'mw')<0.6)fkMk(C,{key:key+':min',t:fkAt(b.d,key,'m',10,60),a:m,x:fkFill('Another one finished: the {B} in {CITY}. Public Works delivers. {TAG}',Vb),kind:'bld',w,topic:c.nm,city:c.nm,ref:{city:c.nm,b:b.k}});}
        if(won&&!C.lite){const L=fkAcc(C,'L');if(L)fkMk(C,{key:key+':ldr',t:fkAt(b.d,key,'l',15,90),a:L,x:fkFill('From the {L}’s office: the {B} in {CITY} is complete. Thank you to everyone who built it. {TAG}',Vb),kind:'bld',w,topic:c.nm,city:c.nm,ref:{city:c.nm,b:b.k}});}}
    }
  }
}
/* the record's log: wars, peace, trade, alliances, milestones, the Games, discoveries, the cabinet */
const FK_LOGW={war:9,npcwar:8,peace:7,conq:6,lost:6,trade:4,tradeend:3,aljoin:5,alfound:5,alleave:4,mile:6,games:6,host:6,hostwin:6,disc:5,sack:4,leader:6,retire:5,resign:5,cat:5,flag:3,rec:3,cityren:3,capmove:7,caught:6,move:7,settle:6,found:6};
function fkLogPosts(C){
  const F=C.F,n=F.n,seenConq=new Set();if(F.npc)return;
  const hasSettle=(n.log||[]).some(l=>l&&l.k==='settle');
  for(const l of n.log||[]){
    if(!l||!isFinite(l.t)||l.t<C.from-12*FK_HR||l.t>=C.to)continue;
    let k=l.k;if(!FK_LOGW[k])continue;if(k==='found'&&hasSettle)continue;if(k==='found'||k==='settle')k='found';
    const X=(()=>{const y=l.a&&findNation(l.a);return y?y.n.name:(l.b||'');})();
    let key='log:'+l.k+':'+l.t+':'+(l.a||''),bank=k,ex={X},tag='',topic='',go=null,tls=['r','b','g','w'],ldr='';
    switch(k){
      case 'found':ex.LAND=l.a||landName(cellOf(n.loc));tag=fkTag('Hello '+n.name);tls=['r','b','w','g','s'];go={act:'go',v:'nation',l:'Your nation'};break;
      case 'war':tag=fkTag(X+' War');tls=['r','g','b','u','w'];go={act:'go',v:'map',l:'Open the map'};break;
      case 'npcwar':bank='warOn';ex.X=l.b||X;tag=fkTag((l.b||X)+' War');tls=['r','g','b','u'];go={act:'go',v:'map',l:'Open the map'};break;
      case 'peace':tag=fkTag('Peace '+X);tls=['r','b','g','w'];ldr='From the {L}’s office: peace with {X}. Thank you to everyone who served. {TAG}';break;
      case 'conq':case 'lost':{const dk=k+':'+l.a+':'+Math.floor(l.t/(6*FK_HR));if(seenConq.has(dk))continue;seenConq.add(dk);key='log:'+dk;ex.LAND=l.fx||'the border';tag=fkTag(X+' War');tls=k==='conq'?['r','b','g']:['r','g','u'];break;}
      case 'trade':case 'tradeend':tag=fkTag(X+' Trade');tls=k==='trade'?['r','b','e']:['r','g'];go={act:'go',v:'trade',l:'Open Trade'};break;
      case 'aljoin':case 'alfound':case 'alleave':ex.AL=l.b||'';tag=fkTag(l.b||'Alliance');tls=k==='alleave'?['r','g']:['r','b','u','w'];break;
      case 'mile':ex.MILE=l.a||'';ex.TITLE=l.b||'';tag=fkTag(n.name+' '+(l.a||'')).slice(0,23);tls=['r','b','w','e'];ldr='From the {L}’s office: {MILE} {Ds}. Thank you, every one of you. {TAG}';if(l.b)bank='title';break;
      case 'games':ex.GAMES=l.a||'';ex.MEDAL=l.fx||'';tag=fkTag(n.name+' Medal');tls=['r','b','w'];go={act:'go',v:'games',l:'The Games'};break;
      case 'host':case 'hostwin':bank='host';ex.GAMES=l.a||'';tag=fkTag(l.a||'Games');tls=['r','b','g'];break;
      case 'disc':ex.SITE=(()=>{try{return siteName(+l.a);}catch(e){return '';}})();tag=fkTag(ex.SITE||'Discovery');tls=['r','b','u'];go={act:'go',v:'explore',l:'Expeditions'};break;
      case 'sack':ex.ROLE=l.a;ex.NAME=l.b;tag=fkTag(l.b||'Cabinet');tls=['r','s','w'];break;
      case 'leader':ex.TITLE=l.a;ex.NAME=l.b;tag=fkTag((l.a||'')+' '+(l.b||''));tls=['r','b','g'];break;
      case 'retire':case 'resign':ex.ROLE=l.a;ex.OLD=l.b;ex.NEW=l.fx;tag=fkTag(l.fx||l.b||'Cabinet');tls=['r','s'];break;
      case 'cat':ex.CA=l.a;ex.CB=l.b;tag=fkTag(l.b||'');tls=['e','w'];break;
      case 'flag':tag=fkTag('New Flag');tls=['b','g','w'];break;
      case 'provon':ex.K=l.a;ex.TERMS=String(l.b||'provinces').toLowerCase();tag=fkTag(n.name+' '+(l.b||''));tls=['r','b','w','g','e'];break;
      case 'govnew':case 'govsack':ex.PROV=l.a;ex.GOV=l.b;ex.GT=prvLtLog(n,l.a,l.b);ex.GTL=prvLow(ex.GT);tag=fkTag(l.a||ex.GT);tls=k==='govsack'?['r','s','g','w']:['r','b','w','s'];break;
      case 'rec':ex.LAND=l.fx;ex.K=l.a==='1'?'a hex':(l.a+' hexes');tag=fkTag(l.fx||'Land');tls=['r','w'];break;
      case 'capmove':ex.OLD=l.a;ex.NEW=l.b;tag=fkTag(l.b||'');tls=['r','b','g','w'];break;
      case 'cityren':ex.OLD=l.b;ex.NEW=l.a;tag=fkTag(l.a||'');tls=['r','g'];break;
      case 'caught':tag=fkTag('Spy '+X);tls=['r','s','u'];go={act:'go',v:'intel',l:'Intelligence'};break;
      case 'move':ex.RT=REG.the;tag=fkTag('Hello '+REG.name);tls=['r','w'];break;
    }
    {const fb=skFkSafe(l);if(fb){bank=fb[0];tls=fb[1];ex.NAME=l.b;ex.ROLE=l.k==='sack'?l.a:(l.k==='govsack'?prvLtLog(n,l.a,l.b)+' of ':'Mayor of ')+l.a;if(!tag)tag=fkTag(l.b||'Cabinet');}}
    const w=FK_LOGW[l.k]||3,V=fkVars(F,l.t,Object.assign({TAG:tag},ex));C.ev.push({t:l.t,w,tag});
    const take=C.lite?1:Math.min(tls.length,w>=6?4:w>=4?3:2);
    for(let j=0;j<take;j++){const tl=tls[j],c=fkWho(C,tl,key+j,l.t);if(!c)continue;fkMk(C,{key:key+':'+j,t:k==='found'?l.t+j*8000:fkAt(l.t,key,j,j?3:0,j?(w>=6?100:60):6),a:fkAcc(C,c.k),x:fkSay(bank,tl,V,key,j),kind:'log',w,topic:topic||tag.replace(/^#/,''),go:j?null:go,tags:tag?[tag]:undefined});}
    if(ldr&&!C.lite){const L=fkAcc(C,'L');if(L)fkMk(C,{key:key+':ldr',t:fkAt(l.t,key,'l',8,45),a:L,x:fkFill(ldr,V),kind:'log',w});}
    if(k==='war'||k==='npcwar'||k==='found'){const f=fkAcc(C,'F');if(f&&!C.lite)fkMk(C,{key:key+':fan',t:k==='found'?l.t+40000:fkAt(l.t,key,'f',10,120),a:f,x:fkFill(k==='found'?'The {A} has been named the national animal of {N}. We are delighted. {TAG}':'The {As} are hiding under the sofa. Please stay safe, everyone. {TAG}',V),kind:'log',w});}
    if(k==='war'&&!C.lite){const m=fkMinister(C,'def',l.t);if(m&&C.now-l.t<12*FK_HR)fkMk(C,{key:key+':def',t:fkAt(l.t,key,'d',5,40),a:m,x:fkFill('Our forces are ready. {N} fields {BRIG}. {TAG}',{...V,BRIG:brig(n)}),kind:'log',w});}
  }
}
/* the museum, honours, space, the belt and fleeting finds */
function fkMiscPosts(C){
  const F=C.F,n=F.n;if(F.npc)return;const inW=t=>isFinite(t)&&t>=C.from-12*FK_HR&&t<C.to;
  try{if(n.coll&&typeof n.coll==='object')for(const id of Object.keys(n.coll)){const t=n.coll[id],a=COL_BY_ID[id];if(!a||!inW(t)||t===n.colB)continue;const key='col:'+id,item=(()=>{try{return colIn(a,n);}catch(e){return a.n;}})(),V=fkVars(F,t,{ITEM:item,TAG:'#MuseumOfProgress'});
    C.ev.push({t,w:3,tag:V.TAG});const tl='rbw'.charAt(fkH(key)%3),c=fkWho(C,tl,key,t);if(c)fkMk(C,{key,t:fkAt(t,key,0,5,120),a:fkAcc(C,c.k),x:fkSay('museum',tl,V,key),kind:'misc',w:3,topic:'Museum of Progress',go:{act:'go',v:'museum',l:'The Museum'}});}}catch(e){}
  try{if(n.ach&&typeof n.ach==='object')for(const id of Object.keys(n.ach)){const t=n.ach[id],a=ACH_BY_ID[id];if(!a||a.sec||!inW(t)||!(a.t==='g'||a.t==='p'))continue;const key='ach:'+id,V=fkVars(F,t,{ACH:a.n,TAG:fkTag(a.n)});
    C.ev.push({t,w:3,tag:V.TAG});const tl=fkH(key)%2?'r':'b',c=fkWho(C,tl,key,t);if(c)fkMk(C,{key,t:fkAt(t,key,0,5,90),a:fkAcc(C,c.k),x:fkSay('ach',tl,V,key),kind:'misc',w:3,topic:'Achievements',go:{act:'go',v:'achievements',l:'Achievements'}});}}catch(e){}
  try{if(n.sp&&typeof SPB!=='undefined')for(const id of ['moon','mars']){const o=n.sp[id];if(!o||!inW(o.t))continue;const col=spColony(SPB[id],o),key='sp:'+id+':'+o.t,V=fkVars(F,o.t,{COL:col&&col.nm?col.nm:'',TAG:fkTag(n.name+' '+(id==='moon'?'Moon':'Mars'))});
    C.ev.push({t:o.t,w:7,tag:V.TAG});['r','b','w'].slice(0,C.lite?1:3).forEach((tl,j)=>{const c=fkWho(C,tl,key+j,o.t);if(c)fkMk(C,{key:key+':'+j,t:fkAt(o.t,key,j,j?5:1,j?90:6),a:fkAcc(C,c.k),x:fkSay(id,tl,V,key,j),kind:'misc',w:7,topic:id==='moon'?'The Moon':'Mars',go:j?null:{act:'go',v:'space',l:'Open Space'}});});}}catch(e){}
  try{const b=n.belt;if(b&&isFinite(b.v)){const SHIP=b.nm||'expedition ship',arr=b.v+BT_VOY_D*DAY;for(const [t,bank] of [[b.v,'belt'],[arr,'beltArr']]){if(!inW(t)||t>C.now)continue;const key='bt:'+bank+':'+t,V=fkVars(F,t,{SHIP,TAG:fkTag(SHIP)});
      C.ev.push({t,w:6,tag:V.TAG});['r','b','w'].slice(0,C.lite?1:bank==='belt'?3:2).forEach((tl,j)=>{const c=fkWho(C,tl,key+j,t);if(c)fkMk(C,{key:key+':'+j,t:fkAt(t,key,j,j?5:1,j?90:6),a:fkAcc(C,c.k),x:fkSay(bank,tl,V,key,j),kind:'misc',w:6,topic:'The belt',go:j?null:{act:'go',v:'space',l:'Open Space'}});});}}}catch(e){}
  try{if(typeof flClaims==='function'){const E=flClaims().mine.get(F.id)||[];for(const e of E){if(!(e.place>0)||!inW(e.a)||e.a>C.now)continue;const K=flKindOf(e.site),key='fl:'+e.site.key,V=fkVars(F,e.a,{KA:K.a,KAc:fkCap(K.a),PLACE:placePhrase(e.site.c),ORD:FK_ORD[e.place],TAG:fkTag(K.n)});
    C.ev.push({t:e.a,w:3,tag:V.TAG});const c=fkWho(C,e.first?'b':'r',key,e.a);if(c)fkMk(C,{key,t:fkAt(e.a,key,0,1,20),a:fkAcc(C,c.k),x:fkSay(e.first?'flFirst':'flClaim',c.tl,V,key),kind:'misc',w:3,topic:K.n});}}}catch(e){}
  /* blockades of the nation's sea lanes */
  try{for(const d of economy().active){if(d.a!==F.id&&d.b!==F.id||!d.blk||d.sus||!inW(d.blk.since))continue;const t=d.blk.since,X=nameOf(d.a===F.id?d.b:d.a),BY=nameOf(d.blk.by),key='blk:'+d.id+':'+t,V=fkVars(F,t,{X,BY,TAG:fkTag(BY+' Blockade')});
    C.ev.push({t,w:5,tag:V.TAG});['r','g','e','b'].slice(0,C.lite?1:2).forEach((tl,j)=>{const bank=d.blk.esc?'blkEsc':'blk',c=fkWho(C,tl,key+j,t);const x=c&&fkSay(bank,c.tl,V,key,j);if(x)fkMk(C,{key:key+':'+j,t:fkAt(t,key,j,j?8:2,j?90:15),a:fkAcc(C,c.k),x,kind:'log',w:5,topic:'Trade',go:j?null:{act:'go',v:'trade',l:'Open Trade'}});});}}catch(e){}
  /* the Delegate's chair */
  try{for(const d of asmTermsOf(n,F.id)){if(!d||d.r!==REG.id||d.f||!inW(d.t))continue;const key='del:'+d.t+':'+(d.on?1:0),V=fkVars(F,d.t,{RN:REG.name.replace(/^The /,''),TAG:'#'+fkCamel(REG.name.replace(/^The /,''),14)+'Assembly'});
    C.ev.push({t:d.t,w:5,tag:V.TAG});(d.on?['r','b','w']:['r','g']).slice(0,C.lite?1:3).forEach((tl,j)=>{const c=fkWho(C,tl,key+j,d.t);if(c)fkMk(C,{key:key+':'+j,t:fkAt(d.t,key,j,j?4:1,j?80:8),a:fkAcc(C,c.k),x:fkSay(d.on?'del':'delOff',c.tl,V,key,j),kind:'log',w:5,topic:'The Assembly',go:j?null:{act:'go',v:'assembly',l:'The Assembly'}});});}}catch(e){}
  /* covert operations against the nation: exposed spies, and scandals as gossip */
  if(F.me)try{if(typeof cvAgainst==='function')for(const e of cvAgainst(n,7)){const t=e.op.t;if(!inW(t)||t>C.now)continue;const key='cv:'+e.key,X=e.bn||'abroad';
    if(e.ex){const V=fkVars(F,t,{X,TAG:fkTag('Spy '+X)});C.ev.push({t,w:5,tag:V.TAG});['r','g','s'].slice(0,C.lite?1:2).forEach((tl,j)=>{const c=fkWho(C,tl,key+j,t);if(c)fkMk(C,{key:key+':'+j,t:fkAt(t,key,j,j?5:2,j?100:20),a:fkAcc(C,c.k),x:fkSay('spyIn',c.tl,V,key,j),kind:'log',w:5,topic:'Spies'});});}
    else if(e.ok&&e.op.k==='s'){const V=fkVars(F,t,{TAG:'#Scandal'});C.ev.push({t,w:3,tag:V.TAG});const tl='sur'.charAt(fkH(key)%3),c=fkWho(C,tl,key,t);if(c)fkMk(C,{key,t:fkAt(t,key,0,20,180),a:fkAcc(C,c.k),x:fkSay('scandal',c.tl,V,key),kind:'log',w:3,topic:'Scandal'});}}}catch(e){}
  /* platinum strikes in the asteroid belt */
  try{if(n.belt&&typeof btWorld==='function'){const W=btWorld(C.now),a=W.nats.find(q=>q.id===F.id);if(a)for(const st of a.strikes){if(!inW(st.t)||st.t>C.now)continue;const key='pt:'+st.x+':'+st.t,ROCK=btName(st.x,W),V=fkVars(F,st.t,{ROCK,SHIP:st.ship||n.belt.nm||'expedition ship',TAG:'#PlatinumStrike'});
    C.ev.push({t:st.t,w:6,tag:V.TAG});['r','b','w'].slice(0,C.lite?1:3).forEach((tl,j)=>{const c=fkWho(C,tl,key+j,st.t);if(c)fkMk(C,{key:key+':'+j,t:fkAt(st.t,key,j,j?4:1,j?90:10),a:fkAcc(C,c.k),x:fkSay('plat',c.tl,V,key,j),kind:'misc',w:6,topic:'The belt',go:j?null:{act:'go',v:'space',l:'Open Space'}});});}}}catch(e){}
  if(F.me&&!C.lite&&!C.quick)try{if(typeof flSpawns==='function'){const T=territory(),mi=T.byId[F.id];if(mi!==undefined){const D=flDist(T,mi),rg=flRange(n);
    for(const s of flSpawns(Math.max(C.from-6*FK_HR,F.founded),Math.min(C.to,C.now))){const d=D[s.c],K0=flKindOf(s);if(d<0||d>rg||(d>rg/2&&(K0.nw||0)<6))continue;const K=K0,key='fln:'+s.key,V=fkVars(F,s.b,{KA:K.a,KAc:fkCap(K.a),PLACE:placePhrase(s.c),D:String(d),TAG:fkTag(K.n)});
      if(fkU(key,'say')<0.45)continue;const tl='rrwbgsu'.charAt(fkH(key)%7),c=fkWho(C,tl,key,s.b);if(c)fkMk(C,{key,t:fkAt(s.b,key,0,3,40),a:fkAcc(C,c.k),x:fkSayR(F,s.b,'flNear',c.tl,V,fkH(key)%5),kind:'misc',w:2,topic:K.n,go:{act:'fl-map',k:s.key,l:'Show on the map'}});}}}}catch(e){}
}
/* the leader's own peeps, and the citizens' answers: warmer when the government is popular, and it depends what about */
const FK_REPLY={
  pos:['Well said, {L}.','Couldn’t agree more.','This is why I voted for you. Well, I would have.','Love this.','Yes! Finally someone says it.','Printing this and putting it on the fridge.'],
  neg:['With respect, {L}: no.','Fix my street first.','Did your press office write this?','Ratioed by a pensioner. Me. I am the pensioner.','This aged badly in four minutes.','We will remember this at the next election.'],
  neu:['Interesting.','Is this an official statement?','Context, please, {L}.','Bold of you to post this on a {DAY}.','Who is running this account?','Noted.'],
  tax:['And the taxes, {L}? Talk about the taxes.','Lower my taxes and I will like every post you make.'],
  animal:['The {As} would approve.','Correct opinion about the {A}.'],
  dish:['Now I want {DISH}.','{DISH} for everyone! Vote {L}!'],
  war:['Bring them home safe.','Stand firm.','Is this a good time to be posting?'],
  sport:['Come on, {N}!','Only if you come to a {SPORT} match yourself.'],
  dip:['Tell {X}, {L}!','Careful, {L}. {X} reads Flock too.','Diplomacy by peep. Bold.','Is this the official position on {X}?','Please do not start anything with {X} before the weekend.','Finally someone said it to {X}.','The embassy in {X} is going to have a long day.','Was this cleared with the Foreign Office?']
};
function fkLeaderPosts(C){
  const F=C.F,n=F.n;if(F.npc||!Array.isArray(n.flk))return;const L=fkAcc(C,'L');if(!L)return;
  for(const q of n.flk){if(!q||!isFinite(q.t)||q.t<C.from-6*FK_HR||q.t>=C.to||fkStruck(F.id,q.t))continue;
    const key='me:'+q.t,p=fkMk(C,{key,t:q.t,a:L,x:q.x,kind:'me',w:4,ugc:true,topic:''});C.ev.push({t:q.t,w:2});if(!p)continue;
    if(q.r)p.re=q.r;if(q.q)p.qt=q.q;if(q.m)p.mn=q.m;
    const s=fkStatsAt(F,q.t),ap=fkApproval(s)/100,low=q.x.toLowerCase(),V=fkVars(F,q.t);
    const tg=q.r||q.q,ox=tg&&tg.n!==F.id?findNation(tg.n):null;
    let topic='';if(ox&&!ox.npc&&ox.n){V.X=ox.n.name;topic=fkWarsAt(F,q.t).some(w=>w.id===ox.id)?'war':'dip';}else if(/\btax/.test(low))topic='tax';else if(low.includes(String(n.animal||'').toLowerCase())&&n.animal)topic='animal';else if(n.dish&&low.includes(n.dish.toLowerCase()))topic='dish';else if(/\bwar\b|\barmy\b|\btroops?\b/.test(low))topic='war';else if(low.includes((n.sport||'football').toLowerCase()))topic='sport';
    const k=2+fkH(key,'n')%4;
    const used=new Set();for(let j=0;j<k;j++){let c=null;for(let g=0;g<4&&(!c||used.has(c.k));g++)c=fkWho(C,'',key+'r'+j+':'+g,q.t+FK_MIN);if(!c||used.has(c.k))continue;used.add(c.k);let mood=c.tl==='b'?0.85:c.tl==='g'?0.2:ap;if(topic==='tax')mood=s.tax>=35?mood*0.5:mood+0.2;if(topic==='animal'||topic==='dish')mood+=0.25;
      const u=fkU(key,'m',j),bank=topic&&fkU(key,'tp',j)<0.45?topic:u<mood*0.85?'pos':u>0.85-mood*0.3?'neg':'neu',arr=FK_REPLY[bank],i=fkH(key,'x',j)%arr.length,x=fkFill(arr[i],V);
      const r=fkMk(C,{key:key+':r'+j,t:fkAt(q.t,key,'r'+j,1+j*3,12+j*14),a:fkAcc(C,c.k),x,kind:'reply',parent:p.id,alt:{L:arr.slice(i+1).concat(arr.slice(0,i)),v:V}});if(r){r.to=L.h;p.rp.push(r);}}
  }
}

/* no account says the same thing twice in the window: a repeat takes the next line of its bank that it has not used, or goes */
const fkNormX=x=>String(x).toLowerCase().replace(/#[a-z0-9]+/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function fkDedupe(list){
  const items=[];for(const p of list){if(!p.ugc)items.push(p);for(const r of p.rp||[])items.push(r);}
  items.sort((a,b)=>a.t-b.t||(a.id<b.id?-1:a.id>b.id?1:0));
  const seen=new Map(),gone=new Set();let swaps=0;
  for(const p of items){
    const k=(p.nid||'R')+'|'+p.a.k;let S=seen.get(k);if(!S){S=new Set();seen.set(k,S);}let n0=fkNormX(p.x);
    if(S.has(n0)){let nx='';if(p.alt)for(const raw of p.alt.L){const s=/^[*a-z]+\|/.test(raw)?raw.slice(raw.indexOf('|')+1):raw,x=p.alt.v?fkFill(s,p.alt.v):s;if(!x)continue;const y=x+(p.alt.sfx||'');if(S.has(fkNormX(y)))continue;nx=y;break;}
      if(!nx){gone.add(p);continue;}p.x=nx;if(p.tagT)p.tags=fkTagsOf(nx);n0=fkNormX(nx);swaps++;}
    S.add(n0);
  }
  if(gone.size){for(const p of list)if(p.rp&&p.rp.length)p.rp=p.rp.filter(r=>!gone.has(r));}
  return {list:gone.size?list.filter(p=>!gone.has(p)):list,swaps,gone:gone.size};
}

/* ── everyday chatter: every hour a few citizens post, more when things are happening, more in a big nation ── */
function fkRateBase(F){return clamp(0.8+0.3*Math.log10(1+Math.max(0,F.pop)),0.8,2.6);}
function fkAmbient(C){
  const F=C.F;if(!F.cast)return;const base=fkRateBase(F)*(C.lite?0.3:1);
  const h0=Math.floor(C.from/FK_HR),h1=Math.floor((C.to-1)/FK_HR);C.rate=C.rate||[];
  for(let h=h0;h<=h1;h++){
    const hs=h*FK_HR;if(hs+FK_HR<=F.founded)continue;
    let W=0;for(const e of C.ev)if(e.t>=hs-8*FK_HR&&e.t<hs)W+=e.w;
    const rate=base*(0.6+Math.min(1.4,W/12)),k=Math.floor(rate)+(fkU(F.id,'amb',h)<rate%1?1:0);C.rate.push([hs,rate]);
    const used=new Set();for(let j=0;j<k;j++){const t=hs+Math.floor(fkU(F.id,'at',h,j)*FK_HR);if(t<F.founded||t<C.from||t>=C.to)continue;try{fkChat(C,t,h+':'+j,used);}catch(e){}}
  }
  /* the officials: a minister every eight hours or so, the fan club twice a day */
  if(!C.lite&&!F.npc)for(let s=Math.floor(C.from/(8*FK_HR));s<=Math.floor((C.to-1)/(8*FK_HR));s++){const t=s*8*FK_HR+Math.floor(fkU(F.id,'mn',s)*8*FK_HR);if(t<C.from||t>=C.to||t<F.founded+FK_HR)continue;try{fkMinChat(C,t,s);}catch(e){}}
  if(!C.lite&&!F.npc)for(let s=Math.floor(C.from/(12*FK_HR));s<=Math.floor((C.to-1)/(12*FK_HR));s++){const t=s*12*FK_HR+Math.floor(fkU(F.id,'fn',s)*12*FK_HR);if(t<C.from||t>=C.to||t<F.founded+FK_HR)continue;
    const f=fkAcc(C,'F'),home=F.cap;if(!f||!home)continue;const V=fkVars(F,t,{CITY:fkHomeAny(F,t,s)}),L=FKW.fan,i=(fkH(F.id,'fanl')+s)%L.length;fkMk(C,{key:'fan:'+s,t,a:f,x:fkFill(L[i],V),kind:'amb',w:1,topic:fkCap(F.n.animal||'otter'),alt:{L:L.slice(i+1).concat(L.slice(0,i)),v:V}});}
}
function fkHomeAny(F,t,s){const L=fkCitiesAt(F,t);return L.length?L[fkH(F.id,'any',s)%L.length].nm:F.n.capital;}
/* how often a topic may come up: a topic with a period of P hours is open in one hour of every P, so nothing repeats too soon,
   whatever window is being drawn (no state is carried from one post to the next) */
const FK_PER={dish:10,drink:14,animal:8,sport:9,money:11,pets:9,leaderL:9,motto:30,stat:5,uncle:7,bus:9,rail:6,pothole:8,migIn:12,migOut:12,medals:20,deal:9,space:10,plaza:24,vpn:10,
  tCold:3,tCool:3,tMild:3,tHot:3,spring:26,summer:30,autumn:26,winter:30,snowGround:4,ice:5,river:7,taxHi:5,taxLo:10,crimeHi:6,happyLo:7,envLo:7,healthHi:12,wealthHi:12,corrHi:7,atWar:3,voyage:7,asmVote:5,
  cpop:6,crimeUp:6,happyDown:5,happyUp:5,envDown:6,up:5,life:0,life2:4};
function fkMix(h){h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
function fkOpen(F,key,t,per){if(!per)return true;const H=Math.floor(t/FK_HR),P=Math.floor(H/per);F.ob=F.ob||new Map();let b=F.ob.get(key);if(b===undefined){b=hash(F.id+'|open|'+key);F.ob.set(key,b);}return H===P*per+fkMix(b^Math.imul(P+1,0x9e3779b1))%per;}
/* one citizen's post at time t: the author first, then something true to say */
function fkChat(C,t,slot,used){used=used||new Set();
  const F=C.F,cit=F.cast.cit;let tot=0;for(const c of cit)tot+=c.w;let u=fkU(F.id,'who',slot)*tot,au=cit[0];for(const c of cit){u-=c.w;if(u<0){au=c;break;}}
  if(C.deals===undefined){C.deals=null;try{C.deals=economy().active.filter(d=>!d.sus&&(d.a===F.id||d.b===F.id));}catch(e){}}
  const tl=au.tl,home=fkHome(F,au,t),s=fkStatsAt(F,t),s0=fkStatsAt(F,t-DAY),V=fkVars(F,t,{CITY:home?home.nm:''}),cand=[],key=F.id+':'+slot;
  const add=(bank,w,ex,meta,okey,per)=>{if(!(w>0))return;if(bank.charAt(0)!=='@'&&!fkBankHas(bank,tl))return;if(!fkOpen(F,okey||bank,t,per!=null?per:FK_PER[bank]))return;cand.push([bank,w,ex||null,meta||{}]);};
  const dv=k=>s[k]-s0[k],fmtD=v=>(Math.round(Math.abs(v)*10)/10).toFixed(1);
  if(home){
    const o=fkWx(home.c,t);
    if(o){const ty=o.s.type,nm=o.s.name||'';add(ty,7,{STORM:nm},{topic:'Weather',tag:ty==='storm'&&nm?fkTag(nm):ty==='blizzard'?'#Blizzard':ty==='heat'?'#Heatwave':ty==='fog'&&fkU(key,'ft')<0.4?'#Fog':''},'wx:'+o.s.id+':'+home.id,2);}
    else{const nw=fkNationWx(F,t);if(nw&&nw.c!==home.c){const ty=nw.o.s.type,nm=nw.o.s.name||'',ph=nm||WX_TYPES[ty].a,ct=F.cities.find(c=>c.c===nw.c);
        add('wxLand',5,{WXN:fkCap(ph),WXNc:fkCap(ph),WHERE:ct?ct.nm:'parts of '+landName(nw.c),WXTIP:{storm:'Batten down the hatches.',blizzard:'Stay in if you can.',fog:'Drive carefully.',dust:'Keep the windows shut.',heat:'Water the plants, and yourself.',rain:'Umbrellas out.',snow:'Mind the pavements.'}[ty]||''},{topic:'Weather',tag:ty==='storm'&&nm?fkTag(nm):ty==='blizzard'?'#Blizzard':ty==='heat'?'#Heatwave':''},'wxl:'+nw.o.s.id,2);}}
    if(!o){const si=fkSea(t),te=fkTemp(home.c,t);if(si&&te!=null){const ex={TEMP:fkTemp1(te),SUB:si.sub,sub:si.sub.toLowerCase()},snow=MAP.T[home.c]===2&&te<=-2.1;
      if(snow)add('snowGround',2,ex,{topic:'Weather'});
      add(te<3?'tCold':te<12?'tCool':te<22?'tMild':'tHot',1.4,ex,{topic:'Weather'});
      const okS={spring:te>=6,summer:te>=14,autumn:te>=0,winter:te<=10}[si.season];if(okS)add(si.season,1,ex,{topic:'Weather'});}}
    if(home.coast&&fkIced(home.c,t))add('ice',3,null,{topic:'Weather'});
    const done=fkDone(home,t).filter(b=>FK_BLD[b.k]&&fkOpen(F,'bld:'+home.id+':'+b.k,t,8));if(done.length){const b=done[fkH(key,'bd')%done.length],L=[].concat(FK_BLD[b.k]);add('@bld',2.6,{B:BUILDINGS[b.k].n},{topic:home.nm,line:L[Math.floor(t/(8*FK_HR))%L.length],alts:L,ref:{city:home.nm,b:b.k}},'',0);}
    const going=fkBuilding(home,t).filter(b=>fkOpen(F,'con:'+home.id+':'+b.k,t,5));if(going.length){const b=going[fkH(key,'bg')%going.length];add('conAmb',2.2,{B:BUILDINGS[b.k].n,DUE:fkTime(b.d)},{topic:home.nm,ref:{city:home.nm,b:b.k}},'',0);}
    if(home.river)add('river',1,{RIVER:home.river},{topic:home.river},'river:'+home.id);
    if(home.pop>0&&typeof cpFmt==='function'&&t>C.now-6*FK_HR)add('cpop',2.2,{CPOP:cpFmt(home.pop)},{topic:home.nm},'cpop:'+home.id);
    add('life',1,null,{topic:home.nm});add('life2',0.5,null,{topic:home.nm});
    if(F.rail)add('rail',1.1,null,{topic:'Trains'});else if(F.bud('transport')<6)add('pothole',1.2,{TRP:fkPct(F.bud('transport'))},{topic:'Potholes'});else add('bus',0.6,null,{topic:home.nm});
  }
  if(s.tax>=40)add('taxHi','gue'.includes(tl)?3:0.8,{TAXP:Math.round(s.tax)+'%'},{topic:'Taxes'});
  if(s.tax<=18)add('taxLo',1,{TAXP:Math.round(s.tax)+'%'},{topic:'Taxes'});
  if(s.crime>=55&&home)add('crimeHi',2,null,{topic:'Crime'});
  if(dv('crime')>=1.5)add('crimeUp',3,{DV:fmtD(dv('crime'))},{topic:'Crime'});
  if(dv('happy')<=-1.5&&home)add('happyDown',2.5,{DV:fmtD(dv('happy'))},{topic:'Mood'});
  if(dv('happy')>=1.5&&home)add('happyUp',2,{DV:fmtD(dv('happy'))},{topic:'Mood'});
  if(s.happy<35&&home)add('happyLo',1.5,null,{topic:'Mood'});
  if(s.env<35&&home)add('envLo',2,{ENV:Math.round(s.env)},{topic:'Pollution'});
  if(dv('env')<=-1.5&&home)add('envDown',2,{DV:fmtD(dv('env'))},{topic:'Pollution'});
  for(const k of ['health','wealth','safety','edu'])if(dv(k)>=1.5){add('up',2.5,{STATN:STATS[k].n,DV:fmtD(dv(k))},{topic:STATS[k].n});break;}
  if(s.health>=70)add('healthHi',0.8,null,{topic:'Health'});
  if(s.wealth>=70&&t>C.now-12*FK_HR)add('wealthHi',0.8,{INC:fmt0(avgIncome(F.n,F.id))},{topic:'Prosperity'});
  if(s.corrupt>=60)add('corrHi',2,{CORR:Math.round(s.corrupt)},{topic:'Corruption'});
  add('dish',1.2,null,{topic:fkCap(V.DISH),tag:fkU(key,'dt')<0.3?fkTag(V.DISH):''});
  add('animal',1.2,null,{topic:fkCap(V.A),tag:fkU(key,'at')<0.25?fkTag(V.As):''});
  add('sport',1,null,{topic:fkCap(V.SPORT),tag:fkU(key,'st')<0.3?fkTag(V.SPORT):''});
  add('drink',0.5,null,{topic:fkCap(V.DRINK)});
  add('money',0.8,{RATE:fkRate(s,F.pol).toFixed(2)},{topic:'The '+V.C});
  add('pets',0.6,{DOGP:fkPct(clamp(20+s.happy*0.15-(F.pol.dogLicence?6:0),5,60)),CATP:fkPct(clamp(18+s.weird*0.12-(F.pol.catCurfew?5:0),5,55))},{topic:'Pets'});
  add('leaderL',0.8,null,{topic:'The '+V.L});
  if(V.MOTTO)add('motto',0.3,null,{topic:'Motto'});
  add('stat',2,{LIFE:fkLife(s,F.pol).toFixed(1),APP:Math.round(fkApproval(s)),INFL:fkInfl(s,F.pol).toFixed(1),CITIES:(n=>n===1?'one city':n+' cities')(fkCitiesAt(F,t).length)},{topic:'Statistics'});
  add('uncle',1.5,null,{topic:'The truth'});
  const wars=fkWarsAt(F,t);if(wars.length){const w=wars[fkH(key,'wr')%wars.length];add('atWar',3,{X:w.nm,WD:String(Math.floor((t-w.since)/DAY)+1)},{topic:'War',tag:fkTag(w.nm+' War')});}
  if(t>C.now-12*FK_HR){try{const ds=(C.deals||[]).filter(d=>(d.t||0)<=t);if(ds.length){const d=ds[fkH(key,'dl')%ds.length];add('deal',0.8,{X:nameOf(d.a===F.id?d.b:d.a)},{topic:'Trade'});}}catch(e){}
    const mg=F.n.mig;if(mg&&(mg.i||mg.o)){if(mg.i>mg.o)add('migIn',0.8,null,{topic:'Migration'});else if(mg.o>mg.i)add('migOut',0.8,null,{topic:'Migration'});}}
  const med=F.n.games&&F.n.games.med;if(med&&(med.g||med.s||med.b))add('medals',0.5,{MEDALS:medalWords(med)},{topic:'The Games'});
  try{if(F.n.sp&&typeof SPB!=='undefined')for(const id of ['moon','mars']){const o=F.n.sp[id];if(!o||o.t>t)continue;const col=spColony(SPB[id],o);if(col&&col.nm)add('space',1,{COL:col.nm},{topic:id==='moon'?'The Moon':'Mars'},'space:'+id);}}catch(e){}
  try{const b=F.n.belt;if(b&&isFinite(b.v)&&t>=b.v&&t<b.v+BT_VOY_D*DAY){add('voyage',1.6,{VD:String(Math.floor((t-b.v)/DAY)+1),SHIP:b.nm||'expedition ship'},{topic:'The belt'});}}catch(e){}
  if(F.me&&t>C.now-3*DAY)try{const st=C.asm!==undefined?C.asm:(C.asm=asmState(C.now)||null);if(st&&st.cur&&t>=st.t0&&t<st.t1&&asmMemberAt(F.n,t))add('asmVote',1.2,{AT:st.cur.ti,WHEN:fmtDur(st.t1-t)},{topic:'The Assembly',go:{act:'go',v:'assembly',l:'The Assembly'}});}catch(e){}
  if(tl==='s'&&F.cab){const pfs=PF_KEYS.filter(pf=>F.cab[pf]&&(F.cab[pf].t||0)<=t&&F.cab[pf].tr&&F.cab[pf].tr.some(q=>FK_TRAIT[q]));if(pfs.length){const pf=pfs[fkH(key,'pf')%pfs.length],m=F.cab[pf],tr=m.tr.filter(q=>FK_TRAIT[q])[0];
    add('@trait',2.4,{MIN:m.nm,ROLE:PF[pf][2]},{topic:m.nm,line:FK_TRAIT[tr]},'trait:'+pf,8);}}
  if(F.pol.stateNetwork)add('plaza',0.3,null,{topic:'Plaza'});
  if(F.blocked)add('vpn',1,null,{topic:'Flock'});
  /* pick one by weight; fall back to small talk if a line cannot be said */
  {const fresh=cand.filter(c=>!used.has(c[0]==='life2'?'life':c[0]));if(fresh.length)cand.splice(0,cand.length,...fresh);}
  let tw=0;for(const c of cand)tw+=c[1];let r=fkU(key,'topic')*tw;
  let pick=null;for(const c of cand){r-=c[1];if(r<0){pick=c;break;}}if(!pick)pick=cand[0];if(!pick)return null;
  const order=[pick].concat(cand.filter(c=>c!==pick&&(c[0]==='life'||c[0]==='life2')));
  for(const [bank,,ex,meta] of order){
    const VV=ex?Object.assign({},V,ex):V;let x='';
    if(bank==='@bld'||bank==='@trait'){x=fkFill(meta.line,VV);fkLast=x&&meta.alts?{x,L:meta.alts.filter(q=>q!==meta.line),v:VV}:null;}else x=fkSayR(F,t,bank,tl,VV,+String(slot).split(':')[1]||0);
    if(!x)continue;if(meta.tag&&!x.includes(meta.tag))x+=' '+meta.tag;used.add(bank==='life2'?'life':bank);
    return fkMk(C,{key:'amb:'+slot,t,a:fkAcc(C,au.k),x,kind:'amb',w:1,topic:meta.topic||'',city:home?home.nm:'',go:meta.go||null,ref:meta.ref||null});
  }
  return null;
}
function fkMinChat(C,t,s){
  const F=C.F,pf=PF_KEYS[fkH(F.id,'mpf',s)%PF_KEYS.length],m=fkMinister(C,pf,t);if(!m)return;
  const st=fkStatsAt(F,t),home=F.cap,V=fkVars(F,t,{CITY:home?home.nm:F.n.capital,TAXP:Math.round(st.tax)+'%',RATE:fkRate(st,F.pol).toFixed(2),LIFE:fkLife(st,F.pol).toFixed(1),EDU:Math.round(st.edu),CUL:Math.round(st.culture),CRIME:Math.round(st.crime),SAFE:Math.round(st.safety)});
  let bank={fin:'minFin',def:'minDef',for:'minFor',int:'minInt',wrk:'minWrk',hea:'minHea',cul:'minCul'}[pf],pool=FKW[bank].slice();
  if(pf==='def'){if(C.now-t>12*FK_HR)return;V.BRIG=brig(F.n);}
  if(pf==='for'){try{const ds=economy().active.filter(d=>!d.sus&&(d.a===F.id||d.b===F.id)&&(d.t||0)<=t);if(ds.length){const d=ds[fkH(F.id,'mfd',s)%ds.length];V.X=nameOf(d.a===F.id?d.b:d.a);}}catch(e){}}
  if(pf==='wrk'){for(const c of fkCitiesAt(F,t)){const g=fkBuilding(c,t);if(g.length){V.B=BUILDINGS[g[0].k].n;V.CITY=c.nm;break;}}}
  const o=(fkH(F.id,'mline',pf)+s)%pool.length;let x='',at=o;for(let j=0;j<pool.length&&!x;j++){at=(o+j)%pool.length;x=fkFill(pool[at],V);}
  if(x)fkLast={x,L:pool.slice(at+1).concat(pool.slice(0,at)),v:V};
  if(x)fkMk(C,{key:'min:'+s,t,a:m,x,kind:'amb',w:1.2,topic:m.role||'',ref:V.B?{city:V.CITY,b:Object.keys(BUILDINGS).find(k=>BUILDINGS[k].n===V.B)}:null});
}
/* ── guidance: a citizen's tip that points at something useful, only while it is true, and at most two at a time ── */
function fkGuide(C){
  const F=C.F,n=F.n,now=C.now,out=[],T=territory(),mi=T.byId[F.id],W3=3*FK_HR,slot=Math.floor(now/W3);
  const at=(k,start)=>{let g=slot*W3+Math.floor(fkU(F.id,'gd',k,slot)*25*FK_MIN);if(g>now)g-=W3;if(start&&g<start)g=Math.min(now,start+Math.floor(fkU(F.id,'gs',k)*20*FK_MIN));return g;};
  const home=F.cap,V=fkVars(F,now,{CITY:home?home.nm:n.capital});
  if(mi!==undefined){
    try{const E=economy(),i=E.T.byId[F.id];if(i!==undefined&&E.ratio.food[i]<0.97)out.push({k:'food',p:5,bank:'gFood',ex:{FOODP:Math.round(E.ratio.food[i]*100)+'%'},go:{act:'go',v:'cities',l:'Open Cities'}});}catch(e){}
    try{const k=landCredits(n);if(k>0)out.push({k:'land',p:4,bank:'gLand',ex:{K:String(k)},go:{act:'go',v:'map',l:'Open the map'}});}catch(e){}
    try{const ws=enemies();if(ws.length){const r=readiness(n,now);if(r.r<=Math.max(1,Math.floor(r.max/3)))out.push({k:'ready',p:6,bank:'gReady',ex:{X:ws[0].n.name,R:String(r.r),MAX:String(r.max)},go:{act:'go',v:'map',l:'Open the map'}});}}catch(e){}
    try{const sb=trSabMap(economy(),now);for(const d of economy().active){if(d.a!==F.id&&d.b!==F.id)continue;const q=sb.get(d.id);if(q&&q.until>now){out.push({k:'sab',p:5,bank:'gSab',ex:{X:nameOf(d.a===F.id?d.b:d.a),TIME:fkTime(q.until)},go:{act:'go',v:'trade',l:'Open Trade'},start:q.t||0});break;}}}catch(e){}
    try{for(const c of F.cities){const cs=c.cs;if(!cs||!cs.active)continue;const free=slotsOf(cs,T)-(cs.done.length+cs.prog.length);if(free>0&&now-c.t>2*FK_HR){out.push({k:'blocks',p:2,bank:'gBlocks',ex:{CITY:c.nm,K:String(free),PLOTS:(typeof blkOf==='function'?'block':'plot')+(free===1?'':'s')},go:{act:'ct-goto',id:c.id,l:'Open '+c.nm}});break;}}}catch(e){}
    try{if(expFree(n)&&now-F.founded>6*FK_HR&&typeof SITES!=='undefined'){const D=flDist(T,mi),rg=expRange(n),dsc=discoveries();if(SITES.some((st,si)=>!dsc.has(si)&&xpSeen(si,n)&&D[st.c]>=0&&D[st.c]<=rg))out.push({k:'exp',p:2,bank:'gExp',go:{act:'go',v:'explore',l:'Expeditions'}});}}catch(e){}
    try{if(typeof flAlive==='function'){let best=null;const D0=flDist(T,mi),rg0=flRange(n);for(const s of flAlive(now)){if(!(D0[s.c]>=0&&D0[s.c]<=rg0))continue;if(best&&D0[s.c]>=best.P.d)continue;const P=flPlan(n,s,now);if(P.why)continue;if(!best||P.d<best.P.d)best={s,P};}
      if(best){const K=flKindOf(best.s);out.push({k:'fleet',p:3,bank:'gFleet',ex:{KA:K.a,KAc:fkCap(K.a),PLACE:placePhrase(best.s.c),D:String(best.P.d)},go:{act:'fl-map',k:best.s.key,l:'Show on the map'},start:best.s.b,key:best.s.key});}}}catch(e){}
  }
  try{const old=(syncInbox(n,now).inbox||[]).filter(e=>now-e.at>DAY).sort((a,b)=>a.at-b.at)[0];if(old){const is=ISSUE_BY_ID[old.id];if(is)out.push({k:'issue',p:5,bank:'gIssue',ex:{T:fkTitle(is,n)},go:{act:'open',id:old.id,l:'Read the edict'},start:old.at+DAY,key:old.id});}}catch(e){}
  try{const st=asmState(now);if(st&&st.cur&&asmMemberAt(n,now)&&st.t1-now<12*FK_HR){const mine=st.V&&st.V.rows.find(r=>r.me),voted=!!(mine&&mine.t);if(!voted)out.push({k:'asm',p:4,bank:'gAsm',ex:{AT:st.cur.ti,WHEN:fmtDur(st.t1-now)},go:{act:'go',v:'assembly',l:'The Assembly'},start:st.t1-12*FK_HR});}}catch(e){}
  out.sort((a,b)=>b.p-a.p||(a.k<b.k?-1:1));
  for(const g of out.slice(0,2)){
    const tl=['g','e','b','s'].find(q=>fkBankHas(g.bank,q))||'',c=fkWho(C,(FKW[g.bank].some(s=>s.startsWith('*|'))?'':tl),'gd:'+g.k+':'+slot,now);if(!c)continue;
    const t=at(g.k,g.start),x=fkSay(g.bank,c.tl,Object.assign({},V,g.ex||{}),F.id,g.k,slot);if(!x)continue;
    fkMk(C,{key:'gd:'+g.k+':'+(g.key||'')+':'+slot,t,a:fkAcc(C,c.k),x,kind:'guide',w:2,topic:'Tips',go:g.go,ref:{guide:g.k}});
  }
}

/* ── the region: the Daily Dispatch, the Assembly and the computer nations' governments ── */
function fkDspPosts(from,to,now){
  const out=[];if(typeof dspEdition!=='function'||typeof dspNoOf!=='function')return out;
  const acc=fkDspAcc();acc.fol=30000+allNations().length*3500;
  for(let no=Math.max(1,dspNoOf(from));no<=dspNoOf(Math.min(to,now));no++){
    let E=null;try{E=dspEdition(no,now);}catch(e){}if(!E||!E.all)continue;
    for(const s of E.all){
      if(!s||s.fill||!isFinite(s.t)||!s.h||/^(cl|gp|f):/.test(s.k))continue;
      const t=s.t+Math.round((12+40*fkU('dsp',s.k))*FK_MIN);if(t<from||t>=to)continue;
      out.push({id:'R:dsp:'+s.k,t,nid:'',a:acc,x:s.h,tagT:0,q:{h:s.kick||'',b:fkClip(String(s.b||''),230),place:s.place||''},tags:[],topic:'The Daily Dispatch',kind:'dsp',w:s.w||3,who:s.who||[],go:{act:'go',v:'dispatch',l:'Read the Dispatch'},rp:[]});
    }
  }
  return fkDedupe(out).list;
}
function fkClip(t,n){if(t.length<=n)return t;const c=t.slice(0,n),i=c.lastIndexOf(' ');return (i>n*0.6?c.slice(0,i):c).replace(/[,;:.]$/,'')+'…';}
function fkVotes(v){const s=asmW(v);return s+(s==='1'?' vote':' votes');}
function fkAsmPosts(from,to,now){
  const out=[];if(typeof asmState!=='function')return out;let st=null;try{st=asmState(now);}catch(e){}if(!st)return out;
  const acc=fkAsmAcc();acc.fol=12000+allNations().length*1500;const go={act:'go',v:'assembly',l:'The Assembly'};
  if(st.cur){const t=st.t0+2*FK_MIN,tag=fkTag(st.cur.ti);if(t>=from&&t<to)out.push({id:'R:asm:v:'+st.c+':'+st.cur.k,t,nid:'',a:acc,x:`Now voting: “${st.cur.ti}”. ${String(st.cur.tx||'').slice(0,160)} The count closes in ${typeof fmtWait==='function'?fmtWait(st.t1-now):fmtDur(st.t1-now)}. ${tag}`,tags:[tag],topic:'The Assembly',kind:'asm',w:5,go,rp:[]});}
  try{for(const h of asmHistory(st,4)){const t=asmT0(h.c+1)+3*FK_MIN,tag=fkTag(h.ti);if(t<from||t>=to)continue;
    out.push({id:'R:asm:r:'+h.c,t,nid:'',a:acc,x:`The count is in: “${h.ti}” is ${h.ok?'passed':'rejected'}, with ${fkVotes(h.y)} for and ${fkVotes(h.n)} against. ${tag}`,tags:[tag],topic:'The Assembly',kind:'asm',w:5,go,rp:[]});}}catch(e){}
  return out;
}
function fkNpcPosts(x,from,to,now){
  const n=x.n,out=[],acc=Object.assign({nid:x.id,nn:n.name,pal:(n.flag&&n.flag.c)||[],npc:true},fkNpcAcc(x));acc.fol=Math.round(9000+(+n.pop||40)*350);
  for(const l of n.laws||[]){if(!l||!isFinite(l.t))continue;const t=l.t+Math.round((2+25*fkU(x.id,'law',l.t))*FK_MIN);if(t<from||t>=to||t>now+FK_BUCKET)continue;
    const fx=fkStrip(l.fx||'');if(!fx)continue;const is=ISSUE_BY_ID[l.id],tag=is?fkTag(fkTitle(is,n)):'';
    out.push({id:x.id+':law:'+l.t,t,nid:x.id,a:acc,x:`Following new legislation in ${n.name}, ${fx}.${tag?' '+tag:''}`,tags:tag?[tag]:[],topic:'',kind:'npc',w:3,rp:[]});}
  const vo=typeof NPC_VOICE!=='undefined'?NPC_VOICE[x.id]:null;
  if(vo&&vo.lines&&vo.lines.length){const L=vo.lines,P=Math.max(10,Math.ceil(168/L.length))*FK_HR;
    for(let s=Math.floor(from/P);s<=Math.floor((to-1)/P);s++){const t=s*P+Math.floor(fkU(x.id,'vo',s)*P);if(t<from||t>=to)continue;
      out.push({id:x.id+':vo:'+s,t,nid:x.id,a:acc,x:L[(fkH(x.id,'vl')+s)%L.length],tags:[],topic:'',kind:'npc',w:1,rp:[]});}}
  return fkDedupe(out).list;
}
/* ── the feed: built per scope and window, memoised by the records and a ten-minute bucket ── */
const fkNat=new Map(),fkFeeds=new Map();let fkLastMs=0,fkBuilds=0,fkFirst=null;
function fkSig(){let s='';for(const x of allNations())if(!x.npc)s+=x.id+':'+(x.n.updatedAt||0)+'|';return s+(typeof npcRev!=='undefined'?npcRev:0)+'|'+(S.mode||'')+'|'+fkStrikeSig();}
function fkWin(days,now){const to=(Math.floor(now/FK_BUCKET)+1)*FK_BUCKET;return {from:to-days*DAY,to};}
/* What another nation's posts take from outside its own record, as one line of text a nation: its wars, its deals and their
   blockades, its finds and strikes, its land and the rivers past its cities, its terms as Delegate, and the names of the
   nations its log and its leader speak of. Its posts are kept until this line or its own record changes; before, they were
   kept until anybody in the region saved, and in a region of a hundred nations somebody always just had. A new kind of
   post that reads another nation's record adds what it reads here (test/page-speed.test.mjs) */
function fkLinks(now){
  const T=territory(),all=allNations(),L=new Map(),at=new Map(all.map((x,k)=>[x.id,k])),W=new Map(),add=(id,s)=>{const a=L.get(id);if(a)a.push(s);},nm=id=>{const k=at.get(id);return k===undefined?'':all[k].n.name;};
  for(const x of all)if(!x.npc)L.set(x.id,[(S.mode||'')+fkStrikeSig()]);
  const war=(a,b,w)=>{if(!L.has(a)||!at.has(b))return;let m=W.get(a);if(!m)W.set(a,m=new Map());m.set(b,w.since||0);};
  for(const x of all)if(!x.npc)for(const b of Object.keys(x.n.wars||{})){const w=pairWar(x.id,b);if(w&&w.war){war(x.id,b,w);war(b,x.id,w);}}
  for(const [id,m] of W)for(const b of [...m.keys()].sort((p,q)=>at.get(p)-at.get(q)))add(id,'w'+b+':'+m.get(b)+nm(b));
  try{for(const d of economy().active){const s='d'+d.id+':'+(d.t||0)+(d.sus?'s':'')+(d.blk?'b'+d.blk.since+(d.blk.esc?'e':'')+nameOf(d.blk.by):'');add(d.a,s+nameOf(d.b));add(d.b,s+nameOf(d.a));}}catch(e){}
  try{if(typeof flClaims==='function')for(const [id,E] of flClaims().mine)for(const e of E)if(e.place>0)add(id,'f'+e.site.key+':'+e.place+':'+e.a);}catch(e){}
  try{if(typeof btWorld==='function'&&all.some(x=>!x.npc&&x.n.belt)){const B=btWorld(now);for(const a of B.nats)for(const s of a.strikes)add(a.id,'p'+s.x+':'+s.t+(s.ship||'')+btName(s.x,B));}}catch(e){}
  const rv=fkRiversReady();if(rv)try{rvSync(T);}catch(e){}
  const dh=S.civic&&S.civic.reg===REG.id&&Array.isArray(S.civic.dh)?S.civic.dh:[];
  for(const x of all){if(x.npc)continue;const n=x.n,a=L.get(x.id),i=T.byId[x.id];
    if(i!==undefined){const own=ownCells(T,i);let h=own.length;for(const c of own)h=Math.imul(h^c,16777619);a.push('l'+(h>>>0));if(rv)for(const c of cityList(n))if(T.owner[c.c]===i)try{a.push('r'+fkRiverBy(c.c));}catch(e){}}
    for(const l of n.log||[])if(l&&l.a&&at.has(l.a))a.push('n'+nm(l.a));
    for(const q of Array.isArray(n.flk)?n.flk:[]){const g=q&&(q.r||q.q);if(g&&at.has(g.n))a.push('n'+nm(g.n));}
    if(dh.length)a.push('a'+dh.length+':'+(dh[dh.length-1]||{}).t);}
  for(const [id,a] of L)L.set(id,a.join('|'));return L;
}
/* quick: without the tips and the finds turning up nearby (they need the whole map's fleeting grid), for the bell and the teaser */
function fkNationBuild(x,from,to,lite,now,sig,quick){
  const mk=x.id+(lite?'~':'')+(quick?'?':''),key=[x.id,x.n.updatedAt||0,from,to,lite?1:0,fkRiversReady()?1:0,REG.id,sig].join('|'),m=fkNat.get(mk);if(m&&m.k===key)return m.v;
  const T=territory(),F=fkFacts(x,T,now),C={F,from,to,now,out:[],ev:[],lite,quick,seen:new Set()};
  /* the facts are kept by the nation's own record: what hangs on others' records too (who it is at war with and what they
     are called, what a river is called) is looked up again */
  F.wars=null;if(F.rv)try{rvSync(T);for(const c of F.cities)c.river=fkRiverBy(c.c);}catch(e){}
  for(const f of [fkIssuePosts,fkCityPosts,fkLogPosts,fkMiscPosts,fkLeaderPosts]){try{f(C);}catch(e){}}
  C.ev.sort((a,b)=>a.t-b.t);
  try{fkAmbient(C);}catch(e){}
  if(F.me&&!lite&&!quick)try{fkGuide(C);}catch(e){}
  const D=fkDedupe(C.out),v={posts:D.list,ev:C.ev,F,rate:C.rate||[],swaps:D.swaps,gone:D.gone};if(fkNat.size>2*FK_NATS)fkNat.clear();fkNat.set(mk,{k:key,v});return v;
}
function fkFeed(scope,days){
  scope=['nation','region','all'].includes(scope)?scope:'all';days=clamp(days|0||2,1,7);
  const now=fkNow(),W=fkWin(days,now),sig=fkSig(),k=[scope,days,REG.id,W.to,sig,fkRiversReady()?1:0,myId()].join('#'),hit=fkFeeds.get(scope+days);
  if(hit&&hit.k===k)return hit.v;
  const t0=performance.now(),all=allNations(),me=all.find(x=>x.me),posts=[],ids=new Set(),put=p=>{if(!p||ids.has(p.id))return;ids.add(p.id);posts.push(p);};
  let dsp=[];try{dsp=fkDspPosts(W.from,W.to,now);}catch(e){}
  const meId=me?me.id:myId();
  if(scope!=='region'&&me){for(const p of fkNationBuild(me,Math.max(W.from,me.n.founded||0),W.to,false,now,sig).posts)put(p);for(const p of dsp)if(p.who.includes(meId))put(p);}
  if(scope!=='nation'){
    const L=fkLinks(now);
    for(const x of all){if(x.me)continue;try{if(x.npc){for(const p of fkNpcPosts(x,W.from,W.to,now))put(p);}else for(const p of fkNationBuild(x,Math.max(W.from,x.n.founded||0),W.to,true,now,L.get(x.id)).posts)put(p);}catch(e){}}
    for(const p of dsp)if(p.w>=5||p.who.some(id=>id!==meId&&!NPC_SET.has(id)))put(p);
    try{for(const p of fkAsmPosts(W.from,W.to,now))put(p);}catch(e){}
  }
  posts.sort((a,b)=>b.t-a.t||(a.id<b.id?-1:1));
  /* a leader's reply to another leader's peep shows under that peep too, when both are in this view (never one from a
     nation the player has blocked under their own peeps); kept per view, so the shared posts are never changed */
  const xr=new Map();for(const p of posts){if(p.kind!=='me'||!p.re)continue;const pid=fkPid(p.re);if(pid===p.id||!ids.has(pid))continue;if(p.nid!==meId&&p.re.n===meId&&fkBlocked(p.nid))continue;let a=xr.get(pid);if(!a)xr.set(pid,a=[]);a.push(p);}
  const v={posts,scope,days,from:W.from,to:W.to,k,ms:0,xr};v.ms=performance.now()-t0;fkLastMs=v.ms;fkBuilds++;if(!fkFirst)fkFirst={at:t0,ms:v.ms,scope,days};
  fkFeeds.set(scope+days,{k,v});if(fkFeeds.size>12)fkFeeds.delete(fkFeeds.keys().next().value);
  return v;
}
/* likes, repeeps, replies and views: from the author's following, the weight of the news and a little luck */
function fkMetrics(p){
  if(p.m)return p.m;const fol=Math.max(20,p.a.fol||100),u=fkU(p.id,'lk'),vir=p.kind!=='reply'&&p.kind!=='guide'&&p.w>=3&&fkU(p.id,'vir')>0.88;
  let l=Math.pow(fol,0.55)*(0.15+1.3*u*u)*(1+p.w/5)*(p.kind==='reply'?0.12:1)*(vir?6+6*fkU(p.id,'vm'):1);if(p.kind==='guide')l*=0.7;
  if(p.kind==='me'){try{const x=findNation(p.nid);if(x)l*=0.3+fkApproval(x.n.s)/60;}catch(e){}}
  const r=l*(0.05+0.2*fkU(p.id,'rs')),c=(p.rp?p.rp.length:0)+Math.floor(l*0.04*fkU(p.id,'nr'));
  return p.m={l:Math.round(l),r:Math.round(r),c,v:Math.round(l*(25+50*u)+fol*0.3),vir};
}
/* trends: the hashtags and topics of the last day, by how much they were peeped about */
function fkTrends(posts,now,max){
  const m=new Map(),add=(k,kind,v,p)=>{let e=m.get(k);if(!e){e={k,kind,n:0,v:0,last:0,nids:new Set(),kinds:{}};m.set(k,e);}e.n++;e.v+=v;e.last=Math.max(e.last,p.t);if(p.nid)e.nids.add(p.nid);const c=p.city&&fkTag(p.city)===k?'city':p.topic==='Weather'?'wx':p.kind;e.kinds[c]=(e.kinds[c]||0)+1;};
  for(const p of posts){if(p.t>now||now-p.t>DAY)continue;const M=fkMetrics(p),v=1+M.r+Math.round(M.c*0.6),tags=p.tags||[];for(const tg of tags)add(tg,'tag',v,p);
    const tk=fkTopicKey(p);if(tk&&!tags.includes(tk))add(tk,tk.charAt(0)==='#'?'tag':'topic',Math.round(v*0.6),p);}
  return [...m.values()].filter(e=>e.n>=2).sort((a,b)=>b.n-a.n||b.v-a.v||(a.k<b.k?-1:1)).slice(0,max||8);
}
/* a post's topic as a trend: a city trends as its hashtag; some topics never trend */
const FK_NOTREND=new Set(['The Daily Dispatch','Tips','Statistics','The truth','The Assembly','']);
function fkTopicKey(p){const t=p.topic||'';if(FK_NOTREND.has(t)||p.kind==='npc')return '';const tg=fkTag(t);if((p.city&&t===p.city)||(p.tags||[]).includes(tg))return tg;return t;}
function fkMatch(p,f){return !f||(p.tags||[]).includes(f)||fkTopicKey(p)===f;}

/* ── the page ── */
const FK_SPRITE='<svg class="fk-sprite" width="0" height="0" aria-hidden="true" focusable="false"><symbol id="fki-bird" viewBox="0 0 24 24"><path d="M1.5 10.5q2.25-2.7 4.5 0q2.25-2.7 4.5 0M10.5 5q1.75-2.1 3.5 0q1.75-2.1 3.5 0M12 16q2.5-3 5 0q2.5-3 5 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fki-home" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></symbol><symbol id="fki-trend" viewBox="0 0 24 24"><path d="M9 4 7 20M17 4l-2 16M4 9h16M3.5 15h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="fki-me" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 20c1.2-4 4.4-6 8-6s6.8 2 8 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="fki-people" viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="17" cy="9.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.8 19c.9-3.3 3.3-5 6.2-5s5.3 1.7 6.2 5M15.5 14.2c2.6-.3 4.8 1.1 5.6 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></symbol><symbol id="fki-reply" viewBox="0 0 24 24"><path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol><symbol id="fki-rs" viewBox="0 0 24 24"><path d="M7 7h10l-2.5-2.5M17 17H7l2.5 2.5M4 13V9a2 2 0 0 1 2-2M20 11v4a2 2 0 0 1-2 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fki-like" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="var(--fk-like-fill,none)" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol><symbol id="fki-views" viewBox="0 0 24 24"><path d="M5 19V11M10 19V5M15 19v-6M20 19V9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="fki-tip" viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol><symbol id="fki-quote" viewBox="0 0 24 24"><path d="M10 6.5H6.2A1.2 1.2 0 0 0 5 7.7v3.6A1.2 1.2 0 0 0 6.2 12.5H9c0 2.2-1 3.6-3 4.5M19 6.5h-3.8A1.2 1.2 0 0 0 14 7.7v3.6a1.2 1.2 0 0 0 1.2 1.2H18c0 2.2-1 3.6-3 4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fki-at" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.6 12v1.5a2.5 2.5 0 0 0 5 0V12a8.6 8.6 0 1 0-3.4 6.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol></svg>';
const FK_IC={
  bird:'<svg aria-hidden="true"><use href="#fki-bird"/></svg>',
  home:'<svg aria-hidden="true"><use href="#fki-home"/></svg>',
  trend:'<svg aria-hidden="true"><use href="#fki-trend"/></svg>',
  me:'<svg aria-hidden="true"><use href="#fki-me"/></svg>',
  people:'<svg aria-hidden="true"><use href="#fki-people"/></svg>',
  reply:'<svg aria-hidden="true"><use href="#fki-reply"/></svg>',
  rs:'<svg aria-hidden="true"><use href="#fki-rs"/></svg>',
  like:'<svg aria-hidden="true"><use href="#fki-like"/></svg>',
  views:'<svg aria-hidden="true"><use href="#fki-views"/></svg>',
  gov:'<svg viewBox="0 0 24 24" aria-label="Government account" role="img"><path d="M12 1.8l2.4 1.8 3-.2.9 2.8 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.8-3-.2L12 20.2l-2.4-1.8-3 .2-.9-2.8-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.8 3 .2z" fill="var(--fk-gov)"/><path d="M8 11.2l2.7 2.7L16.2 8.4" fill="none" stroke="var(--sheet)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  org:'<svg viewBox="0 0 24 24" aria-label="Organisation" role="img"><rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="var(--fk-org)"/><path d="M7.6 12.2l2.8 2.8L16.6 8.8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tip:'<svg aria-hidden="true"><use href="#fki-tip"/></svg>',
  quote:'<svg aria-hidden="true"><use href="#fki-quote"/></svg>',
  at:'<svg aria-hidden="true"><use href="#fki-at"/></svg>'
};
/* per device: likes, repeeps and follows */
let fkLSv=null;
function fkLS(){if(fkLSv)return fkLSv;let v=null;try{v=JSON.parse(localStorage.getItem(FK_LS)||'null');}catch(e){}if(!v||typeof v!=='object')v={};for(const k of ['l','r','f'])if(!v[k]||typeof v[k]!=='object')v[k]={};return fkLSv=v;}
function fkLSsave(){const v=fkLS();for(const k of ['l','r','f']){const ks=Object.keys(v[k]);if(ks.length>400)for(const q of ks.slice(0,ks.length-400))delete v[k][q];}try{localStorage.setItem(FK_LS,JSON.stringify(v));}catch(e){}}
function fkScope(){if(S.flkScope)return S.flkScope;let v='all';try{const s=localStorage.getItem(FK_SCOPE);if(s==='nation'||s==='region'||s==='all')v=s;}catch(e){}return S.flkScope=v;}
const FK_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fkDay(t,y){const d=new Date(t);return d.getDate()+' '+FK_MON[d.getMonth()]+(y?' '+d.getFullYear():'');}
function fkRel(t,now){const d=now-t;if(d<60000)return 'now';if(d<FK_HR)return Math.floor(d/60000)+'m';if(d<DAY)return Math.floor(d/FK_HR)+'h';return fkDay(t);}
function fkHid(id){return hash(id).toString(36);}
/* avatars: initials or the flag, in the nation's colours */
function fkLum(h){const c=safeColor(h,'#888888');const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);return (0.299*r+0.587*g+0.114*b)/255;}
function fkTint(h,w,k){const c=safeColor(h,'#888888'),W=safeColor(w,'#ffffff'),f=i=>Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+parseInt(W.slice(i,i+2),16)*k).toString(16).padStart(2,'0');return '#'+f(1)+f(3)+f(5);}
function fkAv(a,sz){
  sz=sz||40;const cls=`fk-av${a.off?' fk-av-'+a.off:''}`;
  if(a.flag&&(a.k==='L'||a.k==='G'))return `<span class="${cls} fk-av-flag" style="width:${sz}px;height:${sz}px">${flagSVG(a.flag,'')}</span>`;
  const pal=(a.pal&&a.pal.length?a.pal:['#1d6a5c','#e8eeeb','#12292a']).map(c=>safeColor(c,'#1d6a5c'));
  let bg,fg;
  if(a.dsp){bg='var(--ink)';fg='var(--sheet)';}else if(a.asm){bg='var(--stamp)';fg='var(--stamp-ink)';}
  else if(a.k&&a.k.charAt(0)==='M'){bg=pal[0];fg=fkLum(bg)>0.6?'#12292a':'#ffffff';}
  else if(a.fan){bg=fkTint(pal[(a.col||0)%pal.length],'#ffffff',0.15);fg=fkLum(bg)>0.6?'#12292a':'#ffffff';}
  else{const base=pal[(a.col||0)%pal.length],k=[0.2,0.45,0.68][Math.floor((a.col||0)/3)%3];bg=fkTint(base,(a.col||0)%2?'#ffffff':'#f3e9d2',k);fg=fkLum(bg)>0.58?'#12292a':'#ffffff';}
  const init=a.dsp?'D':a.asm?'A':esc(a.av||fkInit(a.nm));
  return `<span class="${cls}" style="width:${sz}px;height:${sz}px;background:${bg};color:${fg};font-size:${Math.round(sz*(init.length>1?0.36:0.44))}px">${init}</span>`;
}
function fkBadge(a){return a.off==='gov'?`<span class="fk-badge">${FK_IC.gov}</span>`:a.off==='org'?`<span class="fk-badge">${FK_IC.org}</span>`:'';}
/* text: escaped, then hashtags and handles become links */
function fkText(x){return esc(x).replace(/\n/g,'<br>').replace(/(^|[\s(“])(#[A-Za-z][A-Za-z0-9]{1,30})/g,(m,a,t)=>`${a}<button class="fk-tag" data-act="flk-trend" data-k="${t}">${t}</button>`).replace(/(^|\s)(@[A-Za-z0-9_]{2,24})/g,(m,a,h)=>{const k=fkHandles().get(h.slice(1).toLowerCase());return k?`${a}<button type="button" class="fk-atb" data-act="flk-who" data-k="${esc(k)}">${h}</button>`:`${a}<span class="fk-at">${h}</span>`;});}
function fkWhoKey(a){return (a.nid||'R')+'|'+a.k;}
function fkNatChip(p){
  if(!p.nid){return `<span class="fk-nat fk-nat-reg">${esc(REG.name)}</span>`;}
  const x=findNation(p.nid);if(!x)return '';return `<span class="fk-nat"><span class="fk-nat-f">${flagSVG(x.n.flag,'')}</span>${esc(x.n.name)}</span>`;
}
function fkCard(p,now,o){
  o=o||{};const M=fkMetrics(p),L=fkLS(),hid=fkHid(p.id),liked=!!L.l[p.id],rs=!!L.r[p.id],a=p.a,xr=!o.reply&&fkXR?(fkXR.get(p.id)||[]):[],rc=M.c+xr.length,talk=!o.reply&&fkCanTalk(p);
  const head=`<div class="fk-h"><span class="fk-h1"><button class="fk-nm" data-act="flk-who" data-k="${esc(fkWhoKey(a))}"><span>${esc(a.nm)}</span></button>${fkBadge(a)}<span class="fk-hd">@${esc(a.h)}</span><span class="fk-dot" aria-hidden="true">·</span><time datetime="${new Date(p.t).toISOString()}" title="${fkDay(p.t,1)+' '+fkTime(p.t)}">${fkRel(p.t,now)}</time></span>${o.chip?fkNatChip(p):''}</div>`;
  const q=p.q?`<div class="fk-q">${p.q.place?`<span class="fk-q-k">${esc(p.q.place)}${p.q.h?' · '+esc(p.q.h):''}</span>`:p.q.h?`<span class="fk-q-k">${esc(p.q.h)}</span>`:''}<p>${esc(p.q.b)}</p></div>`:'';
  const go=p.go?`<button class="fk-go" data-act="${esc(p.go.act)}"${p.go.v?` data-v="${esc(p.go.v)}"`:''}${p.go.id?` data-id="${esc(p.go.id)}"`:''}${p.go.k?` data-k="${esc(p.go.k)}"`:''}>${p.kind==='guide'?FK_IC.tip:''}<span>${esc(p.go.l)}</span><span aria-hidden="true">→</span></button>`:'';
  const del=p.kind==='me'&&p.nid===myId()&&!o.reply?`<button class="fk-del linkish small" data-act="flk-del" data-t="${p.t}">Delete</button>`:talk&&p.nid!==myId()?`<button class="fk-del linkish small" data-act="flk-report" data-id="${esc(p.id)}">Report</button>`:'';
  const acts=o.reply?'':`<div class="fk-acts">${talk?`<button class="fk-act fk-rp" data-act="flk-reply" data-id="${esc(p.id)}" title="Reply">${FK_IC.reply}<span class="fk-sr">Reply</span><b>${rc?fkK(rc):''}</b></button>`:`<span class="fk-act" title="Replies">${FK_IC.reply}<b>${rc?fkK(rc):''}</b></span>`}<button class="fk-act fk-rs${rs?' on':''}" data-act="flk-rs" data-id="${esc(p.id)}" aria-pressed="${rs}" title="Repeep">${FK_IC.rs}<b>${fkK(M.r+(rs?1:0))}</b></button>${talk?`<button class="fk-act fk-qb" data-act="flk-quote" data-id="${esc(p.id)}" title="Quote">${FK_IC.quote}<span class="fk-sr">Quote</span></button>`:''}<button class="fk-act fk-like${liked?' on':''}" data-act="flk-like" data-id="${esc(p.id)}" aria-pressed="${liked}" title="Like">${FK_IC.like}<b>${fkK(M.l+(liked?1:0))}</b></button><span class="fk-act fk-views" title="Views">${FK_IC.views}<b>${fkK(M.v)}</b></span>${del}</div>`;
  const vis=(p.rp||[]).concat(xr).filter(r=>r.t<=now).sort((x,y)=>x.t-y.t),open=S.flkOpen===p.id,show=open?vis:vis.slice(0,2);
  const th=!o.reply&&!o.teaser&&vis.length?`<ol class="fk-th">${show.map(r=>`<li>${fkCard(r,now,{reply:true})}</li>`).join('')}</ol>${vis.length>2?`<button class="fk-more-rp linkish small" data-act="flk-th" data-id="${esc(p.id)}">${open?'Show fewer replies':'Show '+(vis.length-2)+' more '+(vis.length-2===1?'reply':'replies')}</button>`:''}`:'';
  const cls=`fk-post${p.kind==='guide'?' fk-guide':''}${M.vir?' fk-vir':''}${o.reply?' fk-reply':''}${p.kind==='me'?' fk-me':''}`;
  return `<article class="${cls}" id="fk-${hid}" data-id="${esc(p.id)}">${fkAv(a,o.reply?32:42)}<div class="fk-b">${head}${o.reply&&p.to?`<p class="fk-to">Replying to <span class="fk-at">@${esc(p.to)}</span></p>`:p.re?fkReLine(p):''}${p.kind==='guide'?'<p class="fk-tipk">Tip from a citizen</p>':''}<p class="fk-x">${fkText(p.x)}</p>${q}${p.qt?fkQuoteBox(p.qt,now):''}${go}${M.vir&&!o.reply?'<p class="fk-virk">Trending</p>':''}${acts}${th}</div></article>`;
}
/* ── replies, quotes and mentions between leaders ──
   Saved on the leader's own peep in n.flk: r {n, t} answers the peep of nation n made at t, q {n, t} quotes it, m lists the
   nations whose leaders it mentions (@handle). Nothing new is stored anywhere else: the other player's client finds them
   in the region's records, shows them in the thread, in Mentions and in the bell. */
const FK_MN=5,FK_RM_KEEP=5,FK_MENT_WIN=30*DAY,FK_MSEEN='statehood.flock.ment',FK_NID=/^[A-Za-z0-9_-]{1,128}$/;
var fkXR=null,fkMnSel=0,fkMnShut=false,fkHmemo=null;
function fkPid(r){return r.n+':me:'+r.t;}
function fkBlocked(id){try{return typeof dmBlocked==='function'&&dmBlocked(id);}catch(e){return false;}}
/* may the player answer this peep: a player leader's peep, with a nation of their own, not while observing */
function fkCanPeep(){return !!(S.nation&&S.nation.name)&&!OBS;}
function fkCanTalk(p){return p.kind==='me'&&!p.npc&&!!p.nid&&fkCanPeep();}
/* the peep a pointer names, from the region's records (so it shows even when it is older than the view) */
/* peeps the moderators removed (press/<region>.fk): hidden from everyone, and dropped from the author's own record */
function fkStruck(nid,t){const d=typeof pressDoc==='function'?pressDoc():null;return !!(d&&d.fk&&d.fk.has(nid+'_'+t));}
function fkStrikeSig(){const d=typeof pressDoc==='function'?pressDoc():null;return d&&d.fk?d.fk.size+':'+PRESS.rev:'0';}
/* the strike list is read with the paper's (pressLoad, every few minutes at most), only where peeps of others show */
function fkStrikeLoad(){try{if(typeof pressLoad==='function')pressLoad();}catch(e){}}
function fkStrikeSweep(){
  const n=S.nation;if(!n||!n.name||OBS||!Array.isArray(n.flk))return;const me=myId(),gone=n.flk.filter(q=>q&&fkStruck(me,q.t));if(!gone.length)return;
  const m=clone(n),now=Date.now();m.flk=m.flk.filter(q=>!(q&&fkStruck(me,q.t)));if(!m.flk.length)delete m.flk;
  m.flkRm=(Array.isArray(m.flkRm)?m.flkRm:[]).concat(gone.map(q=>({t:q.t,at:now}))).slice(-FK_RM_KEEP);
  commit(m);saveSoon();toast(gone.length===1?'A moderator removed one of your peeps.':`A moderator removed ${gone.length} of your peeps.`);
}
function fkPeepAt(r){if(!r||fkStruck(r.n,r.t))return null;const x=findNation(r.n),e=x&&!x.npc&&x.n&&Array.isArray(x.n.flk)?x.n.flk.find(q=>q&&q.t===r.t):null;return e?{x,e}:null;}
function fkLeaderOf(x){return Object.assign(fkLeaderAcc(x),{nid:x.id,nn:x.n.name,pal:(x.n.flag&&x.n.flag.c)||[],flag:x.n.flag});}
function fkReLine(p){const x=findNation(p.re.n);if(!x||x.npc||!x.n)return '<p class="fk-to">Replying to a peep</p>';
  return `<p class="fk-to">Replying to <button type="button" class="fk-atb" data-act="flk-goto" data-id="${esc(fkPid(p.re))}" data-k="${esc(x.id+'|L')}">@${esc(fkLeaderH(x.n))}</button></p>`;}
/* the quoted peep, small, under the quoting one; plain (no buttons) inside the composer */
function fkQuoteBox(r,now,plain){
  const f=fkPeepAt(r);if(!f)return `<div class="fk-qp fk-qp-gone">${fkStruck(r.n,r.t)?'A moderator removed this peep.':'This peep has been deleted.'}</div>`;
  const L=fkLeaderOf(f.x),nm=plain?`<b class="fk-nm"><span>${esc(L.nm)}</span></b>`:`<button type="button" class="fk-nm" data-act="flk-goto" data-id="${esc(fkPid(r))}" data-k="${esc(f.x.id+'|L')}"><span>${esc(L.nm)}</span></button>`;
  return `<div class="fk-qp"><div class="fk-qp-h">${fkAv(L,20)}${nm}<span class="fk-hd">@${esc(L.h)}</span><span class="fk-dot" aria-hidden="true">·</span><time datetime="${new Date(f.e.t).toISOString()}">${fkRel(f.e.t,now)}</time></div><p class="fk-qp-x">${plain?esc(fkClip(f.e.x,160)):fkText(f.e.x)}</p></div>`;
}
/* the peep being answered or quoted, while it still exists */
function fkReNow(){const r=S.flkRe;if(!r)return null;const f=fkPeepAt(r);if(!f){S.flkRe=null;return null;}return {k:r.k,n:r.n,t:r.t,f};}
function fkReBar(re,now){const h=fkLeaderH(re.f.x.n);
  return `<div class="fk-ctx"><p class="fk-ctx-h"><span>${re.k==='r'?'Replying to':'Quoting'} <b>@${esc(h)}</b></span><button type="button" class="linkish small" data-act="flk-recancel">Cancel</button></p>${re.k==='q'?fkQuoteBox(re,now,true):`<p class="fk-ctx-x">${esc(fkClip(re.f.e.x,140))}</p>`}</div>`;}
/* every handle in the region: player leaders, the computer nations' governments, the Dispatch and the Assembly */
function fkHandles(){const sig=fkSig()+'|'+REG.id;if(fkHmemo&&fkHmemo.sig===sig)return fkHmemo.m;const m=new Map();
  for(const x of allNations()){if(!x.n||!x.n.name)continue;if(x.npc)m.set(fkNpcAcc(x).h.toLowerCase(),x.id+'|G');else if(x.n.leader)m.set(fkLeaderH(x.n).toLowerCase(),x.id+'|L');}
  m.set('dailydispatch','R|D');try{m.set(fkAsmAcc().h.toLowerCase(),'R|A');}catch(e){}
  fkHmemo={sig,m};return m;}
/* the other players a peep mentions, by their leader's handle (at most five) */
function fkMentionIds(x){const H=fkHandles(),me=myId(),out=[];
  for(const m of String(x).matchAll(/(^|\s)@([A-Za-z0-9_]{2,24})/g)){const k=H.get(m[2].toLowerCase());if(!k||!k.endsWith('|L'))continue;const id=k.slice(0,-2);if(id!==me&&!out.includes(id))out.push(id);}
  return out.slice(0,FK_MN);}
/* other leaders' peeps that answer, quote or mention the player's, newest first (none from a blocked nation) */
function fkMentionRecs(now){const me=myId(),out=[];if(!S.nation||!S.nation.name)return out;
  for(const x of allNations()){if(x.me||x.npc||x.id===me||!x.n||!Array.isArray(x.n.flk)||fkBlocked(x.id))continue;
    for(const q of x.n.flk){if(!q||q.t>now||now-q.t>FK_MENT_WIN||fkStruck(x.id,q.t))continue;const k=q.r&&q.r.n===me?'r':q.q&&q.q.n===me?'q':Array.isArray(q.m)&&q.m.includes(me)?'m':'';if(k)out.push({x,q,k,id:x.id+':me:'+q.t});}}
  return out.sort((a,b)=>b.q.t-a.q.t);}
/* a leader's peep as a card, for one older than the feed's window */
function fkLitePost(x,q){let a=null;try{a=fkAccByKey(x.id+'|L');}catch(e){}a=a||fkLeaderOf(x);
  const p={id:x.id+':me:'+q.t,t:q.t,nid:x.id,a,x:q.x,tags:fkTagsOf(q.x),topic:'',kind:'me',w:4,go:null,q:null,rp:[],ugc:true,city:'',ref:null};if(q.r)p.re=q.r;if(q.q)p.qt=q.q;if(q.m)p.mn=q.m;return p;}
function fkMentSeenT(){try{return +localStorage.getItem(FK_MSEEN)||0;}catch(e){return 0;}}
function fkMentNew(now){const t=fkMentSeenT();return fkMentionRecs(now).filter(r=>r.q.t>t).length;}
function fkFocusCompose(){const t=document.getElementById('flk-text');if(t){t.focus();t.scrollIntoView({block:'center'});}}
function fkFlash(id){const e=document.getElementById('fk-'+fkHid(id));if(!e)return;e.scrollIntoView({block:'center'});e.classList.remove('fk-flash');void e.offsetWidth;e.classList.add('fk-flash');setTimeout(()=>e.classList.remove('fk-flash'),1700);}
/* the @ picker under the composer: the leaders of the region's other player nations */
function fkMnTok(el){const v=el.value,c=el.selectionStart==null?v.length:el.selectionStart,m=/(^|\s)@([A-Za-z0-9_]{0,20})$/.exec(v.slice(0,c));return m?{q:m[2],at:c-m[2].length-1,end:c}:null;}
function fkMnCands(q){q=q.toLowerCase();const out=[];
  for(const x of allNations()){if(x.me||x.npc||!x.n||!x.n.name||!x.n.leader)continue;const h=fkLeaderH(x.n),hay=[h,x.n.name,x.n.leader].map(s=>String(s).toLowerCase());
    const s=!q||hay.some(v=>v.startsWith(q))?0:hay.some(v=>v.includes(q))?1:-1;if(s>=0)out.push({x,h,s});}
  return out.sort((a,b)=>a.s-b.s||String(a.x.n.name).localeCompare(String(b.x.n.name))).slice(0,6);}
function fkMnClose(){const u=document.getElementById('flk-mn');if(u)u.remove();const t=document.getElementById('flk-text');if(t){t.removeAttribute('aria-activedescendant');t.setAttribute('aria-expanded','false');}}
function fkMnUpdate(el){const t=fkMnTok(el),L=t?fkMnCands(t.q):[];if(!L.length){fkMnClose();return;}fkMnSel=clamp(fkMnSel,0,L.length-1);
  const old=document.getElementById('flk-mn');if(old)old.remove();
  el.insertAdjacentHTML('afterend',`<ul id="flk-mn" class="fk-mn" role="listbox" aria-label="Leaders to mention">${L.map((c,i)=>`<li role="option" id="flk-mn-${i}" data-h="${esc(c.h)}" aria-selected="${i===fkMnSel}">${fkAv(fkLeaderOf(c.x),28)}<span class="fk-mn-b"><b>${esc(fkLeaderNm(c.x.n))}</b><span class="fk-hd">@${esc(c.h)} · ${esc(c.x.n.name)}</span></span></li>`).join('')}</ul>`);
  el.setAttribute('aria-expanded','true');el.setAttribute('aria-activedescendant','flk-mn-'+fkMnSel);}
function fkMnPick(el,h){const t=fkMnTok(el);if(!t)return;const v=el.value,ins='@'+h+' ',nv=(v.slice(0,t.at)+ins+v.slice(t.end)).slice(0,FK_LEN),c=Math.min(nv.length,t.at+ins.length);
  el.value=nv;el.setSelectionRange(c,c);S.flkDraft=nv;const n=document.getElementById('flk-cnt');if(n)n.textContent=nv.length+' / '+FK_LEN;fkMnSel=0;fkMnClose();el.focus();}
/* the leader's composer */
/* bring the top of the feed into view, under the sticky bar, when it is above the screen */
function fkToFeed(){const f=document.getElementById('flk-new');if(!f)return;const top=f.getBoundingClientRect().top+window.scrollY-80;if(window.scrollY>top)window.scrollTo(0,Math.max(0,top));}
/* when the oldest of the last day's peeps turns a day old */
function fkNextPeep(n,now){const t=(n&&Array.isArray(n.flk)?n.flk:[]).filter(q=>q&&now-q.t<DAY).map(q=>q.t);return t.length?Math.min(...t)+DAY:now;}
function fkTodayCount(n,now){return (n&&Array.isArray(n.flk)?n.flk:[]).filter(q=>q&&now-q.t<DAY).length;}
function fkCompose(now){
  const n=S.nation;if(!n||!n.name)return '';const re=fkReNow();const left=FK_DAYMAX-fkTodayCount(n,now),d=S.flkDraft||'',L=fkLeaderAcc({id:myId(),n});L.pal=n.flag&&n.flag.c;
  return `<form class="fk-compose" id="flk-form" novalidate>${fkAv(Object.assign({},L,{flag:n.flag}),42)}<div class="fk-cb">${re?fkReBar(re,now):''}<label class="fk-sr" for="flk-text">${re?(re.k==='r'?'Reply':'Quote')+' as ':'Peep as '}${esc(L.nm)}</label>
    <textarea class="fk-ta" id="flk-text" maxlength="${FK_LEN}" rows="2" placeholder="${re?(re.k==='r'?'Write your reply':'Add your comment'):`What is happening in ${esc(n.name)}?`}" aria-autocomplete="list" aria-controls="flk-mn" aria-expanded="false"${left<=0?' disabled':''}>${esc(d)}</textarea>
    <div class="fk-cf"><span class="hint">Posting as <b>${esc(L.nm)}</b>. ${left>0?`${left} of ${FK_DAYMAX} peeps left today.`:`That is ten peeps today: the press office has taken your phone. You can peep again in ${fmtDur(fkNextPeep(n,now)-now)}.`}</span><span class="fk-cnt hint" id="flk-cnt">${d.length} / ${FK_LEN}</span><button class="btn fk-pbtn" type="submit"${left<=0?' disabled':''}>${re&&re.k==='r'?'Reply':'Peep'}</button></div></div></form>`;
}
const FK_SCOPES=[['nation','Nation'],['region','Region'],['all','All']];
function fkSeg(sc,cls){return `<div class="fk-seg ${cls||''}" role="radiogroup" aria-label="Whose peeps to show">${FK_SCOPES.map(([k,l])=>`<button role="radio" aria-checked="${sc===k}" class="${sc===k?'on':''}" data-act="flk-scope" data-k="${k}">${l}</button>`).join('')}</div>`;}
function fkScopeLine(sc,n){return sc==='nation'?`Peeps by and about ${esc(n?n.name:'your nation')}.`:sc==='region'?`Peeps from across ${esc(REG.the)}: other nations, the computer nations’ governments, the Assembly and the Daily Dispatch.`:`Everything: ${esc(n?n.name:'your nation')} and the rest of ${esc(REG.the)}, newest first.`;}
function fkTrendBox(sc,tr,n,cls){
  const where=sc==='nation'&&n?n.name:REG.name;
  if(!tr.length)return `<section class="fk-box ${cls||''}"><h2 class="fk-bh">Trending in ${esc(where)}</h2><p class="hint fk-pad">Nothing is trending yet. Give it an hour.</p></section>`;
  return `<section class="fk-box ${cls||''}"><h2 class="fk-bh">Trending in ${esc(where)}</h2><ol class="fk-trends">${tr.map((e,i)=>`<li><button class="fk-tr${S.flkTag===e.k?' on':''}" data-act="flk-trend" data-k="${esc(e.k)}"><span class="fk-tr-c">${i+1} · ${esc(fkTrendCat(e))}</span><span class="fk-tr-k">${esc(e.k)}</span><span class="fk-tr-n">${fkK(e.v)} ${e.v===1?'peep':'peeps'}</span></button></li>`).join('')}</ol></section>`;
}
function fkTrendCat(e){const K=e.kinds||{},has=k=>K[k]>0;if(e.k==='Weather'||has('wx')||/^#(Storm|Blizzard|Heatwave|Fog)/.test(e.k))return 'Weather';if(has('iss'))return 'Politics';if(has('asm'))return 'The Assembly';if(has('city')||has('bld'))return 'Cities';if(has('npc'))return 'Neighbours';if(has('log')||has('dsp'))return 'News';if(has('misc'))return 'Out and about';if(has('me'))return 'Your peeps';return 'Trending';}
function fkFollowBox(cands,now){
  if(!cands.length)return '';const F=fkLS().f;
  return `<section class="fk-box"><h2 class="fk-bh">Who to follow</h2><ul class="fk-wtf">${cands.map(a=>{const on=!!F[fkWhoKey(a)];return `<li>${fkAv(a,38)}<div class="fk-wtf-b"><button class="fk-nm" data-act="flk-who" data-k="${esc(fkWhoKey(a))}">${esc(a.nm)}</button>${fkBadge(a)}<span class="fk-hd">@${esc(a.h)}</span></div><button class="fk-fol${on?' on':''}" data-act="flk-follow" data-k="${esc(fkWhoKey(a))}" aria-pressed="${on}">${on?'Following':'Follow'}</button></li>`;}).join('')}</ul></section>`;
}
function fkAccByKey(wk){
  const [nid,k]=String(wk||'').split('|');if(nid==='R')return k==='D'?Object.assign(fkDspAcc(),{fol:30000+allNations().length*3500}):k==='A'?Object.assign(fkAsmAcc(),{fol:12000+allNations().length*1500}):null;
  const x=findNation(nid);if(!x)return null;
  if(x.npc){const a=Object.assign({nid:x.id,nn:x.n.name,pal:(x.n.flag&&x.n.flag.c)||[],npc:true},fkNpcAcc(x));a.fol=Math.round(9000+(+x.n.pop||40)*350);return a;}
  const F=fkFacts(x,territory(),fkNow());return fkAccounts(F).get(k)||null;
}
function fkPeople(x,now){
  const F=fkFacts(x,territory(),now),acc=fkAccounts(F),off=[...acc.values()].filter(a=>a.off),cit=[...acc.values()].filter(a=>!a.off);
  const row=a=>{const h=a.cit?fkHome(F,a.cit,now):null;return `<li class="fk-pp">${fkAv(a,44)}<div class="fk-pp-b"><div class="fk-h"><button class="fk-nm" data-act="flk-who" data-k="${esc(fkWhoKey(a))}">${esc(a.nm)}</button>${fkBadge(a)}<span class="fk-hd">@${esc(a.h)}</span></div><p class="fk-pp-s">${a.role?esc(a.role):a.tp?esc(FK_TNAME[a.tp]):''}${h?' · '+esc(h.nm):''} · ${fkK(a.fol)} followers</p><p class="fk-pp-bio">${esc(a.bio)}</p></div></li>`;};
  return `<section class="fk-sec"><h2 class="fk-bh">Officials</h2><ul class="fk-ppl">${off.map(row).join('')}</ul></section><section class="fk-sec"><h2 class="fk-bh">Citizens of ${esc(x.n.name)}</h2><p class="hint fk-pad">Thirty voices you will get to know. The first seven post the most.</p><ul class="fk-ppl">${cit.map(row).join('')}</ul></section>`;
}
function fkProfile(a,now){
  const F=a.cit?fkFacts(findNation(a.nid),territory(),now):null,h=F?fkHome(F,a.cit,now):null,fo=!!fkLS().f[fkWhoKey(a)],own=a.k==='L'&&a.nid===myId();
  return `<section class="fk-prof"><div class="fk-prof-band" style="background:${esc(safeColor(a.pal&&a.pal[0],'#1d6a5c'))}"></div><div class="fk-prof-in">${fkAv(a,72)}${own?'':`<button class="fk-fol${fo?' on':''}" data-act="flk-follow" data-k="${esc(fkWhoKey(a))}" aria-pressed="${fo}">${fo?'Following':'Follow'}</button>`}
    <h2 class="fk-prof-n">${esc(a.nm)}${fkBadge(a)}</h2><p class="fk-hd">@${esc(a.h)}</p><p class="fk-prof-bio">${esc(a.bio)}</p>
    <p class="fk-prof-m">${a.role?`<span>${esc(a.role)}</span>`:a.tp?`<span>${esc(FK_TNAME[a.tp])}</span>`:''}${h?`<span>Lives in ${esc(h.nm)}</span>`:''}${a.nn?`<span>${esc(a.nn)}</span>`:`<span>${esc(REG.name)}</span>`}<span><b>${fkK(a.fol)}</b> followers</span></p></div></section>`;
}
function flkView(now){
  now=fkNow();const n=S.nation;try{localStorage.setItem(FK_SEEN,'1');}catch(e){}fkStrikeLoad();
  const sc=fkScope(),tab=S.flkTab||'home',days=clamp(S.flkDays||2,2,7);
  const head=`<header class="fk-top"><span class="fk-logo">${FK_IC.bird}</span><span class="fk-word">Flock</span></header>`;
  const tabs=[['home','Timeline',FK_IC.home,'Timeline'],['trend','Trending',FK_IC.trend,'Trending'],['ment','Mentions',FK_IC.at,'Mentions'],['me','Your account',FK_IC.me,'You'],['people','Who’s who',FK_IC.people,'People']];
  if(tab==='ment')try{localStorage.setItem(FK_MSEEN,String(now));}catch(e){}
  let mnew=0;if(tab!=='ment')try{mnew=fkMentNew(now);}catch(e){}
  const left=`<aside class="fk-l">${head}<nav class="fk-tabs" aria-label="Flock">${tabs.map(([k,l,ic,sh])=>`<button class="fk-tab${tab===k||(k==='people'&&tab==='who')?' on':''}" data-act="flk-tab" data-k="${k}"${tab===k?' aria-current="page"':''}>${ic}<span class="fk-tl">${l}</span><span class="fk-ts">${sh}</span>${k==='ment'&&mnew?`<span class="fk-tn">${mnew>9?'9+':mnew}<span class="fk-sr"> new</span></span>`:''}</button>`).join('')}</nav>
    <p class="fk-lh">Show</p>${fkSeg(sc,'fk-seg-l')}${n&&n.name?`<button class="btn fk-big" data-act="flk-compose">Peep</button>`:''}
    <p class="fk-lnote">Flock is the platform most ${esc(n?plural(n.demonym||n.name):'people')} use. Everything here follows what really happens in ${esc(REG.the)}.</p></aside>`;
  let feed=null;try{feed=fkFeed(sc,days);}catch(e){feed={posts:[],ms:0};}
  fkXR=feed.xr||null;const reply=S.flkRe?fkCompose(now):'';
  const vis=feed.posts.filter(p=>p.t<=now),tr=fkTrends(vis,now,8);
  let centre='',title='Timeline',sub=fkScopeLine(sc,n);
  if(tab==='trend'){title='Trending';sub=`What ${sc==='nation'&&n?esc(n.name):esc(REG.the)} is peeping about in the last 24 hours. Select one to see the peeps.`;
    centre=reply+fkTrendBox(sc,fkTrends(vis,now,20),n,'fk-box-wide')+fkHappening(vis,now);}
  else if(tab==='ment'){title='Mentions';sub=`Other leaders of ${esc(REG.the)} answering your peeps, quoting them or mentioning you.`;
    let all=feed;if(sc!=='all'){try{all=fkFeed('all',days);}catch(e){}}fkXR=all.xr||null;const by=new Map(all.posts.map(p=>[p.id,p]));
    const list=fkMentionRecs(now).map(r=>by.get(r.id)||fkLitePost(r.x,r.q));
    centre=reply+fkList(list,now,true,'Nobody has answered, quoted or mentioned you yet. Reply to another leader’s peep, or type @ to mention one: when they answer, it shows here.');}
  else if(tab==='people'){title='Who’s who';sub='Citizens and officials you will meet on Flock.';const me=allNations().find(x=>x.me);centre=me?fkPeople(me,now):'<div class="empty"><p class="empty-h">No nation yet</p></div>';}
  else if(tab==='who'){const a=fkAccByKey(S.flkWho);if(!a){S.flkTab='home';return flkView(now);}title=a.nm;sub='';
    let all=feed.posts;if(sc!=='all'){try{const f=fkFeed('all',days);all=f.posts;fkXR=f.xr||null;}catch(e){}}const mine=all.filter(p=>p.t<=now&&fkWhoKey(p.a)===S.flkWho);
    centre=fkProfile(a,now)+reply+fkList(mine,now,true,'This account has not peeped in the last '+days+' days.');}
  else if(tab==='me'){title='Your account';sub='The official account of your head of government.';const L=n&&n.name?Object.assign(fkLeaderAcc({id:myId(),n}),{pal:n.flag&&n.flag.c,nid:myId(),nn:n.name}):null;
    if(L){try{const me=allNations().find(x=>x.me);L.fol=fkAccounts(fkFacts(me,territory(),now)).get('L').fol;}catch(e){}}
    let all=feed.posts;if(sc==='region'){try{const f=fkFeed('nation',days);all=f.posts;fkXR=f.xr||null;}catch(e){}}
    centre=(L?fkProfile(L,now):'')+fkCompose(now)+fkList(all.filter(p=>p.t<=now&&p.kind==='me'&&p.nid===myId()),now,false,'You have not peeped yet. Say something to the nation: it will answer.');}
  else{
    const f=S.flkTag||null,list=f?vis.filter(p=>fkMatch(p,f)):vis;
    centre=`${fkSeg(sc,'fk-seg-c')}${f?`<div class="fk-filter"><span>Showing peeps about <b>${esc(f)}</b> (${list.length})</span><button class="linkish small" data-act="flk-clear">Show everything</button></div>`:''}
      ${fkCompose(now)}<div class="fk-trchips">${tr.slice(0,5).map(e=>`<button class="fk-chip${f===e.k?' on':''}" data-act="flk-trend" data-k="${esc(e.k)}">${esc(e.k)}</button>`).join('')}</div>
      <div id="flk-new" class="fk-newwrap"></div>${fkBanner(n)}${fkList(list,now,sc!=='nation',f?'No peeps about that in this view. Try All.':'Nothing yet. Give it a few minutes: someone always has something to say.',true)}`;
    S.flkShownT=list.length?list[0].t:0;
  }
  const right=`<aside class="fk-r">${tab==='trend'?'':fkTrendBox(sc,tr,n)}${fkFollowBox(fkWtf(now),now)}<p class="fk-foot">Peeps are written from the records of ${esc(REG.the)}: every viewer sees the same feed. Likes and follows stay on this device.</p></aside>`;
  return `<div class="fk" data-tab="${esc(tab)}">${FK_SPRITE}<div class="fk-in">${left}<section class="fk-c"><header class="fk-ch"><h1 class="fk-title">${esc(title)}</h1>${sub?`<p class="fk-sub">${sub}</p>`:''}</header>${centre}</section>${right}</div></div>`;
}
function fkBanner(n){
  if(!n)return '';const p=pol(n),out=[];
  if((n.answered||[]).some(a=>a&&/Flock is blocked/i.test(a.fx||''))&&p.censorship)out.push(`Flock is blocked in ${esc(n.name)}. You are reading it through a VPN, like everyone else.`);
  if(p.stateNetwork)out.push('Ministers post on Plaza, the state network, first. They still come here for the replies.');
  if(p.socialMediaAge)out.push('Under-sixteens are off Flock by law. The grown-ups are making up for it.');
  return out.length?`<p class="fk-banner">${out.join(' ')}</p>`:'';
}
function fkList(list,now,chip,empty,paged){
  if(!list.length)return `<div class="empty fk-empty"><p class="empty-h">Quiet on Flock</p><p>${esc(empty)}</p></div>`;
  const N=paged?Math.max(FK_PAGE,S.flkN||FK_PAGE):list.length,days=clamp(S.flkDays||2,2,7);
  const more=paged&&list.length>N?`<button class="btn ghost fk-moreb" data-act="flk-more">Show more peeps</button>`:paged&&days<7?`<button class="btn ghost fk-moreb" data-act="flk-older">Show older peeps</button>`:'';
  const caught=paged&&pol(S.nation).chronoFeed&&!more?'<p class="fk-caught">You are all caught up.</p>':'';
  return `<div class="fk-feed">${list.slice(0,N).map(p=>fkCard(p,now,{chip})).join('')}</div>${more}${caught}`;
}
function fkHappening(vis,now){
  const top=vis.filter(p=>p.kind!=='reply'&&now-p.t<DAY).sort((a,b)=>fkMetrics(b).l-fkMetrics(a).l).slice(0,3);if(!top.length)return '';
  return `<section class="fk-sec"><h2 class="fk-bh">Most liked today</h2><div class="fk-feed">${top.map(p=>fkCard(p,now,{chip:true})).join('')}</div></section>`;
}
function fkWtf(now){
  const me=allNations().find(x=>x.me),out=[],F=fkLS().f;
  try{if(me){const A=fkAccounts(fkFacts(me,territory(),now));for(const k of ['c4','c6','Mfin','c2','F','c0','c3'])if(A.get(k)&&!F[fkWhoKey(A.get(k))])out.push(A.get(k));}}catch(e){}
  const d=Object.assign(fkDspAcc(),{fol:30000+allNations().length*3500});if(!F['R|D'])out.splice(1,0,d);
  return out.slice(0,3);
}
/* ── clicks and typing ── */
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act^="flk-"]');if(!el)return;const a=el.dataset.act;
  if(a==='flk-tab'){S.flkTab=el.dataset.k;S.flkN=FK_PAGE;render();window.scrollTo(0,0);return;}
  if(a==='flk-scope'){const k=el.dataset.k;S.flkScope=k;try{localStorage.setItem(FK_SCOPE,k);}catch(err){}S.flkN=FK_PAGE;S.flkTag=null;render();return;}
  if(a==='flk-trend'){const away=S.view!=='flock';S.flkTag=el.dataset.k;S.flkTab='home';S.flkN=FK_PAGE;if(away)S.view='flock';render();if(away)window.scrollTo(0,0);else fkToFeed();return;}
  if(a==='flk-clear'){S.flkTag=null;S.flkN=FK_PAGE;render();return;}
  if(a==='flk-more'){S.flkN=(S.flkN||FK_PAGE)+FK_PAGE;render();return;}
  if(a==='flk-older'){S.flkDays=Math.min(7,(S.flkDays||2)+1);S.flkN=(S.flkN||FK_PAGE)+FK_PAGE;render();return;}
  if(a==='flk-new'){S.flkN=FK_PAGE;render();fkToFeed();return;}
  if(a==='flk-th'){S.flkOpen=S.flkOpen===el.dataset.id?null:el.dataset.id;render();return;}
  if(a==='flk-who'){S.flkWho=el.dataset.k;S.flkTab='who';S.flkN=FK_PAGE;if(S.view!=='flock')S.view='flock';render();window.scrollTo(0,0);return;}
  if(a==='flk-compose'){if(S.flkTab!=='home'&&S.flkTab!=='me'){S.flkTab='home';render();}const t=document.getElementById('flk-text');if(t){t.focus();t.scrollIntoView({block:'center'});}return;}
  if(a==='flk-like'||a==='flk-rs'){const id=el.dataset.id,L=fkLS(),k=a==='flk-like'?'l':'r';if(L[k][id])delete L[k][id];else L[k][id]=1;fkLSsave();
    const on=!!L[k][id],b=el.querySelector('b');el.classList.toggle('on',on);el.setAttribute('aria-pressed',on);if(b){const p=fkFindPost(id),M=p?fkMetrics(p):null;if(M)b.textContent=fkK((k==='l'?M.l:M.r)+(on?1:0));}return;}
  if(a==='flk-follow'){const k=el.dataset.k,F=fkLS().f;if(F[k])delete F[k];else F[k]=1;fkLSsave();document.querySelectorAll('.fk-fol[data-k="'+(window.CSS&&CSS.escape?CSS.escape(k):k)+'"]').forEach(b=>{const on=!!F[k];b.classList.toggle('on',on);b.textContent=on?'Following':'Follow';b.setAttribute('aria-pressed',on);});return;}
  if(a==='flk-reply'||a==='flk-quote'){const m=/^(.+):me:(\d+)$/.exec(el.dataset.id||'');if(!m||!fkCanPeep())return;const r={k:a==='flk-reply'?'r':'q',n:m[1],t:+m[2]};if(!fkPeepAt(r))return;
    S.flkRe=r;if(S.flkTab==='people')S.flkTab='home';render();fkFocusCompose();return;}
  if(a==='flk-report'){const m=/^(.+):me:(\d+)$/.exec(el.dataset.id||''),f=m&&fkPeepAt({n:m[1],t:+m[2]});if(!f||f.x.me||!fkCanPeep())return;
    Promise.resolve(window.claude&&window.claude.use?window.claude.use('report'):null).then(R=>{if(R)R.open({kind:'post',target:f.x.id,post:'flk:'+f.x.id+':'+f.e.t,reg:REG.id,name:f.x.n.name,x:String(f.e.x).slice(0,600)});else toast('Reporting needs a connection to the region.');}).catch(()=>{});return;}
  if(a==='flk-recancel'){S.flkRe=null;render();const t=document.getElementById('flk-text');if(t)t.focus();return;}
  if(a==='flk-goto'){const id=el.dataset.id;S.flkOpen=id;if(S.view!=='flock'||!document.getElementById('fk-'+fkHid(id))){S.flkWho=el.dataset.k;S.flkTab='who';S.flkN=FK_PAGE;S.view='flock';}render();fkFlash(id);return;}
  if(a==='flk-del'){const t=+el.dataset.t,n=clone(S.nation);n.flk=(n.flk||[]).filter(q=>q.t!==t);if(!n.flk.length)delete n.flk;commit(n);render();toast('Peep deleted.');return;}
});
function fkFindPost(id){for(const v of fkFeeds.values())for(const p of v.v.posts){if(p.id===id)return p;for(const r of p.rp||[])if(r.id===id)return r;}return null;}
document.addEventListener('submit',e=>{
  if(!e.target||e.target.id!=='flk-form')return;e.preventDefault();
  const ta=document.getElementById('flk-text'),x=String(ta?ta.value:'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,FK_LEN),now=Date.now();
  if(!S.nation||!x){toast('Write something first.');return;}
  if(fkTodayCount(S.nation,now)>=FK_DAYMAX){toast('That is ten peeps in a day. Try again tomorrow.');return;}
  const e1={t:now,x},re=fkReNow();if(re)e1[re.k]={n:re.n,t:re.t};const mn=fkMentionIds(x);if(mn.length)e1.m=mn;const far=!!re&&re.n!==myId();
  const n=clone(S.nation);n.flk=(Array.isArray(n.flk)?n.flk:[]).concat(e1).slice(-FK_KEEP);gbBump(n,'flk',1,now);if(far)gbBump(n,'flkx',1,now);commit(n);saveSoon();S.flkDraft='';S.flkRe=null;S.flkN=FK_PAGE;S.flkTag=null;fkMnClose();render();
  const told=mn.filter(id=>!far||id!==re.n).length;
  toast((re?`${re.k==='r'?'Replied to':'Quoted'} @${fkLeaderH(re.f.x.n)}.`:'Peeped. The nation is reading it.')+(told?` ${told===1?'One leader':told+' leaders'} will see the mention.`:''));
},true);
document.addEventListener('input',e=>{const el=e.target;if(!el||el.id!=='flk-text')return;S.flkDraft=el.value;const c=document.getElementById('flk-cnt');if(c)c.textContent=el.value.length+' / '+FK_LEN;fkMnSel=0;fkMnShut=false;fkMnUpdate(el);});
document.addEventListener('keydown',e=>{const el=e.target;if(!el||el.id!=='flk-text')return;const u=document.getElementById('flk-mn');
  if(!u){if(e.key==='Escape'&&S.flkRe&&!el.value){e.preventDefault();e.stopImmediatePropagation();S.flkRe=null;render();const t=document.getElementById('flk-text');if(t)t.focus();}return;}
  const n=u.children.length;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();fkMnSel=(fkMnSel+(e.key==='ArrowDown'?1:n-1))%n;fkMnUpdate(el);return;}
  if(e.key==='Enter'||e.key==='Tab'){const li=u.children[fkMnSel];if(li){e.preventDefault();e.stopImmediatePropagation();fkMnPick(el,li.dataset.h);}return;}
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();fkMnShut=true;fkMnClose();}},true);
document.addEventListener('mousedown',e=>{const li=e.target.closest&&e.target.closest('#flk-mn li');if(!li)return;e.preventDefault();const t=document.getElementById('flk-text');if(t)fkMnPick(t,li.dataset.h);});
/* focus left the composer: the list goes. A redraw that puts a new copy of the composer in its place and focuses it is
   no leaving (render brings the list back to the new copy) */
document.addEventListener('focusout',e=>{if(e.target&&e.target.id==='flk-text')setTimeout(()=>{const a=document.activeElement;if(!a||a.id!=='flk-text')fkMnClose();},0);});
/* the bell: another leader answered, quoted or mentioned the player; the notice opens Mentions at that peep */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||!n.name||OBS)return [];let R=[];try{R=fkMentionRecs(now);}catch(e){return [];}
  if(R.length)fkStrikeLoad();
  const rm=(Array.isArray(n.flkRm)?n.flkRm:[]).filter(r=>now-r.at<FK_MENT_WIN).map(r=>({t:r.at,k:'flock',kl:'Flock',go:'flock',
    txt:`A moderator removed one of your peeps, from ${fkDay(r.t,1)} at ${fkTime(r.t)}. Peeps follow the same rules as everything else players write.`}));
  return rm.concat(R.slice(0,20).map(r=>({t:r.q.t,k:'flock',kl:'Flock',go:'flock',fk:r.id,
    txt:`${fkLeaderNm(r.x.n)}${r.x.n.ruler?' of '+r.x.n.name:''} ${r.k==='r'?'replied to your peep':r.k==='q'?'quoted your peep':'mentioned you'}: “${fkClip(String(r.q.x),120)}”`})));
});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="nt-go"][data-fk]');if(!el)return;
  S.flkTab='ment';S.flkN=FK_PAGE;S.flkTag=null;const id=el.dataset.fk;setTimeout(()=>fkFlash(id),120);},true);
/* new peeps arrive while the page is open: a pill offers them, nothing jumps */
setInterval(()=>{try{
  if(S.view!=='flock'||(S.flkTab&&S.flkTab!=='home')||document.hidden)return;const now=fkNow(),f=fkFeed(fkScope(),clamp(S.flkDays||2,2,7)),k=f.posts.filter(p=>p.t<=now&&p.t>(S.flkShownT||0)&&fkMatch(p,S.flkTag)).length;
  const w=document.getElementById('flk-new');if(w)w.innerHTML=k?`<button class="fk-new" data-act="flk-new">↑ ${k} new ${k===1?'peep':'peeps'}</button>`:'';
}catch(e){}},20000);
VIEWS_EXT.flock=now=>flkView(now);

/* ── the saved field: the leader's peeps, checked ── */
/* a pointer to another leader's peep: a nation id and the peep's time */
function fkPtrNorm(v){return v&&typeof v==='object'&&typeof v.n==='string'&&FK_NID.test(v.n)&&typeof v.t==='number'&&isFinite(v.t)&&v.t>=1.7e12?{n:v.n,t:Math.round(v.t)}:null;}
function fkNorm(d){
  if(!Array.isArray(d))return null;const now=Date.now(),out=[];
  for(const q of d.slice(-FK_KEEP*2)){if(!q||typeof q!=='object'||typeof q.t!=='number'||!isFinite(q.t)||q.t<1.7e12||q.t>now+DAY||typeof q.x!=='string')continue;
    const x=q.x.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,FK_LEN);if(!x)continue;if(out.some(o=>o.t===q.t))continue;
    const o={t:Math.round(q.t),x},r=fkPtrNorm(q.r),qq=r?null:fkPtrNorm(q.q);if(r)o.r=r;else if(qq)o.q=qq;
    if(Array.isArray(q.m)){const m=[...new Set(q.m.filter(v=>typeof v==='string'&&FK_NID.test(v)))].slice(0,FK_MN);if(m.length)o.m=m;}
    out.push(o);}
  out.sort((a,b)=>a.t-b.t);return out.length?out.slice(-FK_KEEP):null;
}
NORM_HOOKS.push((n,d)=>{const v=fkNorm(d&&d.flk);if(v)n.flk=v;else delete n.flk;});
/* n.flkRm: the player's peeps a moderator removed, [{t: the peep's time, at: when}], the last five, for the bell */
NORM_HOOKS.push((n,d)=>{const L=(Array.isArray(d&&d.flkRm)?d.flkRm:[]).filter(r=>r&&typeof r==='object'&&Number.isFinite(r.t)&&Number.isFinite(r.at)&&r.t>=1.7e12&&r.at>=r.t).slice(-FK_RM_KEEP).map(r=>({t:Math.round(r.t),at:Math.round(r.at)}));if(L.length)n.flkRm=L;else delete n.flkRm;});
/* ── the bell: “You’re trending” when a peep about your nation takes off (one in any twelve hours) ── */
let fkBellAsk=0;
/* the nation's own peeps (no newspaper, no neighbours): cheap enough for the bell and the teaser, built only when the browser is idle */
let fkOwnV=null;
function fkOwn(build){
  const now=fkNow(),me=allNations().find(x=>x.me);if(!me)return null;const W=fkWin(2,now),sig=fkSig(),k=[me.id,W.to,sig,fkRiversReady()?1:0].join('#');
  if(fkOwnV&&fkOwnV.k===k)return fkOwnV.v;const hit=fkFeeds.get('nation2');if(hit&&hit.v.to===W.to)return hit.v.posts;if(!build)return null;
  const t0=performance.now(),v=fkNationBuild(me,Math.max(W.from,me.n.founded||0),W.to,false,now,sig,true).posts.slice().sort((a,b)=>b.t-a.t);if(!fkFirst)fkFirst={at:t0,ms:performance.now()-t0,scope:'own',days:2};fkOwnV={k,v};return v;
}
NOTIF_SOURCES.push((n,now)=>{
  if(!n||!n.name)return [];const posts=fkOwn(false);
  if(!posts){if(now-fkBellAsk>FK_BUCKET){fkBellAsk=now;fkIdle(()=>{try{fkOwn(true);fkBellRefresh();}catch(e){}});}return [];}
  const me=myId(),out=[],blk=new Set();
  for(const p of posts.slice().sort((a,b)=>a.t-b.t)){if(p.nid!==me||p.t>now||now-p.t>DAY||!(p.tags&&p.tags.length))continue;const M=fkMetrics(p);if(!M.vir)continue;const b=Math.floor(p.t/(12*FK_HR));if(blk.has(b))continue;blk.add(b);
    const t=p.t+30*FK_MIN;if(t>now)continue;out.push({t,k:'flock',kl:'Flock',txt:`You’re trending: ${p.tags[0]}. ${fkK(M.l)} likes on a peep by ${p.a.nm}.`,go:'flock'});}
  return out.slice(-2);
});
/* in one pass (passRun), as a page is drawn: the feed asks the same questions of every city and nation many times over */
function fkIdle(f){const g=()=>passRun(f,null,[]);if(window.requestIdleCallback)requestIdleCallback(g,{timeout:3000});else setTimeout(g,600);}
function fkBellRefresh(){if(S.notifOpen||typeof bellButton!=='function')return;document.querySelectorAll('.bell').forEach(b=>{try{b.outerHTML=bellButton(Date.now());}catch(e){}});}
/* ── the Nation page: what people are saying (filled in when the browser is idle, never at page load) ── */
function fkTeaserHTML(now){
  const posts=fkOwn(false);if(!posts)return '';
  const top=posts.filter(p=>p.t<=now&&now-p.t<DAY&&p.kind!=='guide').sort((a,b)=>fkMetrics(b).l-fkMetrics(a).l||b.t-a.t).slice(0,2);
  return top.length?`<div class="fk-feed fk-teaser-feed">${top.map(p=>fkCard(p,now,{teaser:true})).join('')}</div>`:'<p class="hint">Nobody has peeped yet. Give it a minute.</p>';
}
NATION_SECTIONS.push(nvTag('people',(x,now)=>{
  if(!x||!x.me||!x.n||!x.n.name)return '';now=fkNow();const body=fkTeaserHTML(now);
  if(!body)fkIdle(()=>{try{fkOwn(true);const el=document.getElementById('fk-teaser-body');if(el)el.innerHTML=fkTeaserHTML(fkNow());}catch(e){}});
  return `<section class="section fk-teaser">${FK_SPRITE}<div class="fk-teaser-h"><h2 class="h2">What people are saying</h2><button class="linkish" data-act="go" data-v="flock">Open Flock →</button></div><div id="fk-teaser-body">${body||'<p class="hint">Listening in…</p>'}</div></section>`;
}));
/* ── How to play ── */
HELP_EXT.push({k:'flock',t:'Flock',body:n=>`<p><b>Flock</b> is the platform most citizens use, and the page of that name is its timeline. Citizens, your ministers, your own head of government, the national ${esc(n&&n.animal?n.animal:'animal')}’s fan club and the Daily Dispatch post about what is really happening: the edicts you decide, the stats that move, the buildings that open in your cities, the weather over them, wars, trade, the Assembly, fleeting finds and space. Nobody talks about a building your city does not have.</p>
<p><b>Who posts.</b> Every nation has thirty citizens of its own, with names in the flavour of its region and language, homes in its real cities, jobs and temperaments: grumblers, boosters, wits, experts, a conspiracy uncle, a gossip and a local reporter. The first seven post the most, so you will get to know them. Ministers post as themselves, and only while they hold office.</p>
<p><b>When.</b> Within minutes of a decision, several people react: the reporter quotes the new law, the minister defends it, and others cheer, complain or make jokes. Bigger effects get more reactions. When nothing much happens, people still talk, just less; busy days and big nations are louder. About one post in ten, while it is true, is a citizen’s tip that points somewhere useful: food running short, land credits unspent, an edict left waiting a day, a vote about to close, a fleeting find in reach, a city with free building ${typeof blkOf==='function'?'blocks':'plots'}, idle explorers, tired troops at war or a sabotaged trade route.</p>
<p><b>Nation, Region and All.</b> The switch at the top chooses whose peeps you see: your nation’s, the rest of ${esc(REG.the)} (other players’ citizens and leaders, the computer nations’ governments, the Assembly and the Dispatch), or both, with a badge on each peep showing where it comes from. Trending follows the same choice, and selecting a trend filters the timeline.</p>
<p><b>Your voice.</b> You may peep as your head of government, up to ${FK_DAYMAX} times a day and ${FK_LEN} characters each. Citizens answer, warmly or not, depending on your government’s approval and what you said, and other players see your peeps in their region feed. Under another leader’s peep, <b>Reply</b> answers it (your reply shows under their peep) and <b>Quote</b> peeps it again with your comment; type @ to mention a leader of ${esc(REG.the)}. They hear of it in their bell and under <b>Mentions</b>, and so do you when they answer. <b>Report</b>, under another leader’s peep, sends it to the moderators, who can remove it for everyone. Likes, repeeps and follows are kept on this device only, for fun.</p>
<p><b>Everyone sees the same feed.</b> Peeps are worked out from the region’s records and the clock, so they stay put when you reload and other players see the same ones. The last two days show first; older peeps, back to a week, come with “Show older peeps”.</p>`});

