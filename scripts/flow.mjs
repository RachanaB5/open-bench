// Plays fixed model replies through the real chat, tools, 3D bench and number check.
// It needs no AI key: requests to the provider are answered here. node scripts/flow.mjs [url] [folder]
import { chromium } from 'playwright-core';
const [url = 'http://localhost:8080/', out] = process.argv.slice(2);
const tool = (name, args) => ({ tool: name, args }), say = (text) => ({ text });
const SCRIPT = [
  tool('website_show_on_bench', { machine: 'bike', changes: [{ control: 'rear', value: '12' }] }),
  say('With 12 teeth on the back gear the bench reads **27.7 km/h** instead of 18.5 km/h. That is 1.5 times faster, and each pedal turn feels harder. Want to try the easiest hill gear next?'),
  tool('fault_finder', { request: 'A zip closes but splits open behind the slider.' }), tool('website_test_every_part', { machine: 'zip' }), say('Most likely cause: gap at 115%. Outcome: it splits open behind the slider. Reading: 0%. Also check: none.'), tool('website_show_on_bench', { machine: 'zip', changes: [{ control: 'gap', value: '115' }], take_apart: true }),
  say('The slider has most likely stretched. A slider that is 15% wider holds the teeth only 40% deep, so they let go behind it.'),
  tool('website_run_experiment', { machine: 'clock', changes: [{ control: 'place', value: 'Venus' }] }), say('This bench can hang the clock on the Moon, Mars, Earth or Jupiter, but not on Venus.'),
];
let at = 0; const seen = [];
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] }), c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await c.newPage();
p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 200)));
await c.route(/api\.otari\.ai/, async (r) => {
  const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: head });
  if (r.request().url().endsWith('/models')) return r.fulfill({ headers: head, json: { data: [{ id: 'alibaba/qwen3.8-flash' }] } });
  const body = r.request().postDataJSON(); seen.push(body); const s = SCRIPT[at++]; if (!s) return r.fulfill({ status: 500, headers: head, body: 'script ended' });
  const delta = s.text ? { content: s.text } : { tool_calls: [{ index: 0, id: `c${at}`, type: 'function', function: { name: s.tool, arguments: JSON.stringify(s.args) } }] };
  const chunk = (d, f = null) => `data: ${JSON.stringify({ id: 'x', model: body.model, object: 'chat.completion.chunk', choices: [{ index: 0, delta: d, finish_reason: f }] })}\n\n`;
  await r.fulfill({ headers: { ...head, 'content-type': 'text/event-stream' }, body: chunk({ role: 'assistant', ...delta }) + chunk({}, s.text ? 'stop' : 'tool_calls') + 'data: [DONE]\n\n' });
});
await p.goto(url); await p.fill('#ns-key', 'scripted-test-value'); await p.click('#ns-apply'); await p.waitForTimeout(2500);
console.log('first message:', await p.textContent('#ns-msgs .ns-msg.bot')); if (out) await p.screenshot({ path: `${out}/ready.png` });
for (const [i, q] of ['What if the back gear on my bike had 12 teeth instead of 18?', 'My zip closes but splits open behind the slider. What is wrong with it?', 'What about a clock on Venus?'].entries()) {
  await p.fill('#ns-input', q); await p.click('#ns-send'); await p.waitForFunction((n) => document.querySelectorAll('.slip').length > n || document.querySelectorAll('.ns-msg.user').length > n && document.querySelector('.ns-inputbar').dataset.turnActive === 'false' && n === 2, i, { timeout: 15000 }); await p.waitForTimeout(1800);
  console.log(`\nQ${i + 1}`, await p.evaluate(() => [...document.querySelectorAll('#ns-msgs > *')].slice(-2).map((x) => x.innerText).join('\n   ')), '\n   page:', await p.evaluate(() => location.hash)); if (out) await p.screenshot({ path: `${out}/turn${i + 1}.png` });
}
const last = seen[1].messages.at(-1); console.log('\ntool result the model got:', String(last.content).slice(0, 900)); console.log('tools offered:', seen[0].tools.map((t) => t.function.name).join(', '), '| request size', JSON.stringify(seen[0]).length);
await b.close();
