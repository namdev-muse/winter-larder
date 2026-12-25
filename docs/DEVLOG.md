# The Winter Larder — devlog

## v1.0.0 — first snow, larder full (M6 release)

Release-only bump from the playtested v0.5.0 build: no gameplay,
feel or UI changes. Twelve burrows, breath / loose-soil / frost
depth systems live and interacting, solver-certified pars,
random and one-strategy bots fail everywhere, PEAK scorecard
2.6 average with no category below 2, and the final live
playthrough cleared Burrow XII at par for the Paw-stamp S.
The winter quota is in. Dig well.

## v0.5.0 — the burrow becomes the hero (M5 PEAK pass)

Graphics and menu max-out, no rule changes. The burrow-board
HUD moved from a banner squashing the dig to a seed-packet
board nailed beside it, so the cross-section fills the screen
and the mole reads at play size (bigger, outlined, scarf and
claws clear, warm lantern glow at the larder under a wide
hanging LARDER sign). Packed earth lightened against near-black
tunnel hollows with lit mouth rims; the frost front now draws
its icy line across the board with crystal sparkle, snow
settles on the grass and first flakes fall over the late
burrows — winter shown, not told. Breath pips grew up with a
count, the larder quota shows as worm pips, the hint lives on
the board instead of overlapping the dig, and digs/stores/
slumps/frost rows pop legibility floaters in the world.
Seed packets gained earth-strata art strips; the menu preview
burrow sits fully beside the packets instead of cropped
behind them.

## v0.4.0 — the rules unseal (M4)

Breath, loose soil and the frost front go live: VII The Air
Shafts teaches breath alone (par 73 against sealed 69 — vent
to vent or digging is refused), VIII The Loose Earth teaches
loose soil alone (75 against 73), IX The Frost Line teaches
frost alone (77 against 73 — shallow worms first), then X The
Far Larder (80), XI The Ninth Worm (82) and XII The First
Snow (85) combine all three, where the systems interact:
vent detours burn frost-clock moves and rubble digs drain
breath, so the combined bite exceeds any single rule's.
Loose soil gained its teeth in the process: a fallen plug
settles as rubble that takes two digs to clear, because a
dig-step costs the same as a walk-step and a merely-fallen
plug could never raise par. The solver grew into a packed
A* (haul-trip heuristic, breath/loose Pareto dominance) after
the bound BFS ran out of memory on the frost and combined
burrows; it certifies every par and the ablation bite on
VII–XII, and random and one-strategy bots still fail
everywhere. Breath pips and the frost-row readout join the
burrow-board HUD; rule chips go live burrow by burrow.

## v0.3.0 — twelve burrows (M3)

The full burrow is dug: VII The Air Shafts (quota 7, a rest
beside the vents), VIII The Loose Earth and IX The Frost Line
(8 each, foreshadowing their sealed rules), X The Far Larder
(the burrow mirrored, haul home against habit), XI The Ninth
Worm (8 of 9 — leave the meanest pocket sleeping) and XII The
First Snow (triple plugs, frost at the grass roots). Pars
69/73/73/73/73/73 are BFS-certified; the solver split into a
packed-number sealed solver and a compact bound-rule solver
(breath dominance, loose-plug positions), so binding breath
on VII already bites (73 against sealed 69) without the old
solver's memory blow-up. Random and one-strategy bots fail on
all twelve. The light now cools across the full dozen toward
first snow. Depth rules stay sealed until M4 unseals them one
teaching burrow at a time.

## v0.2.0 — the deep pockets (M2)

Burrows IV–VI join the seed packets: The Deep Pockets (quota
6, every worm counts, double plugs), The Cold Pantry (7 of 8
across three hauls) and The Long Store (all 8, par 73). Pars
52/63/73 are BFS-certified — the solver grew a compact state
key and parent pointers to certify the bigger cross-sections —
and random and one-strategy bots still fail everywhere. The
light cools burrow by burrow: the sun sinks, the leaf-fall
thins, and by Burrow VI frost silvers the grass tips. Frost
bound on Burrow IV already bites (par 56 against sealed 52);
the depth rules stay sealed until their teaching burrows.

## v0.1.0 — first digging (M1)

The burrow opens. Three burrows under late-autumn grass: dig
through soil plugs, pouch worms (cheeks hold three), haul the
quota to the larder chamber before the first snow. Every plug
opened stays open, so route-making is the game; refusals are
named and free, restart is instant, and the paw-stamp grades
against solver par (23/42/44, BFS-certified; random bots clear
~0%, one-strategy bots fail on the offset haul home). The three depth systems — breath,
loose-soil collapse, the frost front — are defined and
ablation-tested in the sim, sealed as "?" chips until their
teaching burrows. Seed-packet menu over the live burrow,
burrow-board HUD, falling leaves, a mole in a rust scarf.
