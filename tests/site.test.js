import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, BenchPage } from '../site/js/page.js';
import { registerActions as onPage } from '../site/site-actions.js';
import { registerActions as onBridge } from '../site/bridge/bridge-actions.js';
import { ideas } from '../site/js/ideas.js';
import { run } from '../site/js/experiment.js';
import { notebook } from '../site/js/notebook.js';

const collect = (fn) => { const list = new Map(); fn({ register: (a) => list.set(a.name, a) }); return list; };
const json = (f) => JSON.parse(readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8'));
const mine = collect(onPage), shared = collect(onBridge), manifest = json('agent-manifest.json'), network = json('open_bench.network.json');

test('the manifest offers exactly the actions the page registers', () => { assert.deepEqual([...mine.keys()].sort(), [...manifest.actions.agentTools].sort()); });
test('every tool an agent lists exists, and the sample questions agree', () => { const names = new Set(network.tools.map((t) => t.name)); for (const t of network.tools) for (const n of t.tools || []) assert.ok(names.has(n) || mine.has(n.replace('website_', '')), n); assert.deepEqual(network.metadata.sample_queries, manifest.networks[0].sample_queries); });
test('another site gets the same reading as this page, and only reads', () => {
  for (const args of [{ machine: 'bike', changes: [{ control: 'rear', value: '12' }] }, { machine: 'clock', changes: [{ control: 'place', value: 'Moon' }] }]) assert.deepEqual(shared.get('run_experiment').execute(args), mine.get('run_experiment').execute(args));
  assert.ok(!shared.has('show_on_bench')); for (const a of shared.values()) { assert.equal(a.effect, 'read'); assert.deepEqual(a.callerOrigins, ['*']); assert.equal(a.availability, 'bridge'); }
});
test('only showing changes the page, and a refused change leaves it alone', () => {
  const before = page.version; mine.get('run_experiment').execute({ machine: 'zip', changes: [] }); mine.get('test_every_part').execute({ machine: 'zip' }); assert.equal(page.version, before);
  const bad = mine.get('show_on_bench').execute({ machine: 'bike', changes: [{ control: 'rear', value: '99' }] }); assert.equal(bad.ok, false); assert.equal(page.version, before);
  const good = mine.get('show_on_bench').execute({ machine: 'lock', changes: [], part: 'pins' }); assert.equal(good.taken_apart, true); assert.ok(good.part.name); assert.equal(page.machine, 'lock'); assert.ok(page.version > before);
});
test('a part that does not exist is refused with the real part names', () => { const r = new BenchPage().show({ machine: 'pen', changes: [], part: 'battery' }); assert.equal(r.ok, false); assert.match(r.reason, /spring/i); });
test('moving a slider and asking the assistant share one bench', () => { const b = new BenchPage(); b.set('rear', 12); assert.equal(b.now().reading.value, '27.7 km/h'); assert.equal(b.address, '#/bike?rear=12'); });
test('every one click question is a change the bench accepts and that has an effect', () => { for (const [machine, list] of Object.entries(ideas)) for (const [q, c] of list) { const r = run(machine, Object.entries(c).map(([control, value]) => ({ control, value }))); assert.ok(r.ok, `${q} ${r.reason}`); assert.ok(r.changed.length, q); } });
test('the notebook lists what was run and flags a made up number', () => {
  notebook.mark(); mine.get('run_experiment').execute({ machine: 'cooker', changes: [{ control: 'seal', value: 'Missing' }] });
  const good = notebook.review('It boils at 100 °C instead of 120 °C.'), bad = notebook.review('It boils at 97 °C.'); assert.equal(good.runs.length, 1); assert.deepEqual(good.unknown, []); assert.equal(notebook.verdict(good).ok, true); assert.deepEqual(bad.unknown, ['97']); assert.equal(notebook.verdict(bad).ok, false);
});
