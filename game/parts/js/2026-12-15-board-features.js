/* ───────── The Community Board, part three (2026-12-15): views and Hot, polls, support and a status for suggestions,
   a help topic's accepted answer, the labels the game keeps (Deal done, Passed or Failed, the status), and YouTube
   videos and Spotify tracks in posts. The server's side: functions/board.js (cbSeen, cbVote, cbSupport, cbAnswer,
   cbDeal, cbMod status) and functions/civic.js (an Assembly debate's result); docs/community-board.md ───────── */
const CBF_HOT_VW=300,CBF_SS={planned:'Planned',building:'Building',live:'Live',declined:'Declined'};
CB.pollC={};CB.pollMe={};CB.pollChg={};CB.suMe={};CB.suAsk={};CB.emb=new Set();
CB_SAY.push('cb_no_poll','cb_poll_closed','cb_own','cb_not_help','cb_not_trade');

/* the new fields of a topic: its poll, views, support and status, the deal, the vote's result, the accepted answer */
cbPost=(f=>function(id,d){const p=f.apply(this,arguments);if(p&&d)try{
  const P=d.pl;if(P&&typeof P==='object'&&Array.isArray(P.o)&&P.o.length>=2)p.pl={q:String(P.q||'').slice(0,140),o:P.o.slice(0,8).map(v=>String(v||'').slice(0,80)),e:Number(P.e)||0};
  p.vw=Math.max(0,Number(d.vw)||0);p.up=Math.max(0,Number(d.up)||0);p.ss=CBF_SS[d.ss]?d.ss:'';p.dl=d.dl===1||d.dl===true;p.ps=d.ps==='p'||d.ps==='f'?d.ps:'';
  if(p.sv&&d.sv&&typeof d.sv.r==='string'&&CB_ID.test(d.sv.r))p.sv.r=d.sv.r;}catch(e){}return p;})(cbPost);

function cbfChips(p){
  return (p.ps?`<span class="chip cbf-ps ${p.ps}">${p.ps==='p'?'Passed':'Failed'}</span>`:'')+(p.dl?'<span class="chip ok cbf-dl">Deal done</span>':'')+(p.ss?`<span class="chip cbf-ss s-${p.ss}">${CBF_SS[p.ss]}</span>`:'');
}
/* a row: the labels after the title, a suggestion's support, the views on hover; a topic many have read is Hot */
cbRow=(f=>function(reg,p,o){let h=f.apply(this,arguments);if(!h||!p)return h;try{
  const c=cbfChips(p),up=reg===CB_SUG.id?`<span class="cbf-up" title="${p.up} ${p.up===1?'nation supports':'nations support'} it">▲ ${cbCount(p.up)}</span>`:'';
  if(c||up)h=h.replace(/(<span class="cb-row-t">[\s\S]*?<\/span>)/,`$1 ${c}${up}`);
  if(p.vw)h=h.replace('<span class="cbx-rb',`<span title="${p.rc} ${p.rc===1?'reply':'replies'}, ${cbCount(p.vw)} ${p.vw===1?'view':'views'}" class="cbx-rb`);
}catch(e){}return h;})(cbRow);
cbRowState=(f=>function(p,nw){const s=f.apply(this,arguments);
  if(s&&s.k==='bub'&&s.c!=='hot'&&(p.vw||0)>=CBF_HOT_VW)return {k:'bub',c:'hot',l:'Hot topic'+(nw&&(nw.n||nw.fresh)?', new posts':', no new posts')};return s;})(cbRowState);

/* the topic: its labels and views by the title; the accepted answer marked, and a link to it from the first post */
cbArticle=(f=>function(reg,p,tid){let h=f.apply(this,arguments);if(!p||p.hd)return h;try{const T=CB.topic;
  if(!tid){const c=cbfChips(p)+(p.sv&&p.sv.r?`<a class="chip ok cbf-goans" href="#cb-${p.sv.r}" data-act="cb-jump" data-id="${p.sv.r}">See the accepted answer</a>`:'')+(p.vw?`<span class="chip cbf-vw" title="Nations that opened it, each counted once a day">${cbCount(p.vw)} ${p.vw===1?'view':'views'}</span>`:'');
    if(c)h=h.replace('</div><h2 class="cb-ti">',c+'</div><h2 class="cb-ti">');}
  else if(T&&T.p&&T.p.sv&&T.p.sv.r===p.id)h=h.replace('<article class="cb-post','<article class="cb-post cbf-ans"').replace('<div class="cb-body">',`<div class="cb-body"><p class="cbf-ansb">✓ The accepted answer${T.p.sv.nm?`, chosen by ${esc(T.p.sv.nm)}`:''}</p>`);
}catch(e){}return h;})(cbArticle);
function cbfMayAnswer(tp){return S.mode==='world'&&!OBS&&!!S.uid&&(tp.a===S.uid||cbStaff()||(typeof mtrAmb==='function'&&mtrAmb()));}
/* the poll above the first post's reactions; under a help topic's replies, Accept as the answer */
cbReacts=(f=>function(reg,p,tid){const h=f.apply(this,arguments);let pre='',post='';try{const T=CB.topic;
  if(!tid&&p&&p.pl&&T&&T.id===p.id)pre=cbfPoll(T,p);
  else if(tid&&p&&T&&T.id===tid&&T.p&&T.p.tg==='help'&&!(T.p.sv&&T.p.sv.r)&&p.a!==T.p.a&&!p.of&&!p.as&&cbfMayAnswer(T.p))
    post=`<p class="cbf-acc"><button type="button" class="btn small ghost" data-act="cbf-ans" data-reg="${esc(reg)}" data-t="${tid}" data-r="${p.id}"${CB.busy?' disabled':''}>✓ Accept as the answer</button></p>`;
}catch(e){}return pre+h+post;})(cbReacts);

/* ── polls: the counts are read only while the topic is open (cbPoll/{tid}), the reader's own vote once ── */
function cbfPollWatch(T){
  if(!S.db||T.pollOn)return;T.pollOn=1;const id=T.id;
  T.off.push(S.db.doc('cbPoll/'+id).as('board.poll').onSnapshot(s=>{const d=s.exists?s.data()||{}:{};
    CB.pollC[id]={n:Array.isArray(d.n)?d.n.map(v=>Math.max(0,Number(v)||0)):[],v:Math.max(0,Number(d.v)||0)};if(CB.topic&&CB.topic.id===id)quietRender();},()=>{}));
  /* the reader's own vote, once; a vote cast before the answer comes is newer, and stays */
  if(S.uid&&CB.pollMe[id]==null)S.db.doc('cbPv/'+id+'~'+S.uid).get().then(s=>{if(CB.pollMe[id]!=null)return;const i=s.exists?(s.data()||{}).i:null;CB.pollMe[id]=Number.isInteger(i)?i:-1;quietRender();},()=>{if(CB.pollMe[id]==null)CB.pollMe[id]=-1;});
}
/* a poll closes on the server's wall clock, as every board stamp (never a region's own time) */
function cbfIn(t,now){const m=Math.max(1,Math.round((t-now)/6e4));return m<60?`in ${m} min`:m<48*60?`in ${Math.round(m/60)} h`:`in ${Math.round(m/1440)} days`;}
function cbfPoll(T,p){
  cbfPollWatch(T);
  const pl=p.pl,C=CB.pollC[p.id],me=CB.pollMe[p.id],now=Date.now(),shut=now>pl.e||p.lk,v=pl.o.map((_,i)=>C&&C.n[i]||0),tot=v.reduce((a,b)=>a+b,0),top=Math.max(0,...v);
  /* a reader sees the counts once they have voted; the author and staff at once, and may vote too (Cast my vote) */
  const can=!shut&&S.mode==='world'&&!OBS&&!!S.uid,show=shut||me>=0||p.a===S.uid||cbStaff(),pick=can&&(!show||!!CB.pollChg[p.id]);
  const opts=pl.o.map((o,i)=>{
    if(pick)return `<li><button type="button" class="btn ghost nw-pl-b${me===i?' on':''}" data-act="cbf-vote" data-reg="${esc(T.reg)}" data-t="${p.id}" data-i="${i}" aria-pressed="${me===i}"${CB.busy==='vote'?' disabled':''}>${esc(o)}</button></li>`;
    const pc=tot?Math.round(v[i]*100/tot):0,my=me===i,win=shut&&top>0&&v[i]===top;
    return `<li class="nw-pl-r${my?' mine':''}${win?' win':''}"><span class="nw-pl-bar" style="width:${pc}%"></span><span class="nw-pl-o">${esc(o)}${my?' <b class="nw-pl-me">Your vote</b>':''}${win?' <b class="nw-pl-win">Most votes</b>':''}</span><span class="nw-pl-pc">${pc}%</span></li>`;}).join('');
  const n=C?C.v:0,when=shut?(p.lk&&now<=pl.e?' · Voting stopped: the topic is locked':' · Closed '+esc(rel(pl.e))):' · Closes '+esc(cbfIn(pl.e,now));
  const chg=l=>` · <button type="button" class="linkish small" data-act="cbf-chg" data-t="${p.id}">${l}</button>`;
  const how=pick&&!show?' · One vote per nation. You see the results after voting.':can&&!pick?chg(me>=0?'Change my vote':'Cast my vote'):pick?chg(me>=0?'Keep my vote':'Back to the results'):'';
  return `<section class="nw-pl cbf-poll${shut?' done':''}" aria-label="Poll"><p class="nw-pl-q"><span class="nw-pl-l">${shut?'Final results':'Poll'}</span>${esc(pl.q)}</p><ol class="nw-pl-os">${opts}</ol><p class="hint">${C?`${n} ${n===1?'nation has':'nations have'} voted`:'Counting…'}${when}${how}</p></section>`;
}
async function cbfVote(reg,t,i){
  if(CB.busy)return;CB.busy='vote';const was=CB.pollMe[t];CB.pollMe[t]=i;CB.pollChg[t]=0;render();
  try{const r=await cbCall({op:'cbVote',reg,topic:t,i});if(r&&Array.isArray(r.n)){const C=CB.pollC[t]||{n:[],v:0};C.n=r.n;if(!(was>=0))C.v++;CB.pollC[t]=C;}toast('Your vote is counted.');}
  catch(e){CB.pollMe[t]=was;cbErr(e,'vote');}
  CB.busy='';render();
}

/* ── under the topic: a suggestion's support and status (staff set it), a trade topic's deal marked done ── */
function cbfSupport(T,p){
  const id=T.id,mine=p.a===S.uid,can=S.mode==='world'&&!OBS&&!!S.uid&&!mine;
  if(can&&!CB.suAsk[id]&&S.db){CB.suAsk[id]=1;S.db.doc('cbSu/'+id+'~'+S.uid).get().then(s=>{if(CB.suMe[id]==null){CB.suMe[id]=s.exists;quietRender();}},()=>{});}
  const on=!!CB.suMe[id],st=cbStaff()&&S.mode==='world'?`<label class="cbf-sst"><span class="u-sr">Status </span><select class="input" data-cbf="ss" data-reg="${esc(T.reg)}" data-t="${id}"${CB.busy?' disabled':''}>${['','planned','building','live','declined'].map(k=>`<option value="${k}"${p.ss===k?' selected':''}>${k?CBF_SS[k]:'No status'}</option>`).join('')}</select></label>`:'';
  return `<div class="cbf-su">${can?`<button type="button" class="btn small${on?'':' ghost'}" data-act="cbf-up" data-reg="${esc(T.reg)}" data-t="${id}" aria-pressed="${on}"${CB.busy?' disabled':''}>▲ ${on?'Supported':'Support'}</button>`:''}<span class="cbf-upn"><b>${cbCount(p.up)}</b> ${p.up===1?'nation supports':'nations support'} this${mine?' (your own suggestion)':''}</span>${p.ss?`<span class="chip cbf-ss s-${p.ss}">${CBF_SS[p.ss]}</span>`:''}${st}</div>`;
}
cbFollowBar=(f=>function(T){const h=f.apply(this,arguments);let x='';try{const p=T&&T.p;if(p&&!p.hd){
  if(T.reg===CB_SUG.id)x+=cbfSupport(T,p);
  if(p.tg==='trade'&&S.mode==='world'&&!OBS&&(p.a===S.uid||cbStaff()))x+=`<p class="cbf-deal"><button type="button" class="btn small${p.dl?'':' ghost'}" data-act="cbf-deal" data-reg="${esc(T.reg)}" data-t="${T.id}" aria-pressed="${p.dl}"${CB.busy?' disabled':''}>${p.dl?'✓ Deal done':'Mark the deal done'}</button> <span class="hint">${p.dl?'Press again if it is not done after all.':'Shows “Deal done” on the topic and in the board’s list.'}</span></p>`;
}}catch(e){}return h+x;})(cbFollowBar);
async function cbfDo(k,data,ok,then){
  if(CB.busy)return;CB.busy=k;render();
  try{const r=await cbCall(data);if(then)then(r);toast(ok);}catch(e){cbErr(e,'change');}
  CB.busy='';render();
}

/* ── views: a nation's first look at a topic each day, sent after a moment on it (the server counts it once) ── */
cbOpenTopic=(f=>function(reg,id){f.apply(this,arguments);try{cbfSeen(reg,id);}catch(e){}})(cbOpenTopic);
function cbfSeen(reg,id){
  if(!S.uid||OBS||S.mode!=='world'||!CB_ID.test(id))return;
  const k='cbVwD:'+S.uid,day=new Date().toISOString().slice(0,10),get=()=>{let L=null;try{L=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}return L&&L.d===day&&Array.isArray(L.l)?L:{d:day,l:[]};};
  if(get().l.includes(id))return;
  setTimeout(()=>{const T=CB.topic,L=get();if(!T||T.id!==id||!T.p||T.p.a===S.uid||L.l.includes(id)||L.l.length>=300)return;
    L.l.push(id);try{localStorage.setItem(k,JSON.stringify(L));}catch(e){}cbCall({op:'cbSeen',reg,topic:id}).catch(()=>{});},1500);
}

/* ── a poll on a new topic: added below the words, sent with the topic ── */
cbForm=(f=>function(){const h=f.apply(this,arguments);if(!CB.form||!h.includes('id="cb-nf"'))return h;try{
  const P=CB.poll||(CB.poll={on:false,q:'',o:'',d:7});
  const ed=P.on?`<fieldset class="cbf-pe"><legend class="lbl">Poll</legend><label class="lbl" for="cbf-pq">Question <span class="hint">(the title, if you leave it empty)</span></label><input class="input" id="cbf-pq" maxlength="140" value="${esc(P.q)}">
    <label class="lbl" for="cbf-po">Answers, one a line (2 to 8)</label><textarea class="input" id="cbf-po" rows="4" maxlength="700">${esc(P.o)}</textarea>
    <span class="cbf-pe-r"><label class="lbl" for="cbf-pd">Open for</label><select class="input" id="cbf-pd">${[1,3,7,14].map(d=>`<option value="${d}"${d===P.d?' selected':''}>${d} ${d===1?'day':'days'}</option>`).join('')}</select><button type="button" class="linkish small" data-act="cbf-poll" data-v="0">Remove the poll</button></span></fieldset>`
    :'<p class="cbf-pe"><button type="button" class="linkish small" data-act="cbf-poll" data-v="1">+ Add a poll</button></p>';
  return h.replace('<div class="rmb-bar">',ed+'<div class="rmb-bar">');}catch(e){return h;}})(cbForm);
cbCall=(f=>async function(data){
  if(data&&data.op==='cbTopic'&&CB.poll&&CB.poll.on&&!data.poll){const P=CB.poll,o=P.o.split('\n').map(s=>s.trim()).filter(Boolean),bad=m=>Object.assign(new Error(m),{code:'invalid-argument',details:{code:'invalid-argument'}});
    if(o.length<2)throw bad('A poll needs at least two answers, one a line.');
    if(o.length>8)throw bad('A poll may have up to 8 answers.');
    data=Object.assign({},data,{poll:{q:P.q.trim(),o,days:P.d}});}
  const r=await f.call(this,data);if(data&&data.op==='cbTopic')CB.poll=null;return r;})(cbCall);

/* ── YouTube and Spotify: a link on a line of its own shows a player, loaded only when the reader presses play
   (youtube-nocookie.com, open.spotify.com; build.py's frame-src; the privacy notice, #players) ── */
const CBF_YT=/^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#]\S*)?$/i;
const CBF_SP=/^(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]{22})(?:\?\S*)?$/i;
const CBF_SPN={track:'track',album:'album',playlist:'playlist',episode:'podcast episode',show:'podcast',artist:'artist'};
function cbfStart(s){const m=/[?&#](?:t|start)=([0-9hms]{1,12})/.exec(s);if(!m)return 0;const x=m[1];if(/^\d+$/.test(x))return Math.min(+x,86400);
  const g=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(x);return g?Math.min((+g[1]||0)*3600+(+g[2]||0)*60+(+g[3]||0),86400):0;}
function cbfMedia(l){const s=String(l||'').trim();let m=CBF_YT.exec(s);if(m)return {k:'yt',id:m[1],s:cbfStart(s)};m=CBF_SP.exec(s);return m?{k:'sp',ty:m[1].toLowerCase(),id:m[2]}:null;}
cbEmbedOf=(f=>function(l){return cbfMedia(l)||f.apply(this,arguments);})(cbEmbedOf);
const CBF_SBX='allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox';
cbEmbedHTML=(f=>function(E,p){
  if(!E||(E.k!=='yt'&&E.k!=='sp'))return f.apply(this,arguments);
  const key=(p&&p.id||'pv')+':'+E.k+':'+E.id,on=CB.emb.has(key);
  if(E.k==='yt'){const url=`https://www.youtube.com/watch?v=${E.id}${E.s?'&t='+E.s+'s':''}`;
    return `<figure class="cb-emb cbf-med cbf-yt">${on?`<div class="cbf-frame"><iframe src="https://www.youtube-nocookie.com/embed/${E.id}?autoplay=1&amp;rel=0${E.s?'&amp;start='+E.s:''}" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen sandbox="${CBF_SBX}" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
      :`<button type="button" class="cbf-fac" data-act="cbf-embed" data-k="${esc(key)}"><span class="cbf-play" aria-hidden="true">▶</span><span class="cbf-fac-t"><b>Play the YouTube video</b><small>It loads from YouTube when you press play</small></span></button>`}<figcaption><a href="${url}" target="_blank" rel="noopener nofollow">Open on YouTube</a></figcaption></figure>`;}
  const nm=CBF_SPN[E.ty]||'track',tall=E.ty!=='track'&&E.ty!=='episode';
  return `<figure class="cb-emb cbf-med cbf-sp">${on?`<iframe class="${tall?'tall':''}" src="https://open.spotify.com/embed/${E.ty}/${E.id}" title="Spotify ${nm}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" sandbox="${CBF_SBX}"></iframe>`
    :`<button type="button" class="cbf-fac" data-act="cbf-embed" data-k="${esc(key)}"><span class="cbf-play sp" aria-hidden="true">♫</span><span class="cbf-fac-t"><b>Play the Spotify ${nm}</b><small>It loads from Spotify when you press play</small></span></button>`}<figcaption><a href="https://open.spotify.com/${E.ty}/${E.id}" target="_blank" rel="noopener nofollow">Open on Spotify</a></figcaption></figure>`;
})(cbEmbedHTML);
/* the editor's Media button: a line of its own for the link, ready to paste over */
cbTools=(f=>function(id){const h=f.apply(this,arguments);
  return h.replace('<details class="cbt-em"',`<button type="button" class="cb-tl" data-act="cb-fmt" data-v="md" data-for="${id}" title="A YouTube video or Spotify track: paste its link on a line of its own" aria-label="Add a YouTube video or Spotify track"${CB.pv[id]?' disabled':''}>▶ Media</button><details class="cbt-em"`);})(cbTools);
cbFmtApply=(f=>function(id,v){if(v!=='md')return f.apply(this,arguments);
  const t=document.getElementById(id);if(!t||t.hidden)return;
  const a=t.selectionStart,b=t.selectionEnd,val=t.value,ph='Paste a YouTube or Spotify link here',pre=a>0&&val[a-1]!=='\n'?'\n':'',post=b<val.length&&val[b]!=='\n'?'\n':'',nv=val.slice(0,a)+pre+ph+post+val.slice(b);
  if(nv.length>CB_TEXT){toast('That would make the post too long.');return;}
  t.value=nv;const s0=a+pre.length;try{t.focus();t.setSelectionRange(s0,s0+ph.length);}catch(e){}
  t.dispatchEvent(new Event('input',{bubbles:true}));})(cbFmtApply);

document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='cbf-')return;
  const reg=el.dataset.reg,t=el.dataset.t;
  if(a==='cbf-embed'){CB.emb.add(el.dataset.k);render();return;}
  if(a==='cbf-vote'){cbfVote(reg,t,Number(el.dataset.i));return;}
  if(a==='cbf-chg'){CB.pollChg[t]=CB.pollChg[t]?0:1;render();return;}
  if(a==='cbf-poll'){const P=CB.poll||(CB.poll={on:false,q:'',o:'',d:7});P.on=el.dataset.v==='1';render();if(P.on){const i=document.getElementById('cbf-po');if(i)try{i.focus();}catch(err){}}return;}
  if(a==='cbf-up'){const on=!CB.suMe[t];cbfDo('up',{op:'cbSupport',reg,topic:t,on},on?'You support this suggestion.':'You no longer support it.',()=>{CB.suMe[t]=on;});return;}
  if(a==='cbf-deal'){const on=el.getAttribute('aria-pressed')!=='true';cbfDo('deal',{op:'cbDeal',reg,topic:t,on},on?'Marked: the deal is done.':'The deal is no longer marked done.');return;}
  if(a==='cbf-ans'){cbfDo('ans',{op:'cbAnswer',reg,topic:t,reply:el.dataset.r},'Accepted as the answer: the topic is solved.');return;}
});
document.addEventListener('change',e=>{const el=e.target;if(!el||!el.dataset)return;
  if(el.dataset.cbf==='ss'){const v=el.value;cbfDo('ss',{op:'cbMod',act:'status',reg:el.dataset.reg,topic:el.dataset.t,v},v?`The status is ${CBF_SS[v]}.`:'The status is gone.');return;}
  if(el.id==='cbf-pd'&&CB.poll)CB.poll.d=Number(el.value)||7;
  /* a topic on the Help board is a help topic (functions/board.js CB_HELPB): the kind follows the board */
  if(el.id==='cb-f-reg'&&el.value===CB_HLP.id&&CB.f&&CB.f.tg!=='help'){CB.f.tg='help';render();}});
document.addEventListener('input',e=>{const el=e.target,P=CB.poll;if(!el||!P)return;if(el.id==='cbf-pq')P.q=el.value.slice(0,140);else if(el.id==='cbf-po')P.o=el.value.slice(0,700);});
