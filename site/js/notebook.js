// The lab notebook. It keeps every reading the assistant takes, and under each answer it shows
// what was run and whether the numbers in the answer match. No AI does this check.
import { check } from './check.js';
import { page } from './page.js';
import { esc, icon } from './ui.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

class Notebook {
  kept = []; from = 0;
  /** Keep one tool result and pass it on unchanged. */
  keep(name, args, result) { this.kept.push({ name, args, result }); return result; }
  /** Start a new question. */
  mark() { this.from = this.kept.length; }

  /** What this answer rests on: the experiments of this question, and the number check. */
  review(answer, question = '') {
    const seen = new Set(), runs = [];
    for (const k of this.kept.slice(this.from)) {
      if (!k.result?.ok || !['run_experiment', 'show_on_bench', 'test_every_part'].includes(k.name)) continue;
      const id = k.name === 'test_every_part' ? `test ${k.result.machine}` : k.result.link; if (seen.has(id)) continue; seen.add(id);
      runs.push(k.name === 'test_every_part'
        ? { title: `${k.result.name}: ${plural(k.result.tests.length, 'single change', 'single changes')} tried`, reading: `${k.result.tests.filter((t) => !t.works).length} of ${k.result.tests.length} stop it working` }
        : { title: k.result.changed.length ? k.result.changed.map((c) => `${c.label}: ${c.to.toLowerCase()}`).join(', ') : `${k.result.name}: nothing changed`, reading: `${k.result.reading.what}: ${k.result.reading.value}`, show: { machine: k.args.machine, changes: k.args.changes || [] } });
    }
    return { runs, ...check(answer, { bench: this.kept.map((k) => k.result), visitor: question }) };
  }
  /** The verdict in words. Returns null when there is nothing to say. */
  verdict({ runs, total, unknown }) {
    if (unknown.length) return { ok: false, text: `${plural(unknown.length, 'number')} here did not come from the bench: ${unknown.slice(0, 4).join(', ')}. Treat ${unknown.length === 1 ? 'it' : 'them'} as a guess.` };
    if (total) return { ok: true, text: total === 1 ? 'The number in this answer matches the bench.' : `All ${total} numbers in this answer match the bench.` };
    return runs.length ? { ok: true, text: 'This answer has no numbers to check.' } : null;
  }

  /** Watch the chat, and add a slip under each finished answer. */
  attach(root) {
    const msgs = root.querySelector('#ns-msgs'), bar = root.querySelector('.ns-inputbar'); if (!msgs || !bar) return;
    let timer = 0, question = '', done = null;
    const settle = () => {
      const users = [...msgs.querySelectorAll('.ns-msg.user')], last = users.at(-1); if (!last || bar.dataset.turnActive === 'true') return;
      const after = [...msgs.children].slice([...msgs.children].indexOf(last) + 1).filter((el) => !el.matches('.slip, .ns-turn-status, .ns-consent, .ns-linker'));
      if (!after.length || done === last || after.some((el) => el.textContent.startsWith('⚠️'))) return; done = last;
      const review = this.review(after.map((el) => el.innerText).join('\n'), question), html = this.html(review); if (!html) return;
      const slip = document.createElement('div'); slip.className = 'slip'; slip.innerHTML = html; msgs.append(slip); msgs.scrollTop = msgs.scrollHeight;
      slip.querySelectorAll('[data-run]').forEach((b) => (b.onclick = () => { page.show(review.runs[b.dataset.run].show); document.getElementById('bench').scrollIntoView({ block: 'nearest' }); }));
    };
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && n.matches('.ns-msg.user')) { if (!n.matches('.ns-steering-message')) this.mark(); question += `\n${n.textContent}`; }
      clearTimeout(timer); timer = setTimeout(settle, 80);
    }).observe(msgs, { childList: true, subtree: true, characterData: true });
    new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(settle, 80); }).observe(bar, { attributes: true, attributeFilter: ['data-turn-active'] });
    root.querySelector('#ns-newchat')?.addEventListener('click', () => { this.kept = []; this.from = 0; question = ''; done = null; });
  }
  html(review) {
    const v = this.verdict(review); if (!v) return '';
    const rows = review.runs.slice(0, 4).map((r, i) => `<li><span class="caption-1">${esc(r.title)}</span><span class="caption-2 soft num">${esc(r.reading)}</span>${r.show ? `<button type="button" class="link caption-1" data-run="${i}">Show it</button>` : ''}</li>`).join('');
    const more = review.runs.length > 4 ? `<li class="caption-2 soft">and ${review.runs.length - 4} more</li>` : '';
    return `<p class="verdict caption-1" data-ok="${v.ok}">${icon(v.ok ? 'check' : 'warning')}<span>${esc(v.text)}</span></p>${rows ? `<ul aria-label="What was run">${rows}${more}</ul>` : ''}`;
  }
}
export const notebook = new Notebook();
