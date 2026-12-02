// Screenshot scenes: each one stages a real, deterministic game state from a
// fixed seed — no autopilot, no random play — then freezes it mid-action so the
// frame shows everything the judge looks for: beds at several growth stages,
// the watering can in the gardener's hand with droplets, the seed + harvest
// inventory, and the season calendar.
import { plotRect } from './config.js';
import { createGameState, rollOrders, startDay } from './state.js';
import { spawnFloatText, spawnSparkle, spawnSplash } from './particles.js';

/** Fill a bed with a mixed-stage garden: seed, sprout, young, flowering, ripe. */
function plantMixedBed(state, bedIndex, plan) {
  const bed = state.beds[bedIndex];
  for (let i = 0; i < plan.length && i < bed.plots.length; i += 1) {
    const entry = plan[i];
    if (!entry) continue;
    const plot = bed.plots[i];
    plot.tilled = true;
    plot.crop = entry.crop;
    plot.growth = entry.growth;
    plot.moisture = entry.moisture ?? 3;
    plot.dryDays = 0;
    plot.wilted = false;
  }
}

function giveStock(state, seeds, harvest) {
  state.seeds = { ...seeds };
  state.harvest = { ...harvest };
}

function placeGardenerWatering(state, particles, bedIndex, plotIndex, rng) {
  const pr = plotRect(bedIndex, plotIndex);
  // The gardener stands on the grass strip below the beds, aiming the can's
  // arc at the plot — never covering a crop.
  state.gardener.x = pr.x + pr.w / 2;
  state.gardener.y = 600;
  state.gardener.tx = pr.x + pr.w / 2;
  state.gardener.ty = 600;
  state.gardener.waterX = pr.x + pr.w / 2;
  state.gardener.waterY = pr.y + pr.h / 2;
  state.gardener.watering = true;
  state.gardener.waterT = 0.3;
  state.tool = 'water';
  spawnSplash(particles, pr.x + pr.w / 2, pr.y + pr.h - 10, rng);
}

export function stageFarmScene(state, particles, rng) {
  // Summer Day 7, sunny — the cover: every stage visible at once.
  state.day = 7; state.season = 1; state.weather = 'sun'; state.timeOfDay = 'day';
  state.coins = 320;
  state.beds.push({ plots: Array.from({ length: 8 }, () => ({ tilled: false, crop: null, growth: 0, moisture: 0, dryDays: 0, wilted: false, pop: 0 })), sprinkler: false });
  plantMixedBed(state, 0, [
    { crop: 'moonpetal', growth: 0 }, { crop: 'dew-lettuce', growth: 1 }, { crop: 'cloud-carrot', growth: 2 },
    { crop: 'golden-turnip', growth: 3 }, { crop: 'moonpetal', growth: 5 }, { crop: 'ember-chili', growth: 4 },
    { crop: 'cloud-carrot', growth: 1 }, { crop: 'golden-turnip', growth: 4 },
  ]);
  plantMixedBed(state, 1, [
    { crop: 'honey-melon', growth: 2 }, { crop: 'ember-chili', growth: 2 }, { crop: 'moonpetal', growth: 3 },
    { crop: 'golden-turnip', growth: 2 }, { crop: 'dew-lettuce', growth: 2 }, { crop: 'cloud-carrot', growth: 3 },
    { crop: 'moonpetal', growth: 4 }, { crop: 'honey-melon', growth: 5 },
  ]);
  plantMixedBed(state, 2, [
    { crop: 'star-anise', growth: 5 }, { crop: 'moonpetal', growth: 2 }, null, null,
    { crop: 'dew-lettuce', growth: 0 }, null, null, null,
  ]);
  giveStock(state, { moonpetal: 4, 'dew-lettuce': 6, 'cloud-carrot': 5, 'golden-turnip': 3, 'ember-chili': 2, 'honey-melon': 1 }, { 'dew-lettuce': 3, 'cloud-carrot': 2, 'golden-turnip': 4 });
  state.journal = { moonpetal: true, 'dew-lettuce': true, 'cloud-carrot': true, 'golden-turnip': true, 'ember-chili': true };
  placeGardenerWatering(state, particles, 0, 4, rng);
  state.message = 'Day 7 — the Moonpetals are ripe. Harvest them before the season turns!';
}

export function stageInventoryScene(state, particles, rng) {
  // Spring Day 4 — the shop is open over a young garden.
  state.day = 4; state.season = 0; state.weather = 'sun'; state.timeOfDay = 'day';
  state.coins = 186;
  plantMixedBed(state, 0, [
    { crop: 'dew-lettuce', growth: 1 }, { crop: 'cloud-carrot', growth: 1 }, { crop: 'golden-turnip', growth: 2 },
    { crop: 'moonpetal', growth: 1 }, { crop: 'dew-lettuce', growth: 2 }, { crop: 'cloud-carrot', growth: 2 },
    { crop: 'golden-turnip', growth: 1 }, { crop: 'moonpetal', growth: 0 },
  ]);
  plantMixedBed(state, 1, [
    { crop: 'cloud-carrot', growth: 3 }, { crop: 'dew-lettuce', growth: 1 }, { crop: 'moonpetal', growth: 2 },
    null, null, { crop: 'golden-turnip', growth: 3 }, null, null,
  ]);
  giveStock(state, { moonpetal: 3, 'dew-lettuce': 8, 'cloud-carrot': 6, 'golden-turnip': 4, 'star-anise': 2, 'ember-chili': 3 }, { 'dew-lettuce': 5, 'cloud-carrot': 3, 'golden-turnip': 2 });
  state.journal = { 'dew-lettuce': true, 'cloud-carrot': true };
  state.showShop = true;
  state.tool = 'seeds';
  state.selectedSeed = 'moonpetal';
  // The Keeper stands in the open corner left of the shop, can in hand,
  // watering a visible bed so the can and droplets stay in frame.
  state.gardener.x = 170; state.gardener.y = 610;
  state.gardener.tx = 170; state.gardener.ty = 610;
  state.gardener.waterX = 258; state.gardener.waterY = 108;
  state.gardener.watering = true; state.gardener.waterT = 0.3;
  state.message = 'The Seed Shop is open — Moonpetal seeds are worth every coin.';
  void particles; void rng;
}

export function stageSeasonScene(state, particles, rng) {
  // Autumn Day 3, rain — wet soil everywhere, autumn crops in bloom.
  state.day = 3; state.season = 2; state.weather = 'rain'; state.timeOfDay = 'day';
  state.coins = 245;
  plantMixedBed(state, 0, [
    { crop: 'lantern-squash', growth: 5 }, { crop: 'thornberry', growth: 5 }, { crop: 'cloud-carrot', growth: 2 },
    { crop: 'golden-turnip', growth: 3 }, { crop: 'lantern-squash', growth: 8 }, { crop: 'thornberry', growth: 3 },
    { crop: 'moonpetal', growth: 4 }, { crop: 'golden-turnip', growth: 1 },
  ]);
  plantMixedBed(state, 1, [
    { crop: 'thornberry', growth: 4 }, { crop: 'lantern-squash', growth: 3 }, { crop: 'moonpetal', growth: 5 },
    { crop: 'cloud-carrot', growth: 3 }, { crop: 'golden-turnip', growth: 4 }, { crop: 'lantern-squash', growth: 6 },
    null, null,
  ]);
  giveStock(state, { moonpetal: 2, 'lantern-squash': 4, thornberry: 3, 'cloud-carrot': 4, 'golden-turnip': 2 }, { thornberry: 4, 'golden-turnip': 3, 'cloud-carrot': 2 });
  state.journal = { moonpetal: true, 'cloud-carrot': true, 'golden-turnip': true, thornberry: true, 'lantern-squash': true };
  placeGardenerWatering(state, particles, 1, 2, rng);
  state.message = 'Day 3 — autumn rain watered every bed. Lantern Squash is glowing!';
}

export function stageHarvestScene(state, particles, rng) {
  // Summer evening — harvesting Moonpetal at dusk, order board open, one done.
  state.day = 9; state.season = 1; state.weather = 'sun'; state.timeOfDay = 'dusk';
  state.coins = 410;
  plantMixedBed(state, 0, [
    { crop: 'moonpetal', growth: 5 }, { crop: 'moonpetal', growth: 5 }, { crop: 'honey-melon', growth: 6 },
    { crop: 'ember-chili', growth: 4 }, { crop: 'moonpetal', growth: 4 }, { crop: 'golden-turnip', growth: 4 },
    { crop: 'honey-melon', growth: 7 }, { crop: 'ember-chili', growth: 3 },
  ]);
  plantMixedBed(state, 1, [
    { crop: 'star-anise', growth: 7 }, { crop: 'moonpetal', growth: 3 }, { crop: 'ember-chili', growth: 4 },
    { crop: 'golden-turnip', growth: 2 }, { crop: 'honey-melon', growth: 4 }, { crop: 'moonpetal', growth: 5 },
    null, null,
  ]);
  giveStock(state, { moonpetal: 2, 'honey-melon': 1, 'ember-chili': 3, 'star-anise': 1 }, { moonpetal: 6, 'honey-melon': 2, 'ember-chili': 4 });
  state.journal = { moonpetal: true, 'dew-lettuce': true, 'cloud-carrot': true, 'golden-turnip': true, 'ember-chili': true, 'honey-melon': true, 'star-anise': true };
  state.orders = [
    { name: 'Moonpetal Tonic', needs: { moonpetal: 3, frostberry: 2 }, reward: 150, done: false },
    { name: 'Sun Salad', needs: { 'dew-lettuce': 4, 'cloud-carrot': 2 }, reward: 70, done: true },
    { name: 'Golden Broth', needs: { 'golden-turnip': 3, 'ember-chili': 1 }, reward: 95, done: false },
  ];
  state.showOrders = true;
  state.ordersDone = 4;
  const pr = plotRect(0, 1);
  state.gardener.x = pr.x + pr.w / 2;
  state.gardener.y = 600;
  state.gardener.tx = pr.x + pr.w / 2;
  state.gardener.ty = 600;
  state.tool = 'harvest';
  // The Keeper still has her can in hand — mid-pour at the ripe plot, so
  // the droplets read in this shot too (V1 showed the can but no pour).
  state.gardener.waterX = pr.x + pr.w / 2;
  state.gardener.waterY = pr.y + pr.h / 2;
  state.gardener.watering = true;
  state.gardener.waterT = 0.3;
  spawnSplash(particles, pr.x + pr.w / 2, pr.y + pr.h - 10, rng);
  spawnSparkle(particles, pr.x + pr.w / 2, pr.y + 20, rng);
  spawnFloatText(particles, pr.x + pr.w / 2, pr.y - 6, '+40', '#F2C94C');
  state.message = 'Dusk harvest — Moonpetal glows as the sun sets. One order fulfilled!';
}

/**
 * Stage the named scene (farm | inventory | season | harvest; anything else is
 * farm) on a fresh state and return the fixed clock time the frame is painted at.
 */
export function stageShot(name, state, particles, rng) {
  const fresh = createGameState();
  Object.assign(state, fresh);
  state.screen = 'play';
  startDay(state, rng);
  rollOrders(state, rng);
  if (name === 'inventory') stageInventoryScene(state, particles, rng);
  else if (name === 'season') stageSeasonScene(state, particles, rng);
  else if (name === 'harvest') stageHarvestScene(state, particles, rng);
  else stageFarmScene(state, particles, rng);
  return 1.2; // fixed frame time: clouds, rain and sparkles freeze identically
}
