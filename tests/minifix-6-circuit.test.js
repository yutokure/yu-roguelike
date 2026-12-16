const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'games/circuit_simulator.js'), 'utf8');
// Test the actual solver without requiring a production test export or a DOM.
const context = { window: { registerMiniGame(){} } };
vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.solveCircuit = solveCircuit; })();'), context);
const solve = context.window.solveCircuit;
const nodes = [{id:'g'}, {id:'a'}];
const load = {id:'r', type:'resistor', nodeA:'a', nodeB:'g', resistance:10};
const meters = [
  {id:'v', type:'voltmeter',nodeA:'a',nodeB:'g'},
  {id:'w', type:'wattmeter',nodeA:'a',nodeB:'g'}
];
const close = (actual, expected) => assert.ok(Math.abs(actual-expected)<1e-9, `${actual} ≈ ${expected}`);
const fixtures = [
  ['dc', {type:'power',voltage:12,resistance:2}, 10, 0, 10, 0],
  ['dc', {type:'current_source',current:1}, 10, 0, 10, 0],
  ['ac', {type:'current_source',current:1,phase:90}, 0, 10, 10, 0],
  ['ac', {type:'ac_source',amplitude:12,phase:90,resistance:2}, 0, 10, 10, 0],
  // Pure inductive load Z=j10 at 50 Hz with a 1 Arms source.
  ['ac', {type:'current_source',current:1,phase:0}, 0, 10, 0, 10,
    {id:'l',type:'inductor',nodeA:'a',nodeB:'g',inductance:10/(2*Math.PI*50)}]
];
for (const [mode, d, reV, imV, realP, reactiveP, passive = load] of fixtures){
  const sourceEl = {id:'s',nodeA:'a',nodeB:'g',...d};
  const options = {mode,frequencyHz:50};
  const base = solve(nodes, [sourceEl,passive], 'g', options);
  for (const components of [[...meters,sourceEl,passive], [passive,sourceEl,...meters]]){
    const result = solve(nodes, components, 'g', options);
    assert.equal(result.warnings.length, 0);
    close(result.nodeVoltages.a.re, reV);
    close(result.nodeVoltages.a.im, imV);
    for (const side of ['delivered','dissipated']){
      close(result.totals[side].re, realP);
      close(result.totals[side].im, reactiveP);
      close(result.totals[side].re, base.totals[side].re);
      close(result.totals[side].im, base.totals[side].im);
    }
    close(result.elementStats.s.power.re, -realP);
    close(result.elementStats.s.power.im, -reactiveP);
    close(result.elementStats[passive.id].power.re, realP);
    close(result.elementStats[passive.id].power.im, reactiveP);
    close(result.elementStats.v.current.re, 0);
    close(result.elementStats.v.current.im, 0);
    close(result.maximumBranchCurrent, 1);
  }
}

// A source and resistive load draw in opposite directions; a non-conducting
// wattmeter across the load alone should report it independently of insertion order.
const supply = {id:'s',nodeA:'a',nodeB:'g',type:'power',voltage:12,resistance:2};
const customNodes = [...nodes, {id:'b'}];
const splitLoad = {...load,nodeB:'b',resistance:3};
const returnLoad = {...load,id:'return',nodeA:'b',resistance:7};
const wattmeter = {...meters[1],nodeB:'b'};
for (const components of [[wattmeter,supply,splitLoad,returnLoad],[supply,splitLoad,returnLoad,wattmeter]]){
  const result = solve(customNodes, components, 'g');
  close(result.elementStats.w.power.re, 3);
  close(result.totals.dissipated.re, 10);
}
console.log('PASS: independent DC/AC source sign, reactive balance, and non-loading meters');
