/* ───────── pictures of the technologies (22 December 2026, the owner's pictures) ─────────
   A card of the research tree carries a drawing of its technology on its right, fading out towards the words
   (css/2026-12-22-research-art.css). Each is drawn twice, for the dark theme and the light, and served from src/rsart as
   /rsart/<technology's id>-dark.webp and -light.webp (480 px WebP at quality 60). RS_ART lists the technologies that have
   one; a card without one stays as it was. test/research-art.test.mjs holds the list to src/rsart and to the tree.
   As with the buildings' pictures (bldArt), the browser fetches one only as its card nears the screen, and only the
   shown theme's (the other is display:none); none with Save-Data on, and the styles hide them at high contrast. */
const RS_ART=new Set((
  ''
).split(' ').filter(Boolean));
/* the picture's markup, put last inside the card (which then takes the class has-rsart), or '' */
function rsArt(id){
  if(!RS_ART.has(id)||bldArtOff())return '';
  const img=t=>`<img class="rsa-${t[0]}" src="/rsart/${id}-${t}.webp" alt="" loading="lazy" decoding="async">`;
  return `<span class="rs-art" aria-hidden="true">${img('dark')}${img('light')}</span>`;
}
