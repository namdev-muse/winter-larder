// The Winter Larder v0.5.0 — pure deterministic sim.
// No DOM, no canvas, no Math.random: dig rules, named denials,
// ranks, and the three depth systems (breath, loose-soil
// collapse, frost front) unsealed burrow by burrow from VII:
// breath alone, loose soil alone, frost alone, then all three
// combined in X-XII.
export const VERSION = '0.5.0';

export const POUCH_CAP = 3;

// Grid legend:
//   # packed earth (never diggable)   . open tunnel
//   L larder chamber (store here)     M mole start (tunnel)
//   s soil plug (diggable)            W worm in soil (diggable)
//   o loose soil plug (diggable; falls when bound, settles
//     as rubble 'r' — two digs through, 'R' is half-dug)
//   v air vent tunnel (refills breath when bound)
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
    quota: 7, par: 73, budget: 79, spoiledAllowance: 1,
    breathMax: 8, frostEvery: 10,
    rules: { breath: true, loose: false, frost: false },
    hint: 'Breath is live: every step underground drains it, root vents and the larder refill it. At no breath, digging is refused — plan vent to vent.',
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
    quota: 8, par: 75, budget: 81, spoiledAllowance: 0,
    breathMax: 20, frostEvery: 9,
    rules: { breath: false, loose: true, frost: false },
    hint: 'Loose soil is live: pale sandy plugs slump into the corridor mouths and settle as rubble — two digs to clear. Choose which mouths to open first.',
    grid: [
      '############',
      '#L.....ssW##',
      '##o######W##',
      '#M..v..sW###',
      '##o#####sW##',
      '#......ssW##',
      '##o#####sW##',
      '#......sW###',
      '#.####sW####',
      '############',
    ],
  },
  {
    name: 'The Frost Line',
    quota: 8, par: 77, budget: 83, spoiledAllowance: 1,
    breathMax: 20, frostEvery: 9,
    rules: { breath: false, loose: false, frost: true },
    hint: 'The frost front is live: every nine moves frost takes another row from the grass, and a worm dug from a frosted row is frozen solid. Shallow worms first.',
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
    quota: 8, par: 80, budget: 86, spoiledAllowance: 1,
    breathMax: 8, frostEvery: 12,
    rules: { breath: true, loose: true, frost: true },
    hint: 'All three rules live, and the larder sits at the far end: breath, slumping earth and frost together, hauled home against your habits.',
    grid: [
      '############',
      '##Wss.....L#',
      '##W##o####.#',
      '###Ws..v..M#',
      '##Ws#o####.#',
      '##Wss......#',
      '##Ws#o####.#',
      '###Ws..v...#',
      '####Ws####.#',
      '############',
    ],
  },
  {
    name: 'The Ninth Worm',
    quota: 8, par: 82, budget: 88, spoiledAllowance: 0,
    breathMax: 9, frostEvery: 12,
    rules: { breath: true, loose: true, frost: true },
    hint: 'Nine worms sleep here and the larder wants eight — under breath, loose earth and frost, leave the meanest pocket sleeping.',
    grid: [
      '############',
      '#L.....ssW##',
      '##o###o##W##',
      '#M..v..sW###',
      '##o###o#sW##',
      '#......ssW##',
      '##o###.#sW##',
      '#..v...sW###',
      '#.####sW####',
      '#.....sW####',
      '############',
    ],
  },
  {
    name: 'The First Snow',
    quota: 8, par: 85, budget: 91, spoiledAllowance: 0,
    breathMax: 8, frostEvery: 12,
    rules: { breath: true, loose: true, frost: true },
    hint: 'Triple plugs, slumping mouths, thin air, frost at the grass roots — plan all three hauls before the first dig. Winter is at the door.',
    grid: [
      '############',
      '#L....sssW##',
      '##o###.##W##',
      '#M..v..sW###',
      '##o###.#sW##',
      '#......ssW##',
      '##o###.#sW##',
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
  // Loose soil: falls into open tunnel below (never onto the
  // mole) until it rests; fallen earth settles as rubble 'r',
  // which takes two digs to clear ('R' half-dug). A plug still
  // in its wall, or held up by the mole beneath it, stays 'o'
  // and digs in one — pre-dig it or pay the rubble toll.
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
            // resting on solid ground (not the mole): rubble
            const under = y + 2 < run.h ? run.cells[idx(run, x, y + 2)] : '#';
            const moleUnder = run.pos.x === x && run.pos.y === y + 2;
            if (under !== '.' && !moleUnder) {
              run.cells[idx(run, x, y + 1)] = 'r';
            }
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
    if (target === 'r') {
      // first dig at settled rubble: it cracks, the mole stays
      if (run.rules.breath && run.breath <= 0) {
        return deny('Out of breath — find an air vent before digging on.');
      }
      run.cells[idx(run, nx, ny)] = 'R';
      return settle(run, { type: 'dig-rubble', x: nx, y: ny, was: 'r' });
    }
    if (target === 's' || target === 'o' || target === 'W' || target === 'R') {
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

// Exact solver (tests + par certification). Returns
// { par, path } for the fewest moves that store the quota, or
// null. Budget is ignored; par is the optimum. One packed A*
// serves sealed and bound burrows alike (the old sealed BFS
// exploded on the nine-worm burrow).

// Packed exact A* for bound-rule burrows (M4): state is a
// dug-bitmap over diggable cells + position + pouch good/spoiled
// + delivered good/spoiled, packed into one number key; breath
// and loose-plug positions (o/r/R/gone) ride along with Pareto
// dominance (shallower-or-equal depth and no-less breath wins;
// frost row is a function of depth, so shallower dominates).
// Transition semantics mirror applyAction/settle exactly,
// including rubble's two digs. The admissible heuristic prices
// the haul trips still owed: each trip to the larder must reach
// its farthest worm and come back, so segment maxima of
// worm-to-larder distances (grouped by pouch capacity) bound
// the remaining moves; breath, frost and rubble only add.
// Validated against BFS pars on burrows IV/VII/IX.
function solveBound(level, rules) {
  const { w, h, cells, start, larder } = parseLevel(level);
  const N = w * h;
  const bitOf = new Int16Array(N).fill(-1);
  let nDig = 0;
  const loose0 = [];
  const wormCells = [];
  cells.forEach((c, i) => {
    if (c === 's' || c === 'o' || c === 'W') bitOf[i] = nDig++;
    if (c === 'o') loose0.push(i);
    if (c === 'W') wormCells.push(i);
  });
  const nLoose = rules.loose ? loose0.length : 0;
  const startPos = start.y * w + start.x;
  const larderPos = larder.y * w + larder.x;
  const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
  const nbr = new Array(N);
  for (let y=0;y<h;y++) for(let x=0;x<w;x++){
    const list=[];
    for(let d=0;d<4;d++){const nx=x+DIRS[d][0],ny=y+DIRS[d][1];
      if(nx>=0&&ny>=0&&nx<w&&ny<h) list.push([d,ny*w+nx,nx,ny]);}
    nbr[y*w+x]=list;
  }
  // all-pairs dist ignoring dig state (# blocked)
  const dist = new Int16Array(N*N).fill(999);
  for (let s=0;s<N;s++){
    if (cells[s]==='#') continue;
    const q=[s]; dist[s*N+s]=0;
    for(let head=0;head<q.length;head++){
      const cur=q[head];
      for(const [,ni] of nbr[cur]){
        if(cells[ni]==='#'||dist[s*N+ni]!==999) continue;
        dist[s*N+ni]=dist[s*N+cur]+1; q.push(ni);
      }
    }
  }
  const wormBit = wormCells.map(i=>bitOf[i]);
  const wormDistLarder = wormCells.map(i=>dist[larderPos*N+i]);
  const totalWorms = wormCells.length;

  // admissible heuristic (see design notes)
  function heuristic(mask,pos,cg,cs,del){
    const need = level.quota - del - cg;
    const dHome = dist[pos*N+larderPos];
    if (need<=0) return dHome + (cg+cs>0?1:0);
    const D=[];
    for(let i=0;i<totalWorms;i++) if(!(mask & (2**wormBit[i]))) D.push(wormDistLarder[i]);
    if (D.length<need) return 9999;
    D.sort((a,b)=>a-b);
    const chosen=D.slice(0,need); // ascending
    const free=POUCH_CAP-cg-cs;
    const caps=[];
    let remaining=need, first=true;
    while(remaining>0){ const c=first?free:POUCH_CAP; caps.push(c); remaining-=c; first=false; if(caps.length>6) break; }
    const t=caps.length;
    // min sum of segment maxima over capacity orderings:
    // sort chosen descending, group largest together.
    const desc=chosen.slice().reverse();
    let bestM=Infinity;
    const perms=new Set();
    (function permute(arr,l){
      if(l===arr.length){ const k=arr.join(','); if(!perms.has(k)){perms.add(k);
        let idx=0,M=0;
        for(const c of arr){ if(idx>=desc.length) break; if(c>0){M+=desc[idx]; idx+=c;} }
        if(M<bestM)bestM=M;
      } return; }
      for(let i=l;i<arr.length;i++){ [arr[l],arr[i]]=[arr[i],arr[l]]; permute(arr,l+1); [arr[l],arr[i]]=[arr[i],arr[l]]; }
    })(caps.slice(),0);
    let lb=Math.max(2*bestM-dHome, dHome);
    return lb+t; // + unload per segment
  }

  let cap=1<<20,count=0;
  let aMask=new Float64Array(cap),aPos=new Int16Array(cap),aCg=new Int8Array(cap),
    aCs=new Int8Array(cap),aDel=new Int8Array(cap),aDels=new Int8Array(cap),
    aBreath=new Int8Array(cap),aParent=new Int32Array(cap),aAct=new Int8Array(cap),
    aDepth=new Int16Array(cap),aF=new Int16Array(cap);
  let aLoose=new Int16Array(cap*Math.max(1,nLoose)); // encoded pos*4+state(0=o,1=r,2=R,3=gone->pos=-1)
  function grow(){ cap*=2;
    const cp=(a,T,mult=1)=>{const n=new T(cap*mult);n.set(a);return n;};
    aMask=cp(aMask,Float64Array);aPos=cp(aPos,Int16Array);aCg=cp(aCg,Int8Array);
    aCs=cp(aCs,Int8Array);aDel=cp(aDel,Int8Array);aDels=cp(aDels,Int8Array);
    aBreath=cp(aBreath,Int8Array);aParent=cp(aParent,Int32Array);aAct=cp(aAct,Int8Array);
    aDepth=cp(aDepth,Int16Array);aF=cp(aF,Int16Array);
    aLoose=cp(aLoose,Int16Array,Math.max(1,nLoose));
  }
  // heap of node indices by (f asc, depth desc)
  const heap=[];
  const heapPush=(i)=>{heap.push(i);let c=heap.length-1;
    while(c>0){const p=(c-1)>>1;
      if(aF[heap[c]]<aF[heap[p]]||(aF[heap[c]]===aF[heap[p]]&&aDepth[heap[c]]>aDepth[heap[p]])){
        [heap[c],heap[p]]=[heap[p],heap[c]];c=p;}else break;}};
  const heapPop=()=>{const top=heap[0],last=heap.pop();
    if(heap.length){heap[0]=last;let c=0;
      for(;;){let l=2*c+1,r=l+1,best=c;
        if(l<heap.length&&(aF[heap[l]]<aF[heap[best]]||(aF[heap[l]]===aF[heap[best]]&&aDepth[heap[l]]>aDepth[heap[best]])))best=l;
        if(r<heap.length&&(aF[heap[r]]<aF[heap[best]]||(aF[heap[r]]===aF[heap[best]]&&aDepth[heap[r]]>aDepth[heap[best]])))best=r;
        if(best===c)break;[heap[c],heap[best]]=[heap[best],heap[c]];c=best;}}
    return top;};

  const seen=new Map(); // packKey -> array of [looseKey, depth, breath]
  const packKey=(mask,pos,cg,cs,del,dels)=>((((mask*256+pos)*4+cg)*4+cs)*16+del)*16+dels;
  function tryAdd(mask,pos,cg,cs,del,dels,breath,loose,parent,act,depth){
    if(dels>level.spoiledAllowance) return -1;
    const hh=heuristic(mask,pos,cg,cs,del);
    if(hh>=9999) return -1;
    const key=packKey(mask,pos,cg,cs,del,dels);
    let lk=0; for(let j=0;j<nLoose;j++) lk=lk*1024+(loose[j]+4);
    let bucket=seen.get(key);
    if(bucket){
      for(const e of bucket){
        if(e[0]!==lk) continue;
        if(e[1]<=depth&&e[2]>=breath) return -1;
      }
      // drop entries dominated by new
      for(let i=bucket.length-1;i>=0;i--){
        const e=bucket[i];
        if(e[0]===lk&&depth<=e[1]&&breath>=e[2]) bucket.splice(i,1);
      }
      bucket.push([lk,depth,breath]);
    } else seen.set(key,[[lk,depth,breath]]);
    if(count>=cap) grow();
    const i=count++;
    aMask[i]=mask;aPos[i]=pos;aCg[i]=cg;aCs[i]=cs;aDel[i]=del;aDels[i]=dels;
    aBreath[i]=breath;aParent[i]=parent;aAct[i]=act;aDepth[i]=depth;aF[i]=depth+hh;
    for(let j=0;j<nLoose;j++) aLoose[i*nLoose+j]=loose[j];
    heapPush(i);
    return i;
  }
  const looseStateAt=(loose,i)=>{
    for(let j=0;j<nLoose;j++){const e=loose[j]; if(e>=0&&Math.floor(e/4)===i) return e%4;}
    return -1;
  };
  const cellOf=(mask,loose,i)=>{
    const st=looseStateAt(loose,i);
    if(st>=0) return st===0?'o':st===1?'r':'R';
    const bit=bitOf[i];
    if(bit>=0&&(mask&(2**bit))) return '.';
    return cells[i];
  };
  function settle(s){
    if(rules.breath){
      const here=cellOf(s.mask,s.loose,s.pos);
      s.breath=(here==='v'||here==='L')?level.breathMax:Math.max(0,s.breath-1);
    }
    if(rules.loose){
      let fell=true,guard=0;
      while(fell&&guard++<64){
        fell=false;
        const order=s.loose.map((e,j)=>[e,j]).sort((a,b)=>b[0]-a[0]);
        for(const [e,j] of order){
          if(e<0||e%4!==0) continue; // only 'o' falls
          const lp=Math.floor(e/4), ly=Math.floor(lp/w);
          if(ly>=h-1) continue;
          const below=lp+w;
          if(s.pos===below) continue;
          if(cellOf(s.mask,s.loose,below)==='.'){
            const bit=bitOf[lp]; if(bit>=0) s.mask|=2**bit;
            s.loose[j]=(below)*4+0; fell=true;
            // if now resting on non-open (and not mole), settle as rubble
            const b2=below+w;
            if(Math.floor(below/w)<h-1 && s.pos!==b2 && cellOf(s.mask,s.loose,b2)!=='.'){
              s.loose[j]=below*4+1;
            }
          }
        }
      }
      s.loose.sort((a,b)=>a-b);
    }
  }
  const startLoose=loose0.map(i=>i*4+0).sort((a,b)=>a-b);
  tryAdd(0,startPos,0,0,0,0,level.breathMax,startLoose,-1,-1,0);
  while(heap.length){
    const head=heapPop();
    const mask=aMask[head],pos=aPos[head],cg=aCg[head],cs=aCs[head],
      del=aDel[head],dels=aDels[head],breath=aBreath[head],depth=aDepth[head];
    if(del>=level.quota){
      const path=[];
      for(let n=head;aParent[n]>=0;n=aParent[n]){
        const a=aAct[n];
        path.push(a===4?{type:'unload'}:{type:'move',dx:DIRS[a][0],dy:DIRS[a][1]});
      }
      return { par: depth, path: path.reverse() };
    }
    const loose=[]; for(let j=0;j<nLoose;j++) loose.push(aLoose[head*nLoose+j]);
    const frostRow=rules.frost?Math.min(h,Math.floor(depth/level.frostEvery)):0;
    if(pos===larderPos&&cg+cs>0){
      const s={mask,pos,breath,loose:loose.slice()}; settle(s);
      tryAdd(s.mask,pos,0,0,del+cg,dels+cs,s.breath,s.loose,head,4,depth+1);
    }
    for(const [d,ni,nx,ny] of nbr[pos]){
      const c=cellOf(mask,loose,ni);
      if(c==='#') continue;
      if(c==='s'||c==='o'||c==='W'||c==='r'||c==='R'){
        if(c==='W'&&cg+cs>=POUCH_CAP) continue;
        if(rules.breath&&breath<=0) continue;
        let nmask=mask,npos=ni,nloose=loose,ncg=cg,ncs=cs;
        if(c==='r'){
          // first dig at rubble: mole stays, rubble cracks
          npos=pos; nloose=loose.slice();
          const j=nloose.findIndex(e=>e>=0&&Math.floor(e/4)===ni);
          nloose[j]=ni*4+2; nloose.sort((a,b)=>a-b);
        } else {
          const bit=bitOf[ni]; if(bit>=0) nmask|=2**bit;
          if((c==='o'||c==='R')&&nLoose){
            nloose=loose.slice();
            const j=nloose.findIndex(e=>e>=0&&Math.floor(e/4)===ni);
            if(j>=0)nloose[j]=-1;
            nloose.sort((a,b)=>a-b);
          }
          if(c==='W'){
            const frozen=rules.frost&&frostRow>0&&ny<=frostRow;
            if(frozen)ncs++;else ncg++;
          }
        }
        const s={mask:nmask,pos:npos,breath,loose:nloose.slice()}; settle(s);
        tryAdd(s.mask,npos,ncg,ncs,del,dels,s.breath,s.loose,head,d,depth+1);
      } else {
        const s={mask,pos:ni,breath,loose:loose.slice()}; settle(s);
        tryAdd(s.mask,ni,cg,cs,del,dels,s.breath,s.loose,head,d,depth+1);
      }
    }
  }
  return null;
}


export function solveLevel(level, opts = {}) {
  const rules = { ...level.rules, ...(opts.rules || {}) };
  return solveBound(level, rules);
}

export function solve(levelIndex, opts = {}) {
  return solveLevel(LEVELS[levelIndex], opts);
}
