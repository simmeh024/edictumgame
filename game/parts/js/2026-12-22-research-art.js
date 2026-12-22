/* ───────── pictures of the technologies (22 December 2026, the owner's pictures) ─────────
   A card of the research tree carries a drawing of its technology behind its words, which stand on the drawing's empty
   left (css/2026-12-22-research-art.css). Each is drawn twice, for the dark theme and the light, and served from src/rsart as
   /rsart/<technology's id>-dark.webp and -light.webp (640 px WebP at quality 60). RS_ART lists the technologies that have
   one; a card without one stays as it was. test/research-art.test.mjs holds the list to src/rsart and to the tree.
   As with the buildings' pictures (bldArt), the browser fetches one only as its card nears the screen, and only the
   shown theme's (the other is display:none); none with Save-Data on, and the styles hide them at high contrast. */
const RS_ART=new Set((
  'g-agricultural-science g-bridges-viaducts g-building-regulations g-civil-infrastructure g-clean-water-wells '+
  'g-crop-rotation g-fertilisers g-food-inspection g-irrigation-works g-land-drainage g-literacy-campaigns '+
  'g-midwifery g-paved-roads g-pharmacy-licensing g-primary-schools g-public-education g-public-health '+
  'g-public-libraries g-public-parks g-quarantine-stations g-sanitation g-selective-breeding g-sewer-networks '+
  'g-street-lighting g-teacher-training g-urban-planning g-vaccination g-waste-collection g-water-treatment '+
  'g-zoning-codes t-additive-manufacturing t-advanced-manufacturing t-advanced-materials t-aerospace-industry '+
  't-anti-counterfeiting t-artificial-intelligence t-assembly-lines t-banking t-bills-of-exchange '+
  't-business-continuity t-canal-building t-central-banking t-clearing-house t-cold-chain t-commercial-attaches '+
  't-commercial-infrastructure t-commercial-law t-commercial-renaissance t-consular-service t-containerisation '+
  't-correspondent-banking t-counter-cyclical-policy t-credit-instruments t-critical-minerals '+
  't-customs-administration t-customs-unions t-data-centres t-demand-forecasting t-deposit-insurance '+
  't-development-bank t-digital-economy t-domestic-commerce t-domestic-markets t-domestic-supply-base '+
  't-e-procurement t-econometrics t-economic-diplomacy t-economic-modelling t-economic-resilience '+
  't-economic-sovereignty t-electronic-payments t-energy-self-sufficiency t-export-credit '+
  't-export-diversification t-financial-centre-accord t-financial-engineering t-financial-leadership '+
  't-financial-stability t-fiscal-rules t-forex-markets t-fraud-detection t-free-trade-agreements '+
  't-freight-forwarding t-global-logistics t-global-supply-chains t-golden-economy t-golden-ledger '+
  't-industrial-automation t-industrial-chemistry t-industrial-engineering t-industrial-independence '+
  't-industrial-reserve t-industrial-robotics t-inflation-targeting t-infrastructure-finance t-input-output '+
  't-insurance-markets t-interchangeable-parts t-international-banking t-international-commerce '+
  't-international-investment t-investment-treaties t-joint-stock-companies t-lean-production '+
  't-lender-last-resort t-logistics-optimisation t-machine-learning t-machine-tool-sovereignty t-machine-tools '+
  't-macroprudential t-market-economics t-market-regulation t-market-surveying t-mass-production '+
  't-merchant-guilds t-merchant-marine t-merchant-registration t-monetary-independence t-national-accounts '+
  't-numerical-control t-online-marketplaces t-overseas-trade t-payment-networks t-perpetual-endowment '+
  't-port-authorities t-postal-service t-precision-engineering t-process-control t-public-debt-mastery '+
  't-quality-management t-rail-freight t-reserve-currency t-securities-exchange t-semiconductors '+
  't-shared-prosperity t-shipbuilding t-sovereign-bonds t-sovereign-wealth-fund t-standard-weights '+
  't-standards-leadership t-steam-power t-strategic-industries t-strategic-stockpiles t-strategic-trade-policy '+
  't-stress-testing t-supplier-diversification t-supply-chain-tracking t-trade-cartography t-trade-finance '+
  't-trade-missions'
).split(' ').filter(Boolean));
/* the picture's markup, put last inside the card (which then takes the class has-rsart), or '' */
function rsArt(id){
  if(!RS_ART.has(id)||bldArtOff())return '';
  const img=t=>`<img class="rsa-${t[0]}" src="/rsart/${id}-${t}.webp" alt="" loading="lazy" decoding="async">`;
  return `<span class="rs-art" aria-hidden="true">${img('dark')}${img('light')}</span>`;
}
