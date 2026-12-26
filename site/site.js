// Mounts the assistant inside the page. The bench works on its own if this fails.
import { notebook } from './js/notebook.js';
import { esc } from './js/ui.js';

const GREETING = 'Ask what would happen if you changed something. I will try it on the bench and tell you what I measured.';
const NO_KEY = 'I need an AI model before I can answer. Connect one below, or use the bench yourself. It works without one.';

/** Buttons that ask one of the sample questions from the manifest. */
function starters(root, questions) {
  const first = root.querySelector('#ns-msgs .ns-msg.bot'), input = root.querySelector('#ns-input'), send = root.querySelector('#ns-send');
  const box = document.createElement('div'); box.className = 'starters'; box.innerHTML = questions.map((q) => `<button type="button" class="body-6">${esc(q)}</button>`).join('');
  box.querySelectorAll('button').forEach((b, i) => (b.onclick = () => { input.value = questions[i]; send.click(); })); first.after(box);
  const tidy = () => (box.hidden = !!root.querySelector('#ns-msgs .ns-msg.user')); new MutationObserver(tidy).observe(root.querySelector('#ns-msgs'), { childList: true });
}

export async function start() {
  const status = document.querySelector('#assistant-status'), root = document.querySelector('#agent-app'), base = new URL('./', import.meta.url).href;
  try {
    const { boot } = await import('./runtime/index.js');
    const { engine } = await boot('#agent-app', { originUrl: base, sandboxWorkerUrl: new URL('runtime/sandbox-worker.js', base).href });
    const needsKey = !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === 'demo');
    status.textContent = needsKey ? 'The assistant needs an AI model. Connect one below.' : 'The assistant is connected to this bench.';
    root.querySelector('#ns-msgs .ns-msg.bot').textContent = needsKey ? NO_KEY : GREETING;
    root.querySelector('#ns-input').setAttribute('aria-label', 'Ask the bench'); const input = root.querySelector('#ns-input'), bar = root.querySelector('.ns-inputbar'), hint = () => { if (bar.dataset.turnActive !== 'true') input.placeholder = 'What if…'; }; hint(); new MutationObserver(hint).observe(bar, { attributes: true, attributeFilter: ['data-turn-active'] });
    root.classList.toggle('needs-key', needsKey); notebook.attach(root);
    if (!needsKey) starters(root, (await (await fetch(new URL('agent-manifest.json', base))).json()).networks[0].sample_queries.slice(0, 4));
    return engine;
  } catch (error) {
    status.textContent = 'The assistant could not load. You can still use the bench by hand.'; status.classList.add('show'); console.error('Assistant startup failed', error); return null;
  }
}
if (typeof window !== 'undefined') await start();
