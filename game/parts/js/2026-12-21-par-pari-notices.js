/* ── Par Pari's notices: on, muted or off (21 December 2026; docs/par-pari.md › Notices) ──
   Settings › Notifications › Par Pari chooses what Par Pari tells the player. It is kept with the nation (dmx.ppn: unset
   on, 1 muted, 0 off; dmxClean keeps it, game/parts/js/0900-assembly-page-tabs.js), so every device follows it, and so
   does the server's phone notification (functions/letters.js, pushChatMention). What Par Pari tells:
   - the defence hand's report in the bell (PP_AWAY, game/parts/js/2026-12-20-par-pari.js);
   - a mention or an answer in the Par Pari chat: in the bell, as a pop-up with its sound, and on the phone;
   - the lines of the Par Pari chat that mention the nation or answer it, which its tab (in the World list) and the Chat
     button count;
   - its shout-outs in the region chat (sys 'pps': a promotion, an upset, champions, the Regional Cup).
   Muted: all of it still comes, quietly. The bell lists it, but as read, so nothing counts it or marks it new; the Par
   Pari tab and the Chat button count none of its lines, nor the Region tab its shout-outs; a mention there neither pops
   up nor sounds, nor reaches the phone.
   Off: none of it. Nothing in the bell (the report is not even read), no count, pop-up, sound or phone notification,
   and its shout-outs are left out of the region chat. The Par Pari page and the Par Pari chat itself are as they were:
   the chat's tab has its own switch, Settings › Chat. The Par Pari page's header has a gear to the card. */
function ppNtf(n){if(n===undefined)n=S.nation;if(OBS||!n)return 'on';const v=dmx(n).ppn;return v===0?'off':v===1?'mute':'on';}
function ppNtfQuiet(){return ppNtf()!=='on';}
/* a bell entry of Par Pari's: the defence hand's report, or a mention in its chat (rc: 'pp/<line>') */
function ppNtfBell(x){return !!x&&(x.k==='parpari'||x.k==='mention'&&typeof x.rc==='string'&&x.rc.startsWith('pp/'));}
/* a line of the region chat that is Par Pari's shout-out */
function ppNtfShout(m){return !!m&&(m.sys==='pps'||m.a==='parpari');}
/* the bell: muted, Par Pari's entries are listed as read; off, they are left out */
notifItems=(f=>function(now){const r=f.apply(this,arguments),v=ppNtf();if(v==='on'||!r||!Array.isArray(r.ev))return r;
  r.ev=v==='off'?r.ev.filter(x=>!ppNtfBell(x)):r.ev.map(x=>ppNtfBell(x)?Object.assign({},x,{read:true}):x);return r;})(notifItems);
/* off, the defence hand's report is not read at all */
ppAwayRead=(f=>function(){if(ppNtf()==='off')return;return f.apply(this,arguments);})(ppAwayRead);
/* the chat: the Par Pari tab counts nothing, nor the Chat button its lines, nor the Region tab Par Pari's shout-outs */
rgwUnread=(f=>function(C){if((C||RGW)===RGPP&&ppNtfQuiet())return 0;return f.apply(this,arguments);})(rgwUnread);
rgwNamedUnread=(f=>function(C){if((C||RGW)===RGPP&&ppNtfQuiet())return 0;return f.apply(this,arguments);})(rgwNamedUnread);
rgcUnread=(f=>function(){const k=f.apply(this,arguments);if(!k||!ppNtfQuiet())return k;const me=myId();let p=0;
  for(const m of RGC.list)if(ppNtfShout(m)&&m.t>RGC.seen&&m.a!==me&&!dmBlocked(m.a))p++;return Math.max(0,k-p);})(rgcUnread);
/* no pop-up (and so no sound) for a mention in the Par Pari chat */
rgcNamed=(f=>function(fresh,w){if(w==='pp'&&ppNtfQuiet())return;return f.apply(this,arguments);})(rgcNamed);
/* off, the region chat leaves Par Pari's shout-outs out */
gmChatMix=(f=>function(list){const r=f.apply(this,arguments);return ppNtf()==='off'&&Array.isArray(r)?r.filter(m=>!ppNtfShout(m)):r;})(gmChatMix);

/* Settings › Notifications › Par Pari */
const PPN_OPTS=[['on','On'],['mute','Muted'],['off','Off']];
const PPN_SAY={
  on:'On: Par Pari’s notices count in the bell and the chat, like the rest of the game’s, and a mention in its chat pops up.',
  mute:'Muted: Par Pari’s notices still wait in the bell and the chat, but nothing counts them, pops up, makes a sound or reaches your phone. Look when you like.',
  off:'Off: Par Pari tells you nothing. Nothing in the bell, no counts, pop-ups, sounds or phone notifications, and no Par Pari shout-outs in your region chat. The Par Pari page and its chat stay as they are.'};
function ppNtfCard(n){
  const v=ppNtf(n);
  return `<section class="sg-card" id="set-notif-pp"><h3 class="sg-ch">Par Pari</h3>
    <p class="hint fs-hint">What Par Pari tells you: what your defence hand did while you were away, a mention or an answer in the Par Pari chat, which its tab and the Chat button count, and its shout-outs in your region chat.</p>
    <div class="cz-disp"><div class="cz-drow"><span class="cz-dl" id="ntf-pp-l">Par Pari notifications</span><div class="seg cz-seg" role="group" aria-labelledby="ntf-pp-l">${PPN_OPTS.map(([k,l])=>`<button type="button" id="ntf-pp-${k}" class="seg-b${v===k?' on':''}" data-act="ppn" data-v="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div></div></div>
    <p class="hint" id="ntf-pp-h">${PPN_SAY[v]}</p>
    <p class="hint"><span>The Par Pari chat has a switch of its own:</span> <button type="button" class="linkish small" data-act="sg-jump" data-to="#set-chat-pp">Settings › Chat</button></p></section>`;
}
ntfSection=(f=>function(){const h=f.apply(this,arguments);try{return S.nation&&!OBS?h+ppNtfCard(S.nation):h;}catch(e){return h;}})(ntfSection);
/* Settings › Chat's Par Pari card points here */
rgcSetPane=(f=>function(n){const h=f.apply(this,arguments);
  return h.replace(/(<section class="sg-card" id="set-chat-pp">[\s\S]*?)(<\/section>)/,(m,a,b)=>`${a}<p class="hint"><span>To mute Par Pari’s notices or turn them off:</span> <button type="button" class="linkish small" data-act="sg-jump" data-to="#set-notif-pp">Settings › Notifications</button></p>${b}`);})(rgcSetPane);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="ppn"]');if(!el||el.disabled||!S.nation||OBS)return;
  const v=el.dataset.v;if(!PPN_SAY[v]||v===ppNtf())return;
  dmSet(x=>{if(v==='on')delete x.ppn;else x.ppn=v==='mute'?1:0;});
  /* back on, the defence hand's report is read again at once */
  if(v==='on')try{PP_AWAY.at=0;}catch(err){}
  try{rgcBadge();if(RGC.open)rgcPaint();refreshBell(Date.now());}catch(err){}
  const b=document.getElementById('ntf-pp-'+v);if(b)b.focus({preventScroll:true});});
/* Reset this tab puts it back on; the card's place, its badge and its words for the search; the gear on the page */
sgDefaults=(f=>function(k){const r=f.apply(this,arguments);if(k==='notif'&&Array.isArray(r))r.push({k:'click',sel:'#ntf-pp-on'});return r;})(sgDefaults);
SG_SCOPE['set-notif-pp']='nat';
SG_WORDS['set-notif-pp']='par pari notifications notices mute muted quiet silence silent off disable turn off bell count badge away defence defense report chat mention shout-outs phone push ranked';
SG_GEAR.parpari=['#set-notif-pp','Par Pari notifications'];
UX_SETTINGS.push({v:'focus:set-notif-pp',l:'Par Pari notifications',g:'Settings',words:'par pari notifications notices mute muted quiet silence off disable bell count away defence report chat mention shout-outs phone',view:'settings',target:'#set-notif-pp'});
/* the card's words in French and Spanish */
{const fr=uiLang()==='fr',es=uiLang()==='es',D=fr?{
    'What Par Pari tells you: what your defence hand did while you were away, a mention or an answer in the Par Pari chat, which its tab and the Chat button count, and its shout-outs in your region chat.':'Ce que Par Pari vous signale : ce que votre main de défense a fait pendant votre absence, une mention ou une réponse dans la discussion Par Pari, que comptent son onglet et le bouton de discussion, et ses annonces dans la discussion régionale.',
    'Par Pari notifications':'Notifications de Par Pari','Muted':'En sourdine','Someone mentioned you':'Quelqu’un vous a mentionné',
    [PPN_SAY.on]:'Activé : les notifications de Par Pari comptent dans la cloche et la discussion, comme le reste du jeu, et une mention dans sa discussion s’affiche.',
    [PPN_SAY.mute]:'En sourdine : les notifications de Par Pari attendent toujours dans la cloche et la discussion, mais rien ne les compte, ne s’affiche, ne sonne ni n’arrive sur votre téléphone. Regardez quand vous voulez.',
    [PPN_SAY.off]:'Désactivé : Par Pari ne vous signale rien. Rien dans la cloche, ni compteur, ni fenêtre, ni son, ni notification sur le téléphone, et plus d’annonces de Par Pari dans la discussion régionale. La page Par Pari et sa discussion restent comme elles sont.',
    'The Par Pari chat has a switch of its own:':'La discussion Par Pari a son propre réglage :','Settings › Chat':'Paramètres › Discussion',
    'To mute Par Pari’s notices or turn them off:':'Pour mettre Par Pari en sourdine ou le faire taire :','Settings › Notifications':'Paramètres › Notifications'}
  :es?{
    'What Par Pari tells you: what your defence hand did while you were away, a mention or an answer in the Par Pari chat, which its tab and the Chat button count, and its shout-outs in your region chat.':'Lo que Par Pari te avisa: lo que hizo tu mano de defensa mientras no estabas, una mención o una respuesta en el chat de Par Pari, que cuentan su pestaña y el botón de Chat, y sus anuncios en el chat de tu región.',
    'Par Pari notifications':'Notificaciones de Par Pari','Muted':'Silenciado','Someone mentioned you':'Alguien te ha mencionado',
    [PPN_SAY.on]:'Activado: los avisos de Par Pari cuentan en la campana y en el chat, como los del resto del juego, y una mención en su chat aparece en pantalla.',
    [PPN_SAY.mute]:'Silenciado: los avisos de Par Pari siguen esperando en la campana y en el chat, pero nada los cuenta, aparece en pantalla, suena ni llega a tu teléfono. Míralos cuando quieras.',
    [PPN_SAY.off]:'Desactivado: Par Pari no te avisa de nada. Nada en la campana, ni contadores, ni ventanas, ni sonidos, ni notificaciones en el teléfono, y ningún anuncio de Par Pari en el chat de tu región. La página de Par Pari y su chat siguen como están.',
    'The Par Pari chat has a switch of its own:':'El chat de Par Pari tiene su propio ajuste:','Settings › Chat':'Configuración › Chat',
    'To mute Par Pari’s notices or turn them off:':'Para silenciar los avisos de Par Pari o desactivarlos:','Settings › Notifications':'Configuración › Notificaciones'}:null;
  if(D&&typeof UI_D==='object'&&UI_D)for(const k of Object.keys(D))if(!(k in UI_D))UI_D[k]=D[k];}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.ppNtf={ppNtf,ppNtfBell,ppNtfShout,ppNtfCard,PPN_SAY};}catch(e){}
