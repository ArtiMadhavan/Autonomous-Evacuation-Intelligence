const assert = require('node:assert/strict');
const engine = require('../../mobile/src/evacuation/engine.js');

const area = engine.scenario(13.0827, 80.2707, 'Flood');
const hospitals = engine.hospitalOptions(area, area.origin);

assert.ok(hospitals.length >= 2, 'The training area should provide multiple nearby hospitals.');
assert.ok(hospitals.every(option => option.shelter.destinationType === 'hospital'));
assert.deepEqual(
  hospitals.map(option => option.route.cost),
  [...hospitals.map(option => option.route.cost)].sort((a, b) => a - b),
  'Hospitals should be ordered by route cost from nearest to farthest.',
);

const closest = hospitals[0];
const blockedArea = JSON.parse(JSON.stringify(area));
const blockedEdge = closest.route.edges[0];
blockedArea.roads.find(road => road.id === blockedEdge).status = 'BLOCKED';
const rerouted = engine.hospitalOptions(blockedArea, area.origin)
  .find(option => option.shelter.id === closest.shelter.id);

assert.ok(rerouted, 'A hospital with an alternate route should remain reachable.');
assert.ok(!rerouted.route.edges.includes(blockedEdge), 'The rerouted path must avoid the blocked road.');
assert.ok(
  engine.options(area, area.origin).every(option => option.shelter.destinationType !== 'hospital'),
  'Walking and driving destinations should remain shelters.',
);

console.log('PASS: ambulance mode finds nearby hospitals and routes around blocked roads');
