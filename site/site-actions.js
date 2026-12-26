// Gives this page's bench to the assistant. agent-manifest.json loads this module, and only
// the names in its "actions.agentTools" become tools, each called website_<name>.
import { page } from './js/page.js';
import { TOOLS } from './js/tools.js';
import { notebook } from './js/notebook.js';

const RUN = {
  get_bench: (args) => page.getBench(args),
  run_experiment: (args) => page.run(args),
  test_every_part: (args) => page.testParts(args),
  show_on_bench: (args) => page.show(args, 'assistant'),
};

/** Register every action with the runtime. The notebook keeps each result, to check answers against. */
export function registerActions(actions) {
  for (const [name, tool] of Object.entries(TOOLS)) {
    actions.register({ name, ...tool, effect: name === 'show_on_bench' ? 'write' : 'read', execute: (args = {}) => notebook.keep(name, args, RUN[name](args)) });
  }
}
