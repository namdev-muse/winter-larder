// The Winter Larder v0.5.0 — capture menu + active-play shots
// into docs/screenshots/ for README + eye inspection.
import { launchGame } from './browser-harness.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/screenshots');
const game = await launchGame({ width: 1280, height: 720 });
try {
  await game.goto();
  await game.page.waitForTimeout(900);
  await game.shot(path.join(SHOTS, 'menu-1280x720.png'));
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    await game.goto(`?level=${n}&unlock=1`);
    await game.page.waitForTimeout(700);
    if (n === 8) { // let the loose mouths slump to rubble
      await game.page.keyboard.press('.');
      await game.page.waitForTimeout(450);
    }
    await game.shot(path.join(SHOTS, `burrow${n}-1280x720.png`));
  }
  // motion sequence: approach -> dig lunge -> worm pouched
  await game.goto('?level=1&unlock=1');
  await game.page.waitForTimeout(600);
  for (const k of ['d', 'd', 'd']) { await game.page.keyboard.press(k); await game.page.waitForTimeout(160); }
  await game.shot(path.join(SHOTS, 'motion-1-approach.png'));
  await game.page.keyboard.press('d');
  await game.page.waitForTimeout(140);
  await game.shot(path.join(SHOTS, 'motion-2-dig.png'));
  await game.page.keyboard.press('d');
  await game.page.waitForTimeout(500);
  await game.shot(path.join(SHOTS, 'motion-3-pouched.png'));
  console.log('screenshots: done, errors=' + game.errors.length);
} finally { await game.close(); }
