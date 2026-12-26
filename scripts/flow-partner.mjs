// Plays scripted replies on another site that calls this bench through its bridge.
// node scripts/flow-partner.mjs <calling site's url>. It needs no AI key.
import { chromium } from 'playwright-core';
const [url] = process.argv.slice(2); let at = 0; const seen = [];
const SCRIPT = [{ tool: 'open_bench', args: { request: 'What if the back gear had 12 teeth instead of 18?' } }, { tool: 'website_run_experiment', args: { machine: 'bike', changes: [{ control: 'rear', value: '12' }] } }, { text: 'The bench reads 27.7 km/h instead of 18.5 km/h.' }, { text: 'Open Bench measured 27.7 km/h.' }];
const b = await chromium.launch({ channel: 'chrome' }), p = await (await b.newContext()).newPage(); p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 200)));
await p.context().route(/api\.otari\.ai/, async (r) => {
  const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: head });
  if (r.request().url().endsWith('/models')) return r.fulfill({ headers: head, json: { data: [{ id: 'alibaba/qwen3.8-flash' }] } });
  const body = r.request().postDataJSON(); seen.push(body); const s = SCRIPT[at++]; const delta = s.text ? { content: s.text } : { tool_calls: [{ index: 0, id: `c${at}`, type: 'function', function: { name: s.tool, arguments: JSON.stringify(s.args) } }] };
  const chunk = (d, f = null) => `data: ${JSON.stringify({ id: 'x', model: body.model, object: 'chat.completion.chunk', choices: [{ index: 0, delta: d, finish_reason: f }] })}\n\n`;
  await r.fulfill({ headers: { ...head, 'content-type': 'text/event-stream' }, body: chunk({ role: 'assistant', ...delta }) + chunk({}, s.text ? 'stop' : 'tool_calls') + 'data: [DONE]\n\n' });
});
await p.goto(url); await p.waitForFunction('window.ready'); await p.locator('details.ns-settings').evaluate((d) => (d.open = true)); await p.fill('#ns-key', 'scripted-test-value'); await p.click('#ns-apply'); await p.waitForTimeout(1500);
await p.fill('#ns-input', 'What if the back gear had 12 teeth?'); await p.click('#ns-send'); await p.waitForSelector('.ns-consent', { timeout: 8000 }); console.log('consent card:', (await p.innerText('.ns-consent')).replace(/\n+/g, ' | '));
await p.click('.ns-consent button >> nth=0'); await p.waitForFunction(() => document.body.innerText.includes('measured 27.7'), null, { timeout: 20000 });
console.log('tools the bench agent had on the other site:', seen[1].tools.map((t) => t.function.name).join(', ')); console.log('reading that came back:', String(seen[2].messages.at(-1).content).slice(0, 700)); console.log('answer:', (await p.locator('.ns-msg.bot').last().innerText())); await b.close();
