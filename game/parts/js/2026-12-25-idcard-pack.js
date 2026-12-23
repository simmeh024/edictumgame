/*@eager: the cleaners of a nation's save drop a charge, an emblem, a title, a banknote strip or a portrait piece they do not know, so the pack's must be known before the first nation is read*/
/* ───────── twenty more pieces for the Nation Identity Card Pack (25 December 2026; docs/shop.md › The Nation Identity Card Pack grows) ─────────
   The owner asked to "add 20 new things to the nation Identity card pack", saw all twenty on a design sheet and said "Build
   as drawn", and to bring the pack's price down to €2.49. Whoever has the pack, or the Founder's Package, has them all. The
   theme is identity papers, with the pack's own fingerprint through all of them:
     nation cards cd-passport, cd-lamp (animated), cd-boarding, cd-steel
     the arms     c-finger, and the flag's e-finger (the same print) and f-corners (the flag as a photograph)
     the banner   p-codelines, the nation in a passport's machine-readable lines
     the map      pn-frontier, te-security, tb-perf, pl-datapage (the poster as an open passport)
     the name     t-documented (0650), s-certified
     passport     ps-visa
     letters      ls-id-dry, lg-id-triplicate
     the leader   rp-lanyard (detail 33), and the money's cx-thread (strip 5, drawn from 0410)
     an office    of-visahall (src/office/decor.json, 1130)
   As with the packs before it, what must be there the moment a nation is drawn is here, made with their small kits (SGK,
   RTK); the large pictures are the lazy page game/lazy/idcardart.js, asked for the first time one is about to show
   (idcArt). The fingerprint is drawn from numbers and is nobody's. */
const IDK=(()=>{
  const {q,q1,rnd,P,L,C,G,S,keep}=SGK,{R,lg,rg}=RTK;
  const N={navy:'#1c2b4a',wine:'#6a1a2c',wine2:'#4a0f1e',cream:'#f4efe0',gold:'#cda64c',red:'#c23a3a',violet:'#4b3f9e',ink:'#1a2233'};
  const MO="'IBM Plex Mono',monospace",BD="'Bodoni Moda',Georgia,serif",PS="'Public Sans',system-ui,sans-serif",GV="'Great Vibes',cursive";
  /* the print: lines in a box of 100 × 124, its middle at 50,61 */
  const FP='M81.3 14.6q-2.5-1.7-3.8-2.4q-1.2-.7-2.5-1.3q-1.2-.7-2.5-1.2q-1.2-.6-2.5-1.2q-1.2-.6-2.5-1q-1.2-.4-2.5-.8q-1.2-.3-2.5-.7q-1.2-.3-2.5-.6q-1.2-.2-2.5-.4q-1.2-.2-2.5-.3q-1.2-.2-2.5-.3q-1.2-.2-2.5-.2q-1.2 0-2.5 0q-1.2 .1-2.5 .2q-1.2 .2-2.5 .3q-1.2 .1-2.5 .4q-1.2 .3-2.5 .6q-1.2 .3-2.5 .7q-1.2 .4-2.5 .9q-1.2 .5-2.5 1q-1.2 .5-2.5 1.1q-1.2 .7-2.5 1.4q-1.2 .7-2.5 1.5q-1.2 .8-2.5 1.7q-1.2 1-2.4 2q-1.2 1.1-2.2 2.3q-1.1 1.3-2.1 2.5M90.4 27.5q-2.5-2.5-3.7-3.6q-1.3-1.1-2.5-1.7q-1.3-.7-2.5-1.2q-1.3-.6-2.5-1.1q-1.3-.6-2.5-1.1q-1.3-.5-2.5-1q-1.3-.5-2.5-.9q-1.3-.5-2.5-1q-1.3-.4-2.5-.8q-1.3-.4-2.5-.7q-1.3-.4-2.5-.8q-1.3-.3-2.5-.6q-1.3-.3-2.5-.4q-1.3-.2-2.5-.3q-1.3-.2-2.5-.2q-1.3 0-2.5 0q-1.3 0-2.5 0q-1.3 0-2.5 .2q-1.3 .1-2.5 .3q-1.3 .2-2.5 .4q-1.3 .3-2.5 .7q-1.3 .3-2.5 .8q-1.3 .4-2.5 1q-1.3 .5-2.5 1.2q-1.3 .6-2.5 1.4q-1.3 .7-2.5 1.5q-1.3 .8-2.5 1.8q-1.3 .9-2.5 2q-1.3 1.1-2.5 2.1q-1.3 1.1-2.5 2.2q-1.3 1-2.5 2.1q-1.3 1.1-2.3 2.3q-1 1.2-1.7 2.5q-.7 1.2-1.9 4.6M82.5 37.5q2.5 2.1 3.7 3.3q1.1 1.3 2.2 2.5q1 1.3 2 2.5q1 1.3 1.9 2.5q.9 1.3 1.5 2.5q.7 1.3 1 2.5q.4 1.3 1 3.8M94.6 40.4q-1.7-2.5-2.6-3.7q-.8-1.2-2-2.2q-1.3-1-2.5-1.7q-1.2-.8-2.5-1.4q-1.2-.7-2.5-1.3q-1.2-.6-2.5-1.2q-1.2-.7-2.5-1.3q-1.2-.6-2.5-1.2q-1.2-.7-2.5-1.2q-1.2-.6-2.5-1.1q-1.2-.5-2.5-.9q-1.2-.4-2.5-.8q-1.2-.4-2.5-.7q-1.2-.4-2.5-.7q-1.2-.3-2.5-.5q-1.2-.3-2.5-.4q-1.2-.1-2.5-.1q-1.2 0-2.5 0q-1.2 0-2.5 0q-1.2 0-2.5 .1q-1.2 .1-2.5 .3q-1.2 .2-2.5 .5q-1.2 .4-2.5 .8q-1.2 .4-2.5 .9q-1.2 .5-2.5 1.1q-1.2 .6-2.5 1.3q-1.2 .8-2.5 1.6q-1.2 .8-2.5 1.8q-1.2 1-2.5 2.1q-1.2 1.1-2.5 2.2q-1.2 1.1-2.5 2.3q-1.2 1.3-2.4 2.5q-1.2 1.3-2.1 2.5q-.9 1.3-1.7 2.5q-.9 1.3-1.6 2.5q-.8 1.3-1.6 2.5q-.9 1.3-1.6 2.5q-.7 1.3-1.1 2.5q-.5 1.3-1.2 4.2M30.4 52.9q-.5 2.5-.6 3.8q-.2 1.2-.2 2.5q0 1.2 .2 2.5q.1 1.2 .3 2.5q.3 1.2 .6 2.5q.3 1.2 1.1 2.3q.8 1 2 1.8q1.2 .8 2.5 1.8q1.2 .9 2.5 1.8q1.2 .9 2.5 1.7q1.2 .7 2.5 1.2q1.2 .4 2.5 .7q1.2 .3 2.5 .5q1.2 .2 2.5 .2q1.2 0 2.5 0q1.2-.1 2.5-.4q1.2-.2 2.5-.7q1.2-.5 2.5-1.3q1.2-.8 3.3-2.1M51.3 56.7q-.5-2.5-.7-3.8q-.2-1.2-.6-2.5q-.3-1.2-.7-2.5q-.3-1.2 0-2.1q.4-.9 1.6-.8q1.2 .1 2.4 1.1q1.2 1 2 2.2q.8 1.3 1.2 2.5q.5 1.3 .7 2.5q.2 1.3 0 2.5q-.1 1.3-.7 2.5q-.5 1.3-1.7 2.1q-1.1 .9-2.3 1q-1.3 .2-2.5-.2q-1.2-.4-2.4-1.4q-1.2-1.1-1.9-2.3q-.7-1.3-1-2.5q-.3-1.2-.2-2.5q.1-1.2 .5-2.5q.3-1.2 2.9-4.2M95 70.8q-.4-2.5-.5-3.7q-.2-1.3-.8-2.5q-.6-1.2-1.7-2q-1.2-.8-2.2-1.5q-1-.8-1.5-2q-.6-1.2-1.2-2.4q-.5-1.3-1.2-2.5q-.6-1.3-1.3-2.5q-.8-1.3-1.5-2.5q-.8-1.3-1.6-2.5q-.8-1.3-1.6-2.5q-.7-1.3-1.4-2.5q-.6-1.3-1.3-2.5q-.8-1.3-1.9-2.5q-1.1-1.2-2.4-2.2q-1.2-1-2.5-1.7q-1.2-.8-2.5-1.3q-1.2-.6-2.5-1.1q-1.2-.4-2.5-.8q-1.2-.4-2.5-.8q-1.2-.3-2.5-.5q-1.2-.3-2.5-.3q-1.2-.1-2.5-.1q-1.2-.1-2.5-.1q-1.2 .1-2.5 .1q-1.2 .1-2.5 .2q-1.2 .2-2.5 .4q-1.2 .2-2.5 .5q-1.2 .4-2.5 .9q-1.2 .5-2.5 1.1q-1.2 .6-2.5 1.2q-1.2 .7-2.5 1.5q-1.2 .9-2.5 1.9q-1.2 1.1-2.5 2.3q-1.2 1.3-2.4 2.5q-1.1 1.3-2.1 2.5q-.9 1.3-1.8 2.5q-.9 1.3-1.6 2.5q-.7 1.3-1.3 2.5q-.7 1.3-1.2 2.5q-.5 1.3-1 2.5q-.5 1.2-1.5 2.2q-.9 .9-2 1.9q-1.2 .9-2 2.2q-.8 1.2-1.4 2.5q-.6 1.2-.9 2.5q-.3 1.2-.5 2.5q-.2 1.2-.2 2.5q-.1 1.2-.1 2.5M17.5 77.5q.3 2.5 .6 3.8q.4 1.2 1 2.5q.6 1.2 1.4 2.5q.8 1.2 1.7 2.5q.9 1.2 2 2.4q1.2 1.3 2.5 2.5q1.2 1.3 2.5 2.2q1.2 .8 2.5 1.5q1.2 .6 2.5 1.1q1.2 .5 2.5 .9q1.2 .4 2.5 .7q1.2 .3 2.5 .5q1.2 .2 2.5 .4q1.2 .2 2.5 .2q1.2 0 2.5 0q1.2-.1 2.5-.3q1.2-.1 2.5-.4q1.2-.2 2.5-.6q1.2-.3 2.5-.9q1.2-.6 2.5-1.4q1.2-.8 2.5-1.7q1.2-1 2.5-1.9q1.2-1 2.5-2.1q1.2-1.1 2.4-2.3q1.2-1.3 2.1-2.5q.9-1.3 1.7-2.5q.7-1.3 1.3-2.5q.6-1.3 1.1-2.5q.5-1.3 .9-2.5q.4-1.3 .7-2.5q.3-1.3 .6-2.5q.2-1.3 .3-2.5q.1-1.3 .1-2.5q0-1.3 0-2.5q-.1-1.3-.3-2.5q-.1-1.3-.5-2.5q-.4-1.3-1.1-2.5q-.7-1.2-1.8-2.3q-1-1.1-1.6-2.3q-.6-1.3-1.1-2.5q-.6-1.2-1.3-2.5q-.6-1.2-1.4-2.5q-.9-1.2-1.9-2.5q-1.1-1.2-2.3-2.5q-1.3-1.2-2.5-2q-1.3-.8-2.5-1.2q-1.3-.5-2.5-.6q-1.3-.1-2.5 .1q-1.3 .1-2.5 .1q-1.3-.1-2.5-.1q-1.3 0-2.5 0q-1.3 0-2.5 .2q-1.3 .3-2.5 .8q-1.1 .5-1.9 1.6q-.7 1.1-1.4 2.4q-.8 1.2-1.6 2.5q-.8 1.2-1.4 2.5q-.7 1.2-1 2.5q-.4 1.2-.5 2.5q-.1 1.2-.1 2.5q.1 1.2 .2 2.5q.2 1.2 .5 2.5q.3 1.2 .8 2.5q.5 1.2 1.4 2.4q.9 1.3 2.1 2.5q1.2 1.3 2.5 2.1q1.2 .8 2.5 1.3q1.2 .4 2.5 .6q1.2 .2 2.5 .2q1.2 0 2.5-.1q1.2-.2 2.5-.6q1.2-.5 2.5-1.2q1.2-.7 2.4-1.7q1.2-1 1.9-2.2q.8-1.3 1.3-2.5q.5-1.3 .7-2.5q.3-1.3 .3-2.5q0-1.3 0-2.5q-.1-1.3-.5-2.5q-.3-1.3-.9-2.5q-.5-1.3-1.3-2.5q-.7-1.3-1.8-2.5q-1-1.3-2.1-2.5q-1.2-1.3-1.8-2.5q-.7-1.3-1.1-2.9M91.7 87.1q0-2.5 0-3.8q0-1.2 0-2.5q0-1.2-.5-2.4q-.5-1.3-1.3-2.4q-.8-1.1-1.1-2.3q-.4-1.2-.5-2.5q0-1.2-.2-2.4q-.1-1.3-.2-2.5q0-1.3 .2-2.5q.1-1.2 .2-2.5M15.4 90q.6 2.5 1.2 3.8q.6 1.2 1.5 2.4q.8 1.3 2 2.5q1.2 1.3 2.4 2.5q1.3 1.2 2.5 2q1.3 .9 2.5 1.6q1.3 .7 2.5 1.2q1.3 .5 2.5 .9q1.3 .3 2.5 .6q1.3 .3 2.5 .6q1.3 .2 2.5 .4q1.3 .2 2.5 .3q1.3 .1 2.5 .2q1.3 .2 2.5 .1q1.3 0 2.5-.1q1.3-.2 2.5-.3q1.3-.2 2.5-.4q1.3-.2 2.5-.5q1.3-.2 2.5-.6q1.3-.3 2.5-.7q1.3-.4 2.5-1q1.3-.6 2.5-1.2q1.3-.7 2.5-1.5q1.3-.7 2.5-1.7q1.2-.9 2.5-2q1.2-1.2 2.4-2.4q1.2-1.3 2.1-2.5q.9-1.3 1.7-2.5q.8-1.3 1.4-2.5q.6-1.3 1.2-2.5q.6-1.3 .9-2.5q.4-1.3 .8-2.5q.3-1.3 .7-2.5q.4-1.3 1-2.2q.7-.9 .7-.7M88.3 91.7q-.8 2.5-1.3 3.7q-.5 1.3-1.2 2.5q-.7 1.3-1.6 2.5q-.8 1.3-1.9 2.5q-1 1.3-2.1 2.5q-1.1 1.2-2.3 2.2q-1.2 .9-2.5 1.6q-1.2 .8-2.4 1.7q-1.2 .8-2.3 1.7q-1.1 .8-2.4 1.2q-1.2 .5-2.5 .9q-1.2 .5-2.5 .7q-1.2 .3-2.5 .5q-1.2 .2-2.5 .3q-1.2 .2-2.5 .3q-1.2 .1-2.5 .2q-1.2 0-2.5 0q-1.2 0-2.5 0q-1.2 0-2.5 0q-1.2 0-2.5 0q-1.2 0-2.5-.1q-1.2 0-2.5-.3q-1.2-.3-2.5-.5q-1.2-.3-2.5-.7q-1.2-.3-2.5-.7q-1.2-.4-4.1-1.1M10.4 92.5q-.4-2.5-.4-3.7q-.1-1.3-.2-2.5q-.1-1.3 .1-2.5q.2-1.3 .4-2.5q.2-1.3 .4-2.5q.3-1.3 .6-2.5q.4-1.3 .8-2.5q.5-1.3 .8-2.5q.4-1.3 .6-2.5q.1-1.3 .3-2.5q.2-1.3 .3-2.5q.1-1.3 0-2.5q0-1.3-.8-3.4M56.7 92.9q-2.5 .6-3.8 .7q-1.2 .1-2.5 .1q-1.2 0-2.5 0q-1.2-.1-2.5-.2q-1.2-.2-2.5-.5q-1.2-.2-2.5-.6q-1.2-.4-2.5-.9q-1.2-.6-2.5-1.3q-1.2-.7-2.5-1.6q-1.2-.9-2.4-2q-1.3-1.2-2.2-2.4q-1-1.3-1.7-2.5q-.8-1.3-1.4-2.5q-.6-1.3-1-2.5q-.5-1.3-.9-2.5q-.5-1.3-.8-2.5q-.2-1.3-.4-2.5q-.3-1.3-.3-2.5q-.1-1.3-.1-2.5q0-1.3 .2-2.5q.1-1.3 .2-2.5q.1-1.3 .4-2.5q.3-1.3 .8-2.5q.5-1.3 1.1-2.5q.7-1.3 1.7-2.5q.9-1.3 1.9-2.5q1-1.3 2-2.5q1-1.3 2.1-2.5q1.2-1.3 2.5-2.2q1.2-1 2.5-1.5q1.2-.6 2.5-.7q1.2-.2 2.9 .2M75 54.2q-1 2.1-1.2 3.3q-.1 1.3-.3 2.5q-.2 1.3-.4 2.5q-.2 1.3-.3 2.5q-.1 1.3-.3 2.5q-.3 1.3-.5 2.5q-.3 1.3-.6 2.5q-.4 1.3-.6 2.5q-.3 1.3-.9 2.5q-.6 1.2-1.5 2.5q-1 1.2-2.2 2.4q-1.2 1.1-2.5 1.9q-1.2 .8-2.4 1.3q-1.3 .6-2.5 .8q-1.3 .2-2.5 .3q-1.3 0-2.5 0q-1.3 0-2.5-.1q-1.3-.1-2.5-.2q-1.3-.2-2.5-.4q-1.3-.3-2.5-.6q-1.3-.3-2.5-.9q-1.3-.5-2.5-1.2q-1.3-.7-2.5-1.8q-1.3-1-2.4-2.1q-1.2-1.1-1.9-2.3q-.8-1.3-1.1-2.5q-.4-1.3-.2-2.4q.1-1.2 .1-1.8';
  const print=(c,w,x)=>S(FP,c,w||4.4,x),printAt=(x,y,s,c,w,a)=>G(`translate(${q(x)} ${q(y)}) scale(${s}) translate(-50 -61)`,print(c,w),a);
  const T=(x,y,s,size,fam,c,a)=>`<text x="${q(x)}" y="${q(y)}" font-family="${fam}" font-size="${size}" fill="${c}"${a?' '+a:''}>${s}</text>`;
  const ringT=(id,r,cx,cy,s,size,fam,c,a)=>`<path id="${id}" d="M${q(cx-r)},${q(cy)}a${r},${r} 0 1 1 ${2*r},0a${r},${r} 0 1 1 ${-2*r},0" fill="none"/><text font-family="${fam}" font-size="${size}" fill="${c}"${a?' '+a:''}><textPath href="#${id}" textLength="${q(2*Math.PI*r*.985)}">${s}</textPath></text>`;
  /* ── the machine-readable lines, as a passport has them: capitals, digits and fillers, 44 to a line ── */
  const LAT={'Æ':'AE','Ø':'OE','Å':'AA','Œ':'OE','ß':'SS','ẞ':'SS','Ł':'L','Đ':'D','Ð':'D','Þ':'TH','Ħ':'H','İ':'I'};
  const up=s=>String(s==null?'':s).toUpperCase().replace(/[ÆØÅŒßẞŁĐÐÞĦİ]/g,c=>LAT[c]).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/g,' ').trim();
  const pad=(s,k)=>(s+'<'.repeat(k)).slice(0,k),fill=s=>s.replace(/ /g,'<');
  const chk=s=>[...s].reduce((a,c,i)=>a+(c==='<'?0:c<'A'?+c:c.charCodeAt(0)-55)*[7,3,1][i%3],0);
  const day=t=>{const d=new Date(t),z=v=>String(v).padStart(2,'0');return {y:d.getUTCFullYear(),m:['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][d.getUTCMonth()],d:z(d.getUTCDate()),mm:z(d.getUTCMonth()+1),h:z(d.getUTCHours())+':'+z(d.getUTCMinutes()),six:z(d.getUTCFullYear()%100)+z(d.getUTCMonth()+1)+z(d.getUTCDate())};};
  const serial=n=>idSerial(n).replace(/ /g,'').slice(0,10);
  function mrz(n){
    const nm=fill(up(n&&n.name))||'NATION',co=ppCode(n),t=+(n&&n.founded)||0,sn=serial(n),born=t?day(t).six:'000000',till=t?day(Date.UTC(new Date(t).getUTCFullYear()+10,new Date(t).getUTCMonth(),new Date(t).getUTCDate()-1)).six:'000000';
    const b=pad(sn+co+born+chk(born)%10+'E'+till+chk(till)%10,42);
    return [pad('P<'+co+nm+'<<'+fill(up(n&&n.motto)),44),b+String(chk(b)%100).padStart(2,'0'),pad(nm+'<<'+fill(up((n&&n.pretitle?'THE '+n.pretitle+' OF':'')))+'<<<<<'+fill(up(n&&n.capital)),44)];
  }
  /* letters punched through paper, five by seven: a row to a character, in base 32 */
  const F={A:'EHHVHHH',B:'UHHUHHU',C:'EHGGGHE',D:'UHHHHHU',E:'VGGUGGV',F:'VGGUGGG',G:'EHGNHHF',H:'HHHVHHH',J:'72222IC',K:'HIKOKIH',L:'GGGGGGV',M:'HRLLHHH',N:'HPLJHHH',P:'UHHUGGG',R:'UHHUKIH',S:'FGGE11U',T:'V444444',U:'HHHHHHE',V:'HHHHHA4',W:'HHHLLLA',X:'HHA4AHH',Y:'HHA4444',Z:'V1248GV',0:'EHHHHHE',1:'4C4444E',2:'EH168GV',3:'EH161HE',4:'26AIV22',5:'VGU11HE',6:'EGGUHHE',7:'V124444',8:'EHHEHHE',9:'EHHF11E'};
  const holes=(s,p)=>{let d='';[...s].forEach((ch,i)=>[...(F[ch]||'')].forEach((r,j)=>{const v=parseInt(r,32);for(let k=0;k<5;k++)if(v>>(4-k)&1)d+=`M${q1((i*6.4+k+.5)*p)} ${q1((j+.5)*p)}h.01`;}));return d;};
  const punch=(s,c)=>{const d=holes(s,4);return `<svg viewBox="0 0 ${q((s.length*6.4-1.4)*4)} 29" aria-hidden="true">${S(d,'#fff',2.6,'transform="translate(.7 .9)" opacity=".9"')+S(d,c||'#4a5663',2.3)}</svg>`;};
  /* a round office stamp; nm its ring, mid the words across it */
  function office(cx,cy,r,c,rot,nm,mid,id){
    return G(`rotate(${rot} ${cx} ${cy})`,C(cx,cy,r,'none',`stroke="${c}" stroke-width="${q(r*.07)}"`)+C(cx,cy,r*.9,'none',`stroke="${c}" stroke-width="${q(r*.026)}"`)+C(cx,cy,r*.6,'none',`stroke="${c}" stroke-width="${q(r*.035)}"`)+ringT(id,q(r*.68),cx,cy,nm+' ✦ PASSPORT OFFICE ✦ ',q(r*.195),PS,c,'font-weight="800"')
      +R(cx-r*.98,cy-r*.17,r*1.96,r*.34,'none',`stroke="${c}" stroke-width="${q(r*.04)}"`)+T(cx,cy+r*.095,mid,q(r*.27),MO,c,`font-weight="700" text-anchor="middle" textLength="${q(r*Math.min(1.72,mid.length*.156))}"`)+printAt(cx,cy-r*.37,q(r*.0052*100)/100,c,6)+T(cx,cy+r*.45,'No 7',q(r*.2),MO,c,'font-weight="700" text-anchor="middle"'));
  }
  const SH='M8,8H92V56C92,86 72,104 50,115C28,104 8,86 8,56Z',SHI='M14,14H86V56C86,82 68.5,97.5 50,107.5C31.5,97.5 14,82 14,56Z';
  return {q,q1,rnd,P,L,C,G,S,R,lg,rg,keep,N,MO,BD,PS,GV,FP,SH,SHI,print,printAt,T,ringT,up,mrz,chk,day,serial,holes,punch,office};
})();
/* the nation whose banner or flag is being drawn: a pattern and a frame are not told whose they are */
const IDC={n:null,ask:false,css:new Set()};
const idcFor=(n,f)=>{const was=IDC.n;IDC.n=n;try{return f();}finally{IDC.n=was;}};
const idcNow=()=>IDC.n||(typeof S==='object'&&S&&S.nation)||null;

/* ── the large pictures: a lazy page of the pack's own ── */
LZ_API.idcardart=()=>({IDK});
function idcArt(){
  try{const m=LZ.mods.idcardart;if(m)return m;
    if(!IDC.ask&&!LZ.bad.idcardart){IDC.ask=true;lzLoad('idcardart').then(idcCome,()=>{IDC.ask=false;});}
  }catch(e){}
  return null;
}
/* the pictures a card's CSS lies on (--idc-<name>), each made the first time its card is drawn */
const IDC_PICS={'cd-passport':['waves','page'],'cd-lamp':['daylight','glow','fibres'],'cd-steel':['steel','cut']},IDC_WANT=new Set();
function idcCss(cd){
  if(cd)IDC_WANT.add(cd);const m=idcArt();if(!m)return;const out=[];
  for(const c of IDC_WANT)for(const id of IDC_PICS[c]||[])if(!IDC.css.has(id)){const u=pkUrl('card',id);if(u){IDC.css.add(id);out.push(`--idc-${id}:url("${u}")`);}}
  if(out.length)try{const el=document.createElement('style');el.className='idc-art';el.textContent=':root{'+out.join(';')+'}';document.head.appendChild(el);}catch(e){}
}
function idcCome(){
  if(!LZ.mods.idcardart)return;SHOP_PIN['pn-frontier']=LZ.mods.idcardart.pin('pn-frontier')||SHOP_PIN['pn-frontier'];
  idcCss();try{redrawMaps();}catch(e){}try{spRedraw();}catch(e){}
}

/* ── 5 and 6. the Fingerprint, a charge for the arms and, in one colour, an emblem for the flag ── */
czCharge=(f=>function(k,c,d,flat){return k==='finger'?`<g transform="translate(50 50) scale(.93) translate(-50 -61)">${IDK.print(c,5)}</g>`:f.apply(this,arguments);})(czCharge);
CZ_CHB.finger='a fingerprint';EMBLEMS['e-finger']='Fingerprint';if(!CZ_EMBS.includes('e-finger'))CZ_EMBS.push('e-finger');FG_EU.add('e-finger');
czEmblemSVG=(f=>function(e,x,y,r,col){return e==='e-finger'?IDK.printAt(x,y,(r/56).toFixed(4),col,5):f.apply(this,arguments);})(czEmblemSVG);

/* ── 7. Photo Corners, a frame: the flag as a photograph on an album card, held by four gilt corners, with the stamp of
   the passport office over one of them. Drawn 368 wide with the photograph at 34,32 and set at .8152 ── */
const IDC_FC=300/368;
CZ_FR['f-corners']=[34*IDC_FC,32*IDC_FC,300*IDC_FC,30*IDC_FC].map(v=>Math.round(v*100)/100);
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-corners')return f.apply(this,arguments);
  const {q,P,L,C,R,G,S,lg,keep,office,up}=IDK,at=b=>`<g transform="scale(${IDC_FC.toFixed(4)}) translate(34 32)">${b}</g>`.split('\u0001').join(id);
  const wave=keep('idcalb',()=>{let d='';for(let k=0;k<9;k++)for(let x=-24;x<=324;x+=6)d+=(x>-24?'L':'M')+x+','+q(-13+5.5*Math.sin(x/16+k*.35)*Math.cos(k*.3));return d;});
  const star=(a,b,s)=>P(`M${a},${b-s}Q${q(a+s*.22)},${q(b-s*.22)} ${a+s},${b}Q${q(a+s*.22)},${q(b+s*.22)} ${a},${b+s}Q${q(a-s*.22)},${q(b+s*.22)} ${a-s},${b}Q${q(a-s*.22)},${q(b-s*.22)} ${a},${b-s}Z`,'#7a581a');
  const cr=(x,y,r)=>G(`translate(${x} ${y}) rotate(${r})`,P('M-6,-6H55L-6,55Z','#000','opacity=".26"')+P('M-5,-5H51L-5,51Z','url(#\u0001g)','stroke="#5d4012" stroke-width="1.4" stroke-linejoin="round"')+P('M-1.5,-1.5H42L-1.5,42Z','none','stroke="#7a581a" stroke-width=".9" stroke-linejoin="round"')+L('M-2.2,-2.2H40','#fff3c4',.8,'opacity=".8"')+star(7.5,7.5,4.6)+star(21.5,5,2.3)+star(5,21.5,2.3)+L('M49.5,-3.5L-3.5,49.5','#fff3c4',1,'opacity=".75"'));
  const w=IDC.n,nm=w?up(w.name).slice(0,22)||'NATION':'SEEN',t=w&&+w.founded?IDK.day(+w.founded):null;
  return [at(`<defs>${lg('\u0001c',[[0,'#f8f3e6'],[1,'#e2d9c3']],.3,1)}</defs>`+R(-26,-24,352,242,'url(#\u0001c)','rx="4" stroke="#b9ab8b" stroke-width="1"')+L(wave,'#a4b7ad',.55,'opacity=".9"')+G('translate(0 218)',L(wave,'#a4b7ad',.55,'opacity=".9"'))+R(-5,-4,314,212,'#000','opacity=".22"')+R(-7,-7,314,214,'#fffdf6','stroke="#cfc5ab" stroke-width=".8"')),
    at(`<defs>${lg('\u0001g',[[0,'#fbe9ad'],[.35,'#d9b04e'],[.55,'#f7e19b'],[1,'#a87a26']],1,1)}</defs>`+P('M0,0H190L60,200H0Z','#fff','opacity=".07"')+cr(-7,-7,0)+cr(307,-7,90)+cr(307,207,180)+cr(-7,207,-90)+G('',office(284,183,39,IDK.N.violet,-14,nm,t?`${t.d} ${t.m} ${t.y}`:'APPROVED','\u0001o'),'style="mix-blend-mode:multiply" opacity=".94"'))];
})(czFrameArt);
czBanner=(f=>function(n){return idcFor(n,()=>f.apply(this,arguments));})(czBanner);

/* ── 8. Code Lines, a banner pattern: the nation itself in a passport's machine-readable lines ── */
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-codelines')return f.apply(this,arguments);
  const m=IDK.mrz(idcNow()||{}),q=IDK.q;let o='';
  for(let i=0;i<6;i++){const s=(m[i%3]+m[i%3]).slice(i*7%44,i*7%44+40),y=36+i*58;let d='';[...s].forEach((c,j)=>{if(c==='<'){const x=j*25.8;d+=`M${q(x+17)} ${y-24}L${q(x+4)} ${y-14}L${q(x+17)} ${y-4}`;}});
    o+=`<g opacity="${i%3===2?.42:.95}">${IDK.S(d,'currentColor',4.2)}<text y="${y}" textLength="1032" font-family="${IDK.MO}" font-size="43" font-weight="600" fill="currentColor">${s.replace(/</g,'\u00a0')}</text></g>`;}
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${o}</svg>`;
})(czPatSVG);
idPattern=(f=>function(n){return idcFor(n,()=>f.apply(this,arguments));})(idPattern);
cuPattern=(f=>function(pat,id,ink,n){return pat==='banner'?idcFor(n,()=>f.apply(this,arguments)):f.apply(this,arguments);})(cuPattern);

/* ── 9. the Frontier Post beside the capital: its plain shapes, until the one with its window and its flag has come ── */
const IDC_POST=[['M42.8,46H57.5V28.3H42.8Z','#fbf3e0'],['M42.8,46V38.7H57.5V46Z','#cf3b34'],['M40.6,28.6L50.1,20.4L59.7,28.6Z','#2f6b5c'],['M44.8,30.8H51V36.6H44.8Z','#ffd873'],['M49.7,20.6V10.8H50.6V20.6Z','#5a4a3a'],['M50.6,11.1L58.1,11.1L56.4,13.6L58.1,16H50.6Z','#cf3b34'],['M60.5,46H64.3V35.7H60.5Z','#f2c641'],['M58.6,38.9L81.4,23.5L82.9,25.7L60.1,41.1Z','#cf3b34'],['M65.4,34.3L69.6,31.5L71.1,33.7L66.9,36.5ZM73.8,28.6L78,25.8L79.5,28L75.3,30.8Z','#fbf3e0']];
SHOP_PIN['pn-frontier']=IDC_POST.map(([d,c])=>`<path d="${d}" fill="${c}" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>`).join('');
sgPinLayer('pn-frontier',IDC_POST);

/* ── 10. Security Paper, the land on the map: fine waves in the nation's colour that drift against white ones, and threads
   of three colours and a few discs strewn through the paper. The waves come from a tile that joins up on every side and is
   drawn once for a colour and a size, so they run on over the whole land and cost one fill ── */
const IDC_TW=80,IDC_TR=109,IDC_TS=1.05,IDC_TH=IDC_TR*IDC_TS;
/* the tile's lines: every step-th row; [in the nation's colour, in white] */
const idcWaves=step=>IDK.keep('idcw'+step,()=>{const q=IDK.q,K=2*Math.PI/IDC_TW,V=2*Math.PI/IDC_TR,o=['',''];
  const ln=(y,a,k,p,k2,p2)=>{let d='';for(let x=0;x<=IDC_TW;x+=2)d+=(d?'L':'M')+x+','+q(y+a*Math.sin(x*K*k+p)+a*.55*Math.sin(x*K*k2+p2));return d;};
  for(let i=-6*step;i<IDC_TR+6*step;i+=step){const y=i*IDC_TS;o[0]+=ln(y,1.9,2,i*V*2,1,i*V*3);if((i/step)&1||step>1)o[1]+=ln(y+(step>1?step*.5*IDC_TS:0),2.3,2,2-i*V*3,1,3-i*V*4);}
  return o;});
const IDC_THR=['#d3273f','#1f63c4','#1f9159'];
function idcFibres(x,y,i){
  const r=IDK.rnd(i*7919+5),q=IDK.q,t=['','',''];for(let k=0;k<5;k++){const a=r()*6.283,px=x+(r()-.5)*15,py=y+(r()-.5)*15,l=1.7+r()*1.5,b=(r()-.5)*2.6;t[k%3]+=`M${q(px)},${q(py)}q${q(l*.5*Math.cos(a)-b*Math.sin(a))},${q(l*.5*Math.sin(a)+b*Math.cos(a))} ${q(l*Math.cos(a))},${q(l*Math.sin(a))}`;}
  return [t,x+(r()-.5)*12,y+(r()-.5)*12,['#ffe27a','#ff9db0','#9fe3ff'][Math.floor(r()*3)]];
}
const IDC_TILES=new Map(),IDC_FIB=new Map();
function idcTile(col,res,step){
  const k=col+'/'+res+'/'+step;let c=IDC_TILES.get(k);if(c){IDC_TILES.delete(k);IDC_TILES.set(k,c);return c;}
  c=document.createElement('canvas');c.width=Math.round(IDC_TW*res);c.height=Math.round(IDC_TH*res);const g=c.getContext('2d');if(!g)return null;
  g.scale(c.width/IDC_TW,c.height/IDC_TH);const [a,b]=idcWaves(step),z=Math.sqrt(step);g.strokeStyle=col;g.globalAlpha=.62;g.lineWidth=.24*z*1.15;g.stroke(new Path2D(a));g.strokeStyle='#fff';g.globalAlpha=.5;g.lineWidth=.3*z*1.15;g.stroke(new Path2D(b));
  if(IDC_TILES.size>18)IDC_TILES.delete(IDC_TILES.keys().next().value);IDC_TILES.set(k,c);return c;
}
CTG_TE.push('te-security');
ctgFinish=(f=>function(g,M,o,cells,te,col){
  if(te!=='te-security')return f.apply(this,arguments);
  const px=M.s*HEX_W;if(M.draft||px<7)return;
  g.beginPath();for(const i of cells)hexFill(g,i,HEX_R+.4);g.fillStyle='#fbf8ee';g.globalAlpha=.42;g.fill();
  /* as many rows as the eye can tell apart: a line every two points or so on the screen */
  let k=1;try{k=g.getTransform().a/M.s||1;}catch(e){}const step=[1,2,4,8].find(z=>z*IDC_TS*M.s>=1.9)||8,res=Math.min(9,Math.max(.6,Math.ceil(M.s*k*4)/4)),t=idcTile(col,res,step),p=t&&g.createPattern(t,'repeat');
  if(p){try{p.setTransform(new DOMMatrix([IDC_TW/t.width,0,0,IDC_TH/t.height,0,0]));}catch(e){}g.globalAlpha=1;g.fillStyle=p;g.fill();}
  if(px<15)return;
  /* the threads and the discs: a few in every hex, always the same ones */
  if(IDC_FIB.size>4000)IDC_FIB.clear();g.save();g.clip();g.lineCap='round';const F=[];for(const i of cells){let v=IDC_FIB.get(i);if(!v){v=idcFibres(MAP.cx[i],MAP.cy[i],i);v[0]=v[0].map(d=>new Path2D(d));IDC_FIB.set(i,v);}F.push(v);}
  g.lineWidth=Math.max(.4,.9/M.s);IDC_THR.forEach((c,j)=>{g.strokeStyle=c;for(const v of F)g.stroke(v[0][j]);});
  if(px>=24)for(const [,x,y,c] of F){g.beginPath();g.arc(x,y,.85,0,Math.PI*2);g.fillStyle=c;g.fill();}
  g.restore();
})(ctgFinish);
/* the same paper for the Shop's and Customise's picture of the land */
function idcPaperSVG(own,ownD,u,id,col){
  const q=IDK.q,[a,b]=idcWaves(u>.55?2:1),t=['','',''];let di='';own.forEach((c,i)=>{const [d,x,y,k]=idcFibres(c.x,c.y,i+1);d.forEach((v,j)=>{t[j]+=v;});di+=IDK.C(x,y,.85,k);});const z=u>.55?1.5:1;
  return `<pattern id="${id}w" width="${IDC_TW}" height="${q(IDC_TH)}" patternUnits="userSpaceOnUse">${IDK.L(a,col,.27*z,'opacity=".66"')+IDK.L(b,'#fff',.33*z,'opacity=".5"')}</pattern><clipPath id="${id}v"><path d="${ownD}"/></clipPath><path d="${ownD}" fill="#fbf8ee" fill-opacity=".42"/><path d="${ownD}" fill="url(#${id}w)"/><g clip-path="url(#${id}v)">${t.map((d,j)=>IDK.S(d,IDC_THR[j],q(Math.max(.4,.8*u)))).join('')+di}</g>`;
}

/* ── 11. Perforation, the border on the map: a white paper edge with the bites of the punch along it, as round a postage
   stamp, and a thin dark line inside. The sides are joined into loops, which all run the same way round the land, so out
   is always on the same hand, a lake in the middle included ── */
const IDC_WAY=HCX[0]*HCY[1]-HCX[1]*HCY[0]>0?1:-1;
function idcPerf(segs){
  const q=IDK.q,key=(x,y)=>Math.round(x*4)+','+Math.round(y*4),from=new Map();for(const s of segs)from.set(key(s[0],s[1]),s);let edge='',line='';const w=IDC_WAY,sw=w>0?0:1,r=.98;
  while(from.size){
    const l=[];let [k,s]=from.entries().next().value;while(s){from.delete(k);l.push([s[0],s[1]]);k=key(s[2],s[3]);s=from.get(k);}
    const n=l.length;if(n<3)continue;
    /* o out of the land (in, when it is less than nothing), its corners mitred */
    const off=o=>l.map((p,i)=>{const a=l[(i+n-1)%n],b=l[(i+1)%n],ux=p[0]-a[0],uy=p[1]-a[1],vx=b[0]-p[0],vy=b[1]-p[1],mu=Math.hypot(ux,uy)||1,mv=Math.hypot(vx,vy)||1,x1=uy/mu*w,y1=-ux/mu*w,x2=vy/mv*w,y2=-vx/mv*w,z=o/Math.max(.3,1+x1*x2+y1*y2);return [p[0]+(x1+x2)*z,p[1]+(y1+y2)*z];}),poly=v=>'M'+v.map(p=>q(p[0])+','+q(p[1])).join('L')+'Z',O=off(2);
    O.forEach((a,i)=>{const b=O[(i+1)%n],len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/len,y=(b[1]-a[1])/len,m=Math.max(1,Math.round(len/2.9)),p=len/m;edge+=(i?'L':'M')+q(a[0])+','+q(a[1]);
      if(p>2.1)for(let j=0;j<m;j++){const c=(j+.5)*p;edge+=`L${q(a[0]+x*(c-r))},${q(a[1]+y*(c-r))}A${r},${r} 0 0 ${sw} ${q(a[0]+x*(c+r))},${q(a[1]+y*(c+r))}`;}});
    edge+='Z'+poly(off(-1.2));line+=poly(off(-1.15));
  }
  return [edge,line];
}
CTG_TB.push('tb-perf');
const IDC_PERFS=new Map();
ctgBorder=(f=>function(g,M,o,cells,tb,col,mine){
  if(tb!=='tb-perf')return f.apply(this,arguments);
  const s=M.s,T=M.T,seg=[];let px=0,py=0,sig=0;edgeList({moveTo(x,y){px=x;py=y;},lineTo(x,y){seg.push([px,py,x,y]);sig=(Math.imul(sig,31)+Math.round(px*8)*7+Math.round(py*8)*13+Math.round(x*8)*3+Math.round(y*8))|0;}},cells,(i,j)=>j<0||T.owner[j]!==o);
  g.lineJoin='round';g.lineCap='round';
  /* far out: a dark line, a white one in it, and the bites as dots of the dark */
  if(M.draft||HEX_R*s<7){const p=new Path2D();for(const [a,b,c,d] of seg){p.moveTo(a,b);p.lineTo(c,d);}
    for(const [c,w] of [['#1c2b4a',Math.max(2.8,(mine?4.6:3.8)/s)],['#fffdf6',Math.max(1.7,(mine?2.9:2.4)/s)]]){g.strokeStyle=c;g.lineWidth=w;g.stroke(p);}return;}
  const k=o+'/'+seg.length+'/'+sig;let c=IDC_PERFS.get(k);if(!c){if(IDC_PERFS.size>60)IDC_PERFS.clear();c=idcPerf(seg).map(d=>new Path2D(d));IDC_PERFS.set(k,c);}
  g.save();g.translate(.35,.7);g.globalAlpha=.34;g.fillStyle='#1b2231';g.fill(c[0],'evenodd');g.restore();
  g.fillStyle='#fffdf6';g.fill(c[0],'evenodd');g.strokeStyle='#6f6d66';g.lineWidth=Math.max(.24,.55/s);g.stroke(c[0]);g.strokeStyle='#1c2b4a';g.lineWidth=Math.max(.42,.8/s);g.stroke(c[1]);
})(ctgBorder);
/* the same edge for the picture of the land: sides as [[x,y],[x,y]] */
function idcPerfSVG(sides){const {P,L}=IDK,[a,b]=idcPerf(sides.map(([p,q])=>[p[0],p[1],q[0],q[1]]));return P(a,'#1b2231','fill-rule="evenodd" opacity=".34" transform="translate(.35 .7)"')+P(a,'#fffdf6','fill-rule="evenodd" stroke="#8d8a80" stroke-width=".24"')+L(b,'#1c2b4a',.42,'stroke-linejoin="round" opacity=".85"');}

/* ── 12. Data Page, a look of the nation poster: an open passport. The head of the sheet is the upper page, under it the
   fold with its stitching, and below that the data page with the map for its photograph; along the foot run the nation's
   two machine-readable lines. The lines need room, so the look has shapes of its own: the same sheet, its map a little
   shorter and everything under it a little higher ── */
PST_LOOKS.datapage={n:'Data Page',lock:'pl-datapage',pack:'idpack',paper:'#f3ecd9',ink:'#1a2233',ink2:'#4d6470',accent:'#6a1a2c',veil:0.45,ol:'#1a2233',frame:'datapage',
  pal:{'--sea':'#b9d5dc','--sea-2':'#d3e6e8','--land':'#f6f1df','--hill':'#e8dcc6','--mount':'#cdbfae','--forest':'#cfdfba','--marsh':'#c3dcd0','--arid':'#f0dfb2','--polder':'#ecf0c2','--coast':'#7e9aa2','--terr-a':'.52','--ink':'#1a2233','--sheet':'#fbf8ee','--stamp':'#4b3f9e','--down':'#b3302a','--accent':'#6a1a2c'}};
const IDC_SHAPES={
  portrait:s=>({...s,map:[36,172,528,374],facts:{...s.facts,y:570},frule:642,key:{...s.key,y:663},foot:{...s.foot,y:712},seal:[536,690]}),
  wide:s=>({...s,map:[304,36,560,436],head:{...s.head,top:102,arms:[86,28],flag:[162,38]},rule:[36,286,214],facts:{...s.facts,y:238},frule:350,key:{...s.key,y:371},foot:{...s.foot,y:474},seal:[258,474]}),
  square:s=>({...s,map:[36,156,668,338],facts:{...s.facts,y:518},frule:590,key:{...s.key,y:611},foot:{...s.foot,y:655},seal:[672,632]})
};
pstRender=(f=>async function(look,shape,big){
  if(look!=='datapage')return f.apply(this,arguments);
  try{await Promise.race([Promise.all(['600 20px "IBM Plex Mono"','800 10px "Public Sans"'].map(z=>document.fonts.load(z))),new Promise(r=>setTimeout(r,1500))]);}catch(e){}
  /* the shape is read before the first wait inside, so it can be put back at once */
  const k=PST_SHAPES[shape]?shape:'portrait',was=PST_SHAPES[k];PST_SHAPES[k]=IDC_SHAPES[k]?IDC_SHAPES[k](was):was;let p;try{p=f.call(this,look,shape,big);}finally{PST_SHAPES[k]=was;}
  return p;
})(pstRender);
const IDC_HOLO=['#ff9ecb','#ffe08a','#9ff0c4','#8fd0ff','#c9a9ff','#ff9ecb'];
pstFrame=(f=>function(g,W,H,L){
  if(L.frame!=='datapage')return f.apply(this,arguments);
  const n=S.nation,E=9,R0=9,wide=W>H,TAU=Math.PI*2,fold=wide?295:W===600?163:147,band=H-E-46,m=IDK.mrz(n);
  const page=(x0,y0,x1,y1,cs,dx,dy)=>{const G=g.createLinearGradient(x0,y0,x0+dx,y0+dy);cs.forEach((c,i)=>G.addColorStop(i/(cs.length-1),c));g.fillStyle=G;g.fillRect(x0,y0,x1-x0,y1-y0);};
  g.fillStyle='#6a1a2c';g.fillRect(0,0,W,H);g.save();g.beginPath();g.moveTo(E+R0,E);g.arcTo(W-E,E,W-E,H-E,R0);g.arcTo(W-E,H-E,E,H-E,R0);g.arcTo(E,H-E,E,E,R0);g.arcTo(E,E,W-E,E,R0);g.closePath();g.clip();
  const A=['#f3d9d3','#f2ecd6','#cfe3dc'],B=['#d2e5e2','#f3ecd9','#f0d3cf'];
  if(wide){page(E,E,fold,H,A,fold,H*.35);page(fold,E,W,H,B,W-fold,H*.3);}else{page(E,E,W,fold,A,W,fold*.7);page(E,fold,W,H,B,W,H*.5);}
  /* the guilloché: fine waves, each row a step behind the last */
  const rows=(y0,y1,gap,a,f,ph,c)=>{g.strokeStyle=c;g.lineWidth=.55;g.globalAlpha=.6;g.beginPath();for(let y=y0,i=0;y<y1;y+=gap,i++)for(let x=0;x<=W;x+=7){const v=y+a*Math.sin(x*f+i*ph)+a*.5*Math.sin(x*f*2.3-i*ph*.7);x?g.lineTo(x,v):g.moveTo(x,v);}g.stroke();g.globalAlpha=1;};
  if(wide)rows(E-6,H,13,7,.019,.24,'#a58f98');else{rows(E-4,fold,12,6,.0185,.22,'#b98a93');rows(fold+2,H-50,13,6,.021,.26,'#7fa3a0');}
  /* the rosette and the print on the upper page */
  {const cx=wide?161:W/2,cy=wide?122:86,z=wide?.92:.86;g.save();g.translate(cx,cy);g.scale(z,z);g.strokeStyle='#7d9aa0';g.lineWidth=.5;g.globalAlpha=.6;g.beginPath();for(let k=0;k<14;k++)for(let i=0;i<=120;i++){const t=i/120*TAU,r=62+34*Math.sin(6*t+k*.175)*Math.cos(k*.11)+k;i?g.lineTo(r*Math.cos(t),r*Math.sin(t)):g.moveTo(r*Math.cos(t),r*Math.sin(t));}g.stroke();
    g.translate(-50,-61);g.globalAlpha=.16;g.strokeStyle='#8a5b66';g.lineWidth=3.6;g.lineCap='round';g.lineJoin='round';g.stroke(new Path2D(IDK.FP));g.restore();}
  /* the number, punched through the paper */
  {const p=2.25,s=IDK.serial(n).slice(0,8),w=(s.length*6.4-1.4)*p,d=new Path2D(IDK.holes(s,p));g.save();g.translate(wide?161-w/2:W-E-14-w,wide?14:15);g.lineCap='round';g.save();g.translate(.4,.6);g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke(d);g.restore();g.strokeStyle='#51606b';g.lineWidth=1.35;g.stroke(d);g.restore();}
  /* the fold and its stitches */
  {const shade=(x0,y0,x1,y1,rx,ry,rw,rh,a,b)=>{const G=g.createLinearGradient(x0,y0,x1,y1);G.addColorStop(0,`rgba(0,0,0,${a})`);G.addColorStop(1,`rgba(0,0,0,${b})`);g.fillStyle=G;g.fillRect(rx,ry,rw,rh);};
    if(wide){shade(fold-16,0,fold,0,fold-16,0,16,H,0,.2);shade(fold,0,fold+16,0,fold,0,16,H,.28,0);}else{shade(0,fold-14,0,fold,0,fold-14,W,14,0,.2);shade(0,fold,0,fold+15,0,fold,W,15,.28,0);}
    const ln=(o,c,w,ds)=>{g.strokeStyle=c;g.lineWidth=w;g.setLineDash(ds);g.beginPath();if(wide){g.moveTo(fold+o,0);g.lineTo(fold+o,H);}else{g.moveTo(0,fold+o);g.lineTo(W,fold+o);}g.stroke();g.setLineDash([]);};ln(0,'#5d2230',1.2,[]);ln(1.6,'#fff',1,[9,6]);}
  /* the foil disc, where the Chancery's look has its seal */
  {const [x,y]=IDC_SHAPES[wide?'wide':W===600?'portrait':'square'](PST_SHAPES[wide?'wide':W===600?'portrait':'square']).seal,r=23,G=g.createLinearGradient(x-r,y-r,x+r,y+r);IDC_HOLO.forEach((c,i)=>G.addColorStop(i/5,c));g.beginPath();g.arc(x,y,r,0,TAU);g.globalAlpha=.85;g.fillStyle=G;g.fill();g.globalAlpha=1;g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();g.beginPath();g.arc(x,y,r-3,0,TAU);g.strokeStyle='#6b7f93';g.lineWidth=.5;g.stroke();
    g.save();g.translate(x,y);g.scale(.31,.31);g.translate(-50,-61);g.strokeStyle='#fff';g.lineWidth=5.2;g.lineCap='round';g.lineJoin='round';g.stroke(new Path2D(IDK.FP));g.restore();}
  /* the machine's lines, a character to a place */
  g.fillStyle='#fdfbf4';g.fillRect(0,band,W,H-band);g.fillStyle='#9fb0b0';g.fillRect(0,band,W,.8);
  const x0=E+15,st=(W-2*x0)/43.6,z=Math.min(19,st*1.32);g.fillStyle=L.ink;g.textBaseline='alphabetic';g.textAlign='center';g.font=`600 ${z}px "IBM Plex Mono",monospace`;for(const [s,y] of [[m[0],band+20],[m[1],band+38.5]])[...s].forEach((c,i)=>g.fillText(c,x0+(i+.3)*st,y));
  g.restore();
})(pstFrame);
/* the poster, small, for the Shop */
function idcPosterMini(n){const m=idcArt();return m?`<svg class="ctg-pst idc-pst" viewBox="0 0 300 420" aria-hidden="true">${m.poster({nm:esc(String(n&&n.name||'Your nation').slice(0,26)),mo:esc(String(n&&n.motto||'').slice(0,44)),cap:esc(IDK.up(n&&n.capital).slice(0,16)),sn:IDK.serial(n||{}),by:esc(String(n&&n.ruler||n&&n.leader||'').slice(0,26)),t:n&&+n.founded||0,mrz:IDK.mrz(n||{}).map(s=>s.replace(/</g,'&lt;')),id:'idcp'+(++czSeq)})}</svg>`:'<svg class="ctg-pst idc-pst" viewBox="0 0 300 420" aria-hidden="true"><rect width="300" height="420" rx="7" fill="#6a1a2c"/><rect x="5" y="5" width="290" height="410" rx="7" fill="#f2ecd6"/><path d="M5,210H295" stroke="#5d2230"/></svg>';}

/* ── 1 to 4. the four nation cards. The words, the flag and the arms on them are the card's own, where they always are;
   these add the paper's own marks: .idc, behind the words, and a few pieces among them, all of it for the eye only (the
   nation page says the same things elsewhere). Nothing here is measured: the pieces are placed in CSS ── */
const IDC_PLANE='M58,20C58,24 54,26 48,26H36L20,46H12L20,26H10L4,33H0L3,20L0,7H4L10,14H20L12,-6H20L36,14H48C54,14 58,16 58,20Z';
/* the printed square and the bars of a pass: drawn from the nation's number, and they say nothing */
const idcSquare=n=>{const r=IDK.rnd(hash(IDK.serial(n)+':sq')),S0=21;let d='';for(let i=0;i<S0;i++)for(let j=0;j<S0;j++){const k=Math.max(Math.abs(i-10),Math.abs(j-10));if(k<=5?k%2===0:r()<.5)d+=`M${i} ${j}h1v1h-1z`;}return `<svg class="idc-sq" viewBox="-2 -2 25 25" shape-rendering="crispEdges" aria-hidden="true"><rect x="-2" y="-2" width="25" height="25" rx="1.2" fill="#fff"/><path d="${d}" fill="#14282a"/></svg>`;};
const idcBars=n=>{const r=IDK.rnd(hash(IDK.serial(n)+':bar'));let d='',x=0;while(x<268){const w=IDK.q(1.8+Math.floor(r()*4)*1.7);d+=`M${IDK.q(x)} 0h${w}v60h-${w}z`;x+=w+1.8+Math.floor(r()*3)*1.9;}return `<svg class="idc-bar" viewBox="0 0 274 60" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="#14282a"/></svg>`;};
const idcPrintSVG=(c,w)=>`<svg class="idc-fp" viewBox="0 0 100 122" aria-hidden="true">${IDK.print(c,w)}</svg>`;
const IDC_CARD={
  'cd-passport':n=>{
    const [a,b]=IDK.mrz(n),t=+n.founded?IDK.day(+n.founded):null,cap=IDK.up(n.capital);
    return {back:`<div class="idc-no">${IDK.punch(IDK.serial(n).slice(0,8))}</div><div class="idc-mrz"><span>${esc(a)}</span><span>${esc(b)}</span></div>`,pre:'Passport of the nation',motto:'Motto',
      row:`<p class="idc-dates" aria-hidden="true"><span><i>Founded</i>${t?`${t.d} ${t.m} ${t.y}`:'BEFORE RECORDS'}</span><span><i>Expires</i>NEVER</span></p>`,end:`<span class="idc-ph" aria-hidden="true"><i>${esc(cap||'THE NATION')}</i></span>`};
  },
  'cd-lamp':()=>({back:'<svg width="0" height="0" aria-hidden="true"><filter id="idc-uvf" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues=".08 .32 .86 .86"/><feFuncG type="table" tableValues=".04 .13 .5 1"/><feFuncB type="table" tableValues=".24 .7 .6 .5"/></feComponentTransfer></filter></svg>'}),
  'cd-boarding':n=>{
    const s=IDK.serial(n),t=IDK.day(+n.founded||0),nm=esc(IDK.up(n.name)||'THE NATION'),cap=IDK.up(n.capital)||'HOME',c3=IDK.up(n.capital).replace(/ /g,'').slice(0,3)||'HOM',gate=1+hash(s+':gate')%48;let ct='';for(let i=0;i<9;i++)ct+=`M${640+i*5},360C${760+i*9},${300-i*16} ${900+i*6},${250-i*17} 1118,${206-i*15}`;
    const f=(k,v)=>`<span><i>${k}</i>${v}</span>`,plane=`<svg class="idc-plane" viewBox="-1 -7 60 54" aria-hidden="true"><path d="${IDC_PLANE}" fill="currentColor"/></svg>`;
    return {back:`<svg class="idc-ct" viewBox="0 0 1118 360" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><path d="${ct}" fill="none" stroke="#cfe0da" stroke-width="2"/></svg><div class="idc-hd">${plane}<b>Boarding pass</b><em>${nm} STATE AIRWAYS</em></div>`,pre:'Name of nation',
      row:`<p class="idc-way" aria-hidden="true">${f('From',esc(cap))}${plane}${f('To','EVERYWHERE')}<small>NOT TRANSFERABLE. LUGGAGE: ONE FLAG.</small></p>`,
      end:`<div class="idc-mid" aria-hidden="true"><p class="idc-box">${f('Gate',gate)}${f('Seat','1A')}${f('Group','1')}</p><p class="idc-fld">${f('Flight',s.slice(0,2)+' '+s.slice(2,6))}${f('Boarding',t.h)}${f('Date',+n.founded?t.d+' '+t.m:'ALWAYS')}${f('Class','FIRST')}</p>${idcSquare(n)}</div>`,
      after:`<div class="idc-stub" aria-hidden="true"><b class="idc-sh">Pass of the nation</b><div class="idc-sf"><p>${f('Nation',nm)}</p><p>${f('From',c3)}${f('To','EVR')}</p><p>${f('Gate',gate)}${f('Seat','1A')}</p>${idcPrintSVG('#17504f',4.2)}</div>${idcBars(n)}<small>${s.slice(2,8)} ${+n.founded?t.six:'0000'}</small></div>`};
  },
  'cd-steel':n=>{
    const s=IDK.serial(n),t=+n.founded?IDK.day(+n.founded):null;
    return {back:`<svg class="idc-chip" viewBox="-6 -6 262 124" aria-hidden="true"><defs>${IDK.lg('idcg',[[0,'#f7dd92'],[.4,'#d5a73f'],[.6,'#f3d47e'],[1,'#a87722']],1,1)}</defs><rect x="-3" y="-2" width="150" height="116" rx="17" fill="#000" opacity=".25"/><rect width="144" height="110" rx="15" fill="url(#idcg)" stroke="#6b4c12" stroke-width="2"/><path d="M0,37H48M0,73H48M144,37H96M144,73H96M48,0V30Q48,37 55,37H89Q96,37 96,30V0M48,110V80Q48,73 55,73H89Q96,73 96,80V110M48,37V73M96,37V73" fill="none" stroke="#6b4c12" stroke-width="2.4" stroke-linejoin="round"/><path d="M8,10Q30,4 60,5" fill="none" stroke="#fff6cf" stroke-width="3" stroke-linecap="round" opacity=".8"/>${[['#fff',1.8,.7],['#39424d',0,1]].map(([c,y,o])=>`<path transform="translate(${y?181:180} ${55+y})" d="${[0,1,2,3].map(i=>`M${i*13},${-12-i*8}Q${i*13+12+i*3},0 ${i*13},${12+i*8}`).join('')}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/>`).join('')}</svg><p class="idc-thru">VALID THRU <b>∞</b></p>`,
      row:`<p class="idc-num" aria-hidden="true">${s.slice(0,2)} ${s.slice(2,6)} ${s.slice(6)} ${t?t.six.slice(0,4)+' '+t.six.slice(4)+String(IDK.chk(s)%100).padStart(2,'0'):'0000 0001'}</p>`};
  }
};
/* the lamp's light: a second copy of the card's words, flag and arms in the colours they have under it, seen through a
   window that travels across the card with the lamp. The window and what is in it move against each other, so the copy
   stays where the words are; both moves are done by the browser's compositor, and nothing is drawn again */
function idcGlow(n,h){
  const a=Math.max(0,h.indexOf('<div class="hero-potentia">')),i=a||h.indexOf('<div class="hero-in">'),j=h.lastIndexOf('</section>');if(i<0||j<i)return '';
  const copy=h.slice(i,j).replace(/ (?:id|data-[\w-]+|name|for|aria-label|aria-labelledby|aria-describedby|title)="[^"]*"/g,''),nm=esc(IDK.up(n.name).slice(0,24)||'THE NATION'),id='idcr'+(++czSeq);
  const ring=(nm+' ✦ GENUINE ✦ ').repeat(nm.length>14?2:nm.length>7?3:4);
  return `<div class="idc-uv" aria-hidden="true" inert><div class="idc-beam"><i class="idc-cone"></i></div><div class="idc-win"><div class="idc-cnt"><div class="idc-ros"><svg viewBox="0 0 600 600">${IDK.ringT(id,146,300,300,ring,16.5,IDK.PS,'#ffe45e','font-weight="800"')}</svg></div>${copy}</div></div><div class="idc-beam"><i class="idc-tube"></i></div></div>`;
}
hero=(f=>function(n){
  let h=f.apply(this,arguments),cd='';try{cd=cz(n).cd;}catch(e){}if(!IDC_CARD[cd]||typeof h!=='string')return h;
  try{
    idcCss(cd);const p=IDC_CARD[cd](n),lab=t=>`<p class="idc-lab" aria-hidden="true">${t}</p>`,glow=cd==='cd-lamp'?idcGlow(n,h):'';
    h=h.replace(/^(\s*<section class="hero[^>]*>)/,m=>m+`<div class="idc" aria-hidden="true">${p.back}</div>`);
    if(p.pre)h=h.replace('<p class="hero-pre">',m=>lab(p.pre)+m);
    if(p.motto)h=h.replace(/<p class="hero-motto">/,m=>lab(p.motto)+m);
    if(p.row)h=h.replace('<div class="hero-cat">',m=>p.row+m);
    if(p.end)h=h.replace(/<\/div>(\s*<\/section>\s*)$/,(m,z)=>p.end+'</div>'+z);
    if(p.after||glow)h=h.replace(/<\/section>\s*$/,m=>(p.after||glow)+m);
  }catch(e){}
  return h;
})(hero);
shopCardMini=(f=>function(n,cd){
  const h=f.apply(this,arguments);if(!IDC_CARD[cd])return h;idcCss(cd);
  const x=cd==='cd-passport'?`<span class="idc-mm">${IDK.mrz(n).slice(0,2).map(s=>`<span>${esc(s.slice(0,30))}</span>`).join('')}</span>`:cd==='cd-boarding'?'<span class="idc-mb"></span>':cd==='cd-steel'?'<span class="idc-mc"></span>':'<span class="idc-ml"></span>';
  return h.replace(/<\/span>$/,()=>x+'</span>');
})(shopCardMini);

/* ── 14. Certified True Copy, the stamp on every decree, in carbon violet: the words TRUE COPY are cut out of its band ── */
czStampArt=(f=>function(s,n){
  if(s!=='s-certified')return f.apply(this,arguments);
  const {P,R,L,S,G,T,PS,MO,up}=IDK,k='#6353cc',id='idct'+(++czSeq),nm=up(n&&n.name).slice(0,26)||'THE NATION',nib='M8,14H20L24,10H152L156,14H168V26L172,30V82L168,86V98H156L152,102H24L20,98H8V86L4,82V30L8,26Z';
  const no=String(hash(String((n&&n.seed)||'')+nm+':copy')%1e4).padStart(4,'0'),top=nm+' · OFFICE OF RECORDS',w=Math.min(146,top.length*5.05);
  return `<svg viewBox="-6 -4 190 124" aria-hidden="true"><defs><filter id="${id}" x="-4%" y="-4%" width="108%" height="108%"><feGaussianBlur in="SourceGraphic" stdDeviation=".16" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 2.55" result="m"/><feComposite in="b" in2="m" operator="in"/></filter><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="50" width="176" height="34"><rect x="0" y="50" width="176" height="34" fill="#fff"/>${T(88,71.5,'TRUE COPY',14.5,PS,'#000','text-anchor="middle" font-weight="800" letter-spacing="4.5"')}</mask></defs>`
    +`<g filter="url(#${id})"><g transform="rotate(-6 88 56)">${P(nib,'none',`stroke="${k}" stroke-width="2.6" stroke-linejoin="round"`)+G('translate(88 56) scale(.945 .915) translate(-88 -56)',P(nib,'none',`stroke="${k}" stroke-width="1" stroke-linejoin="round"`))}`
    +T(88,27,top,Math.min(6.5,6.5*146/(top.length*5.05)).toFixed(2),PS,k,`text-anchor="middle" font-weight="700" textLength="${IDK.q(w)}"`)+T(88,51,'CERTIFIED',24.5,PS,k,'text-anchor="middle" font-weight="800" textLength="146"')+R(14,57,148,19.5,k,`rx="1.5" mask="url(#${id}m)"`)
    +T(18,91,'No '+no,8.2,MO,k,'font-weight="700"')+L('M66,92H158',k,.8,'stroke-dasharray="1.5 1.5"')+S('M70,89C74,80 78,82 75,89S84,83 86,86S88,91 94,86S100,80 101,87S110,84 114,86S122,90 126,85S134,83 142,88',k,1.3)+'</g></g></svg>';
})(czStampArt);

/* ── 15. Visa Sticker, a stamp in the passports of the nation's visitors: a vignette, not an ink stamp, so it has its own
   colours; the ink the nation chose is the word VISA's and the round stamp's over its corner ── */
ppStampBody=(f=>function(s,t,id){
  if(!s||s.sh!=='ps-visa')return f.apply(this,arguments);
  const {q,P,L,C,R,G,S,T,ringT,lg,keep,up,N,MO,BD,PS,GV,SH,SHI}=IDK,ink=s.ink==='pi-black'?'#2a2a2e':PP_INK[s.ink]||N.wine,nm=up(s.t1||s.nm).slice(0,24)||'NATION',nice=String(s.nm||s.t1||'').slice(0,24),two=up(s.t2||'ADMITTED').slice(0,14)||'ADMITTED',D=IDK.day(+t||0),co=(nm.replace(/[^A-Z]/g,'')+'XXX').slice(0,3),no=String(hash(nm+':visa')%1e6).padStart(6,'0');
  const gu=keep('idcvisa',()=>{let d='';for(let k=0;k<16;k++)for(let x=24;x<=150;x+=3)d+=(x>24?'L':'M')+x+','+q(38+30*Math.sin(x*.052+k*.16)*Math.cos(k*.15)+k*.6);return d;}),fp=(c,w)=>`<use href="#${id}p" stroke="${c}" stroke-width="${w}"/>`,fit=(v,z,w,k)=>q(Math.min(z,w/(v.length*k)));
  const lab=(x,y,v)=>T(x,y,v,3.6,PS,'#4f6673','font-weight="700" letter-spacing=".2"'),val=(x,y,v,z,w)=>T(x,y,v,fit(v,z,w,.61),MO,N.ink,'font-weight="700"'),raw=(v,k)=>(v.replace(/ /g,'<')+'<'.repeat(k)).slice(0,k),l1=raw('VC'+co+nm+'<<BEARER',36),l2=raw(co.slice(0,2)+no+co+D.six+IDK.chk(D.six)%10,33)+String(IDK.chk(nm)%100).padStart(2,'0')+'8',mr=v=>v.replace(/</g,'&lt;'),arc=nm+' ✦ BORDER OFFICE ✦ ';
  return `<g transform="translate(13.4 2.1) scale(.632) rotate(-2 75 49)"><defs>${lg(id+'a',[[0,'#cfe6df'],[.5,'#f3ecd3'],[1,'#f0cfcb']],1,.2)+lg(id+'h',[['#ff8ac0',0],['#ffd97a',.18],['#a2f0b8',.36],['#7fd2ff',.54],['#b9a3ff',.72],['#ff8ac0',.88],['#ffd97a',1]].map(([c,o])=>[o,c]),.35,1)}<path id="${id}p" d="${IDK.FP}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><clipPath id="${id}c"><rect width="150" height="98" rx="4"/></clipPath></defs>`
    +R(1.5,2.8,150,98,'#000','rx="4" opacity=".28"')+`<g clip-path="url(#${id}c)">`+R(0,0,150,98,`url(#${id}a)`)+L(gu,'#6f98a0',.45,'opacity=".75"')+R(0,0,24,77,`url(#${id}h)`)+L(Array.from({length:11},(_,i)=>`M0,${i*9-6}L24,${i*9+6}`).join(''),'#fff',.9,'opacity=".55"')+[13,38.5,64].map(y=>G(`translate(12 ${y}) scale(.165) translate(-50 -61)`,fp('#fff',7),'opacity=".95"')).join('')+L('M24,0V77','#fff',.8)
    +T(31,17,'VISA',16,PS,ink,'font-weight="800" letter-spacing="2.4"')+T(144,10.5,esc(nm),fit(nm,6.4,58,.82),BD,N.wine,'text-anchor="end" font-weight="700"')+T(144,17.5,co.slice(0,2)+' '+no,5.2,MO,N.red,'text-anchor="end" font-weight="700"')
    +lab(31,26,'VALID FOR')+val(31,33.5,nm,7,68)+lab(31,41.5,'FROM')+val(31,49,`${D.d}.${D.mm}.${D.six.slice(0,2)}`,6.4,33)+lab(67,41.5,'UNTIL')+val(67,49,'FURTHER',6.4,33)+lab(31,57,'ENTRIES')+val(31,64.5,'MULT',6.4,33)+lab(67,57,'STATUS')+val(67,64.5,two,6.4,34)+T(31,73.5,esc(nice),fit(nice,8,66,.42),GV,'#23346b')
    +G('translate(101 19) scale(.445)',P(SH,N.gold,'stroke="#1c0a10" stroke-width="2.6" stroke-linejoin="round"')+P(SHI,N.wine,'stroke="#1c0a10" stroke-width="1.5" stroke-linejoin="round"')+(/^(c|pk)-/.test(s.ic||'')?G('translate(19 24) scale(.62)',ppDevice(s.ic,N.cream)):G('translate(50 55.5) scale(.56) translate(-50 -61)',fp(N.cream,4.7))))
    +R(0,77,150,21,'#fdfbf4')+[[l1,85.5],[l2,94]].map(([v,y])=>T(5,y,mr(v),6.6,MO,N.ink,'font-weight="700" textLength="140"')).join('')+'</g>'+R(0,0,150,98,'none','rx="4" stroke="#8a9ba0" stroke-width=".7"')
    +`<g opacity=".7" style="mix-blend-mode:multiply" transform="rotate(16 133 82)">`+[[17,1.2],[15.3,.45],[10.2,.6]].map(([r,w])=>C(133,82,r,'none',`stroke="${ink}" stroke-width="${w}"`)).join('')+ringT(id+'r',11.6,133,82,esc(arc),3.4,PS,ink,'font-weight="800"')+T(133,83.6,`${D.d} ${D.m}`,4.4,MO,ink,'font-weight="700" text-anchor="middle"')+'</g></g>';
})(ppStampBody);

/* ── 16. the Dry Seal: a notary's wafer of paper, pressed without ink, only light and shadow. The nation's name runs round
   it ── */
function idcDry(n){
  const {q,P,L,C,S,G,T,ringT,rg,lg,PS,SH,print,keep,up}=IDK,id='idcd'+(++czSeq),nm=up(n&&n.name).slice(0,26)||'THE NATION',paper='#f1ead9';
  const [ed,ray]=keep('idcdry',()=>{const K=40,p=(r,a)=>q(60+r*Math.cos(a))+','+q(60+r*Math.sin(a));let e='M'+p(54,0),r='';for(let i=0;i<K;i++)e+='L'+p(57.5,(i+.5)/K*6.2832)+'L'+p(54,(i+1)/K*6.2832);for(let i=0;i<72;i++)r+='M'+p(48.5,i/72*6.2832)+'L'+p(53,i/72*6.2832);return [e+'Z',r];});
  /* the relief once, and three times over: its shadow below, its light above, and the paper itself between them */
  const art=G('',L(ed,'currentColor',1.6,'stroke-linejoin="round"')+S(ray,'currentColor',1.1)+C(60,60,47,'none','stroke="currentColor" stroke-width="1.5"')+C(60,60,33.5,'none','stroke="currentColor" stroke-width="1.3"')+ringT(id+'r',37,60,60,nm+' ✦ UNDER SEAL ✦ ',Math.min(8.6,8.6*30/(nm.length+15)).toFixed(2),PS,'currentColor','font-weight="800"')+G('translate(60 61) scale(.46) translate(-50 -61)',L(SH,'currentColor',3.4,'stroke-linejoin="round"')+G('translate(50 55.5) scale(.64) translate(-50 -61)',print('currentColor',5))),`id="${id}a"`);
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>${rg(id+'g',[[0,'#fff',.7],[.75,'#fff',.15],[1,'#6d5f45',.2]],.36,.32,.72)}${art}</defs>${P(ed,'#5d5038','transform="translate(1.2 1.8)" opacity=".34"')+P(ed,paper)+P(ed,`url(#${id}g)`)}<use href="#${id}a" color="#5d5038" transform="translate(.8 .95)" opacity=".7"/><use href="#${id}a" color="#fff" transform="translate(-.75 -.8)"/><use href="#${id}a" color="${paper}"/></svg>`;
}
dmWaxN=(f=>function(n,ls){return ls==='ls-id-dry'&&n?`<span class="dm-wax ls-id-dry" aria-hidden="true">${idcDry(n)}</span>`:f.apply(this,arguments);})(dmWaxN);
if(typeof LS_HEX==='object'&&LS_HEX)LS_HEX['ls-id-dry']='#E4DAC2';

/* ── 17. In Triplicate: the leader's own signature, and the two copies the carbon paper made of it ── */
dmSignN=(f=>function(n,lg){
  if(!n||lg!=='lg-id-triplicate')return f.apply(this,arguments);
  const {T,GV,MO,q}=IDK,ld=String(n.leader||''),ru=String(n.ruler||'').trim(),who=esc(ru?`${ru}, ${ld} of ${n.name}`:`The ${ld} of ${n.name}`),sg=(ru||'The '+ld).slice(0,30),z=q(Math.min(45,286/(Math.max(4,sg.length)*.41))),t=(x,y,k)=>`<text class="idc-t${k}" x="${x}" y="${y}" font-family="${GV}" font-size="${z}">${esc(sg)}</text>`;
  return `<span class="dm-sig hc idc-tri"><svg viewBox="0 0 330 126" width="176" height="67" aria-hidden="true">${t(32,88,3)+t(21,72,2)+t(10,56,1)}<path class="idc-tl" d="M12,102H318"/><g class="idc-tc">${T(12,118,'IN TRIPLICATE',11.5,MO,'currentColor','font-weight="700" letter-spacing="1.3"')+T(318,118,'COPY 1 OF 3',11.5,MO,'currentColor','text-anchor="end" font-weight="600" letter-spacing=".5"')}</g></svg>${who}</span>`;
})(dmSignN);

/* ── 18. Lanyard and Pass (detail 33): a woven cord round the neck and the pass on its clip, with the print in it ── */
const IDC_X=33;
if(PT_ROW_BY.x&&Array.isArray(PT_ROW_BY.x[2])&&PT_ROW_BY.x[2].length===IDC_X)PT_ROW_BY.x[2].push('Lanyard and pass');
PT_SHOP['x'+IDC_X]='rp-lanyard';PT_SHOP_BY['rp-lanyard']='x'+IDC_X;
const idcPass=()=>IDK.keep('lanyard',()=>{
  const cx=49.6,cy=69,ink=(d,w,x)=>`<path class="n" d="${d}" fill="none" stroke-width="${w}"${x||''}/>`,pap=(d,w,x)=>`<path class="l" d="${d}" stroke-width="${w}"${x||''}/>`,box=(x,y,w,h,r)=>`M${IDK.q(x+r)},${IDK.q(y)}h${IDK.q(w-2*r)}a${r},${r} 0 0 1 ${r},${r}v${IDK.q(h-2*r)}a${r},${r} 0 0 1 ${-r},${r}h${IDK.q(2*r-w)}a${r},${r} 0 0 1 ${-r},${-r}v${IDK.q(2*r-h)}a${r},${r} 0 0 1 ${r},${-r}Z`;
  const cord=d=>pap(d,4.4)+ink(d,3)+pap(d,.9,' stroke-dasharray="1.2 1.4" style="stroke-linecap:butt"');
  return cord(`M36.5,63C37.5,66 43,68.5 ${cx-.5},${cy-.8}`)+cord(`M59,65.5C57.5,67 54,68.2 ${cx+.5},${cy-.8}`)+pap(box(cx-2.2,cy-2.6,4.4,4.6,1),1.8)+ptK(box(cx-2.2,cy-2.6,4.4,4.6,1))
    +`<g transform="translate(${cx} ${cy}) rotate(-4) scale(.8) translate(${-cx} ${-cy})"><path class="F" d="${box(cx-8.7,cy+1.7,17.4,21.5,1.7)}"/><path class="F" d="${box(cx-7.8,cy+2.6,15.6,19.7,1.2)}"/>${ink(box(cx-7.8,cy+2.6,15.6,19.7,1.2),.9)+ptK(box(cx-7.8,cy+2.6,15.6,4.6,1))}<path class="F" d="${box(cx-2,cy+3.9,4,1.1,.5)}"/><g transform="translate(${IDK.q(cx-3)} ${cy+13}) scale(.066) translate(-50 -61)">${ink(IDK.FP,8)}</g>${ink(`M${cx+1.8},${cy+10}H${cx+6}M${cx+1.8},${cy+12.4}H${cx+6}M${cx+1.8},${cy+14.8}H${cx+4.6}`,1)+ink(`M${cx-6},${cy+19.2}H${cx+6}`,1.5,' stroke-dasharray=".7 .5" style="stroke-linecap:butt"')}</g>`;
});
ptBust=(f=>function(seed,look,old){
  const L=look||{};if(L.x!==IDC_X)return f.apply(this,arguments);
  const o=f.call(this,seed,{...L,x:0},old),add=idcPass();return {...o,lay:o.lay+add,list:[...o.list,add]};
})(ptBust);

/* ── 19. Hologram Thread, a banknote's strip (0410, strip 5): a foil thread that dives in and out of the paper, the
   nation's own charge in every window of it. x, w and h are where the strip stands; a note standing up has it lying down,
   its charges upright (turn) ── */
function idcThread(n,id,x,w,h,mini,turn){
  const {q,R,L,G,lg}=IDK,K=7,win=h/K,HC=['#e65aa8','#f0b13c','#3fc78c','#3b9fe8','#8a63e6'];let c='';try{c=String((cuArmsOf(n)||{}).c||'');}catch(e){}
  const mark=/^c-/.test(c)&&c!=='c-none'&&c!=='c-finger'?G('scale(.92) translate(-50 -50)',czCharge(c.slice(2),'#fff','none',true)):G('scale(.88) translate(-50 -61)',IDK.print('#fff',7.5));let o='';
  for(let i=0;i<K;i++){const y=i*win;o+=R(x,y,w,win+.05,'#1f2b33','opacity=".16"');if(i%2)continue;const a=y+win*.06,b=win*.88;let s='';for(let k=0;k<9;k++)s+=`M${x},${q(a+k*b/8)}L${x+w},${q(a+k*b/8-4)}`;
    o+=(mini?'':R(x-1.2,a-.7,w+2.4,b+1.6,'#000','rx="1.2" opacity=".24"'))+R(x,a,w,b,`url(#${id}t${i})`,'rx=".6"')+(mini?'':`<svg x="${x}" y="${q(a)}" width="${w}" height="${q(b)}" viewBox="${x} ${q(a)} ${w} ${q(b)}">${L(s,'#fff',.35,'opacity=".5"')}</svg>`)+G(`translate(${q(x+w/2)} ${q(a+b/2)}) scale(${q(w*.86)/100})${turn?' rotate(90)':''}`,mark,'opacity=".96"')+L(`M${q(x+.5)},${q(a)}v${q(b)}`,'#fff',.7,'opacity=".8"')+L(`M${q(x+w-.4)},${q(a)}v${q(b)}`,'#234',.5,'opacity=".45"');}
  return `<g><defs>${[0,2,4,6].map(i=>lg(id+'t'+i,[0,1,2,3,4].map(k=>[k/4,HC[(k+i)%5]]),1,1)).join('')}</defs>${o}</g>`;
}

/* the poster's look and shape were read before this look was known: the device's choice, again */
try{const m=/^datapage\/([a-z]+)(?:\/([a-z]+))?$/.exec(localStorage.getItem('statehood.poster')||'');if(m&&PST_SHAPES[m[1]]){PST.look='datapage';PST.shape=m[1];if(m[2]&&PST_SIZES[m[2]])PST.size=m[2];}}catch(e){}
/* what of the pack the nation wears */
function shopIdWorn(n,c){let k={};try{k=cuOf(n);}catch(e){}const N=k.note||{},f=n.flag||{},a=c.a||{},d=n.ofc&&n.ofc.d||{},mine=v=>typeof v==='string'&&/^(._)?visa/.test(v);
  return [...new Set([a.c==='c-finger'||a.c2==='c-finger'?'c-finger':'',f.e==='e-finger'?'e-finger':'',N.strip===5?'cx-thread':'',[d.f,d.wp,d.wc,...(Array.isArray(d.p)?d.p.map(q=>q&&q[0]):[])].some(mine)?'of-visahall':'',...Object.values(c),...shopPtWorn(n)].filter(id=>SHOP_IDS.idpack.includes(id)))];}
/* the browser check's window into the pack (test/idcard-pack.mjs sets EDICTUM_PROBE before the page loads) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.idc={kit:IDK,arms:a=>czArmsSVG(a),flag:f=>flagSVG(f,''),framed:(fr,h,n)=>n?idcFor(n,()=>czFramed(fr,h)):czFramed(fr,h),pat:(p,s,n)=>idcFor(n||null,()=>czPatSVG(p,s)),pin:(id,n)=>pnSVG(id,n),stamp:(id,n)=>czStampArt(id,n),
  land:(n,o)=>ctgLandSVG(n,o),card:(n,cd)=>shopCardMini(n,cd),hero:(n,o)=>hero(shopPv(n,o)),wax:(n,ls)=>dmWaxN(n,ls),sign:(n,lg)=>dmSignN(n,lg),poster:n=>idcPosterMini(n),render:(sh,big)=>pstRender('datapage',sh,!!big),
  pass:(s,t)=>ppStampBody(s,t,'idcpv'+(++czSeq),false),note:(n,x,o)=>cuNoteSVG(n,shopCbCur(n,{strip:5,...x},{}),{cls:'idc-note-n',label:'Hologram Thread',...o}),back:(n,x)=>cuNoteBackSVG(n,shopCbCur(n,{strip:5,...x},{}),{label:'The back'}),
  med:(n,look)=>cvMed({seed:ptLeadSeed(n),look,cls:'cv-med-l'}),letter:(n,x,lp)=>shopEmbLetter(n,lp==null?'lp-i-embassy':lp,'ls-id-dry','lg-id-triplicate','',x),piece:(id,n,big)=>shpPiece(id,n,'idpack',big),drawer:(n,t)=>shpPackView('idpack',n,t),worn:n=>shopIdWorn(n,cz(n)),shop:()=>SHOP,
  enumShop:()=>{shopEnum();czVer++;},ids:()=>SHOP_IDS.idpack.slice(),art:idcArt,css:()=>[...IDC.css],url:pkUrl,perf:idcPerf,mrz:n=>IDK.mrz(n),
  names:()=>({pat:UNLOCKS['p-codelines']&&UNLOCKS['p-codelines'].n,emb:EMBLEMS['e-finger'],strip:CU_STRIPS[5],x33:PT_ROW_BY.x[2][33],look:PST_LOOKS.datapage&&PST_LOOKS.datapage.n})};}catch(e){}
