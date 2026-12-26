import test from 'node:test';
import assert from 'node:assert/strict';
import { run, tryEach, catalogue, setup, address, fromAddress, MACHINES } from '../site/js/experiment.js';
import { catalog } from '../site/js/catalog.js';
import { check } from '../site/js/check.js';

test('a normal machine reads normal and works', () => { for (const id of MACHINES) { const r = run(id); assert.equal(r.ok, true); assert.equal(r.works, true, id); assert.equal(r.changed.length, 0); assert.equal(r.reading.value, r.reading.normal, id); } });
test('a 12 tooth back gear gives 27.7 km/h, worked out by hand as 44 / 12 x 2.1 x 60 x 60 / 1000', () => { const r = run('bike', [{ control: 'rear', value: '12 teeth' }]); assert.equal(r.reading.value, '27.7 km/h'); assert.equal((44 / 12 * 2.1 * 60 * 60 / 1000).toFixed(1), '27.7'); assert.equal(r.reading.difference, '+9.2 km/h'); assert.equal(r.reading.times_normal, 1.5); });
test('values are read as people write them', () => { for (const [m, c, v, want] of [['clock', 'place', 'moon', 'Moon'], ['clock', 'place', 'the Moon', 'Moon'], ['cooker', 'seal', 'missing', false], ['cooker', 'blocked', 'yes', true], ['bike', 'chain', 'Off', false], ['cooker', 'weight', '150%', 150], ['clock', 'length', '99.41 cm', 99.4]]) assert.equal(setup(m, [{ control: c, value: v }]).state[c], want, `${m} ${c} ${v}`); });
test('anything the bench cannot do is refused with the reason, never rounded into range', () => { for (const [m, c, v, say] of [['bike', 'rear', '5', /11 to 34 teeth/], ['bike', 'wings', '2', /rear, front, chain/], ['clock', 'place', 'Venus', /Moon, Mars, Earth, Jupiter/], ['car', 'x', '1', /clock, bike/], ['bike', 'rear', 'many', /needs a number/]]) { const r = run(m, [{ control: c, value: v }]); assert.equal(r.ok, false); assert.match(r.reason, say); } });
test('one bad change refuses the whole experiment', () => { assert.equal(run('bike', [{ control: 'rear', value: '12' }, { control: 'front', value: '99' }]).ok, false); });
test('every setup survives the trip into a link and back', () => { for (const id of MACHINES) for (const c of catalog[id].controls) { const vs = c.type === 'range' ? [c.min, c.max] : c.type === 'toggle' ? [true, false] : c.options; for (const v of vs) { const state = { ...catalog[id].state, [c.id]: v }; assert.deepEqual(fromAddress(address(id, state)), { machine: id, state }, `${id} ${c.id} ${v}`); } } });
test('a broken link opens the normal machine', () => { assert.deepEqual(fromAddress('#/bike?rear=900').state, catalog.bike.state); assert.equal(fromAddress('#/car'), null); });
test('trying each change finds the stretched slider for a zip that splits', () => { const r = tryEach('zip'); const hit = r.tests.filter((t) => /splits open behind/.test(t.outcome)); assert.ok(hit.length); assert.ok(hit.every((t) => t.control === 'gap')); });
test('trying each change always reports at least one test for every control', () => { for (const id of MACHINES) { const t = tryEach(id).tests; for (const c of catalog[id].controls) assert.ok(t.some((x) => x.control === c.id), `${id} ${c.id}`); } });
test('results stay far below the 64 KB an action may return', () => { for (const id of MACHINES) assert.ok(JSON.stringify(tryEach(id, 'https://example.org/')).length < 9000, id); assert.ok(JSON.stringify(catalogue()).length < 9000); });

const bench = [run('bike', [{ control: 'rear', value: '12' }])];
test('numbers the bench measured pass', () => { assert.deepEqual(check('With 12 teeth you go 27.7 km/h instead of 18.5 km/h, which is 1.5 times faster.', { bench }), { total: 4, matched: 4, unknown: [] }); });
test('a made up number is caught', () => { assert.deepEqual(check('You would go about 31 km/h.', { bench }).unknown, ['31']); });
test('numbers the visitor typed and list markers are not counted against the agent', () => { assert.deepEqual(check('1. You asked about 13 teeth.\n2. Try it.', { bench, visitor: 'what about 13 teeth' }).unknown, []); });
test('numbers inside links are ignored', () => { assert.equal(check('See https://x.org/#/bike?rear=12&v=77', { bench }).total, 0); });
test('a rounded reading passes, a wrong one does not', () => { assert.deepEqual(check('about 28 km/h', { bench }).unknown, []); assert.deepEqual(check('about 29 km/h', { bench }).unknown, ['29']); });
