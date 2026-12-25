// The Winter Larder v0.5.0 — bot harness: exact A* solver
// certifies every par; seeded random, no-input and
// one-strategy bots must fail; depth-system ablation proves
// binding a sealed rule never eases par.
import {
  LEVELS, createRun, applyAction, legalActions, solve, rankFor, cellAt,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

// seeded RNG (tests only; the sim has no randomness)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

for (let i = 0; i < LEVELS.length; i++) {
  const level = LEVELS[i];
  const solved = solve(i);
  check(`burrow ${i + 1} BFS solver wins`, !!solved);
  check(`burrow ${i + 1} solver par certifies ${level.par}`, solved && solved.par === level.par, solved && solved.par);
  check(`burrow ${i + 1} par inside budget with slack`, level.par < level.budget);
  const run = createRun(i);
  for (const a of solved.path) applyAction(run, a);
  check(`burrow ${i + 1} solver line replays to rank S clean`,
    run.status === 'won' && rankFor(run) === 'S' && run.deliveredSpoiled === 0);
  console.log(`  burrow ${i + 1} par ${level.par} budget ${level.budget} quota ${level.quota}`);
}

// ablation: binding a depth system never eases par. Full
// ablation on I/II/IV, frost on III (frost strictly bites on
// IV: bound par 56 vs sealed 52).
for (let i = 0; i < LEVELS.length; i++) {
  for (const rule of ['breath', 'loose', 'frost']) {
    if (i >= 4) continue;
    if (i === 2 && rule !== 'frost') continue;
    const bound = solve(i, { rules: { [rule]: true } });
    check(`burrow ${i + 1} ablation ${rule}: bound par >= sealed par ${LEVELS[i].par}`,
      bound && bound.par >= LEVELS[i].par, bound && bound.par);
    console.log(`  burrow ${i + 1} ${rule} bound par ${bound && bound.par} vs sealed ${LEVELS[i].par}`);
  }
}
// At M1 data the frost never eases par and stays solvable;
// strict bite is an M4 burrow-design requirement (timing
// conflicts between shallow worms), logged in milestones.md.
check('frost bound solvable on burrow II', !!solve(1, { rules: { frost: true } }));
check('frost bound solvable on burrow III', !!solve(2, { rules: { frost: true } }));
check('frost bound strictly bites on burrow IV (56 > 52)',
  solve(3, { rules: { frost: true } }).par === 56);
// M4: VII-XII are designed for binding — sealing every rule
// again must be strictly easier on each (ablation bite), and
// the teaching burrows bite on their single live rule.
for (let i = 6; i < 12; i++) {
  const sealed = solve(i, { rules: { breath: false, loose: false, frost: false } });
  check(`burrow ${i + 1} ablation: sealed par ${sealed && sealed.par} < bound par ${LEVELS[i].par}`,
    sealed && sealed.par < LEVELS[i].par, sealed && sealed.par);
  console.log(`  burrow ${i + 1} sealed par ${sealed && sealed.par} vs bound ${LEVELS[i].par}`);
}

// random bot clears ~0%
for (let i = 0; i < LEVELS.length; i++) {
  const rand = rng(1234 + i);
  let clears = 0;
  const trials = 4000;
  for (let t = 0; t < trials; t++) {
    const run = createRun(i);
    while (run.status === 'playing') {
      const acts = legalActions(run).filter((a) => a.type !== 'wait');
      if (!acts.length) break;
      applyAction(run, acts[Math.floor(rand() * acts.length)]);
    }
    if (run.status === 'won') clears++;
  }
  const pct = (clears / trials) * 100;
  console.log(`  burrow ${i + 1} random bot clear ${pct.toFixed(2)}% (${clears}/${trials})`);
  check(`burrow ${i + 1} random bot clears ~0%`, pct < 1, pct);
}

// one-strategy bots: always dig toward nearest worm (never
// unload until full, greedy Manhattan, no route planning),
// no-input, and never-unload-early.
function nearestWormBot(i, unloadWhenFullOnly) {
  const run = createRun(i);
  let guard = 0;
  while (run.status === 'playing' && guard++ < 500) {
    const atLarder = run.pos.x === run.larder.x && run.pos.y === run.larder.y;
    if (atLarder && run.carried.length &&
        (!unloadWhenFullOnly || run.carried.length >= 3 ||
         run.delivered + run.carried.length >= run.level.quota)) {
      applyAction(run, { type: 'unload' });
      continue;
    }
    // target: larder if pouches full, else nearest worm cell
    let target = run.larder;
    if (run.carried.length < 3) {
      let best = 1e9;
      for (let y = 0; y < run.h; y++) for (let x = 0; x < run.w; x++) {
        if (cellAt(run, x, y) !== 'W') continue;
        const d = Math.abs(x - run.pos.x) + Math.abs(y - run.pos.y);
        if (d < best) { best = d; target = { x, y }; }
      }
    }
    // greedy step reducing Manhattan distance; dig if needed
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ dx, dy, d: Math.abs(run.pos.x + dx - target.x) + Math.abs(run.pos.y + dy - target.y) }))
      .sort((a, b) => a.d - b.d);
    let moved = false;
    for (const o of options) {
      if (applyAction(run, { type: 'move', dx: o.dx, dy: o.dy }).ok) { moved = true; break; }
    }
    if (!moved) applyAction(run, { type: 'wait' });
  }
  return run;
}
for (let i = 0; i < LEVELS.length; i++) {
  check(`burrow ${i + 1} always-dig-nearest bot fails`, nearestWormBot(i, false).status !== 'won');
  const idle = createRun(i);
  while (idle.status === 'playing') applyAction(idle, { type: 'wait' });
  check(`burrow ${i + 1} no-input bot fails`, idle.status === 'lost');
  if (LEVELS[i].quota > 3) {
    check(`burrow ${i + 1} never-unload-early bot fails (quota not a pouch multiple)`,
      nearestWormBot(i, true).status !== 'won');
  }
}

console.log(`bot: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
