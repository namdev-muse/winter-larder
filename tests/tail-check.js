// The Winter Larder v0.5.0 — tail check: shipped files, version
// strings, cache-busts, no placeholder text, sim purity.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'README.md',
  'docs/DEVLOG.md', 'favicon.svg', 'LICENSE', 'package.json']) {
  check(`ships ${f}`, fs.existsSync(path.join(ROOT, f)));
}
const pkg = JSON.parse(read('package.json'));
check('package version 0.5.0', pkg.version === '0.5.0', pkg.version);
const index = read('index.html');
check('style cache-bust 0.5.0', index.includes('style.css?v=0.5.0'));
check('game cache-bust 0.5.0', index.includes('game.js?v=0.5.0'));
check('title present', index.includes('The Winter'));
check('sealed chips rendered by game.js', read('game.js').includes('chip'));
const game = read('game.js');
check('game.js header version 0.5.0', game.includes('Winter Larder v0.5.0'));
check('physics import cache-bust 0.5.0', game.includes('physics.js?v=0.5.0'));
check('test hook window.__larder', game.includes('window.__larder'));
check('deep links supported', game.includes("params.get('level')") && game.includes("params.get('unlock')"));
check('DPR capped at 2', game.includes('Math.min(2, window.devicePixelRatio'));
const physics = read('physics.js');
check('physics header version 0.5.0', physics.includes('Winter Larder v0.5.0'));
check('physics VERSION 0.5.0', physics.includes("VERSION = '0.5.0'"));
check('sim has no DOM', !/document|window|canvas/i.test(physics.replace(/\/\/.*$/gm, '')));
check('sim has no Math.random', !physics.replace(/\/\/.*$/gm, '').includes('Math.random'));
check('README play link', read('README.md').includes('https://namdev-muse.github.io/winter-larder/'));
check('README lists burrows', read('README.md').includes('The First Digging') && read('README.md').includes('The First Snow'));
check('README names the depth rules', /breath/i.test(read('README.md')) &&
  /loose soil/i.test(read('README.md')) && /frost/i.test(read('README.md')));
check('DEVLOG has v0.1.0, v0.2.0, v0.4.0 and v0.5.0 entries', read('docs/DEVLOG.md').includes('v0.1.0') && read('docs/DEVLOG.md').includes('v0.2.0') && read('docs/DEVLOG.md').includes('v0.4.0') && read('docs/DEVLOG.md').includes('v0.5.0'));
check('LICENSE is MIT', read('LICENSE').includes('MIT License'));
for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'README.md', 'docs/DEVLOG.md']) {
  const text = read(f);
  check(`no placeholder text in ${f}`, !/lorem|TODO|placeholder/i.test(text));
}
console.log(`tail-check: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
