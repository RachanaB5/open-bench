// Small helpers for building the page.
import set from './icons.js';
import { words } from './experiment.js';
export const icon = (n) => set[n].replace('<svg', '<svg class="i" aria-hidden="true"');
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const $ = (q, el = document) => el.querySelector(q);
export const $$ = (q, el = document) => [...el.querySelectorAll(q)];

/** One control: a slider, an on and off switch, or a short list of choices. */
export function control(c, value, onInput) {
  const el = document.createElement('div'); el.className = 'ctl'; el.dataset.id = c.id; const name = `c-${c.id}`;
  if (c.type === 'range') {
    el.innerHTML = `<div class="row title-4"><label for="${name}">${c.label}</label><span class="val num"></span></div><input id="${name}" type="range" min="${c.min}" max="${c.max}" step="${c.step}">`;
    const i = $('input', el); el.put = (v) => { i.value = v; i.style.setProperty('--p', `${((v - c.min) / (c.max - c.min)) * 100}%`); $('.val', el).textContent = words(c, v); i.setAttribute('aria-valuetext', words(c, v)); };
    i.oninput = () => { const v = Number(i.value); el.put(v); onInput(v); };
  } else {
    const opts = c.type === 'toggle' ? [[true, c.on], [false, c.off]] : c.options.map((o) => [o, o]);
    el.innerHTML = `<div class="row title-4" id="${name}">${c.label}</div><div class="seg wide caption-1" role="radiogroup" aria-labelledby="${name}">${opts.map(([, t]) => `<button type="button" role="radio">${t}</button>`).join('')}</div>`;
    const bs = $$('button', el); el.put = (v) => bs.forEach((b, i) => { const on = opts[i][0] === v; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    bs.forEach((b, i) => { b.onclick = () => { el.put(opts[i][0]); onInput(opts[i][0]); }; b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = bs[(i + d + bs.length) % bs.length]; n.focus(); n.click(); }; });
  }
  el.put(value); return el;
}
