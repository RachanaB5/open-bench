// The one bench on this page. The visitor's sliders and the assistant's tools both go through
// this object, so they share one set of rules and always see the same machine.
import { catalog } from './catalog.js';
import { copy } from './copy.js';
import { MACHINES, address, catalogue, run, setup, tryEach, words } from './experiment.js';

/** The page's own address, which every result links back to. */
export const BASE = new URL('../', import.meta.url).href;

export class BenchPage extends EventTarget {
  machine = 'bike'; state = { ...catalog.bike.state }; apart = false; part = null; version = 1;

  /** What a visitor or an agent can pick from, and what is on the bench right now. */
  getBench({ machine } = {}) {
    return { ok: true, machines: catalogue(machine), on_the_bench_now: this.now(), note: 'Every experiment starts from the normal machine.' };
  }
  now() {
    const r = run(this.machine, this.#list(), BASE);
    return { version: this.version, machine: this.machine, name: r.name, changed: r.changed, reading: r.reading, outcome: r.outcome, taken_apart: this.apart, link: r.link };
  }
  /** Run one experiment without touching what the visitor sees. */
  run({ machine, changes = [] }) { return run(machine, changes, BASE); }
  /** Change one thing at a time on one machine, to find what causes a fault. */
  testParts({ machine }) { return tryEach(machine, BASE); }

  /** Put a machine on the bench with these changes, and give the same reading as run(). */
  show({ machine = this.machine, changes = [], take_apart, part } = {}, by = 'visitor') {
    const s = setup(machine, changes); if (s.reason) return { ok: false, ...s };
    let found = null;
    if (part) {
      const parts = Object.entries(copy[machine].parts), want = String(part).toLowerCase().trim();
      found = parts.find(([id, [name]]) => id.toLowerCase() === want || name.toLowerCase() === want) || parts.find(([, [name]]) => name.toLowerCase().includes(want) || want.includes(name.toLowerCase()));
      if (!found) return { ok: false, reason: `The ${copy[machine].name.toLowerCase()} has these parts: ${parts.map(([, [name]]) => name.toLowerCase()).join(', ')}.`, field: 'part' };
    }
    this.machine = machine; this.state = s.state; this.part = found ? found[0] : null; this.apart = found ? true : take_apart === true;
    this.#changed(by, changes.map((c) => c.control));
    return { ...run(machine, changes, BASE), on_the_bench: true, taken_apart: this.apart, version: this.version, ...(found ? { part: { name: found[1][0], job: found[1][1], detail: found[1][2] } } : {}) };
  }
  /** One slider or switch moved by hand. */
  set(control, value) { this.state = { ...this.state, [control]: value }; this.apart = false; this.part = null; this.#changed('visitor', [control]); }
  takeApart(on) { this.apart = on; this.part = null; this.#changed('visitor', []); }
  pick(part) { this.part = part; this.#changed('visitor', []); }

  get address() { return address(this.machine, this.state); }
  #list() { const m = catalog[this.machine]; return m.controls.filter((c) => this.state[c.id] !== m.state[c.id]).map((c) => ({ control: c.id, value: words(c, this.state[c.id]) })); }
  #changed(by, controls) { this.version += 1; this.dispatchEvent(new CustomEvent('change', { detail: { by, controls } })); }
}
export const page = new BenchPage();
export { MACHINES };
