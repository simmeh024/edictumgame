/* ───────── signing up for the roleplay region, The Crownlands [RP] (2 January 2027; docs/roleplay-region.md) ─────────
   The owner asked (2 January 2027) for a bar on top of every player's Nation page until the region opens on 1 February
   2027: what it is, and a button that opens the rules and the sign-up. Signing up takes a tick at the promise to join in
   with fair roleplay. The list is the server's (civic ops rpMine, rpJoin, rpLeave, functions/roleplay.js); this browser
   remembers its own player's answer and asks again twice a day at most, so a sign-up on another device shows here too.
   It moves nobody: the move itself is not built yet. Since 2 January 2027 (the owner's word) the bar tops the World page and
   the Great Map as well (RPS_VIEWS). CSS prefix rps. */
const RPS_REG='storiedrealms',RPS_OPEN=Date.UTC(2027,1,1),RPS_KEY='edictum.rps',RPS_TTL=12*36e5;
const RPS_VIEWS=['nation','world','greatmap'];
const RPS={busy:'',err:'',tick:false,ask:0,me:null};
function rpsOn(now=Date.now()){return now<RPS_OPEN&&S.mode==='world'&&!!S.nation&&!OBS&&!PV&&!!REG_BY_ID[RPS_REG]&&REG.id!==RPS_REG;}
/* what this browser knows: {u: whose, t: signed up at (0 not), at: asked at}; another player's answer is not ours */
function rpsKept(){let v=RPS.me;try{v=JSON.parse(localStorage.getItem(RPS_KEY)||'null')||v;}catch(e){}return v&&v.u===myId()?v:null;}
function rpsKeep(t){RPS.me={u:myId(),t:num0(t),at:Date.now()};try{localStorage.setItem(RPS_KEY,JSON.stringify(RPS.me));}catch(e){}}
const rpsT=()=>num0((rpsKept()||{}).t);
/* asks the server how it stands, unless this browser heard within RPS_TTL; a failure is tried again after ten minutes */
function rpsAsk(force){
  const k=rpsKept(),now=Date.now();if(!force&&(k&&now-num0(k.at)<RPS_TTL||now-RPS.ask<6e5))return;
  RPS.ask=now;const was=rpsT(),u=myId();
  mtrCall({op:'rpMine'}).then(r=>{if(!r||u!==myId()||RPS.busy)return;rpsKeep(r.t);if(rpsT()!==was){rpsPaint();if(RPS_VIEWS.includes(S.view))quietRender();}},()=>{});
}
const RPS_CROWN='<svg class="rps-i" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M4 9l6 6 6-9 6 9 6-6-2.5 13h-19z"/><path d="M6.5 24.5h19v2.5h-19z"/></svg>';
function rpsBar(){
  const nm=esc(regName(RPS_REG));
  return rpsT()?`<section class="rps-bar rps-in" aria-labelledby="rps-b-h">${RPS_CROWN}<div class="rps-x"><p class="rps-h" id="rps-b-h">You have signed up for ${nm}</p><p>The region for roleplay opens on 1 February 2027.</p></div>
    <button type="button" class="btn ghost small" data-act="rps-open">Your sign-up</button></section>`
  :`<section class="rps-bar" aria-labelledby="rps-b-h">${RPS_CROWN}<div class="rps-x"><p class="rps-h" id="rps-b-h">Coming soon! A region for roleplay: ${nm}</p><p>It opens on 1 February 2027 and is strictly for roleplay. Every player who moves there starts again, and keeps their achievements, museum and passport stamps. You can move back to your original region at any time.</p></div>
    <button type="button" class="btn small" data-act="rps-open">Sign up now</button></section>`;
}
/* the rules, and under them the promise or, for a player on the list, the way off it */
function rpsForm(){
  const nm=esc(regName(RPS_REG)),t=rpsT(),dis=RPS.busy?' disabled':'';
  const li=(h,x)=>`<li><b>${h}</b> <span>${x}</span></li>`;
  return `<div class="dwb-in"><p class="eyebrow">A region for roleplay</p><h2 id="rps-h" tabindex="-1">${t?`You have signed up for ${nm}`:`Sign up for ${nm}`}</h2>
    <p class="dwb-lede">The region opens on 1 February 2027. It is connected to the world just like any other region. The one difference: here, strict roleplay is enforced.</p>
    <ul class="rps-rules">
      ${li('Your nation starts again.','It is reset when you move there.')}
      ${li('What you keep.','Your achievements, your museum, your passport stamps, and everything you have already unlocked.')}
      ${li('Land credits.','Achievements give 50% of their land credits there.')}
      ${li('Roleplay only.','Moderators and admins can warn a player who does not join in with the roleplay, move them out of the region, or ban them.')}
      ${li('The way back.','You can move back to your original region at any time. Your nation is then reset again.')}
    </ul>
    ${t?`<p class="rps-ok" role="status">You promised to join in with fair roleplay. You are on the list since ${esc(fmtDate(t))}.</p>`
      :`<label class="rps-promise"><input type="checkbox" id="rps-tick"${RPS.tick?' checked':''}${dis} aria-describedby="rps-err"> <span>I promise to join in with fair roleplay. I know that I am free to move back to my original region at any time, and that my nation is then reset again.</span></label>`}
    <p class="hint">Signing up changes nothing in your nation today, and you can take it back until the region opens.</p>
    <p class="err" id="rps-err" role="alert">${esc(RPS.err)}</p>
    <div class="row">${t?`<button type="button" class="btn" data-act="rps-close">Close</button><button type="button" class="btn ghost" data-act="rps-leave"${dis}>${RPS.busy?'Saving…':'Take my sign-up back'}</button>`
      :`<button type="button" class="btn" data-act="rps-join"${dis}>${RPS.busy?'Signing up…':'Sign up'}</button><button type="button" class="btn ghost" data-act="rps-close">Not now</button>`}</div></div>`;
}
/* the window drawn again in place, the key press kept on the button it was on */
function rpsPaint(focus){
  const d=document.getElementById('rps-d');if(!d)return;const at=d.scrollTop,had=(document.activeElement&&d.contains(document.activeElement)&&document.activeElement.dataset.act)||'';
  d.innerHTML=rpsForm();d.scrollTop=at;
  const el=focus?d.querySelector(focus):had&&d.querySelector(`[data-act="${had}"]:not([disabled])`);if(el)try{el.focus({preventScroll:focus==='#rps-h'});}catch(e){}
  if(focus==='#rps-h')d.scrollTop=0;
}
function rpsOpen(){
  const old=document.getElementById('rps-d');if(old)old.remove();
  const d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  RPS.err='';RPS.tick=false;d.id='rps-d';d.className='dwb rps-d';d.setAttribute('aria-labelledby','rps-h');d.innerHTML=rpsForm();
  document.body.appendChild(d);d.addEventListener('close',()=>{d.remove();const b=document.querySelector('.rps-bar [data-act="rps-open"]');if(b)try{b.focus({preventScroll:true});}catch(e){}},{once:true});
  d.addEventListener('click',e=>{if(e.target===d)d.close();});
  d.addEventListener('change',e=>{if(e.target.id==='rps-tick'){RPS.tick=e.target.checked;if(RPS.tick&&RPS.err){RPS.err='';const x=d.querySelector('#rps-err');if(x)x.textContent='';}}});
  d.showModal();try{d.querySelector('#rps-h').focus({preventScroll:true});}catch(e){}
  rpsAsk(true);
}
async function rpsSend(op){
  if(RPS.busy)return;
  if(op==='rpJoin'&&!RPS.tick){RPS.err='Tick the promise first.';rpsPaint('#rps-tick');return;}
  RPS.busy=op;RPS.err='';rpsPaint();let r=null;
  try{r=await mtrCall(op==='rpJoin'?{op,promise:true}:{op});}catch(e){RPS.err=(e&&e.message)||'That did not work. Try again in a moment.';}
  RPS.busy='';if(r){rpsKeep(r.t);RPS.tick=false;toast(r.t?`You have signed up for ${regName(RPS_REG)}.`:'Your sign-up is taken back.');}
  rpsPaint(r?'#rps-h':'');if(r&&RPS_VIEWS.includes(S.view))render();
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="rps-"]');if(!el)return;const a=el.dataset.act;
  if(a==='rps-open'){if(rpsOn())rpsOpen();}
  else if(a==='rps-close'){const d=document.getElementById('rps-d');if(d)d.close();}
  else if(a==='rps-join')rpsSend('rpJoin');
  else if(a==='rps-leave')rpsSend('rpLeave');
});
function rpsTop(h){if(typeof h!=='string'||!rpsOn()||myFall())return h;setTimeout(rpsAsk,0);return rpsBar()+h;}
nationView=(f=>function(){return rpsTop(f.apply(this,arguments));})(nationView);
for(const v of ['world','greatmap'])VIEWS_EXT[v]=(f=>function(){return rpsTop(f.apply(this,arguments));})(VIEWS_EXT[v]);
