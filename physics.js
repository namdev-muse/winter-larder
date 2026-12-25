// The Winter Larder v0.3.0 — pure deterministic sim.
// No DOM, no canvas, no Math.random: dig rules, named denials,
// ranks, and the three depth systems (breath, loose-soil
// collapse, frost front) defined and unit-tested here, sealed
// in the UI until M4 unseals them burrow by burrow.
export const VERSION = '0.3.0';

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
  {
    name: 'The Deep Pockets',
    quota: 6, par: 52, budget: 58, spoiledAllowance: 1,
    breathMax: 18, frostEvery: 10,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Six worms and every one counts. Some sleep behind two plugs — count the digging before you commit your cheeks.',
    grid: [
      '############',
      '#L.....ssW##',
      '#.####.##W##',
      '#M..v..sW###',
      '#.###o.#sW##',
      '#......sW###',
      '#.####sW####',
      '############',
    ],
  },
  {
    name: 'The Cold Pantry',
    quota: 7, par: 63, budget: 69, spoiledAllowance: 0,
    breathMax: 20, frostEvery: 9,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Eight worms sleep here and the larder wants seven — leave the meanest pocket sleeping, and mind the order of your three hauls.',
    grid: [
      '###########',
      '#L....ssW##',
      '#.###.##W##',
      '#M.v..sW###',
      '#.##o.#sW##',
      '#.....ssW##',
      '#.###.#sW##',
      '#.....sW###',
      '#.###sW####',
      '###########',
    ],
  },
  {
    name: 'The Long Store',
    quota: 8, par: 73, budget: 79, spoiledAllowance: 0,
    breathMax: 22, frostEvery: 8,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Every worm counts and the grass is already white at the edges — plan all three hauls before the first dig.',
    grid: [
      '############',
      '#L.....ssW##',
      '#.####.##W##',
      '#M..v..sW###',
      '#.###o.#sW##',
      '#......ssW##',
      '#.####.#sW##',
      '#......sW###',
      '#.####sW####',
      '############',
    ],
  },
  {
    name: 'The Air Shafts',
    quota: 7, par: 69, budget: 75, spoiledAllowance: 1,
    breathMax: 8, frostEvery: 10,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Root chimneys breathe sweet air into the deep rows — the sealed Breath packet opens here next. Mind how far the deep pockets sit from a vent.',
    grid: [
      '############',
      '#L.....ssW##',
      '#.####.##W##',
      '#M..v..sW###',
      '#.###o.#sW##',
      '#......sW###',
      '#.####sW####',
      '#....v.sW###',
      '############',
    ],
  },
  {
    name: 'The Loose Earth',
    quota: 8, par: 73, budget: 79, spoiledAllowance: 0,
    breathMax: 20, frostEvery: 9,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Pale sandy plugs trickle grains — the sealed Loose soil packet opens here next. Note which tunnels run beneath them.',
    grid: [
      '############',
      '#L.....ssW##',
      '#.####.##W##',
      '#M..v..sW###',
      '#.##oo.#sW##',
      '#......ssW##',
      '#.####.#sW##',
      '#..o...sW###',
      '#.####sW####',
      '############',
    ],
  },
  {
    name: 'The Frost Line',
    quota: 8, par: 73, budget: 79, spoiledAllowance: 1,
    breathMax: 20, frostEvery: 9,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Frost is coming down the rows from the grass — the sealed Frost front packet opens here next. Shallow worms will not wait forever.',
    grid: [
      '############',
      '#L....ssW###',
      '#.####.#sW##',
      '#M..v..sW###',
      '#.###o.#sW##',
      '#......ssW##',
      '#.####.#sW##',
      '#......sW###',
      '#.####sW####',
      '############',
    ],
  },
  {
    name: 'The Far Larder',
    quota: 8, par: 73, budget: 79, spoiledAllowance: 0,
    breathMax: 18, frostEvery: 8,
    rules: { breath: false, loose: false, frost: false },
    hint: 'The larder sits at the far end of this burrow and every pocket faces the other way — haul home against your habits.',
    grid: [
      '############',
      '##Wss.....L#',
      '##W##.####.#',
      '###Ws..v..M#',
      '##Ws#.o###.#',
      '##Wss......#',
      '##Ws#.####.#',
      '###Ws......#',
      '####Ws####.#',
      '############',
    ],
  },
  {
    name: 'The Ninth Worm',
    quota: 8, par: 73, budget: 79, spoiledAllowance: 0,
    breathMax: 20, frostEvery: 8,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Nine worms sleep here and the larder wants eight — leave the meanest pocket sleeping, whichever end of the burrow it hides in.',
    grid: [
      '############',
      '#L.....ssW##',
      '#.####.##W##',
      '#M..v..sW###',
      '#.###o.#sW##',
      '#......ssW##',
      '#.####.#sW##',
      '#..v...sW###',
      '#.####sW####',
      '#.....sW####',
      '############',
    ],
  },
  {
    name: 'The First Snow',
    quota: 8, par: 73, budget: 79, spoiledAllowance: 0,
    breathMax: 18, frostEvery: 7,
    rules: { breath: false, loose: false, frost: false },
    hint: 'Triple plugs, deep pockets, frost at the grass roots — plan all three hauls before the first dig. Winter is at the door.',
    grid: [
      '############',
      '#L....sssW##',
      '#.####.##W##',
      '#M..v..sW###',
      '#.###o.#sW##',
      '#......ssW##',
      '#.####.#sW##',
      '#..v...sW###',
      '#.####sW####',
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

// Exact BFS solver (tests + par certification). Returns
// { par, path } for the fewest moves that store the quota, or
// null. Budget is ignored; par is the optimum. Sealed burrows
// use the packed-number solver; bound-rule burrows use the
// compact bound solver above.

// Fast exact BFS for sealed-rule burrows (M3): state is a
// dug-bitmap over diggable cells + position + pouch + delivered,
// packed into one number key, parent pointers in flat arrays.
// Same optimum as the general solver below (validated against
// burrows I-VI pars); bound-rule solves keep the general path.
function solveSealed(level) {
  const { w, h, cells, start, larder } = parseLevel(level);
  const diggable = [];
  const bitOf = new Map();
  cells.forEach((c, i) => {
    if (c === 's' || c === 'o' || c === 'W') { bitOf.set(i, diggable.length); diggable.push(i); }
  });
  if (diggable.length > 34) return null;
  const startPos = start.y * w + start.x;
  const larderPos = larder.y * w + larder.x;
  const keyOf = (mask, pos, carried, delivered) =>
    ((mask * 256 + pos) * 4 + carried) * 16 + delivered;
  const keys = [keyOf(0, startPos, 0, 0)];
  const parents = [-1];
  const acts = [-1];
  const seen = new Set(keys);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let head = 0; head < keys.length; head++) {
    const key = keys[head];
    const delivered = key % 16;
    const carried = Math.floor(key / 16) % 4;
    const pos = Math.floor(key / 64) % 256;
    const mask = Math.floor(key / 16384);
    const px = pos % w, py = Math.floor(pos / w);
    const push = (nmask, npos, ncarried, ndelivered, act) => {
      const nkey = keyOf(nmask, npos, ncarried, ndelivered);
      if (seen.has(nkey)) return -1;
      seen.add(nkey);
      keys.push(nkey); parents.push(head); acts.push(act);
      return keys.length - 1;
    };
    const finish = (nodeIdx) => {
      const path = [];
      for (let n = nodeIdx; parents[n] >= 0; n = parents[n]) {
        const a = acts[n];
        path.push(a === 4 ? { type: 'unload' }
          : { type: 'move', dx: DIRS[a][0], dy: DIRS[a][1] });
      }
      return { par: path.length, path: path.reverse() };
    };
    if (pos === larderPos && carried > 0) {
      const nd = delivered + carried;
      const idx = push(mask, pos, 0, nd, 4);
      if (nd >= level.quota) {
        if (idx >= 0) return finish(idx);
        // already-seen winning state cannot happen (game would
        // have ended), but guard anyway
        keys.push(keyOf(mask, pos, 0, nd)); parents.push(head); acts.push(4);
        return finish(keys.length - 1);
      }
    }
    for (let d = 0; d < 4; d++) {
      const nx = px + DIRS[d][0], ny = py + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      const c = cells[ni];
      if (c === '#') continue;
      const bit = bitOf.get(ni);
      if (bit !== undefined && !(mask & (2 ** bit))) {
        if (c === 'W' && carried >= POUCH_CAP) continue;
        push(mask + 2 ** bit, ni, carried + (c === 'W' ? 1 : 0), delivered, d);
      } else {
        push(mask, ni, carried, delivered, d);
      }
    }
  }
  return null;
}


// Compact exact BFS for bound-rule burrows (M3/M4): same state
// as the sealed solver plus pouch spoiled count, delivered
// spoiled, breath, frost row and loose-plug positions, packed
// as a string key with flat parent arrays. Transition semantics
// mirror applyAction/settle exactly (validated against the
// general solver's ablation pars on burrows I/II/IV/VII).
// Breath dominance: a state revisited with no more breath than
// a previous (shallower-or-equal) visit is dominated.
function solveBound(level, rules) {
  const { w, h, cells, start, larder } = parseLevel(level);
  const bitOf = new Map();
  cells.forEach((c, i) => {
    if (c === 's' || c === 'o' || c === 'W') bitOf.set(i, bitOf.size);
  });
  const startPos = start.y * w + start.x;
  const larderPos = larder.y * w + larder.x;
  const loose0 = [];
  cells.forEach((c, i) => { if (c === 'o') loose0.push(i); });
  // state: [mask, pos, carriedGood, carriedSpoiled, delivered,
  //         deliveredSpoiled, breath, frostRow, looseCsv]
  const keyOf = (s) => s.join(',');
  const startState = [0, startPos, 0, 0, 0, 0, level.breathMax, 0,
    rules.loose ? loose0.join('.') : ''];
  const states = [startState];
  const parents = [-1];
  const acts = [-1];
  const depths = [0];
  const seen = new Map([[keyOf(startState), level.breathMax]]);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cellOf = (mask, loose, i) => {
    if (loose.includes(i)) return 'o';
    const bit = bitOf.get(i);
    if (bit !== undefined && (mask & (2 ** bit))) return '.';
    return cells[i];
  };
  for (let head = 0; head < states.length; head++) {
    const [mask, pos, cg, cs, del, dels, breath, frostRow, looseCsv] = states[head];
    const depth = depths[head];
    const loose = looseCsv === '' ? [] : looseCsv.split('.').map(Number);
    const px = pos % w, py = Math.floor(pos / w);
    const finish = (idx) => {
      const path = [];
      for (let n = idx; parents[n] >= 0; n = parents[n]) {
        const a = acts[n];
        path.push(a === 4 ? { type: 'unload' } : a === 5 ? { type: 'wait' }
          : { type: 'move', dx: DIRS[a][0], dy: DIRS[a][1] });
      }
      return { par: path.length, path: path.reverse() };
    };
    // settle() mirror: breath, frost, loose fall, win/lose.
    // Returns the settled state or null if lost.
    const settle = (s) => {
      const moves = depth + 1;
      if (rules.breath) {
        const here = cellOf(s[0], s[8] === '' ? [] : s[8].split('.').map(Number), s[1]);
        s[6] = (here === 'v' || here === 'L') ? level.breathMax
          : Math.max(0, s[6] - 1);
      }
      if (rules.frost) s[7] = Math.min(h, Math.floor(moves / level.frostEvery));
      if (rules.loose) {
        let looseArr = s[8] === '' ? [] : s[8].split('.').map(Number);
        let fell = true;
        let guard = 0;
        while (fell && guard++ < 64) {
          fell = false;
          looseArr.sort((a, b) => b - a);
          for (let li = 0; li < looseArr.length; li++) {
            const liPos = looseArr[li];
            const lx = liPos % w, ly = Math.floor(liPos / w);
            if (ly >= h - 1) continue;
            const below = liPos + w;
            if (s[1] === below) continue;
            if (cellOf(s[0], looseArr, below) === '.') {
              const bit = bitOf.get(liPos);
              if (bit !== undefined) s[0] |= 2 ** bit;
              looseArr[li] = below;
              fell = true;
            }
          }
        }
        s[8] = looseArr.sort((a, b) => a - b).join('.');
      }
      if (s[5] > level.spoiledAllowance) return null;
      return s;
    };
    const push = (s, act) => {
      const settled = settle(s);
      if (!settled) return -1;
      const key = keyOf(settled);
      const prevBreath = seen.get(key);
      // dominance key excludes breath: check via stored max
      // frost row excluded: a shallower visit has a lower or
      // equal frost row and dominates (frost only ever worsens)
      const domKey = settled.slice(0, 6).join(',') + ',' + settled[8];
      const domBreath = seen.get(domKey);
      if (domBreath !== undefined && domBreath >= settled[6]) return -1;
      seen.set(domKey, settled[6]);
      states.push(settled); parents.push(head); acts.push(act); depths.push(depth + 1);
      return states.length - 1;
    };
    // unload
    if (pos === larderPos && cg + cs > 0) {
      const nd = del + cg;
      const idx = push([mask, pos, 0, 0, nd, dels + cs, breath, frostRow, looseCsv], 4);
      if (nd >= level.quota && dels + cs <= level.spoiledAllowance) {
        if (idx >= 0) return finish(idx);
        states.push([mask, pos, 0, 0, nd, dels + cs, breath, frostRow, looseCsv]);
        parents.push(head); acts.push(4); depths.push(depth + 1);
        return finish(states.length - 1);
      }
    }
    // wait only where it can help: vent/larder breath refill,
    // or letting loose soil slump without stepping. Frost-only
    // waiting never helps (the front only advances).
    const hereCell = cellOf(mask, loose, pos);
    if (rules.loose || (rules.breath && (hereCell === 'v' || hereCell === 'L'))) {
      push([mask, pos, cg, cs, del, dels, breath, frostRow, looseCsv], 5);
    }
    for (let d = 0; d < 4; d++) {
      const nx = px + DIRS[d][0], ny = py + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      const c = cellOf(mask, loose, ni);
      if (c === '#') continue;
      if (c === 's' || c === 'o' || c === 'W') {
        if (c === 'W' && cg + cs >= POUCH_CAP) continue;
        if (rules.breath && breath <= 0) continue;
        let nmask = mask;
        const bit = bitOf.get(ni);
        if (bit !== undefined) nmask |= 2 ** bit;
        let nloose = loose;
        if (c === 'o') nloose = loose.filter((p) => p !== ni);
        let ncg = cg, ncs = cs;
        if (c === 'W') {
          const frozen = rules.frost && frostRow > 0 && ny <= frostRow;
          if (frozen) ncs++; else ncg++;
        }
        push([nmask, ni, ncg, ncs, del, dels, breath, frostRow,
          rules.loose ? nloose.join('.') : ''], d);
      } else {
        push([mask, ni, cg, cs, del, dels, breath, frostRow, looseCsv], d);
      }
    }
  }
  return null;
}

export function solveLevel(level, opts = {}) {
  const rules = { ...level.rules, ...(opts.rules || {}) };
  if (!rules.breath && !rules.loose && !rules.frost) return solveSealed(level);
  return solveBound(level, rules);
}

export function solve(levelIndex, opts = {}) {
  return solveLevel(LEVELS[levelIndex], opts);
}
