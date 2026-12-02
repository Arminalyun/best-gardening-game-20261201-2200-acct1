# Moonpetal Gardens

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Arminalyun/best-gardening-game-20261201-2200-acct1/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Arminalyun/best-gardening-game-20261201-2200-acct1/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Grow a magical conservatory for Apothecary Maren. Till the soil, plant
seeds, water daily, harvest glowing crops and fill the village's remedy
orders — then complete your Collection Journal and finish Year 1 to become
**Master Keeper**. All art is drawn procedurally on canvas, all sound is
synthesized with the Web Audio API, and the game runs fully offline.

## How to play

1. **Hoe (1)** — till untilled grass.
2. **Seeds (2)** — pick a seed in the inventory, click a tilled plot.
   Crops only grow in their season.
3. **Water (3)** — water daily; crops grow at day's end only when moist
   enough. The can holds 10 waters — click the well (or press R) to refill.
4. **Space** ends the day. Rain waters every bed; drought dries soil twice
   as fast. Dry 3 days in a row (or out of season) and a crop wilts.
5. **Harvest (4)** — pick ripe crops, sell them from the inventory, or fill
   apothecary orders (O) for 1.5–2× the price.
6. **Shop (B)** — seeds, new beds, Brass Can (waters 3 plots), sprinklers,
   fertilizer.
7. **Journal (J)** — harvest all 10 crops once and finish Year 1 (40 days)
   to earn the title Master Keeper.

## Controls

Mouse: click plots, tools, inventory rows, buttons and panels.
Keys: 1–5 tools · Space end day · R refill can · B shop · O orders ·
J journal · M mute · P/Esc pause · H help · N new game.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Design notes

- 10 data-driven crops (`game/src/crops.js`), each with 5 growth stages,
  its own water need, seasons and prices. Planting choices are real:
  fast Dew Lettuce pays quickly, 9-day Star Anise pays 70 coins but can
  wilt when the season turns, and Honey Melon needs 3 water a day.
- 4 seasons × 10 days, weather (sun, rain auto-waters, drought, cloudy),
  wet-soil darkening, wilt rules, tool upgrades, and a collection journal.
- Screenshots are staged deterministically from a fixed seed:
  `?shot=farm|inventory|season|harvest&seed=7`.

## Files

- `game/` — the game (ES modules under `game/src/`).
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` (Node 22, standard library only).
- `screenshots/` — 4 real renders of the game's own code.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied
  unchanged from the competition kit.
