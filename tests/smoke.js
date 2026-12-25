// The Winter Larder v0.4.0 — sim smoke tests: dig/pouch/store,
// named free denials, ranks, and the three depth systems
// (breath / loose soil / frost front) defined and exercised
// here while sealed in the shipped burrows.
import {
  VERSION, LEVELS, POUCH_CAP, createRun, applyAction, rankFor, solve, cellAt,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}
const move = (dx, dy) => ({ type: 'move', dx, dy });

check('version 0.4.0', VERSION === '0.4.0', VERSION);
check('twelve burrows', LEVELS.length === 12);
check('quotas 3/4/5/6/7/8/7/8/8/8/8/8', LEVELS.map((l) => l.quota).join('/') === '3/4/5/6/7/8/7/8/8/8/8/8');
check('pars certified 23/42/44/52/63/73/73/75/77/80/82/85', LEVELS.map((l) => l.par).join('/') === '23/42/44/52/63/73/73/75/77/80/82/85');
check('budgets par+6', LEVELS.every((l) => l.budget === l.par + 6));
check('rules sealed I-VI', LEVELS.slice(0, 6).every((l) => !l.rules.breath && !l.rules.loose && !l.rules.frost));
check('VII breath alone, VIII loose alone, IX frost alone',
  LEVELS[6].rules.breath && !LEVELS[6].rules.loose && !LEVELS[6].rules.frost &&
  !LEVELS[7].rules.breath && LEVELS[7].rules.loose && !LEVELS[7].rules.frost &&
  !LEVELS[8].rules.breath && !LEVELS[8].rules.loose && LEVELS[8].rules.frost);
check('X-XII all three rules live', LEVELS.slice(9).every((l) => l.rules.breath && l.rules.loose && l.rules.frost));
check('burrows carry depth-system data', LEVELS.every((l) =>
  l.breathMax > 0 && l.frostEvery > 0 &&
  l.grid.join('').includes('o') || l === LEVELS[0]));
check('vent present from burrow II on', LEVELS.slice(1).every((l) => l.grid.join('').includes('v')));
check('loose plugs present from burrow II on', LEVELS.slice(1).every((l) => l.grid.join('').includes('o')));
check('worms >= quota everywhere', LEVELS.every((l) =>
  (l.grid.join('').match(/W/g) || []).length >= l.quota));
check('grids rectangular', LEVELS.every((l) => l.grid.every((r) => r.length === l.grid[0].length)));
check('one larder + one start per burrow', LEVELS.every((l) => {
  const g = l.grid.join('');
  return (g.match(/L/g) || []).length === 1 && (g.match(/M/g) || []).length === 1;
}));

// --- core verb on burrow I ---
{
  const run = createRun(0);
  check('mole starts in tunnel', cellAt(run, run.pos.x, run.pos.y) === '.');
  const denyPacked = applyAction(run, move(0, 1));
  check('packed earth denied by name', !denyPacked.ok && /Packed earth/.test(denyPacked.reason), denyPacked.reason);
  check('denial is free', run.moves === 0);
  const denyUnload = applyAction(run, { type: 'unload' });
  check('unload away from larder denied', !denyUnload.ok && /larder chamber/.test(denyUnload.reason));
  check('denial still free', run.moves === 0);
  // walk east along the bottom tunnel, dig the plug, pouch the worm
  for (let i = 0; i < 3; i++) applyAction(run, move(1, 0));
  const dig = applyAction(run, move(1, 0));
  check('digging a soil plug opens it', dig.ok && dig.event.type === 'dig' && dig.event.was === 's');
  check('dug plug stays dug', cellAt(run, run.pos.x, run.pos.y) === '.');
  const pouch = applyAction(run, move(1, 0));
  check('digging a worm pouches it', pouch.ok && pouch.event.worm === 'good' && run.carried.length === 1);
  check('moves counted', run.moves === 5, run.moves);
}
// full cheeks denial
{
  const run = createRun(0);
  run.carried = ['good', 'good', 'good'];
  run.pos = { x: 5, y: 3 }; // dug plug cell, worm at (6,3)
  run.cells[3 * run.w + 5] = '.';
  const res = applyAction(run, move(1, 0));
  check('full cheeks denied by name', !res.ok && /pouches are full/.test(res.reason), res.reason);
  check('full-cheeks denial free', run.moves === 0);
}
// unload empty at larder
{
  const run = createRun(0);
  run.pos = { ...run.larder };
  const res = applyAction(run, { type: 'unload' });
  check('empty pouches denied by name', !res.ok && /pouches are empty/.test(res.reason));
}
// solver line wins burrow I at par, rank S
{
  const solved = solve(0);
  check('burrow I solver par 23', solved && solved.par === 23, solved && solved.par);
  const run = createRun(0);
  for (const a of solved.path) applyAction(run, a);
  check('solver line wins', run.status === 'won' && run.delivered === 3);
  check('rank S at par clean', rankFor(run) === 'S');
}
// waiting out the budget loses
{
  const run = createRun(0);
  while (run.status === 'playing') applyAction(run, { type: 'wait' });
  check('waiting forever loses (first snow)', run.status === 'lost' && /first snow/.test(run.loseReason));
}
// rank bands + spoiled cap
{
  const run = createRun(0);
  run.status = 'won'; run.moves = run.level.par;
  check('rank S at par', rankFor(run) === 'S');
  run.deliveredSpoiled = 1;
  check('spoiled caps S to A', rankFor(run) === 'A');
  run.deliveredSpoiled = 0; run.moves = run.level.par + 3;
  check('rank A within par+3', rankFor(run) === 'A');
  run.moves = run.level.par + 4;
  check('rank B beyond', rankFor(run) === 'B');
}

// --- depth systems, exercised bound ---
// breath: drains, vent refills, zero breath refuses digging
{
  const run = createRun(1, { rules: { breath: true }, budget: 999 });
  const before = run.breath;
  applyAction(run, move(1, 0));
  check('bound breath drains underground', run.breath === before - 1);
  run.pos = { x: 4, y: 3 }; // the vent
  applyAction(run, { type: 'wait' });
  check('vent refills breath', run.breath === run.level.breathMax);
  run.breath = 0;
  run.pos = { x: 6, y: 3 }; // beside plug at (7,3)? grid row3: #M..v..sW##
  const res = applyAction(run, move(1, 0));
  check('zero breath refuses digging by name', !res.ok && /Out of breath/.test(res.reason), res.reason);
  const sealed = createRun(1, { budget: 999 });
  sealed.pos = { x: 6, y: 3 };
  check('sealed breath never refuses', applyAction(sealed, move(1, 0)).ok);
}
// loose soil: falls into open tunnel below when bound and
// settles as rubble — two digs to clear
{
  const run = createRun(1, { rules: { loose: true }, budget: 999 });
  check('loose plug placed', cellAt(run, 6, 4) === 'o');
  applyAction(run, { type: 'wait' });
  check('bound loose soil falls and settles as rubble',
    cellAt(run, 6, 4) === '.' && cellAt(run, 6, 5) === 'r',
    `${cellAt(run, 6, 4)}/${cellAt(run, 6, 5)}`);
  run.pos = { x: 5, y: 5 };
  const crack = applyAction(run, move(1, 0));
  check('first rubble dig cracks it, mole stays',
    crack.ok && crack.event.type === 'dig-rubble' && run.pos.x === 5 && cellAt(run, 6, 5) === 'R');
  const through = applyAction(run, move(1, 0));
  check('second rubble dig clears through',
    through.ok && run.pos.x === 6 && cellAt(run, 6, 5) === '.');
  const sealed = createRun(1, { budget: 999 });
  applyAction(sealed, { type: 'wait' });
  check('sealed loose soil stays', cellAt(sealed, 6, 4) === 'o');
  // VIII: corridor-mouth slumps land as rubble on the first move
  const viii = createRun(7, { budget: 999 });
  applyAction(viii, { type: 'wait' });
  // plugs fall through the holes the plugs below left, so
  // rubble stacks down the corridor-mouth column
  check('VIII mouths slump to rubble',
    cellAt(viii, 2, 5) === 'r' && cellAt(viii, 2, 6) === 'r' && cellAt(viii, 2, 7) === 'r',
    `${cellAt(viii, 2, 5)}/${cellAt(viii, 2, 6)}/${cellAt(viii, 2, 7)}`);
}
// frost front: rows advance; worm dug from frosted row spoils
{
  const run = createRun(0, { rules: { frost: true }, budget: 999 });
  for (let i = 0; i < run.level.frostEvery; i++) applyAction(run, { type: 'wait' });
  check('frost takes row 1 on cadence', run.frostRow === 1, run.frostRow);
  run.pos = { x: 5, y: 1 };
  run.cells[1 * run.w + 5] = '.';
  applyAction(run, move(1, 0)); // dig plug (6,1)
  const res = applyAction(run, move(1, 0)); // dig worm (7,1), frosted row
  check('frosted worm spoils', res.ok && res.event.worm === 'spoiled' && run.carried[0] === 'spoiled');
  const sealed = createRun(0, { budget: 999 });
  for (let i = 0; i < 20; i++) applyAction(sealed, { type: 'wait' });
  check('sealed frost never advances', sealed.frostRow === 0);
}
// spoiled over allowance loses on delivery
{
  const run = createRun(2, { budget: 999 }); // allowance 0
  run.pos = { ...run.larder };
  run.carried = ['spoiled'];
  applyAction(run, { type: 'unload' });
  check('spoiled over allowance loses', run.status === 'lost' && /frozen/.test(run.loseReason));
}

console.log(`smoke: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
