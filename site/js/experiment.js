// The bench itself: take a machine, change parts, read the result.
// No drawing code, no AI and no randomness, so the page, the agents, other sites and the
// tests all get the same answer for the same setup.
import { catalog } from './catalog.js';
import { copy } from './copy.js';

export const MACHINES = Object.keys(catalog);
const ON = new Set(['true', 'yes', '1', 'on']), OFF = new Set(['false', 'no', '0', 'off']);
const round = (v, step) => Number(v.toFixed((String(step).split('.')[1] || '').length));
const number = (s) => Number(String(s).replace(/,/g, ''));

/** A control's value in the words the page uses, such as "12 teeth" or "Missing". */
export function words(c, v) {
  if (c.type === 'toggle') return v ? c.on : c.off;
  if (c.type === 'choice') return v;
  if (c.unit === '%') return `${v}%`;
  const one = { teeth: 'tooth', pins: 'pin' }[c.unit];
  return `${v} ${v === 1 && one ? one : c.unit}`;
}

/** Read one value that an agent or a link wrote as text. Returns {value} or {reason}. */
export function parse(c, raw) {
  const s = String(raw).trim(), low = s.toLowerCase();
  if (c.type === 'range') {
    const m = low.match(/^-?[\d,]*\.?\d+/), v = m ? number(m[0]) : NaN;
    if (!Number.isFinite(v)) return { reason: `${c.label} needs a number from ${c.min} to ${words(c, c.max)}.` };
    if (v < c.min || v > c.max) return { reason: `${c.label} can only go from ${c.min} to ${words(c, c.max)} on this bench.` };
    return { value: round(c.min + Math.round((v - c.min) / c.step) * c.step, c.step) };
  }
  if (c.type === 'choice') {
    const v = c.options.find((o) => o.toLowerCase() === low.replace(/^the /, ''));
    return v ? { value: v } : { reason: `${c.label} can be ${c.options.join(', ')}.` };
  }
  if (low === c.on.toLowerCase() || ON.has(low)) return { value: true };
  if (low === c.off.toLowerCase() || OFF.has(low)) return { value: false };
  return { reason: `${c.label} can be "${c.on}" or "${c.off}".` };
}

/** Turn a list of {control, value} into a full setup. Nothing is guessed: a bad entry refuses the lot. */
export function setup(machine, changes = []) {
  const m = catalog[machine];
  if (!m) return { reason: `This bench has ${MACHINES.join(', ')}.`, field: 'machine' };
  const state = { ...m.state };
  for (const { control, value } of changes) {
    const c = m.controls.find((x) => x.id === control);
    if (!c) return { reason: `The ${copy[machine].name.toLowerCase()} has no control called "${control}". It has ${m.controls.map((x) => x.id).join(', ')}.`, field: 'control' };
    const r = parse(c, value); if (r.reason) return { reason: r.reason, field: control };
    state[control] = r.value;
  }
  return { state };
}

/** The short address of one exact setup. Anyone who opens it sees the same experiment. */
export function address(machine, state) {
  const m = catalog[machine], q = m.controls.filter((c) => state[c.id] !== m.state[c.id]).map((c) => `${c.id}=${encodeURIComponent(words(c, state[c.id]).split(' ')[0].replace('%', ''))}`);
  return `#/${machine}${q.length ? `?${q.join('&')}` : ''}`;
}
/** Read such an address back. Anything it cannot read falls back to the normal machine. */
export function fromAddress(hash) {
  const [id, query = ''] = String(hash).replace(/^#\/?/, '').split('?'); if (!catalog[id]) return null;
  const changes = [...new URLSearchParams(query)].map(([control, value]) => ({ control, value: control === 'notch' && value === 'Filed' ? 'Filed off' : value }));
  return { machine: id, state: setup(id, changes).state || { ...catalog[id].state } };
}

const signed = (v, unit) => `${v > 0 ? '+' : ''}${v}${unit === '%' ? '' : ' '}${unit}`;

/** Run one experiment. The reading is what the formula gives, in the words the page shows. */
export function run(machine, changes = [], base = '') {
  const s = setup(machine, changes); if (s.reason) return { ok: false, ...s };
  const m = catalog[machine], state = s.state, r = copy[machine].result(m.physics(state), m.physics(m.state), state);
  const now = number(r.value), usual = number(r.normal.split(' ')[0].replace('%', '')), d = round(now - usual, String(r.value).includes('.') || r.normal.includes('.') ? 0.1 : 1);
  return {
    ok: true, machine, name: copy[machine].name,
    changed: m.controls.filter((c) => state[c.id] !== m.state[c.id]).map((c) => ({ control: c.id, label: c.label, from: words(c, m.state[c.id]), to: words(c, state[c.id]) })),
    reading: { what: r.label, value: r.unit === '%' ? `${r.value}%` : `${r.value} ${r.unit}`, normal: r.normal, ...(d && usual ? { difference: signed(d, r.unit), ...(r.unit === '°C' ? {} : { times_normal: Number((now / usual).toFixed(2)) }) } : {}) },
    outcome: r.say, works: r.tone !== 'fail',
    why: { simple: r.why.simple, deeper: r.why.deeper },
    formula: m.formula, limits: m.limits,
    link: base + address(machine, state),
  };
}

/** What each single change does on its own, for finding the cause of a fault. */
export function tryEach(machine, base = '') {
  const m = catalog[machine]; if (!m) return { ok: false, ...setup(machine) };
  const tests = [];
  for (const c of m.controls) {
    const normal = m.state[c.id];
    const values = c.type === 'toggle' ? [!normal] : c.type === 'choice' ? c.options.filter((o) => o !== normal) : [c.min, c.max].filter((v) => v !== normal);
    if (c.type === 'range') for (const [lo, hi] of [[c.min, normal], [normal, c.max]]) {       // where it stops working, if it does
      const steps = []; for (let v = lo; v <= hi + 1e-9; v += c.step) steps.push(round(v, c.step));
      const list = lo === normal ? steps : steps.reverse(); const bad = list.find((v) => !run(machine, [{ control: c.id, value: v }]).works); if (bad != null && !values.includes(bad)) values.push(bad);
    }
    for (const v of values) { const r = run(machine, [{ control: c.id, value: words(c, v) }], base); tests.push({ change: `${c.label}: ${words(c, normal)} to ${words(c, v)}`, control: c.id, value: words(c, v), outcome: r.outcome, works: r.works, reading: `${r.reading.what}: ${r.reading.value}`, why: r.why.simple, link: r.link }); }
  }
  return { ok: true, machine, name: copy[machine].name, normal: run(machine).outcome, tests };
}

/** The list a visitor or an agent picks from: machines, parts and what can be changed. */
export function catalogue(only) {
  return MACHINES.filter((id) => !only || id === only).map((id) => {
    const m = catalog[id], c = copy[id];
    return {
      machine: id, name: c.name, how_it_works: c.how.simple,
      controls: m.controls.map((k) => ({ control: k.id, label: k.label, normal: words(k, m.state[k.id]), can_be: k.type === 'range' ? `${k.min} to ${words(k, k.max)}` : k.type === 'choice' ? k.options.join(', ') : `${k.on}, ${k.off}` })),
      ...(only ? { parts: Object.values(c.parts).map(([name, job]) => ({ name, job })) } : {}),
    };
  });
}
