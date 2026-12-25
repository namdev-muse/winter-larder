// The Winter Larder v0.1.0 — pure deterministic sim.
// No DOM, no canvas, no Math.random: dig rules, named denials,
// ranks, and the three depth systems (breath, loose-soil
// collapse, frost front) defined and unit-tested here, sealed
// in the UI until M4 unseals them burrow by burrow.
export const VERSION = '0.1.0';

export const POUCH_CAP = 3;

// Grid legend:
//   # packed earth (never diggable)   . open tunnel
//   L larder chamber (store here)     M mole start (tunnel)
//   s soil plug (diggable)            W worm in soil (diggable)
//   o loose soil plug (diggable; falls when bound, M4)
//   v air vent tunnel (refills breath when bound, M4)
export const LEVELS = [
  {
    name: 'The First Digging',
    quota: 3, par: 23, budget: 29, spoiledAllowance: 1,
    breathMax: 16, frostEvery: 9,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Dig through the soil plugs with WASD or clicks, pouch each worm, then stand in the larder and press Enter to store the load.',
    grid: [
      '##########',
      '#L...#sW##',
      '#.##.#s###',
      '#M...sW###',
      '######sW##',
      '##########',
    ],
  },
  {
    name: 'The Long Haul Home',
    quota: 4, par: 42, budget: 48, spoiledAllowance: 1,
    breathMax: 18, frostEvery: 8,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Four worms will not fit one pouch-load — haul three home, then come back for the last.',
    grid: [
      '###########',
      '#L....#sW##',
      '#.####.#s##',
      '#M..v..sW##',
      '#.####o#W##',
      '#......sW##',
      '#.####sW###',
      '###########',
    ],
  },
  {
    name: "The Mole's Round",
    quota: 5, par: 44, budget: 50, spoiledAllowance: 0,
    breathMax: 20, frostEvery: 8,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Seven worms sleep in the plugs and the larder wants five — choose your route; every plug you open stays open.',
    grid: [
      '############',
      '#L....#sW###',
      '#.####.#sv##',
      '#M..o..sW###',
      '#.####sW####',
      '#.....sW####',
      '#.####sW####',
      '#.....sW####',
      '############',
    ],
  },
];

export function parseLevel(level) {
  const h = level.grid.length;
  const w = level.grid[0].length;
  const cells = [];
  let start = null;
  let larder = null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = level.grid[y][x];
      cells.push(c === 'M' ? '.' : c);
      if (c === 'M') start = { x, y };
      if (c === 'L') larder = { x, y };
    }
  }
  return { w, h, cells, start, larder };
}

export function createRun(levelIndex, opts = {}) {
  const level = LEVELS[levelIndex];
  const { w, h, cells, start, larder } = parseLevel(level);
  return {
    levelIndex,
    level,
    w, h,
    cells: cells.slice(),
    pos: { ...start },
    larder,
    carried: [], // 'good' | 'spoiled'
    delivered: 0,
    deliveredSpoiled: 0,
    moves: 0,
    budget: opts.budget ?? level.budget,
    rules: { ...level.rules, ...(opts.rules || {}) },
    breath: level.breathMax,
    frostRow: 0,
    status: 'playing', // 'won' | 'lost'
    loseReason: null,
    lastEvent: null,
  };
}

export function cloneRun(run) {
  return {
    ...run,
    cells: run.cells.slice(),
    pos: { ...run.pos },
    carried: run.carried.slice(),
    rules: { ...run.rules },
  };
}

const idx = (run, x, y) => y * run.w + x;
export const cellAt = (run, x, y) =>
  (x < 0 || y < 0 || x >= run.w || y >= run.h) ? '#' : run.cells[idx(run, x, y)];

export function rankFor(run) {
  if (run.status !== 'won') return null;
  let rank = run.moves <= run.level.par ? 'S'
    : run.moves <= run.level.par + 3 ? 'A' : 'B';
  if (run.deliveredSpoiled > 0 && rank === 'S') rank = 'A';
  return rank;
}

function settle(run, event) {
  run.moves += 1;
  // Breath: drains underground, refills at a vent or the larder.
  if (run.rules.breath) {
    const here = cellAt(run, run.pos.x, run.pos.y);
    if (here === 'v' || here === 'L') run.breath = run.level.breathMax;
    else run.breath = Math.max(0, run.breath - 1);
  }
  // Frost front: a row at a time down from the grass.
  if (run.rules.frost) {
    run.frostRow = Math.min(run.h, Math.floor(run.moves / run.level.frostEvery));
  }
  // Loose soil: falls one cell into open tunnel below (never
  // onto the mole), repeatedly until it rests.
  if (run.rules.loose) {
    let fell = true;
    let guard = 0;
    while (fell && guard++ < 64) {
      fell = false;
      for (let y = run.h - 2; y >= 0; y--) {
        for (let x = 0; x < run.w; x++) {
          if (run.cells[idx(run, x, y)] !== 'o') continue;
          const below = run.cells[idx(run, x, y + 1)];
          const moleBelow = run.pos.x === x && run.pos.y === y + 1;
          if (below === '.' && !moleBelow) {
            run.cells[idx(run, x, y)] = '.';
            run.cells[idx(run, x, y + 1)] = 'o';
            fell = true;
            event.collapsed = (event.collapsed || 0) + 1;
          }
        }
      }
    }
  }
  if (run.delivered >= run.level.quota) {
    run.status = 'won';
  } else if (run.deliveredSpoiled > run.level.spoiledAllowance) {
    run.status = 'lost';
    run.loseReason = 'Too many frozen worms in the larder.';
  } else if (run.moves >= run.budget) {
    run.status = 'lost';
    run.loseReason = 'The first snow sealed the burrow.';
  }
  run.lastEvent = event;
  return { ok: true, event };
}

const deny = (reason) => ({ ok: false, reason });

// Apply one action. Denials are named and free: no move spent,
// nothing changes. Returns { ok, event } or { ok:false, reason }.
export function applyAction(run, action) {
  if (run.status !== 'playing') return deny('The burrow is settled — restart to dig again.');
  if (action.type === 'wait') {
    return settle(run, { type: 'wait' });
  }
  if (action.type === 'unload') {
    if (run.pos.x !== run.larder.x || run.pos.y !== run.larder.y) {
      return deny('Only the larder chamber stores worms — haul them home first.');
    }
    if (run.carried.length === 0) {
      return deny('Your cheek pouches are empty — nothing to store.');
    }
    const good = run.carried.filter((c) => c === 'good').length;
    const spoiled = run.carried.length - good;
    run.delivered += good;
    run.deliveredSpoiled += spoiled;
    run.carried = [];
    return settle(run, { type: 'unload', good, spoiled });
  }
  if (action.type === 'move') {
    const { dx, dy } = action;
    const nx = run.pos.x + dx;
    const ny = run.pos.y + dy;
    if (nx < 0 || ny < 0 || nx >= run.w || ny >= run.h) {
      return deny('That way is beyond the burrow wall.');
    }
    const target = run.cells[idx(run, nx, ny)];
    if (target === '#') {
      return deny('Packed earth — no claw gets through that.');
    }
    if (target === 's' || target === 'o' || target === 'W') {
      if (target === 'W' && run.carried.length >= POUCH_CAP) {
        return deny('Your cheek pouches are full — haul them to the larder.');
      }
      if (run.rules.breath && run.breath <= 0) {
        return deny('Out of breath — find an air vent before digging on.');
      }
      run.cells[idx(run, nx, ny)] = '.';
      run.pos = { x: nx, y: ny };
      const event = { type: 'dig', x: nx, y: ny, was: target };
      if (target === 'W') {
        const frozen = run.rules.frost && run.frostRow > 0 && ny <= run.frostRow;
        run.carried.push(frozen ? 'spoiled' : 'good');
        event.worm = frozen ? 'spoiled' : 'good';
      }
      return settle(run, event);
    }
    // Open tunnel, vent or larder: walk.
    run.pos = { x: nx, y: ny };
    return settle(run, { type: 'walk', x: nx, y: ny });
  }
  return deny('The mole does not know that trick.');
}

export function legalActions(run) {
  if (run.status !== 'playing') return [];
  const acts = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const probe = cloneRun(run);
    if (applyAction(probe, { type: 'move', dx, dy }).ok) {
      acts.push({ type: 'move', dx, dy });
    }
  }
  const probe = cloneRun(run);
  if (applyAction(probe, { type: 'unload' }).ok) acts.push({ type: 'unload' });
  acts.push({ type: 'wait' });
  return acts;
}

function stateKey(run) {
  return [
    run.pos.x, run.pos.y,
    run.cells.join(''),
    run.carried.join(','),
    run.delivered, run.deliveredSpoiled,
    run.rules.frost ? run.frostRow : '',
  ].join('|');
}

// Exact BFS solver (tests + par certification). Returns
// { par, path } for the fewest moves that store the quota, or
// null. Budget is ignored; par is the optimum.
export function solve(levelIndex, opts = {}) {
  const start = createRun(levelIndex, { ...opts, budget: 9999 });
  if (start.delivered >= start.level.quota) return { par: 0, path: [] };
  // Dominance: BFS visits in move order, so a state revisited
  // with no more breath than a previous visit is dominated.
  const seen = new Map([[stateKey(start), start.breath]]);
  let queue = [{ run: start, path: [] }];
  while (queue.length) {
    const next = [];
    for (const { run, path } of queue) {
      for (const action of legalActions(run)) {
        if (action.type === 'wait' && !run.rules.frost) continue;
        const child = cloneRun(run);
        child.budget = 9999;
        const res = applyAction(child, action);
        if (!res.ok || child.status === 'lost') continue;
        const childPath = [...path, action];
        if (child.status === 'won') return { par: childPath.length, path: childPath };
        const key = stateKey(child);
        if (!seen.has(key) || seen.get(key) < child.breath) {
          seen.set(key, child.breath);
          next.push({ run: child, path: childPath });
        }
      }
    }
    queue = next;
  }
  return null;
}
