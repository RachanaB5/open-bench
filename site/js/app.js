// Draws the bench on the page and keeps it in step with the one page object.
import { page } from './page.js';
import { catalog } from './catalog.js';
import { copy } from './copy.js';
import { fromAddress } from './experiment.js';
import { SHORT, ideas } from './ideas.js';
import { machines } from './machines/index.js';
import { Stage } from './stage.js';
import { $, $$, control, icon } from './ui.js';

const el = { stage: $('.stage'), tabs: $('.tabs'), answer: $('.answer'), controls: $('.controls'), how: $('.how'), ideas: $('.ideas'), fact: $('.fact'), reset: $('[data-reset]'), apart: $('[data-apart]'), play: $('[data-play]') };
let level = localStorage.getItem('level') || 'simple', loaded = null, stage = null, rows = [];
const wide = matchMedia('(min-width: 901px)');

function drawAnswer(by) {
  const m = catalog[page.machine], r = copy[page.machine].result(m.physics(page.state), m.physics(m.state), page.state), changed = m.controls.some((c) => page.state[c.id] !== m.state[c.id]);
  el.answer.dataset.tone = r.tone;
  el.answer.innerHTML = `<p class="caption-1 soft">${r.label}</p><p class="big num"><span class="heading-4">${r.value}</span><span class="title-3">${r.unit}</span>${changed ? `<span class="was caption-2 soft">Normally ${r.normal}</span>` : ''}</p><p class="say body-1">${r.say}</p><p class="why body-6">${r.why[level]}</p>${by === 'assistant' ? '<p class="by caption-4 soft">Set up by the assistant</p>' : ''}`;
  rows.forEach((row, i) => { const c = m.controls[i]; row.classList.toggle('changed', page.state[c.id] !== m.state[c.id]); row.put(page.state[c.id]); }); el.reset.disabled = !changed;
}
function drawHow() {
  const c = copy[page.machine], p = page.part && c.parts[page.part];
  el.how.innerHTML = p ? `<h2 class="heading-6">${p[0]}</h2><p class="body-3">${p[level === 'simple' ? 1 : 2]}</p><button type="button" class="link body-6" data-whole>Show how the whole thing works</button>` : `<h2 class="heading-6">${c.name}</h2><p class="body-3">${c.how[level]}</p>`;
  $('[data-whole]', el.how)?.addEventListener('click', () => (stage ? stage.pick(null) : page.pick(null)));
}
function drawMachine() {
  const id = page.machine, c = copy[id], m = catalog[id]; loaded = id;
  $$('button', el.tabs).forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === id));
  el.controls.replaceChildren(...(rows = m.controls.map((k) => control(k, page.state[k.id], (v) => page.set(k.id, v)))));
  el.ideas.innerHTML = ideas[id].map(([q], i) => `<li><button type="button" class="body-6" data-i="${i}">${q}</button></li>`).join('');
  $$('button', el.ideas).forEach((b) => (b.onclick = () => { page.show({ machine: id, changes: Object.entries(ideas[id][b.dataset.i][1]).map(([k, value]) => ({ control: k, value })) }); if (!wide.matches) el.stage.scrollIntoView({ block: 'nearest' }); }));
  el.fact.innerHTML = `${c.fact.text} <a class="link" href="${c.fact.url}" target="_blank" rel="noopener">${c.fact.source}</a>`;
  el.stage.setAttribute('aria-label', `3D model of ${c.it}. Drag to turn it.`);
  if (stage) { fit(); stage.load(id, page.state).names(Object.fromEntries(Object.entries(c.parts).map(([k, v]) => [k, v[0]]))); }
}
function drawApart() {
  if (stage) { if (!!stage.openTo !== page.apart) stage.explode(page.apart); stage.pick(page.part, true); }
  el.apart.innerHTML = page.apart ? `${icon('together')}<span>Put it together</span>` : `${icon('apart')}<span>Take it apart</span>`; el.apart.setAttribute('aria-label', page.apart ? 'Put it together' : 'Take it apart');
}
function playing(on) { if (stage) stage.playing = on; el.play.innerHTML = icon(on ? 'pause' : 'play'); el.play.setAttribute('aria-label', on ? 'Pause the motion' : 'Play the motion'); }
function fit() { const w = el.stage.clientWidth; stage.shift = w > 640 ? [-Math.min(90, w * 0.1), 34] : [0, 46]; stage.fit = w > 640 ? 1.12 : 0.98; }

page.addEventListener('change', ({ detail }) => {
  if (loaded !== page.machine) drawMachine();
  if (stage) { stage.set({ ...page.state }); detail.controls.forEach((id) => { const c = catalog[page.machine].controls.find((x) => x.id === id); if (c) stage.flash.set(c.part, 1.6); }); }
  drawApart(); drawAnswer(detail.by); drawHow();
  if (detail.by === 'assistant') { el.stage.classList.remove('nudge'); void el.stage.offsetWidth; el.stage.classList.add('nudge'); }
  history.replaceState(null, '', page.address);
});

el.tabs.innerHTML = Object.keys(SHORT).map((id) => `<button type="button" class="title-4" data-m="${id}">${SHORT[id]}</button>`).join('');
$$('button', el.tabs).forEach((b) => (b.onclick = () => page.show({ machine: b.dataset.m })));
$$('[data-l]').forEach((b) => { const draw = () => $$('[data-l]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.l === level)); draw(); b.onclick = () => { level = b.dataset.l; localStorage.setItem('level', level); draw(); drawAnswer(); drawHow(); }; });
el.reset.onclick = () => page.show({ machine: page.machine }); el.apart.onclick = () => page.takeApart(!page.apart); el.play.onclick = () => playing(!stage?.playing);

const open = () => { const a = fromAddress(location.hash); if (!a) return false; const m = catalog[a.machine]; page.machine = a.machine; page.state = a.state; page.apart = false; page.part = null; page.dispatchEvent(new CustomEvent('change', { detail: { by: 'link', controls: m.controls.filter((c) => a.state[c.id] !== m.state[c.id]).map((c) => c.id) } })); return true; };
try { stage = new Stage(el.stage, { onPick: (p) => page.pick(p && copy[page.machine].parts[p] ? p : null) }); window.__stage = stage; }
catch (error) { console.error('3D is not available', error); el.stage.classList.add('flat'); }
drawMachine(); playing(stage ? stage.playing : false); drawApart(); drawAnswer(); drawHow(); open(); addEventListener('hashchange', open);

// The copy button for the network address.
$('[data-address]').textContent = new URL('../open_bench', import.meta.url).href;
$('[data-copy]').onclick = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('[data-address]').textContent); b.innerHTML = `${icon('check')}Copied`; } catch { getSelection().selectAllChildren($('[data-address]')); b.textContent = 'Press copy on your keyboard'; } setTimeout(() => (b.innerHTML = `${icon('copy')}Copy address`), 2400); };
$('[data-copy]').innerHTML = `${icon('copy')}Copy address`; $$('.faq summary').forEach((s) => s.insertAdjacentHTML('beforeend', icon('down')));

// The tagline fills in word by word as it is read.
const p = $('.tag p'); p.innerHTML = p.innerHTML.split('<br>').map((l) => l.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ')).join('<br>'); const ws = $$('.w', p); let queued = false;
const paint = () => { queued = false; const b = p.getBoundingClientRect(), t = (innerHeight * 0.85 - b.top) / (innerHeight * 0.42 + b.height * 0.5); ws.forEach((w, i) => w.classList.toggle('on', t * ws.length > i)); };
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true }); paint();
