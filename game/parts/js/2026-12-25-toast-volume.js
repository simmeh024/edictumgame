/* ── how many pop-ups: all, fewer, very few or none (25 December 2026) ──
   A large nation gives more orders, finishes more works and earns more land credits, so it got a pop-up every few
   seconds. Settings › Notifications › How many pop-ups chooses the volume (NTF.vol, kept on this device like the other
   pop-up settings). Automatic, the default, goes by the nation's population: all of them for a small nation, fewer from a
   Superpower's 100 million people, very few from a World Power's billion (TV_AT).

   Every toast is one of these (tvClass):
     undo   it carries an Undo button                                                    shown at every level
     bad    something was refused, failed or was lost (TV_BAD)                           shown at every level
     say    any other answer: a refusal in words TV_BAD does not know, the server's word  shown at every level
     news   the game tells something: a letter, a mention, a reminder, a war's end       not when muted
     done   an order just carried out: it follows a save in the same breath (TVL.cm)     fewer: only the newest; then none
     small  routine: works finished, milestones, land credits, rewards, daily tasks      only at All
   What is not recognised counts as an answer and shows: a player is never left wondering why a click did nothing.
   Nothing is lost: the bell and the pages have the small things and the news, and the page shows an order carried out. */
const TV_AT=[[1000,'min'],[100,'few']];
const TV_OPTS=[['auto','Automatic'],['all','All'],['few','Fewer'],['min','Very few'],['off','Muted']];
const TV_SMALL=/^(?:Milestone: |\d+ milestones reached|Completed: |Research complete: |Warehouse tier |The final Warehouse |Desk task done|A clear desk|Today’s desk is clear|Rare task done|Something new, done|Day \d+ of your presence|New in your passport|New tools available|Whales off |While you were away, the crews finished |The bridge over .+ is open\.|\d+ stamps in your passport)| reach(?:es)? (?:economy )?level \d| gains its .{1,40} upgrade, |^The .{1,90} is now .{1,40}, tier /;
const TV_BAD=/\b(?:could not|couldn’t|cannot|can’t|can no longer|not enough|you need|failed|refused|repelled|struck back|try again|reload|banned|removed)\b/i;
const TVL={cm:false};
/* the level that applies now: the player's own choice, or by the nation's size */
function tvAuto(n){const p=n?num0(n.pop):0;for(const [at,l] of TV_AT)if(p>=at)return l;return 'all';}
function tvLevel(){return NTF.vol==='auto'?tvAuto(OBS?null:S.nation):NTF.vol;}
function tvClass(msg,cm){
  const o=msg&&typeof msg==='object'?msg:{m:msg},m=String(o.m??'').trim(),links=Array.isArray(o.links)?o.links:[];
  if(o.act&&/undo/.test(String(o.act.a)))return 'undo';
  if(links.some(l=>l&&l.kind==='letter'))return 'news';
  const k=toastKind({m,links,k:typeof o.k==='string'?o.k:''});
  if(k==='rw'||k==='tut'||k==='land'||TV_SMALL.test(m))return 'small';
  if(TV_BAD.test(m))return 'bad';
  return k||o.nw?'news':cm?'done':'say';
}
/* whether a toast of this class shows. Rewards the player set to Always (NTF.rw) show at every level but Muted */
function tvShows(c,lv,rw){
  if(lv==='all'||c==='undo'||c==='bad'||c==='say')return true;
  if(c==='small')return !!rw&&NTF.rw==='on'&&lv!=='off';
  return c==='news'?lv!=='off':lv==='few';
}
/* a save marks what is said before the browser's next task as the word of an order carried out */
commit=(f=>function(){const was=S.nation,r=f.apply(this,arguments);if(S.nation!==was){TVL.cm=true;queueMicrotask(()=>{TVL.cm=false;});}return r;})(commit);
toast=(f=>function(msg){
  const lv=tvLevel();if(lv==='all')return f.apply(this,arguments);
  const c=tvClass(msg,TVL.cm),o=msg&&typeof msg==='object'?msg:{m:msg};
  if(!tvShows(c,lv,toastKind({m:String(o.m??'').trim(),links:Array.isArray(o.links)?o.links:[],k:typeof o.k==='string'?o.k:''})==='rw')){
    /* a letter's sound has a switch of its own: it still plays (ltArrived) */
    if(c==='news'&&SGX.tw)SGX.tw.hit=true;
    return;}
  if(c!=='done')return f.apply(this,arguments);
  /* fewer: the newest order's word takes the place of the ones before it, on screen and waiting */
  TOASTQ.q=TOASTQ.q.filter(x=>!x.c);if(TOASTQ.cur&&TOASTQ.cur.c)TOASTQ.cur=null;
  return f.call(this,{...o,c:1});
})(toast);

/* Settings › Notifications › How many pop-ups */
const TV_SAY={
  auto:'Automatic: all of them while your nation is small, fewer from 100 million people (a Superpower) and very few from a billion (a World Power).',
  all:'All: every pop-up the game has.',
  few:'Fewer: none for finished works, milestones, land credits, achievements, finds and daily tasks. When you give several orders in a row, only the newest is confirmed.',
  min:'Very few: as Fewer, and your own orders are not confirmed either, as the page shows them. Letters, mentions, reminders and other news still pop up.',
  off:'Muted: no news either. You still see why something could not be done, the answer to something you asked for, and Undo.'};
function tvNow(n){
  const l=(TV_OPTS.find(o=>o[0]===tvAuto(n))||TV_OPTS[1])[1],g=uiLang();
  if(g==='fr')return `Pour ${n.name}, en ce moment : ${{All:'toutes',Fewer:'moins','Very few':'très peu'}[l]}.`;
  if(g==='es')return `Para ${n.name}, ahora: ${{All:'todas',Fewer:'menos','Very few':'muy pocas'}[l]}.`;
  return `${n.name} has ${fmtPop(num0(n.pop))} people, so right now: ${l.toLowerCase()}.`;
}
function tvCard(n){
  const v=NTF.vol;
  return `<section class="sg-card" id="set-notif-vol"><h3 class="sg-ch">How many pop-ups</h3>
    <p class="hint fs-hint">Pop-ups are the notes that show at the edge of the screen for a few seconds. The bell and the pages keep the news at every level.</p>
    <div class="cz-disp"><div class="cz-drow"><span class="cz-dl" id="ntf-vol-l">Show pop-ups</span><div class="seg cz-seg" role="group" aria-labelledby="ntf-vol-l">${TV_OPTS.map(([k,l])=>`<button type="button" id="ntf-vol-${k}" class="seg-b${v===k?' on':''}" data-act="ntf" data-f="vol" data-v="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div></div></div>
    <p class="hint" id="ntf-vol-h">${TV_SAY[v]}</p>${v==='auto'&&n?`<p class="hint" id="ntf-vol-now">${esc(tvNow(n))}</p>`:''}
    ${NTF.rw==='on'&&v!=='all'&&v!=='off'?'<p class="hint">Achievements and finds are set to Always below, so they still pop up.</p>':''}</section>`;
}
/* the first card of the tab, above the grid; Reset this tab puts it back; its badge and its words for the search */
ngCard=(f=>function(n){return tvCard(n)+f.apply(this,arguments);})(ngCard);
sgDefaults=(f=>function(k){const r=f.apply(this,arguments);if(k==='notif'&&Array.isArray(r))r.push({k:'click',sel:'#ntf-vol-auto'});return r;})(sgDefaults);
SG_SCOPE['set-notif-vol']='dev';
SG_WORDS['set-notif-vol']='toast toasts pop-ups popups notices mute muted quiet silence fewer less lower too many volume disable turn off notifications';
UX_SETTINGS.push({v:'focus:set-notif-vol',l:'Fewer pop-ups, or none',g:'Settings',words:'toast toasts pop-ups popups notices mute quiet silence fewer less lower too many volume disable turn off notifications',view:'settings',target:'#set-notif-vol'});
/* the card's words in French and Spanish */
{const g=uiLang(),D=g==='fr'?{
    'How many pop-ups':'Nombre de fenêtres d’information','Show pop-ups':'Afficher les fenêtres','Fewer':'Moins','Very few':'Très peu','Muted':'En sourdine','Fewer pop-ups, or none':'Moins de fenêtres, ou aucune',
    'Pop-ups are the notes that show at the edge of the screen for a few seconds. The bell and the pages keep the news at every level.':'Ce sont les notes qui s’affichent quelques secondes au bord de l’écran. La cloche et les pages gardent les nouvelles, quel que soit le niveau.',
    [TV_SAY.auto]:'Automatique : toutes tant que votre nation est petite, moins à partir de 100 millions d’habitants (superpuissance) et très peu à partir d’un milliard (puissance mondiale).',
    [TV_SAY.all]:'Toutes : toutes les fenêtres du jeu.',
    [TV_SAY.few]:'Moins : aucune pour les travaux terminés, les paliers, les crédits de terre, les succès, les trouvailles et les tâches du jour. Si vous donnez plusieurs ordres à la suite, seul le dernier est confirmé.',
    [TV_SAY.min]:'Très peu : comme Moins, et vos propres ordres ne sont pas confirmés non plus, car la page les montre. Les lettres, les mentions, les rappels et les autres nouvelles s’affichent toujours.',
    [TV_SAY.off]:'En sourdine : aucune nouvelle non plus. Vous voyez toujours pourquoi une action est impossible, la réponse à ce que vous demandez, et Annuler.',
    'Achievements and finds are set to Always below, so they still pop up.':'Les succès et les trouvailles sont réglés sur Toujours ci-dessous : ils s’affichent donc encore.'}
  :g==='es'?{
    'How many pop-ups':'Cuántos avisos emergentes','Show pop-ups':'Mostrar avisos','Fewer':'Menos','Very few':'Muy pocos','Muted':'Silenciado','Fewer pop-ups, or none':'Menos avisos, o ninguno',
    'Pop-ups are the notes that show at the edge of the screen for a few seconds. The bell and the pages keep the news at every level.':'Son las notas que aparecen unos segundos al borde de la pantalla. La campana y las páginas guardan las noticias en todos los niveles.',
    [TV_SAY.auto]:'Automático: todos mientras tu nación es pequeña, menos a partir de 100 millones de habitantes (superpotencia) y muy pocos a partir de mil millones (potencia mundial).',
    [TV_SAY.all]:'Todos: todos los avisos del juego.',
    [TV_SAY.few]:'Menos: ninguno por obras terminadas, hitos, créditos de tierra, logros, hallazgos y tareas del día. Si das varias órdenes seguidas, solo se confirma la última.',
    [TV_SAY.min]:'Muy pocos: como Menos, y tampoco se confirman tus propias órdenes, porque la página las muestra. Las cartas, las menciones, los recordatorios y las demás noticias siguen apareciendo.',
    [TV_SAY.off]:'Silenciado: tampoco hay noticias. Sigues viendo por qué algo no se pudo hacer, la respuesta a lo que pides y Deshacer.',
    'Achievements and finds are set to Always below, so they still pop up.':'Los logros y los hallazgos están en Siempre más abajo, así que siguen apareciendo.'}:null;
  if(D&&typeof UI_D==='object'&&UI_D)for(const k of Object.keys(D))if(!(k in UI_D))UI_D[k]=D[k];}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.toastVol={tvClass,tvShows,tvLevel,tvAuto,NTF,TOASTQ,TVL,toast:m=>toast(m),commit:n=>commit(n)};}catch(e){}
