// The Winter Larder v0.4.0 — headless render check: seed-packet
// menu, burrow play, named denials, solver-line win, pause,
// settings persistence, deep links, size sweep screenshots.
import { launchGame, makeChecker } from './browser-harness.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { solve } from '../physics.js';

const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/screenshots');
const { check, summary } = makeChecker('render-check');
const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
const state = () => page.evaluate(() => window.__larder.state());
async function shot(name) {
  const ok = await game.shot(path.join(SHOTS, name));
  check(`screenshot ${name} captured`, ok);
}
try {
  await game.goto();
  let s = await state();
  check('hook reports version 0.4.0', await page.evaluate(() => window.__larder.version) === '0.4.0');
  check('menu first', s.screen === 'menu', s.screen);
  check('menu title visible', await page.locator('#menu-board h1').isVisible());
  check('twelve seed packets', await page.locator('#menu-cards .packet').count() === 12);
  check('burrow I open, rest sealed until stocked',
    await page.locator('#menu-cards .packet.sealed').count() === 11);
  check('sealed rule chips on menu', await page.locator('#menu-chips .chip').count() === 3);
  await shot('menu-1280x720.png');

  // start burrow I from the menu
  await page.click('#btn-start');
  await page.waitForTimeout(400);
  s = await state();
  check('burrow I starts in play', s.screen === 'play' && s.level === 1, JSON.stringify(s));
  check('sealed chips in HUD', await page.locator('#hud-chips .chip').count() === 3);
  await shot('burrow1-1280x720.png');

  // named denial is free: dig packed earth below start
  await page.keyboard.press('s');
  await page.waitForTimeout(200);
  s = await state();
  check('packed earth denied, no move spent', s.moves === 0, s.moves);
  check('denial toast named', /Packed earth/.test(await page.locator('#toast').textContent()));

  // play the solver line with real keys + Enter
  const { path: line } = solve(0);
  const keyFor = (a) => a.type === 'unload' ? 'Enter'
    : a.type === 'wait' ? '.'
    : a.dx === 1 ? 'd' : a.dx === -1 ? 'a' : a.dy === 1 ? 's' : 'w';
  for (const a of line.slice(0, 6)) { await page.keyboard.press(keyFor(a)); await page.waitForTimeout(90); }
  s = await state();
  check('mid-dig: worm pouched', s.carried.length >= 1, JSON.stringify(s.carried));
  await shot('burrow1-digging-1280x720.png');
  for (const a of line.slice(6)) { await page.keyboard.press(keyFor(a)); await page.waitForTimeout(90); }
  await page.waitForTimeout(900);
  s = await state();
  check('burrow I stocked at par 23, rank S', s.status === 'won' && s.moves === 23 && s.rank === 'S',
    JSON.stringify(s));
  check('settled overlay visible', await page.locator('#settled').isVisible());
  await shot('win-1280x720.png');

  // next burrow, pause/resume, restart, menu
  await page.click('#btn-next');
  await page.waitForTimeout(400);
  s = await state();
  check('burrow II starts', s.screen === 'play' && s.level === 2 && s.quota === 4);
  await shot('burrow2-1280x720.png');
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  check('pause overlay shows', await page.locator('#paused').isVisible());
  await page.click('#btn-resume');
  await page.waitForTimeout(200);
  check('resume hides pause', !(await page.locator('#paused').isVisible()));
  await page.keyboard.press('d');
  await page.keyboard.press('r');
  await page.waitForTimeout(200);
  s = await state();
  check('R restarts free', s.moves === 0 && s.level === 2);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  s = await state();
  check('Esc returns to seed packets', s.screen === 'menu');
  check('paw-stamp on burrow I packet', await page.locator('#menu-cards .pkt-stamp').count() >= 1);

  // settings persist
  await page.check('#set-shake');
  await page.check('#set-flash');
  await page.waitForTimeout(150);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('winter-larder-settings')));
  check('settings persist (reduce shake + flashing)', saved.shake === true && saved.flash === true);
  await page.uncheck('#set-shake');
  await page.uncheck('#set-flash');

  // deep link burrow III + fail state by waiting out the snow
  await game.goto('?level=3&unlock=1');
  await page.waitForTimeout(500);
  s = await state();
  check('burrow III deep link starts, par 44', s.screen === 'play' && s.level === 3 && s.par === 44);
  await shot('burrow3-1280x720.png');
  await page.evaluate(() => { for (let i = 0; i < 60; i++) window.__larder.act({ type: 'wait' }); });
  await page.waitForTimeout(900);
  s = await state();
  check('waited out: lost to first snow', s.status === 'lost');
  check('lost overlay visible', await page.locator('#settled').isVisible());
  await shot('lost3-1280x720.png');

  // deep link burrow XII (combined rules climax) + IV capture
  await game.goto('?level=12&unlock=1');
  await page.waitForTimeout(500);
  s = await state();
  check('burrow XII deep link starts, par 85 quota 8, all rules live',
    s.screen === 'play' && s.level === 12 && s.par === 85 && s.quota === 8 &&
    s.rules.breath && s.rules.loose && s.rules.frost, JSON.stringify(s));
  check('XII breath + frost HUD readouts visible',
    await page.locator('#hud-breath').isVisible() && await page.locator('#hud-frost').isVisible());
  check('XII all three chips live', await page.locator('#hud-chips .chip.live').count() === 3);
  await shot('burrow12-1280x720.png');
  await game.goto('?level=4&unlock=1');
  await page.waitForTimeout(500);
  s = await state();
  check('burrow 4 deep link starts', s.screen === 'play' && s.level === 4, JSON.stringify(s));
  await shot('burrow4-1280x720.png');

  // VII breath alone: chip live, breath drains underground
  await game.goto('?level=7&unlock=1');
  await page.waitForTimeout(500);
  s = await state();
  check('VII breath alone live', s.rules.breath && !s.rules.loose && !s.rules.frost, JSON.stringify(s.rules));
  check('VII one live chip', await page.locator('#hud-chips .chip.live').count() === 1);
  const breath0 = s.breath;
  await page.keyboard.press('d');
  await page.waitForTimeout(250);
  s = await state();
  check('VII breath drains on a step', s.breath === breath0 - 1, `${breath0} -> ${s.breath}`);
  await shot('burrow7-1280x720.png');

  // VIII loose alone: first step slumps the mouth plugs to rubble
  await game.goto('?level=8&unlock=1');
  await page.waitForTimeout(500);
  s = await state();
  check('VIII loose alone live', !s.rules.breath && s.rules.loose && !s.rules.frost, JSON.stringify(s.rules));
  await page.keyboard.press('.');
  await page.waitForTimeout(350);
  check('VIII collapse toast named', /slumped/.test(await page.locator('#toast').textContent()));
  await shot('burrow8-1280x720.png');

  // IX frost alone: frost readout counts down to the next row
  await game.goto('?level=9&unlock=1');
  await page.waitForTimeout(500);
  s = await state();
  check('IX frost alone live', !s.rules.breath && !s.rules.loose && s.rules.frost, JSON.stringify(s.rules));
  check('IX frost HUD visible', await page.locator('#hud-frost').isVisible());
  for (let i = 0; i < 9; i++) { await page.keyboard.press('.'); await page.waitForTimeout(60); }
  await page.waitForTimeout(300);
  s = await state();
  check('IX frost took row 1 after nine moves', s.frostRow === 1, s.frostRow);
  await shot('burrow9-1280x720.png');

  check('no console/page errors', game.errors.length === 0, game.errors.join('; '));
} finally {
  await game.close();
}

// size sweep
for (const [w, h, name] of [[2560, 1080, 'burrow1-2560x1080.png'], [1080, 2340, 'menu-1080x2340.png']]) {
  const g2 = await launchGame({ width: w, height: h });
  try {
    await g2.goto(name.startsWith('menu') ? '' : '?level=1&unlock=1');
    await g2.page.waitForTimeout(700);
    const ok = await g2.shot(path.join(SHOTS, name));
    check(`screenshot ${name} captured`, ok);
    check(`no errors at ${w}x${h}`, g2.errors.length === 0, g2.errors.join('; '));
  } finally { await g2.close(); }
}
summary();
