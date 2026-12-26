// The words and input rules for the bench's tools. The page and the bridge both use them,
// so an agent on another site gets exactly the tools this site's own assistant has.
import { catalog } from './catalog.js';
import { MACHINES, words } from './experiment.js';

const range = (c) => (c.type === 'range' ? `${c.min} to ${words(c, c.max)}` : c.type === 'choice' ? c.options.join(', ') : `${c.on} or ${c.off}`);
/** One line per machine, so an agent can call a tool at once instead of reading the list first. */
export const CONTROLS = MACHINES.map((id) => `${id}: ${catalog[id].controls.map((c) => `${c.id} = ${c.label.toLowerCase()} (${range(c)}, normally ${words(c, catalog[id].state[c.id])})`).join('; ')}`).join('. ');

const machine = { type: 'string', enum: MACHINES, description: 'The machine to use.' };
const changes = {
  type: 'array', maxItems: 3,
  description: `Every change from the normal machine. Leave it empty to measure the normal machine. Controls: ${CONTROLS}.`,
  items: {
    type: 'object', additionalProperties: false, required: ['control', 'value'],
    properties: {
      control: { type: 'string', enum: MACHINES.flatMap((id) => catalog[id].controls.map((c) => c.id)), description: 'The control to change.' },
      value: { type: 'string', maxLength: 40, description: 'The new value as text, such as "12", "Moon" or "Missing".' },
    },
  },
};
const object = (properties, required = []) => ({ type: 'object', additionalProperties: false, required, properties });

export const TOOLS = {
  get_bench: { description: 'Read which machines are on this bench, how each one works, its parts and what can be changed. Pass a machine to also get the names and jobs of its parts. Changes nothing.', inputSchema: object({ machine }) },
  run_experiment: { description: 'Change one or more things on a machine and read what happens. Returns the reading, the normal reading, the outcome, the reason, the formula, its limits and a link that shows this exact experiment. Call it once for each case you want to compare. Never state a result you have not measured.', inputSchema: object({ machine, changes }, ['machine', 'changes']) },
  test_every_part: { description: 'Change each thing on a machine one at a time and read every outcome. Call it to find out why a real machine misbehaves, then compare the outcomes with what the person described. Changes nothing.', inputSchema: object({ machine }, ['machine']) },
  show_on_bench: { description: 'Put a machine on the 3D bench the visitor is looking at, with these changes, and return the same reading as run_experiment. Use it for the case the visitor asked about. Set take_apart to true to pull the machine open, or name a part to point at it. The visitor can undo it on the page.', inputSchema: object({ machine, changes, take_apart: { type: 'boolean', description: 'True to pull the machine apart so the parts and their names show.' }, part: { type: 'string', maxLength: 60, description: 'A part to point at, by its name from website_get_bench.' } }, ['machine', 'changes']) },
};
