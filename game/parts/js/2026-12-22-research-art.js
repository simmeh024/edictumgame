/* ───────── pictures of the technologies (22 December 2026, the owner's pictures) ─────────
   A card of the research tree carries a drawing of its technology behind its words, which stand on the drawing's empty
   left (css/2026-12-22-research-art.css). Each is drawn twice, for the dark theme and the light, and served from src/rsart as
   /rsart/<technology's id>-dark.webp and -light.webp (640 px WebP at quality 60). RS_ART lists the technologies that have
   one; a card without one stays as it was. test/research-art.test.mjs holds the list to src/rsart and to the tree.
   As with the buildings' pictures (bldArt), the browser fetches one only as its card nears the screen, and only the
   shown theme's (the other is display:none); none with Save-Data on, and the styles hide them at high contrast. */
const RS_ART=new Set((
  't-additive-manufacturing t-advanced-manufacturing t-advanced-materials t-anti-counterfeiting '+
  't-artificial-intelligence t-assembly-lines t-banking t-bills-of-exchange t-canal-building t-central-banking '+
  't-cold-chain t-commercial-infrastructure t-commercial-law t-consular-service t-containerisation '+
  't-correspondent-banking t-credit-instruments t-customs-administration t-customs-unions t-data-centres '+
  't-demand-forecasting t-digital-economy t-domestic-commerce t-domestic-markets t-e-procurement t-econometrics '+
  't-economic-modelling t-electronic-payments t-financial-engineering t-forex-markets t-fraud-detection '+
  't-freight-forwarding t-global-logistics t-global-supply-chains t-industrial-automation t-industrial-chemistry '+
  't-industrial-engineering t-industrial-robotics t-input-output t-insurance-markets t-interchangeable-parts '+
  't-international-banking t-international-commerce t-joint-stock-companies t-lean-production '+
  't-logistics-optimisation t-machine-learning t-machine-tools t-market-economics t-market-regulation '+
  't-market-surveying t-mass-production t-merchant-guilds t-merchant-marine t-merchant-registration '+
  't-national-accounts t-numerical-control t-online-marketplaces t-overseas-trade t-port-authorities '+
  't-postal-service t-precision-engineering t-process-control t-quality-management t-rail-freight '+
  't-securities-exchange t-sovereign-bonds t-standard-weights t-steam-power t-strategic-stockpiles '+
  't-stress-testing t-supplier-diversification t-supply-chain-tracking t-trade-cartography t-trade-finance'
).split(' ').filter(Boolean));
/* the picture's markup, put last inside the card (which then takes the class has-rsart), or '' */
function rsArt(id){
  if(!RS_ART.has(id)||bldArtOff())return '';
  const img=t=>`<img class="rsa-${t[0]}" src="/rsart/${id}-${t}.webp" alt="" loading="lazy" decoding="async">`;
  return `<span class="rs-art" aria-hidden="true">${img('dark')}${img('light')}</span>`;
}
