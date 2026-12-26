# Open Bench

**An AI that tests before it answers.** Ask what happens if you change a bike, a lock or a pressure cooker. The assistant runs the experiment on a 3D bench, and every number in its answer is checked against the reading.

Live site: https://open-bench-gold.vercel.app

Any other site on the open agentic web can use the same bench. Its network address is `https://open-bench-gold.vercel.app/open_bench`.

## Why

Ask a chatbot how much faster a smaller gear makes you, and it writes what sounds right. Sometimes it is right. You cannot tell when it is not. Open Bench gives the model something to measure with, and gives you the readings.

## What happens when you ask

1. The assistant picks an experiment and calls one of the bench's four tools.
2. The tool runs a physics formula in plain JavaScript. The model cannot edit the reading.
3. The 3D machine on the page changes at the same moment, and the sliders move with it.
4. When the answer is finished, plain code (no AI) compares each number in it with the readings. The slip under the answer lists what was run. A number that did not come from the bench is named, and you are told to treat it as a guess.

There are seven machines: a pendulum clock, bicycle gears, a door lock, a pressure cooker, a click pen, a zip and a pair of scissors. Everything also works by hand, with no AI model connected.

## The agents and their tools

| Agent | Job |
| --- | --- |
| `bench_assistant` | Talks to the visitor, or to an assistant on another site. Runs and shows experiments. |
| `fault_finder` | Works out what is wrong with a machine by testing every part, then reports back. |

| Tool | What it does | Shared with other sites |
| --- | --- | --- |
| `get_bench` | Lists the machines, their parts and what can be changed | Yes |
| `run_experiment` | Changes up to three things and reads the result | Yes |
| `test_every_part` | Changes each thing on its own and reads every outcome | Yes |
| `show_on_bench` | Puts an experiment on the visitor's 3D bench, or takes the machine apart | No, it changes this page |

Each result carries the reading, the normal reading, the reason, the formula, how far to trust it, and a link that opens that exact setup, such as [`/#/bike?rear=12`](https://open-bench-gold.vercel.app/#/bike?rear=12).

## Use the bench from your own site

Your site needs an agent network built with the [agentify website toolkit](https://github.com/cognizant-ai-labs/agentic-web). There is no code to write.

1. Check the bench from your side:

   ```bash
   node skills/agentify-website/scripts/check_partner.mjs https://open-bench-gold.vercel.app/open_bench
   ```

2. In your network's `.hocon`, add the address to the `tools` of the agent that will ask, and name it for the consent card:

   ```hocon
   "link_labels": { "https://open-bench-gold.vercel.app/open_bench": "Open Bench" },
   "tools": ["https://open-bench-gold.vercel.app/open_bench"]
   ```

3. In `agent-manifest.json`, add `"https://open-bench-gold.vercel.app"` to `allowed_peers`.
4. Tell your agent when to ask, for example: `For a question about how a bike's gears, a lock or a zip works, ask open_bench. Give any numbers the visitor gave.`

Your visitor agrees first, on a card that shows the request. The experiment then runs in their browser, on the model they connected to your site. This site has no server and does not learn who asked.

## How far to trust it

The pendulum, the gears, the levers and the boiling point follow standard formulas. Spring stiffness, hand force and wear use typical values, and each result says so. The model still chooses which experiment to run and writes the sentences, so it can pick a poor test or explain one badly. The number check covers numbers, not wording. This is a teaching model. Do not use it to repair or test real equipment, and never change any part of a real pressure cooker.

## Run it on your computer

There is no build step. What is in `site/` is what is served.

```bash
node scripts/serve.mjs 8080
```

Open http://localhost:8080/. The assistant needs an AI provider key, added in the AI model settings on the page. Your messages and the bench readings then go to that provider.

## Tests

```bash
npm test
```

The tests cover the physics against values worked out by hand, the tools, the shared bridge and the number check. `node scripts/flow.mjs http://localhost:8080/` plays scripted model replies through the real page in Chrome, with no key. The site passes the [conformance check](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance) for the open agentic web standard.

## Files

| Path | What it is |
| --- | --- |
| `site/js/physics.js`, `catalog.js` | The formulas, and each machine's controls and limits |
| `site/js/experiment.js` | Runs one experiment. The page, the agents and other sites all use this |
| `site/js/check.js`, `notebook.js` | Compares the numbers in an answer with the readings |
| `site/js/page.js`, `app.js`, `stage.js`, `machines/` | The page and its 3D bench |
| `site/site-actions.js`, `site.js` | Gives the bench to the assistant, and mounts the chat |
| `site/bridge/` | The three reads that other sites can call |
| `site/open_bench.hocon` | The agent network. `open_bench.network.json` is built from it |
| `site/runtime/` | The browser runtime from the toolkit, copied unchanged |

After a change to the `.hocon`, run the toolkit's `build_network.mjs site/open_bench.hocon --manifest site/agent-manifest.json`.

## What was made before

The 3D machines and their physics come from my earlier project, [Take It Apart](https://github.com/RachanaB5/take-it-apart). Everything that makes this an agentic site is new: the agents, the tools, the shared bridge, the experiment engine, the number check, the links to exact setups and this page.

## Licences

The code is MIT. The browser runtime in `site/runtime/` is Apache 2.0, by Cognizant. three.js and Phosphor icons are MIT. The Manrope font uses the SIL Open Font License.
