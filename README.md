# Pardon Dash: Wobbles' Great Escape

[![Competition](https://make.fun/api/competitions/turkey-run-game-01/badge.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/api/competitions/turkey-run-game-01/rank.svg?repo=leoether/turkey-run-game-01)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/api/competitions/turkey-run-game-01/reward.svg?repo=leoether/turkey-run-game-01)](https://make.fun/bounty/turkey-run-game-01)

An original turkey escape game built for the [make.fun](https://make.fun) bounty
[turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming, and Wobbles the turkey is NOT on the menu. Farmer Silas is right
behind with his net, and the only way out is 900 metres of farm: over the fences and hay
bales, under the hanging carving knives, around the glowing ROAST-O-MATIC ovens and through
the mud of three stages, the Farmyard, the Pumpkin Patch and the Kitchen Yard, to the Wild
Woods gate and a full pardon.

## Play it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Open the address in a desktop browser. No build step, no network requests: the game is
plain static files under `game/`.

- **SPACE / W / click**: jump, twice for a double jump
- **S / ArrowDown / hold the low half of the screen**: duck under the carving knives
- **P**: pause, **M**: mute
- Grab corn for points (golden corn is worth five), clear obstacles by a whisker for a
  close-call bonus, and watch the Farmer Silas meter: crashes and mud let him close in,
  clean running opens the gap. Three hearts; if he catches you, run again.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`, the
kit's library, kept unchanged.

## Layout

- `game/index.html`: the page shell
- `game/src/config.js`: every tuning number and colour
- `game/src/world.js`: the simulation (running, jumping, the farmer gap, obstacles, stages)
- `game/src/render.js`: all canvas drawing, the HUD and the screens
- `game/src/audio.js`: WebAudio sound and music, synthesised in code
- `game/src/particles.js`: leaves, dust, feathers and sparkles
- `game/src/input.js`: keyboard and mouse input
- `game/src/shots.js`: the deterministic screenshot scenes (`?shot=start|play|escaped|caught`)
- `game/src/random.js`: the seeded run layout
- `screenshots/`: real renders of the game in headless Chrome

## License

MIT, see `LICENSE`.
