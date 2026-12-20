// GENERATED from functions/ca-models.json and functions/ca-designs.js by tools/ca-bureau-lazy.mjs: do not edit.
// After changing either, run
//   node tools/ca-bureau-lazy.mjs
// The Design Bureau's catalogue (docs/ca-bureau.md): the offices it can open, their models by tier, phases and sections,
// and the tier I blueprints every nation holds, as the server has them.
(window.EdictumLazy||(window.EdictumLazy={})).cabureaucore=function(G){
'use strict';
const {} = G;
const freeze = v => { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
const OFFICES = {"arms":{"name":"Small Arms Design Office","branch":"infantry","phases":["Barrel","Action","Stock","Sight","Magazine"],"finale":"Test firing","sections":[{"name":"Barrel","aim":"range and accuracy"},{"name":"Action","aim":"rate of fire"},{"name":"Stock","aim":"handling and recoil"},{"name":"Sight","aim":"aim at a distance"},{"name":"Magazine","aim":"sustained fire"}],"tiers":[[{"id":"boltRifle","name":"Bolt-action rifle","role":"balanced"}],[{"id":"subMachineGun","name":"Submachine gun","role":"offensive"},{"id":"lightMachineGun","name":"Light machine gun","role":"defensive"}],[{"id":"assaultRifle","name":"Assault rifle","role":"offensive"},{"id":"semiAutoRifle","name":"Semi-automatic rifle","role":"balanced"},{"id":"gpMachineGun","name":"General-purpose machine gun","role":"defensive"}]]},"tanks":{"name":"Tank Design Office","branch":"tanks","phases":["Chassis","Tracks and wheels","Engine","Armoured hull","Turret, cannon and crew"],"finale":"Rollout","sections":[{"name":"Tracks and wheels","aim":"mobility"},{"name":"Cannon","aim":"firepower"},{"name":"Engine","aim":"range and fuel"},{"name":"Armour","aim":"protection and fewer losses"},{"name":"Cockpit","aim":"crew skill and survival"}],"tiers":[[{"id":"landship","name":"Landship","role":"balanced"}],[{"id":"cavalryTank","name":"Cavalry tank","role":"offensive"},{"id":"infantryTank","name":"Infantry tank","role":"defensive"}],[{"id":"assaultGun","name":"Assault gun","role":"offensive"},{"id":"mediumTank","name":"Medium tank","role":"balanced"},{"id":"tankDestroyer","name":"Tank destroyer","role":"defensive"}]]}};
const ROLES = ["offensive","balanced","defensive"];
const SELF_DEFENCE_SECTION = {"name":"Self-defence","aim":"fewer losses and weaknesses"};
const PHASES = 5;
const SECTIONS = 6;
const COMBAT = 5;
const SELF_DEFENCE = 5;
const LEVELS = 5;
const LEVEL_ENDS = {"0":"as drawn","1":"grey","5":"gold"};
const MARK_MAX = 31;
const BLUEPRINT_SHOPS = ["arms","tanks"];
const BLUEPRINTS = {"boltRifle":{"ws":"arms","br":"infantry","tier":1,"m":"boltRifle","sec":[0,0,0,0,0,0],"mark":1,"mk":{"1":{"sb":0,"sec":[0,0,0,0,0,0]}}},"landship":{"ws":"tanks","br":"tanks","tier":1,"m":"landship","sec":[0,0,0,0,0,0],"mark":1,"mk":{"1":{"sb":0,"sec":[0,0,0,0,0,0]}}}};
return freeze({OFFICES, ROLES, SELF_DEFENCE_SECTION, PHASES, SECTIONS, COMBAT, SELF_DEFENCE, LEVELS, LEVEL_ENDS, MARK_MAX, BLUEPRINT_SHOPS, BLUEPRINTS});
};
