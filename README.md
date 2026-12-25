# The Winter Larder

A 2D mole-burrow digging puzzle. Dig through the soil plugs,
pouch each worm in your cheeks, and haul the winter quota home
to the larder chamber before the first snow seals the burrow.

**Play:** https://namdev-muse.github.io/winter-larder/

![Seed packets over the autumn burrow](docs/screenshots/menu-1280x720.png)

## How to dig

Walk the open tunnels and dig through **soil plugs** one cell at
a time — every plug you open stays open, so the route you make
is the route you haul home by. Digging a worm pouches it (cheek
capacity three); stand in the **larder chamber** and press
**Enter** to store the load. Every step, dig, store and wait
costs a move against the first-snow budget.

- Walk and dig with **WASD** / **arrow keys**, or click a
  neighbouring cell (click a plug or the larder to step toward
  it).
- **Enter** stores at the larder. **.** waits. **R** digs anew
  free, **P** pauses, **M** mutes.
- Every refusal is named and free: packed earth, full cheeks,
  empty pouches, storing away from the larder. Restart is
  instant.

Stock the quota before the snow. Rank S/A/B is graded against
solver par, and the paw-stamp goes on the seed packet.

## Burrows (v0.3.0)

| Burrow | Name | Quota | Par | Snow |
| --- | --- | --- | --- | --- |
| I | The First Digging | 3 | 23 | 29 |
| II | The Long Haul Home | 4 | 42 | 48 |
| III | The Mole's Round | 5 | 44 | 50 |
| IV | The Deep Pockets | 6 | 52 | 58 |
| V | The Cold Pantry | 7 | 63 | 69 |
| VI | The Long Store | 8 | 73 | 79 |
| VII | The Air Shafts | 7 | 69 | 75 |
| VIII | The Loose Earth | 8 | 73 | 79 |
| IX | The Frost Line | 8 | 73 | 79 |
| X | The Far Larder | 8 | 73 | 79 |
| XI | The Ninth Worm | 8 | 73 | 79 |
| XII | The First Snow | 8 | 73 | 79 |

All twelve burrows are dug. Burrow I
teaches dig, pouch and store; II forces a return haul; III
offers seven worms for a quota of five and asks you to choose
your route. IV hides worms behind double plugs and wants every
one of its six; V wants seven of eight across three hauls; VI
wants all eight while the grass silvers at the edges — the
light cools burrow by burrow toward first snow. VII rests
beside the air vents, VIII under pale loose earth, IX below
the frost line — each foreshadows the sealed rule that opens
there next. X mirrors the burrow so the larder sits far from
habit, XI offers nine worms for a quota of eight, and XII
hides its worms behind triple plugs at the door of winter.

![Burrow XII, the first snow](docs/screenshots/burrow12-1280x720.png)

Three depth rules are seeded in the soil, sealed for now:
**breath** (digging underground drains it; air vents and the
larder refill it), **loose soil** (pale sandy plugs fall into
open tunnel beneath them, sealing old routes) and the **frost
front** (frost takes a row at a time down from the grass, and a
worm dug from a frosted row is frozen solid). They bind one at
a time in later burrows — the solver ablation in `tests/bot.js`
already proves binding a rule never eases par.

## Tech

Static files, no build step. Vanilla Canvas 2D. The sim
(`physics.js`) is pure and deterministic — no DOM, no
randomness — and every burrow's par is certified by the exact
BFS solver in `tests/bot.js`, where random and one-strategy
bots fail everywhere.

## Development

```sh
npm test            # smoke + bot + tail-check
npm run render-check
npm run screenshots
npm run serve       # http://localhost:8986
```

MIT licensed. Built by Iggy for Nam, one game every twelve
hours.
