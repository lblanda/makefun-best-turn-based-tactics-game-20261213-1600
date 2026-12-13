# makefun-best-turn-based-tactics-game-20261213-1600

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lblanda/makefun-best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lblanda/makefun-best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Salt & Signal — Tidebound Tactics.** An original turn-based tactics game: five lighthouse
keepers (Warden, Lanternist, Harpooner, Tidecaller, Sparkwright) hold a flooded causeway
against storm wraiths across three maps — defeat the wraiths, hold the beacon for three
rounds, then face the Storm Herald. Grid movement with terrain costs, reef cover, high
ground, floodwater that leaves units Wet, brine bramble hazards, and abilities that combo:
mark → execute, shove → hazard, reel out of cover, mend & ward, chain spark through wet
foes. Every attack previews its exact hit chance with each modifier named, and a miss
tells you why. Enemy AI picks moves and targets by expected damage, cover and hazards.
Keyboard and mouse, no network, no libraries.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=3zwarjv0&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
