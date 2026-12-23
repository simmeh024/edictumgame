/* ───────── buying as a guest: an email address first (24 December 2026) ─────────
   The owner asked: guests can buy from the Shop, and the Shop asks for their email address. A Guest Nation has no sign-in,
   so before the checkout opens this window asks where the receipt should go. The server keeps the address (shopMail/<uid>,
   functions/shop.js guestMail) and hands it back for Paddle's checkout to fill in. The Chancery Club renews by itself and
   still needs a linked sign-in (shopBuy). The last address typed on this device is filled in (edictum.shop.mail).
     gmlOpen({p, to, err})   asks, then carries on with shopBuy(p, to, address)
   gmlField and gmlRead are the address field, which the Christmas present uses too. ───────── */
const GML={p:'',to:'',back:null};
const gmlOk=e=>typeof e==='string'&&e.length<=200&&/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(e);
function gmlField(id){const v=shopLs('mail','');
  return `<label class="gml-l" for="${id}">Your email address</label><input class="input gml-i" id="${id}" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="200" required value="${esc(typeof v==='string'?v:'')}" aria-describedby="${id}-e"><p class="err gml-e" id="${id}-e" role="alert" hidden></p>`;}
/* the address typed, or '' after saying what is wrong with it */
function gmlRead(id){
  const i=document.getElementById(id),e=document.getElementById(id+'-e'),v=i?i.value.trim():'';
  if(gmlOk(v)){if(e)e.hidden=true;shopLsSet('mail',v);return v;}
  if(e){e.textContent=v?'That does not look like an email address. Check it and try again.':'Enter your email address.';e.hidden=false;}
  if(i){i.setAttribute('aria-invalid','true');i.focus();}
  return '';
}
function gmlClose(){const el=document.getElementById('gml');if(!el)return;el.remove();const b=GML.back;GML.back=null;if(b&&b.isConnected)try{b.focus({preventScroll:true});}catch(e){}}
function gmlOpen(o){
  gmlClose();GML.p=o.p;GML.to=o.to||'';GML.back=document.activeElement;SHOP.err='';
  const el=document.createElement('div');el.id='gml';el.className='fgf-bg gml-bg';
  el.innerHTML=`<form class="fgf gml" novalidate role="dialog" aria-modal="true" aria-labelledby="gml-h" aria-describedby="gml-d"><p class="eyebrow">Buying as a guest</p>
    <h2 class="h2" id="gml-h">Where should your receipt go?</h2>
    <p id="gml-d">You are playing without a sign-in, so give an email address. Paddle, who takes the payment, sends the receipt there, and it is how the team can find your purchase again if this guest nation is ever lost.</p>
    ${gmlField('gml-m')}
    <div class="row gml-row"><button type="submit" class="btn" id="gml-go">Continue to payment</button><button type="button" class="btn ghost" id="gml-link">Link a sign-in instead</button></div>
    <p class="hint">What you buy stays with this guest nation, in this browser. Link a sign-in at any time to take it to every device. How we keep your address: <a href="/privacy#purchases" target="_blank" rel="noopener">privacy</a>.</p>
    <button type="button" class="linkish small fgf-later" id="gml-x">Cancel</button></form>`;
  document.body.appendChild(el);
  el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const v=gmlRead('gml-m');if(!v)return;const {p,to}=GML;gmlClose();shopBuy(p,to||undefined,v);});
  el.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#gml-x,#gml-link');if(!t)return;
    if(t.id==='gml-link'){SHOP.after={p:GML.p,to:GML.to,t:Date.now()};gmlClose();const b=document.querySelector('.ed-acct-b');if(b)b.click();return;}
    gmlClose();});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();gmlClose();}});
  if(o.err){const e=document.getElementById('gml-m-e');if(e){e.textContent=o.err;e.hidden=false;}}
  const i=document.getElementById('gml-m');if(i)i.focus();
  try{window.edictumStat&&window.edictumStat('shop_guest_mail',{product:SHOP_PRODUCTS.indexOf(o.p)});}catch(e){}
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.gml=()=>({GML,gmlOpen,gmlOk,gmlRead,gmlField});}catch(e){}
