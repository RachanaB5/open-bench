// Screenshots at the sizes we check: node scripts/shots.mjs <url> <folder>
import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
for (const [w, h] of [[1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(w, m.type(), m.text().slice(0, 220))); p.on('pageerror', (e) => console.log(w, 'pageerror', e.message));
  await p.goto(url); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/${w}.png` });
  console.log(w, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  if (w === 1440 || w === 390) { await p.addStyleTag({ content: '.tag .w{opacity:1!important}' }); await p.screenshot({ path: `${out}/${w}-full.png`, fullPage: true }); }
  await p.close();
}
await b.close();
