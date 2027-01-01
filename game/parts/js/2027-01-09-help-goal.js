/* ───────── a technology as a goal, and in the chat (1 January 2027; docs/help.md) ─────────
   On a technology's page in How to play, or beside it on the Research page, a player makes it their goal: the Research
   page then shows what comes next on the way there. Kept on this device, one a nation: it changes nothing about the
   nation, so no save carries it. /tech <name> posts a technology's card in a chat, a card of the guide like /help's. */
const RSG={k:'',i:-1};
const rsGoalKey=n=>'edictum.goal.'+(n&&n.seed);
/* the goal's index in RS, or -1: none, or reached */
function rsGoalOf(n){
  if(!n||n.npc||!n.seed)return -1;const k=rsGoalKey(n);
  if(RSG.k!==k){RSG.k=k;let r=null;try{r=RS_BY[localStorage.getItem(k)||''];}catch(e){}RSG.i=r?r.i:-1;}
  const p=rsOf(n);return RSG.i>=0&&p&&rsHas(rsBitsOf(p),RSG.i)?-1:RSG.i;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="rs-goal"]');if(!el||!S.nation)return;const i=+el.dataset.v,k=rsGoalKey(S.nation);
  RSG.k=k;RSG.i=RS[i]?i:-1;try{if(RS[i])localStorage.setItem(k,RS[i].id);else localStorage.removeItem(k);}catch(e2){}
  const p=rsOf(S.nation);toast(RS[i]?`${RS[i].n} is your goal. ${p&&p.i?'The':'Once you have a laboratory, the'} Research Lab shows the next step.`:'Your goal is taken off.');render();
});
rsView=(f=>function(now){
  const h=f.apply(this,arguments);if(!S.nation||rsGoalOf(S.nation)<0)return h;
  return h.replace('<div class="rs" id="rs"',()=>rsGoalHTML(S.nation,now||Date.now())+'<div class="rs" id="rs"');})(rsView);
/*@lazy help*/
/*@lazy-view*/
function rsGoalHTML(n,now){
  const g=rsGoalOf(n);if(g<0)return '';const X=hrtTakes(n,g),D=hrtDays(n,X,now),p=rsOf(n),q=(p&&p.q||[]).map(e=>e[0]),busy=X.list.find(i=>q.includes(i));
  const open=X.list.filter(i=>/^(open|poor)$/.test(hrtState(n,i,now))).sort((a,b)=>rsPrice(n,a,now)-rsPrice(n,b,now)),nx=busy!==undefined?busy:open[0];
  return `<section class="rs-goal" aria-labelledby="rs-goal-h"><div><p class="lbl" id="rs-goal-h">Your goal</p><p class="rs-goal-t">${hrtLink(g)}</p><p class="hint">${X.list.length===1?'Only this one is left':`${fmt0(X.list.length)} technologies, ${fmt0(X.rc)} credits`}${D?`, about ${D.d<1?'a day':fmt0(Math.ceil(D.d))+' days'}`:''}</p></div>
    <div>${nx===undefined?'<p class="lbl">Next</p><p>Nothing on the way is open just now.</p>':`<p class="lbl">${busy!==undefined?'Being studied':'Next'}</p><p class="rs-goal-t">${esc(RS[nx].n)}</p><p class="hint">${busy!==undefined?'Part of the way there.':`${rsPrice(n,nx,now)} credits, in ${RS_TRACKS[RS[nx].k].n}`}</p>`}</div>
    <div class="rs-goal-b">${nx===undefined?'':`<button type="button" class="btn small-btn" data-act="hrt-go" data-v="${nx}">Show it</button>`}<button type="button" class="btn ghost small-btn" data-act="rs-goal" data-v="-1">Take it off</button></div></section>`;
}
/*@lazy-end*/
RGC_CMDS.push(['/tech <name>','a card about that technology']);
rgcCmd=(f=>function(x){
  const m=/^\/tech\s+(.+)$/i.exec(String(x||'').trim());if(!m)return f.apply(this,arguments);
  const q=helpFold(m[1].trim()),by=t=>RS.find(r=>t(helpFold(r.n))),r=Object.hasOwn(RS_BY,q)?RS_BY[q]:by(a=>a===q)||by(a=>a.startsWith(q))||by(a=>a.includes(q));
  return r?{cd:{k:'help',s:r.id}}:{err:`No technology is called “${m[1].trim().slice(0,40)}”. How to play lists them all.`};})(rgcCmd);
/* a reply from the team stands first on the guide's front page; otherwise the box for questions comes last */
const helpSupTop=()=>(SUP.list||[]).some(t=>t.st==='open'&&t.w==='p');
/* the support box: when the team's reply arrives after the front page was drawn, it moves to the top */
supRedraw=(f=>function(){const r=f.apply(this,arguments);try{if(S.view==='help'&&!HLP.v&&!HLP.q&&HLP.st!==undefined&&HLP.st!==helpSupTop()&&!(document.activeElement&&document.activeElement.matches('textarea')))render();}catch(e){}return r;})(supRedraw);
