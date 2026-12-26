// Reads an agent's answer and checks every number in it against what the bench measured.
// A number passes if the bench gave it, the visitor typed it, or it only counts a list.
const NUM = /(?<![\w.])[-+−]?\d[\d,]*(?:\.\d+)?(?![\w]*\/\/)/g;
const WORDS = { zero: 0, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const clean = (s) => Math.abs(Number(String(s).replace(/,/g, '').replace('−', '-')));
export const numbersIn = (text) => [...String(text).matchAll(NUM)].map((m) => ({ text: m[0].replace(/^[+]/, ''), value: clean(m[0]) }));

/** Every number inside a tool result, however deep. */
export function collect(value, into = new Set()) {
  if (typeof value === 'number') into.add(Math.abs(value));
  else if (typeof value === 'string') { if (!/^https?:|^#\//.test(value)) numbersIn(value).forEach((n) => into.add(n.value)); }
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collect(v, into));
  return into;
}

/** Returns {total, matched, unknown: [text]} for one answer. */
export function check(answer, { bench = [], visitor = '' } = {}) {
  const known = new Set(); bench.forEach((r) => collect(r, known)); numbersIn(visitor).forEach((n) => known.add(n.value));
  Object.entries(WORDS).forEach(([w, v]) => { if (new RegExp(`\\b${w}\\b`, 'i').test(visitor)) known.add(v); });
  const text = String(answer).replace(/https?:\/\/\S+|#\/\S+/g, ' ').replace(/^\s*\d+[.)]\s/gm, ' ').replace(/\b(option|step|question|choice)\s+\d+\b/gi, ' ');
  const found = numbersIn(text), unknown = found.filter((n) => !known.has(n.value) && ![...known].some((k) => k % 1 && Math.round(k) === n.value));
  return { total: found.length, matched: found.length - unknown.length, unknown: [...new Set(unknown.map((n) => n.text))] };
}
