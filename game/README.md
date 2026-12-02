# Moonpetal Gardens

Grow a magical conservatory for Apothecary Maren. Till the soil, plant
seeds, water daily, harvest glowing crops and fill the village's remedy
orders — then complete your Collection Journal and finish Year 1 to become
**Master Keeper**.

## How to play

1. **Hoe (1)** — click untilled grass to till the soil.
2. **Seeds (2)** — click a seed in the inventory, then click a tilled plot.
   Crops only grow in their season.
3. **Water (3)** — click a plot to water it. Crops grow at the end of the
   day only when moist enough. The can holds 10 waters; click the well (or
   press R) to refill.
4. **Space** ends the day. Rain waters every bed; drought dries soil twice
   as fast. A crop left dry for 3 days wilts — clear it with the Hoe.
5. **Harvest (4)** — click a ripe, sparkling crop. Sell it by clicking it
   in the inventory, or fill apothecary orders (O) for 1.5–2× the price.
6. **Shop (B)** — buy seeds, new beds, the Brass Can (waters 3 plots at
   once), sprinklers (auto-water a bed each morning) and fertilizer (+1
   growth stage).
7. **Journal (J)** — harvest all 10 crops once and finish Year 1 (40 days,
   four seasons of ten) to earn the title Master Keeper.

## Controls

- Mouse: click plots, tools, inventory rows, buttons and panels.
- Keys: 1–5 select tools · Space end day · R refill can · B shop ·
  O orders · J journal · M mute · P/Esc pause · H help · N new game.
- The game autosaves to localStorage and continues where you left off.

## Design notes

- 10 data-driven crops (`src/crops.js`), each with 5 growth stages
  (seed, sprout, young, flowering, ripe), its own water need, seasons and
  prices. The choice of what to plant *now* matters: fast Lettuce pays
  quickly, 9-day Star Anise pays 70 coins but can wilt when the season
  turns, and thirsty Honey Melon needs 3 water a day.
- All art is procedural canvas drawing — no image, font or sound files.
  All sound is synthesized with the Web Audio API.
- Screenshots are staged from a fixed seed via `?shot=farm|inventory|
  season|harvest&seed=7`; the same query always paints the same frame.
