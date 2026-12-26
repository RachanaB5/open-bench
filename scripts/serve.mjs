// Serves site/ on this computer with the same headers as the real host (vercel.json).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const port = Number(process.argv[2] || 8080), { headers } = JSON.parse(await readFile('vercel.json', 'utf8'));
const rules = headers.map((h) => [new RegExp(`^${h.source.replace(/\.(?!\*)/g, '\\.')}$`), h.headers]);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname); let file = join('site', normalize(path)), code = 200;
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); await stat(file); } catch { file = 'site/404.html'; code = 404; }
  for (const [test, list] of rules) if (test.test(path)) list.forEach((h) => res.setHeader(h.key, h.value));
  res.setHeader('Cache-Control', 'no-store'); res.writeHead(code, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' }); res.end(await readFile(file));
}).listen(port, () => console.log(`Open Bench: http://localhost:${port}/`));
