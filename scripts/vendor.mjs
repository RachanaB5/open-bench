// Builds site/vendor/three.js and site/js/icons.js from npm packages, and copies the font.
// The site itself has no build step: what is in site/ is what is served.
import { build } from 'vite';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
await build({ configFile: false, publicDir: false, logLevel: 'warn', build: { outDir: 'site/vendor', emptyOutDir: false, target: 'es2022', lib: { entry: 'scripts/vendor-entry.js', formats: ['es'], fileName: () => 'three.js' }, minify: true } });
const js = readFileSync('site/vendor/three.js', 'utf8');
if (!js.startsWith('/*')) writeFileSync('site/vendor/three.js', `/* three.js, copyright 2010-2026 three.js authors, MIT licence. See LICENSE-three.txt */\n${js}`);
copyFileSync('node_modules/three/LICENSE', 'site/vendor/LICENSE-three.txt');
const icons = { pause: 'pause', play: 'play', reset: 'arrow-counter-clockwise', apart: 'arrows-out-line-vertical', together: 'arrows-in-line-vertical', down: 'caret-down', copy: 'copy', check: 'check', eye: 'eye', warning: 'warning' };
writeFileSync('site/js/icons.js', `// Phosphor icons (MIT), regular weight.\nexport default ${JSON.stringify(Object.fromEntries(Object.entries(icons).map(([k, f]) => [k, readFileSync(`node_modules/@phosphor-icons/core/assets/regular/${f}.svg`, 'utf8').trim()])), null, 1)};\n`);
mkdirSync('site/fonts', { recursive: true });
for (const s of ['latin', 'latin-ext']) copyFileSync(`node_modules/@fontsource-variable/manrope/files/manrope-${s}-wght-normal.woff2`, `site/fonts/manrope-${s}.woff2`);
copyFileSync('node_modules/@fontsource-variable/manrope/LICENSE', 'site/fonts/LICENSE-manrope.txt');
