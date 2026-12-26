/* ───────── pictures of the technologies (22 December 2026, the owner's pictures) ─────────
   A card of the research tree carries a drawing of its technology behind its words, which stand on the drawing's empty
   left (css/2026-12-22-research-art.css). Each is drawn twice, for the dark theme and the light, and served from src/rsart as
   /rsart/<technology's id>-dark.webp and -light.webp (640 px WebP at quality 60). RS_ART lists the technologies that have
   one; a card without one stays as it was. test/research-art.test.mjs holds the list to src/rsart and to the tree.
   As with the buildings' pictures (bldArt), the browser fetches one only as its card nears the screen, and only the
   shown theme's (the other is display:none); none with Save-Data on, and the styles hide them at high contrast. */
const RS_ART=new Set((
  'c-academies-of-art c-artist-residencies c-arts-in-every-school c-athletes-village c-athletics-meetings '+
  'c-carnival-floats c-cheap-editions c-childrens-programmes c-cinema c-classical-music '+
  'c-climate-controlled-cases c-concert-tours c-conservation-science c-creative-nation c-cultural-exchange '+
  'c-curators-training c-darkrooms c-decorative-crafts c-design-councils c-digital-culture '+
  'c-digitised-collections c-drama-festivals c-endangered-languages c-evening-openings c-festivals-and-parades '+
  'c-film-cameras c-fine-arts c-fireworks-displays c-folk-songs c-football-leagues c-forgotten-recipes '+
  'c-glazed-pottery c-global-audience c-golden-age-of-arts c-grand-hotels c-grand-opera c-grand-pavilions '+
  'c-heritage-listings c-heritage-railways c-historic-districts c-host-city-bids c-illuminated-letters '+
  'c-institutes-abroad c-international-events c-international-festivals c-lending-shelves c-life-drawing '+
  'c-living-traditions c-marching-bands c-masks-and-costumes c-master-apprentices c-modern-tourism '+
  'c-monumental-architecture c-mosaics c-movable-type c-museums-free-to-all c-music-charts c-musical-notation '+
  'c-national-masterpiece c-national-museums c-newsreels c-oil-painting c-online-exhibitions c-open-studios '+
  'c-oral-archives c-orchestras c-organised-sport c-outside-broadcasts c-paper-restoration c-patron-state '+
  'c-photography c-photojournalism c-picture-palaces c-pigment-analysis c-popular-music c-portrait-studios '+
  'c-postcards c-printing c-proportion-and-order c-public-fountains c-public-statues c-puppet-shows '+
  'c-radio-and-television c-radio-drama c-recognisable-style c-record-shops c-recording-studios '+
  'c-restoration-trades c-rule-books c-seasonal-feasts c-sister-cities c-song-everyone-knows c-sound-stages '+
  'c-sports-grounds c-stage c-stage-machinery c-stone-cleaning c-storytelling c-streaming-services '+
  'c-street-theatre c-subtitles c-touring-companies c-tourist-offices c-town-bands c-traditional-games '+
  'c-translation-prizes c-travel-guides c-travelling-exhibitions c-travelling-players c-triumphal-arches '+
  'c-video-games c-village-dances c-volunteer-stewards c-weaving-patterns c-wood-carving c-woodcuts '+
  'c-world-heritage c-world-premieres c-writers-grants c-x-ray-examination g-advanced-astronomy '+
  'g-advanced-education g-advanced-infrastructure g-advanced-medicine g-advanced-public-services '+
  'g-age-of-learning g-agricultural-science g-anaesthesia g-antibiotics g-audit-office g-bioprocessing '+
  'g-biotechnology g-blood-banks g-bridges-viaducts g-building-regulations g-child-benefits g-circular-economy '+
  'g-civic-education g-civic-harmony g-civic-trust g-civil-infrastructure g-civil-service-reform g-clean-air '+
  'g-clean-water-wells g-crop-genetics g-crop-rotation g-cultural-endowment g-digital-public-services '+
  'g-district-heating g-early-childhood g-emergency-medical g-environmental-restoration g-fertilisers '+
  'g-flood-defences g-food-inspection g-food-reserves g-garden-cities g-generational-prosperity '+
  'g-genetic-sequencing g-geothermal g-golden-civilisation g-green-belts g-healthy-ageing g-high-speed-rail '+
  'g-hydroelectric g-innovation-grants g-institutional-excellence g-integrated-infrastructure g-intermodal-hubs '+
  'g-irrigation-works g-land-drainage g-lifelong-learning g-literacy-campaigns g-living-heritage '+
  'g-marine-protected-areas g-medical-imaging g-medical-records g-mental-health g-metropolitan-authorities '+
  'g-metropolitan-planning g-midwifery g-national-grid g-national-innovation g-old-age-pensions g-ombudsman '+
  'g-patent-reform g-paved-roads g-pharmacy-licensing g-preventive-screening g-primary-care g-primary-schools '+
  'g-public-broadcasting g-public-education g-public-health g-public-housing g-public-libraries g-public-parks '+
  'g-public-transit g-quarantine-stations g-reforestation g-renewable-energy g-research-universities '+
  'g-resource-security g-rewilding g-river-restoration g-sanitation g-scholarships g-science-parks g-seed-vaults '+
  'g-selective-breeding g-sewer-networks g-smart-cities g-smart-grids g-social-welfare g-soil-conservation '+
  'g-solar-power g-statistics-authority g-street-lighting g-sustainable-development g-sustainable-fisheries '+
  'g-teacher-training g-technology-transfer g-traffic-management g-transit-oriented g-tunnelling '+
  'g-unemployment-insurance g-universal-healthcare g-urban-planning g-urban-regeneration g-utility-corridors '+
  'g-vaccination g-vaccine-platforms g-vocational-colleges g-waste-collection g-water-recycling g-water-security '+
  'g-water-treatment g-wetland-restoration g-wind-power g-zoning-codes s-amendment-procedures s-anti-corruption '+
  's-arbitration-panels s-asset-declarations s-back-channels s-beat-constables s-bill-of-rights s-campaign-rules '+
  's-census-rolls s-citizens-assemblies s-civic-honours s-civil-service s-concert-of-nations '+
  's-confidence-building s-constitutional-law s-cooling-off-periods s-court-archives s-court-protocol '+
  's-courts-of-justice s-crisis-diplomacy s-defence-counsel s-detective-bureaux s-devolution s-digital-government '+
  's-digital-identity s-diplomatic-gifts s-diplomatic-pouch s-early-warning-desks s-economic-statecraft '+
  's-electoral-systems s-electronic-records s-entrance-examinations s-envoys-and-heralds '+
  's-equality-before-the-law s-ethics-commissions s-evidence-based-policy s-extradition-treaties '+
  's-fingerprint-records s-forecasting-units s-freedom-of-information s-global-governance s-good-neighbour-policy '+
  's-good-offices s-governors-conferences s-hosting-a-summit s-hotlines s-humanitarian-exemptions '+
  's-independent-advice s-independent-count s-international-law s-international-secretariat '+
  's-judicial-independence s-just-state s-justice-reform s-land-registers s-language-schools s-law-of-the-sea '+
  's-legal-aid s-letters-of-credence s-local-government s-local-rates s-local-referendums s-mayors-courts '+
  's-mediation s-ministries s-mutual-recognition s-neutral-venues s-oaths-of-office s-official-gazette '+
  's-official-seals s-one-stop-offices s-online-petitions s-open-door s-open-government s-peace-conferences '+
  's-peaceful-succession s-permanent-missions s-plain-language-laws s-police-oversight s-policing s-policy-trials '+
  's-professional-diplomacy s-provincial-governors s-public-consultations s-public-proclamations s-public-tenders '+
  's-record-keeping s-regional-parliaments s-rehabilitation s-resident-ambassadors s-restorative-justice '+
  's-rotating-chairs s-rules-of-evidence s-safe-conduct s-salaried-officials s-sanctions-relief s-secret-ballot '+
  's-separation-of-powers s-shared-courts s-shared-revenues s-shuttle-diplomacy s-small-claims-courts '+
  's-sunset-clauses s-supreme-court s-targeted-sanctions s-town-councils s-trade-arbitration '+
  's-transparent-budgets s-travelling-auditors s-travelling-judges s-treaty-archives s-treaty-registration '+
  's-trial-by-jury s-trust-in-institutions s-village-elders s-voter-registers s-weighted-voting '+
  's-whistleblower-protection s-written-law s-written-verdicts t-additive-manufacturing t-advanced-manufacturing '+
  't-advanced-materials t-aerospace-industry t-anti-counterfeiting t-artificial-intelligence t-assembly-lines '+
  't-banking t-bills-of-exchange t-business-continuity t-canal-building t-central-banking t-clearing-house '+
  't-cold-chain t-commercial-attaches t-commercial-infrastructure t-commercial-law t-commercial-renaissance '+
  't-consular-service t-containerisation t-correspondent-banking t-counter-cyclical-policy t-credit-instruments '+
  't-critical-minerals t-customs-administration t-customs-unions t-data-centres t-demand-forecasting '+
  't-deposit-insurance t-development-bank t-digital-economy t-domestic-commerce t-domestic-markets '+
  't-domestic-supply-base t-e-procurement t-econometrics t-economic-diplomacy t-economic-modelling '+
  't-economic-resilience t-economic-sovereignty t-electronic-payments t-energy-self-sufficiency t-export-credit '+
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
  't-trade-missions w-aerospace-defence w-air-defence-network w-air-land-integration w-all-source-analysis '+
  'w-amphibious-operations w-armoured-vehicles w-arms-control w-automated-sentries w-autonomous-defence '+
  'w-basic-training w-battlefield-triage w-border-security w-bridging-equipment w-civil-defence '+
  'w-civil-protection w-civil-reserve w-coastal-fortifications w-collective-defence w-combat-engineers '+
  'w-combined-arms w-continuity-of-government w-counter-espionage w-courier-networks w-credible-reserves '+
  'w-crisis-preparedness w-cryptography w-cyber-command w-cyber-defence w-cyber-range w-cyber-warfare '+
  'w-defence-industrial-base w-defensive-engineering w-deterrence-doctrine w-digital-forensics '+
  'w-direction-finding w-disaster-response w-distributed-infrastructure w-drill-manuals w-early-warning '+
  'w-earthworks w-electronic-warfare w-engineer-battalions w-eternal-vigilance w-evacuation-planning '+
  'w-field-fortification w-field-hospitals w-field-rations w-general-staff w-guardian-corps '+
  'w-guardian-of-sovereignty w-hardened-bunkers w-hardened-command w-humint-service w-incident-response '+
  'w-infrastructure-protection w-integrated-air-defence w-integrated-defence w-intelligence-networks '+
  'w-interceptors w-international-security w-interoperability w-jamming w-joint-command-centre w-joint-operations '+
  'w-layered-coastal-defence w-maritime-security w-mechanised-forces w-military-attaches w-military-engineering '+
  'w-military-hygiene w-military-logistics w-military-medicine w-military-modernisation w-military-railways '+
  'w-military-roads w-mine-clearance w-modular-equipment w-motor-transport w-national-resilience '+
  'w-national-security w-network-defence w-offensive-cyber w-open-source-intelligence w-operational-planning '+
  'w-peace-through-strength w-peacekeeping w-precision-munitions w-quartermaster-corps w-radar '+
  'w-radio-communications w-reconnaissance-satellites w-resilient-supply w-satellite-navigation '+
  'w-satellite-surveillance w-secure-communications w-security-council w-sentry-posts w-signal-flags '+
  'w-signals-intelligence w-sovereign-defence-industry w-space-awareness w-stone-ramparts w-strategic-command '+
  'w-strategic-communications w-strategic-deterrence w-strategic-intelligence w-strategic-reserves '+
  'w-stretcher-bearers w-supply-chain-security w-supply-depots w-surveillance-drones w-threat-assessment '+
  'w-training-simulators w-unmanned-logistics w-volunteer-force w-wagon-trains w-war-colleges w-watchtowers '+
  'w-weather-satellites w-whole-of-society x-abyssal-science x-aerial-photography x-aerial-survey '+
  'x-airdropped-supplies x-archaeology x-botanical-gardens x-boundary-stones x-breakwaters x-campcraft '+
  'x-canopy-research x-caravan-routes x-cave-exploration x-citizen-explorers x-cold-weather-clothing '+
  'x-compass-bearings x-crew-welfare x-current-charts x-deep-sea-exploration x-depth-sounding x-desert-crossing '+
  'x-distant-stewardship x-diving-suits x-dog-sledges x-dominion-charters x-dried-provisions x-drone-surveys '+
  'x-elevation-models x-expedition-fleets x-expedition-supply x-explorers-oath x-extreme-environments '+
  'x-field-notebooks x-field-sketches x-finds-catalogues x-first-harvests x-fresh-water-from-the-sea '+
  'x-global-discovery x-global-expeditions x-great-voyages x-ground-penetrating-radar x-guides-and-interpreters '+
  'x-hall-of-maps x-harbour-pilots x-high-camps x-home-rule x-homeland-links x-horizon-fund x-hydrothermal-vents '+
  'x-ice-ships x-international-crews x-island-building x-island-conservation x-island-harbours x-island-radio '+
  'x-land-reclamation x-land-surveying x-landing-sites x-landmark-surveys x-leave-no-trace x-living-maps '+
  'x-marine-stations x-mountaineering x-natural-history x-night-marches x-no-blank-spaces x-ocean-navigation '+
  'x-ocean-relay-stations x-oceanography x-open-expedition-archives x-overseas-administration '+
  'x-overseas-dominions x-overseas-settlement x-pack-animals x-pathfinding x-permanent-base-camps x-place-names '+
  'x-polar-exploration x-prefabricated-homes x-pressure-engineering x-pressure-habitats x-reading-the-layers '+
  'x-remote-sensing x-rescue-huts x-research-vessels x-resident-commissioners x-river-fords x-rope-teams '+
  'x-sand-tyres x-satellite-mapping x-scientific-illustration x-scouts x-seabed-observatories x-seaplanes '+
  'x-search-and-rescue x-self-sufficient-ships x-settlement-charters x-settler-training x-settlers-councils '+
  'x-shared-harbours x-shared-postage x-ships-chronometer x-site-conservation x-snow-goggles '+
  'x-specimen-collecting x-star-charts x-submersibles x-supply-convoys x-tide-tables x-trail-marking '+
  'x-travelling-doctors x-trench-landers x-trial-trenches x-underwater-cameras x-volcano-science '+
  'x-voyage-planning x-water-caches x-weather-balloons x-whole-map x-winter-quarters x-wreck-salvage'
).split(' ').filter(Boolean));
/* the picture's markup, put last inside the card (which then takes the class has-rsart), or '' */
function rsArt(id){
  if(!RS_ART.has(id)||bldArtOff())return '';
  const img=t=>`<img class="rsa-${t[0]}" src="/rsart/${id}-${t}.webp" alt="" loading="lazy" decoding="async">`;
  return `<span class="rs-art" aria-hidden="true">${img('dark')}${img('light')}</span>`;
}
