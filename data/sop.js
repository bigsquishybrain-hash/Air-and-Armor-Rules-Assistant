/* Air & Armor Sequences Cards 1-2 (shared by V Corps and Wurzburg), as data.
   t = what to do, r = rule refs, hid = Hidden Mode only, opt = optional rule root, who = wp|nato. */
window.AA_SOP = {
phases: [
 {id:"reinf", name:"Reinforcement Phase", r:["9","46.6"], c:["sequence-of-play-summary"], steps:[
  {t:"Place reinforcements: maneuver units to their map-edge entry points, HQ and artillery units to the Offmap Display, helicopter units to the Ready Box, CSPs to the CSP Track.", r:["46.6","40.1"]},
  {t:"Airmobile units stay offmap until they fly on.", r:["46.6.9"]}]},
 {id:"plan", name:"Warsaw Pact Planning Phase", r:["9","12.3"], c:["sequence-of-play-summary","operations-summary-chart","main-effort-effects-chart"], steps:[
  {t:"WP attaches any independent regiment(s) to a division.", r:["12.5.3"], who:"wp"},
  {t:"WP plans operations for his regiments (Operations Summary Chart).", r:["12.3"], who:"wp"},
  {t:"WP expends Army Offmap CPs to place Main Effort Chits.", r:["12.4"], who:"wp"},
  {t:"Remove Disrupted Markers from WP HQs.", r:["23.3"], who:"wp"}]},
 {id:"man", name:"Maneuver Phase", r:["9","10"], c:["activation-cycle-summary"], cycle:true, steps:[
  {t:"WP rolls for initiative: odd = WP, even = NATO.", r:["9"], dice:"init"},
  {t:"Players alternate Activation Cycles (or pass) until both are done or both pass back to back.", r:["10"]}]},
 {id:"res", name:"Reserve Phase", r:["9","13.7"], c:["reserve-operation-cycle"], steps:[
  {t:"WP rolls for initiative: odd = WP, even = NATO.", r:["9"], dice:"init"},
  {t:"Winner executes all of his Reserve operations, then the other player does.", r:["13.7"]}]},
 {id:"eng", name:"Engineering Phase", r:["9","33"], c:["engineering-chart"], steps:[
  {t:"Both players conduct Engineering Actions simultaneously with any unused engineer units.", r:["33"]}]},
 {id:"reorg", name:"Reorganization Phase", note:"Skip on the last turn of a scenario.", r:["9"], c:["sequence-of-play-summary","shatter-table"], steps:[
  {t:"Remove Disrupted, Fired and Non-Persistent Gas Zone Markers (Disrupted Markers stay on WP HQ units).", r:["23.3","6.1.2"]},
  {t:"Flip all ground units and EW Assets to their unused sides. Advance helicopter units one box up the Helicopter Track.", r:["11.4","25.5"]},
  {t:"Each Main HQ can decontaminate eligible units in one hex; flip decontaminated units to their used sides.", r:["44.6"], opt:"44"},
  {t:"Remove Step Markers from units on the map and return the steps to the step pools.", r:["45.5"], hid:1},
  {t:"Check all regiments and brigades for Shatter; place Shattered Markers.", r:["31"]},
  {t:"Reconstitute all HQ units in the current Game Turn Box on the Game Turn Track.", r:["30.4.1"]},
  {t:"Reset RP Markers on the Recce, HQ and Offmap RPs Tracks to each HQ's full allowance.", r:["20.1"]},
  {t:"Reset CP Markers on NATO HQ Tracks to the highest box and Offmap CP Markers to the scenario level.", r:["12.2"]},
  {t:"Move the Game Turn Marker one box up on each player's Game Turn Track.", r:["9"]}]}
],
segments: [
 {id:"act", name:"Activation Segment", r:["10.1"], steps:[
  {t:"Activate one division (WP) or brigade (NATO), or pass. Two passes in a row end the Maneuver Phase.", r:["10.1"]},
  {t:"NATO attaches any independent battalion to the active brigade.", r:["12.8.3"], who:"nato"},
  {t:"WP places a Lead Unit Marker on each maneuver regiment activating this cycle.", r:["12.3.2"], who:"wp"}]},
 {id:"redep", name:"Redeployment Segment", hid:1, r:["45.6","45.8"], steps:[
  {t:"Remove all Deliberate Defense Markers from the active formation.", r:["45.8"]},
  {t:"Deploy available Unit Counters to the map.", r:["45.6"]}]},
 {id:"recon", name:"Reconnaissance Segment", r:["20"], c:["reconnaissance-table"], steps:[
  {t:"Make Reconnaissance Attempts; place Acquisition Markers in hexes acquired.", r:["20.2","20.3"]}]},
 {id:"strike", name:"Strike Segment", r:["23"], c:["fire-strike-sequence","adm-gas-strike-sequence"], steps:[
  {t:"Execute Fire Strikes (Fire Strike Sequence).", r:["23.1"]},
  {t:"Execute ADM Strikes.", r:["23.5"]},
  {t:"Execute Gas Strikes.", r:["44.2"], opt:"44"}]},
 {id:"ops", name:"Operations Segment", r:["13"], c:["operations-summary-chart"], ops:true, steps:[
  {t:"Execute the formation's operations in any order (Operations Summary Chart). Pick an operation below to walk its steps.", r:["13","13.6"]}]},
 {id:"demo", name:"Bridge Demolition Segment", who:"nato", r:["38.1"], c:["bridge-demolition-tables"], steps:[
  {t:"NATO can attempt to blow Civil Bridges by Set Charges.", r:["38.1"], who:"nato"}]},
 {id:"contam", name:"Contamination Segment", opt:"44", r:["44.4.1"], c:["chemical-warfare-table"], steps:[
  {t:"Contamination Check for every stack of the active formation in a Gas Zone.", r:["44.4.1"]}]},
 {id:"fade", name:"Intelligence Fade Segment", r:["20.3"], steps:[
  {t:"Remove all Acquisition Markers from the map.", r:["20.3"]}]},
 {id:"dd", name:"Deliberate Defense Segment", hid:1, r:["45.8"], steps:[
  {t:"Place one Deliberate Defense Marker per WP regiment or two per NATO brigade.", r:["45.8"]}]}
],
ops: [
 {id:"march", name:"March", r:["13.2"], c:"march-operation-cycle", steps:[
  ["Commitment Step", "Declare the participating WP regiment / division base or NATO unit / force.", ["13.2"]],
  ["Movement Step", "Ground movement, 6 MPs, road movement allowed. No entering a hex adjacent to an enemy unit unless it is protected. Airmobile units get a ground pulse and an air pulse (helicopter transport) in any order, but cannot fly into Flak Range (2 hexes) of an enemy unit; airborne units cannot paradrop.", ["16.3","29.3","29.3.3","29.4.2","29.5"]],
  ["Completion Step", "Flip participating units to their used sides. Remove any WP Lead Unit Marker.", ["11.4"]]]},
 {id:"reserve", name:"Reserve", r:["13.7"], c:"reserve-operation-cycle", steps:[
  ["Commitment Step", "Declare the participating regiment / task force (none may start adjacent to an enemy unit). NATO expends a CP and places a Lead Unit Marker.", ["13.7"]],
  ["Movement Step", "Ground movement, 3 MPs, road movement allowed, no air movement. No moving adjacent to an enemy unit unless the hex is protected.", ["16.3"]],
  ["Completion Step", "Flip participating units to their used sides. Remove the Lead Unit Marker.", []]]},
 {id:"hasty", name:"Hasty Attack", r:["13.3"], c:"hasty-attack-operation-cycle", steps:[
  ["Commitment Step", "Declare the participating regiment / task force (may include engineers in the same chain of command within 3 hexes of the Lead Unit Marker) and the Objective hex, if any. Declare an Overrun or Close Attack if using those rules. NATO expends a CP and places a Lead Unit Marker.", ["12.9","42","43"]],
  ["Movement Step", "WP regiment: 6 MPs, first half by road movement. NATO task force: 6 MPs, no road movement. Airmobile units also get an air pulse for helicopter transport only. Execute Infiltration Fire and Flak Fire.", ["16.5","29.3","18.6","27.2"]],
  ["Jamming Step", "An active HQ with an unused EW Asset can make a Jamming Attempt on the Objective hex.", ["39"]],
  ["Reaction Step", "The inactive player can move one eligible force into the Objective hex. NATO expends one CP to react.", ["19"]],
  ["Defensive Fire Call Step", "One inactive HQ with an eligible observer can call one tube artillery unit (WP: DAG only).", ["21.3.3","22.4.1"]],
  ["Defensive Fire Step", "Defensive Fire against participating units; absorb Hits; Counter-Battery Fire possible.", ["18.7","18.3","23.4"]],
  ["Offensive Fire Call Step", "One active HQ can call one friendly tube artillery unit.", ["21.3.2"]],
  ["Offensive Fire Step", "Offensive Fire against the Objective hex; absorb Hits; Counter-Battery Fire possible.", ["18.8","18.3","23.4"]],
  ["Retreat Step", "If retreat was elected, retreat defending units and execute any Retreat Fire triggered.", ["18.3.2","18.4","18.9"]],
  ["Advance Step", "Advance surviving attackers into the Objective hex and flip any retreated units they engage.", ["18.5","18.5.3"]],
  ["Completion Step", "Flip participating units to their used sides; remove Lead Unit and Objective Markers.", []]]},
 {id:"assault", name:"Assault", r:["13.4"], c:"assault-operation-cycle", steps:[
  ["Commitment Step", "Declare participating regiment(s) / task force(s) and Objective hex, if any. NATO expends one CP per task force and places Lead Unit Marker(s).", ["13.4","12.9"]],
  ["Movement Step", "3 MPs, no road movement. Airmobile units also get an air pulse (and paradrop if scheduled; paradrop must be the first pulse). Execute Infiltration Fire and Flak Fire.", ["29.5","29.3.3","18.6","27.2"]],
  ["Jamming Step", "An active HQ with an unused EW Asset can make a Jamming Attempt on the Objective hex.", ["39"]],
  ["Reaction Step", "The inactive player can move one eligible force into the Objective hex. NATO expends one CP to react.", ["19"]],
  ["Defensive Fire Call Step", "One inactive HQ with an eligible observer can make a Fire Call. NATO: up to two tube artillery units and one attack helicopter unit; WP: one DAG only.", ["21.3.3","4.1.2.4"]],
  ["NATO Defensive Helicopter Movement Step", "Move any NATO attack helicopter unit to firing position, taking Flak Fire en route. Only AH-64s fly at night.", ["25.2","27.2","25.6"]],
  ["Defensive Fire Step", "Defensive Fire against participating units; absorb Hits; Counter-Battery Fire possible.", ["18.7","23.4"]],
  ["Offensive Fire Call Step", "One active HQ can call up to two tube artillery units and one attack helicopter unit.", ["21.3.2"]],
  ["Offensive Helicopter Movement Step", "Move any attack helicopter unit to firing position, taking Flak Fire en route. Only AH-64s fly at night.", ["25.2","27.2"]],
  ["Offensive Fire Step", "Offensive Fire against the Objective hex; absorb Hits; Counter-Battery Fire possible.", ["18.8","23.4"]],
  ["Retreat Step", "If retreat was elected, retreat defending units and execute any Retreat Fire triggered.", ["18.3.2","18.4","18.9"]],
  ["Advance Step", "Advance surviving attackers into the Objective hex and flip any retreated units they engage.", ["18.5","18.5.3"]],
  ["Completion Step", "Flip participating units to used sides; return attack helicopters to the Recovery Box; remove Lead Unit and Objective Markers.", ["25.5"]]]},
 {id:"overrun", name:"Overrun (Hasty Attack variant)", opt:"42", r:["42"], c:"overrun-operation-cycle", steps:[
  ["Commitment Step", "Declare the regiment / task force (no leg or truck infantry, no engineers) and a Clear Objective hex. NATO expends a CP and places a Lead Unit Marker. If all participants start adjacent to the Objective hex, skip to the Overrun Step.", ["42"]],
  ["Movement Step", "Move non-overrunning units (not adjacent to enemy units), then move the overrunning force adjacent to the Objective hex with at least 1 MP left.", ["42"]],
  ["Defensive Fire Step", "All adjacent inactive units fire Defensive Fire at the overrunning force only (no fire support).", ["18.7"]],
  ["Overrun Step", "The overrunning force enters the Objective hex paying 1 MP. Active player elects charge through or fight to the finish.", ["42"]],
  ["Defender Point-Blank Fire Step", "Defending units in the Objective hex fire at double Fire Strength; no other units take part.", ["42"]],
  ["Attacker Point-Blank Fire Step", "Overrunning units fire at double Fire Strength; no other units take part. Skip to Charge Through if elected.", ["42"]],
  ["Fight To The Finish Cycle", "Repeat defender then attacker Point-Blank Fire until one side is eliminated. After five rounds with both sides alive, the overrunning force withdraws to the hex it came from. Then skip to Completion.", ["42"]],
  ["Charge Through Step", "The overrunning force exits without triggering any fire and keeps moving with MPs left, but cannot move adjacent to an enemy unit outside the Objective hex.", ["42"]],
  ["Completion Step", "Flip surviving units of both players to their used sides. Remove Lead Unit and Objective Markers. No Fire Calls, no reaction, no Infiltration Fire entering or leaving the Objective hex.", ["21.2","18.6"]]]},
 {id:"close", name:"Close Attack", opt:"43", r:["43"], c:"close-attack-operation-cycle", steps:[
  ["Commitment Step", "Declare the participating force (may include engineers in the same chain of command within 3 hexes of the Lead Unit Marker) and a Close Terrain Objective hex. NATO expends a CP and places a Lead Unit Marker.", ["43","12.9"]],
  ["Movement Step", "Move non-close-attacking units (not adjacent to enemy units), then move the close-attacking force into the Objective hex.", ["43.1"]],
  ["Defender Point-Blank Fire Step", "Defending units in the Objective hex fire at double Fire Strength; no other units take part.", ["43"]],
  ["Attacker Point-Blank Fire Step", "Close attacking units fire at double Fire Strength. The defender cannot elect to retreat.", ["43"]],
  ["Fight Or Flight Step", "Active player can withdraw one hex (to a hex he held at the start), then the inactive player can withdraw one hex (to an empty hex free of enemy units at the start). Withdrawal is not retreat and absorbs no Hits.", ["43"]],
  ["Fight To The Finish Cycle", "Repeat Point-Blank Fire and Fight or Flight until one side is eliminated; after five rounds the attackers withdraw.", ["43"]],
  ["Completion Step", "Flip surviving units of both players to their used sides. Remove Lead Unit and Objective Markers. No Fire Calls, no reaction, no Infiltration or Retreat Fire entering or leaving the Objective hex.", ["21.2"]]]}
]};
