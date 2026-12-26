// The bench as other sites get it. When an assistant on another site calls this one, its
// browser loads this file in a hidden frame here, runs the same experiments with the same
// code, and gets the same readings. There is no page in that frame, so nothing here can see
// or change what a visitor to this site is doing.
import { catalogue, run, tryEach } from '../js/experiment.js';
import { TOOLS } from '../js/tools.js';

const BASE = new URL('../', import.meta.url).href;
const RUN = {
  get_bench: ({ machine } = {}) => ({ ok: true, machines: catalogue(machine), note: 'Every experiment starts from the normal machine.' }),
  run_experiment: ({ machine, changes }) => run(machine, changes, BASE),
  test_every_part: ({ machine }) => tryEach(machine, BASE),
};

/** Three reads, open to every site on the web. They return only what the public page shows. */
export function registerActions(actions) {
  for (const [name, execute] of Object.entries(RUN)) actions.register({ name, ...TOOLS[name], effect: 'read', availability: 'bridge', callerOrigins: ['*'], execute });
}
