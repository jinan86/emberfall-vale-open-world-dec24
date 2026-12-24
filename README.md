# Emberfall Vale — an open world game

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/jinan86/emberfall-vale-open-world-dec24/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/jinan86/emberfall-vale-open-world-dec24/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete, original 2.5D top-down open world game that plays offline in a
desktop browser from its own static files — no network requests, no build
step, no external assets. Explore a 4800×3600 vale on foot or by ember cart:
Emberfall Town, Pinehollow, Lake Miren, Stonebridge, Frostpeak, the Sunspire
Ruins, Amber Fields, Gull Harbor and the Ember Lighthouse, all joined by
roads and shown on a minimap and a full parchment map (M).

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in
desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

## Controls and quests

- WASD / arrow keys — walk (8 directions); Shift — sprint (stamina)
- Mouse aim + left click — sword swing; E — talk / use; F — enter or leave
  the ember cart and drive it with WASD (it crosses Stonebridge, but not
  water, dense forest or off-road desert)
- M — full map with routes, landmark labels and the quest waypoint;
  P / Esc — pause; Enter — start
- Five chained quests with a gold waypoint marker: deliver a parcel to
  Pinehollow, gather 5 ember crystals, defeat 3 ruin slimes at Sunspire,
  drive Wren to Gull Harbor, then light the Ember Lighthouse to win
  (score, time and coins on the victory screen)
- Named wandering NPCs with dialogue, slime enemies, HP and fountain
  healing, coins and crystals, a day–night cycle with town lamps and the
  lighthouse beam, particles, light rain, and WebAudio oscillator music
  and sound effects — all drawn and sounded by the game's own code

Deterministic screenshot states: `#shot=town`, `#shot=map`, `#shot=bridge`,
`#shot=lighthouse`.

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory (`MAKEFUN_OUTPUT_DIR`, falling back to `/output`) and writes
`dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (copied
from the competition kit unchanged). Two runs are byte-identical.

## License

MIT — see `LICENSE`.
