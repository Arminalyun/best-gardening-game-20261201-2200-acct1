// Game state: one plain object, plus the day rollover, weather roll and orders.
// Nothing here touches the canvas — state.js only mutates data.
import { BRASS_CAN_PRICE, CAN_CAPACITY, DAYS_PER_SEASON, MAX_BEDS, PLOTS_PER_BED, SAVE_KEY, SEASONS, SPRINKLER_PRICE, START_COINS } from './config.js';
import { CROPS, cropById, isInSeason } from './crops.js';
import { seededShuffle } from './random.js';

export const ORDER_POOL = [
  { name: 'Moonpetal Tonic', needs: { moonpetal: 3, 'frostberry': 2 }, reward: 150 },
  { name: 'Sun Salad', needs: { 'dew-lettuce': 4, 'cloud-carrot': 2 }, reward: 70 },
  { name: 'Golden Broth', needs: { 'golden-turnip': 3, 'ember-chili': 1 }, reward: 95 },
  { name: 'Winter Jam', needs: { thornberry: 3, frostberry: 2 }, reward: 130 },
  { name: 'Harvest Feast', needs: { 'lantern-squash': 2, 'honey-melon': 1 }, reward: 160 },
  { name: 'Spice Satchel', needs: { 'star-anise': 2, 'ember-chili': 2 }, reward: 175 },
  { name: 'Moonlit Tea', needs: { moonpetal: 2, 'star-anise': 1 }, reward: 140 },
  { name: 'Root Basket', needs: { 'cloud-carrot': 3, 'golden-turnip': 2 }, reward: 80 },
];

export function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, dryDays: 0, wilted: false, pop: 0 };
}

export function createBed() {
  const plots = [];
  for (let i = 0; i < PLOTS_PER_BED; i += 1) plots.push(emptyPlot());
  return { plots, sprinkler: false };
}

export function createGameState() {
  return {
    coins: START_COINS,
    day: 1, // 1..10 within the season
    season: 0, // index into SEASONS
    year: 1,
    weather: 'sun',
    timeOfDay: 'day', // day | dusk | night
    beds: [createBed(), createBed()],
    seeds: { 'dew-lettuce': 3, 'cloud-carrot': 2, moonpetal: 1 },
    harvest: {},
    can: CAN_CAPACITY,
    brassCan: false,
    fertilizer: 0,
    orders: [],
    ordersDone: 0,
    journal: {}, // crop id -> true once harvested
    tool: 'water',
    selectedSeed: 'dew-lettuce',
    screen: 'title', // title | play | end
    paused: false,
    showShop: false,
    showOrders: false,
    showJournal: false,
    showHelp: false,
    message: 'Welcome to Moonpetal Gardens. Till a plot, plant a seed, water it daily.',
    tooltip: '',
    gardener: { x: 300, y: 600, tx: 300, ty: 600, watering: false, waterT: 0, waterX: 300, waterY: 300 },
    ended: false,
    dayCount: 0, // total days played
  };
}

export function seasonName(state) {
  return SEASONS[state.season];
}

export function seasonDay(state) {
  return state.day;
}

/** Roll today's weather from the seeded RNG (rain auto-waters, drought dries). */
export function rollWeather(state, rng) {
  const roll = rng.next();
  if (roll < 0.55) return 'sun';
  if (roll < 0.75) return 'rain';
  if (roll < 0.88) return 'cloudy';
  return 'drought';
}

/** Pick 3 fresh apothecary orders for the day. */
export function rollOrders(state, rng) {
  const pool = seededShuffle(ORDER_POOL, rng);
  state.orders = pool.slice(0, 3).map((o) => ({ name: o.name, needs: { ...o.needs }, reward: o.reward, done: false }));
}

export function startDay(state, rng) {
  state.weather = rollWeather(state, rng);
  rollOrders(state, rng);
  state.can = CAN_CAPACITY;
  for (const bed of state.beds) {
    if (bed.sprinkler) {
      for (const plot of bed.plots) plot.moisture = 3;
    }
  }
  if (state.weather === 'rain') {
    for (const bed of state.beds) {
      for (const plot of bed.plots) plot.moisture = 3;
    }
    state.message = `Day ${state.day} — rain watered every bed!`;
  } else if (state.weather === 'drought') {
    state.message = `Day ${state.day} — drought! Soil dries twice as fast.`;
  } else {
    state.message = `Day ${state.day} of ${seasonName(state)}. ${state.weather === 'cloudy' ? 'Cloudy skies.' : 'A sunny day in the garden.'}`;
  }
}

/** Advance one day: grow watered crops, dry the soil, wilt the neglected. */
export function endDay(state, rng) {
  const season = seasonName(state);
  const loss = state.weather === 'drought' ? 2 : 1;
  let grown = 0;
  let wilted = 0;
  for (const bed of state.beds) {
    for (const plot of bed.plots) {
      if (!plot.crop || plot.wilted) continue;
      const crop = cropById(plot.crop);
      if (!isInSeason(crop, season)) {
        plot.wilted = true;
        wilted += 1;
        continue;
      }
      if (plot.moisture >= crop.water) {
        plot.growth += 1;
        plot.dryDays = 0;
        plot.pop = 1;
        grown += 1;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 3) {
          plot.wilted = true;
          wilted += 1;
        }
      }
      plot.moisture = Math.max(0, plot.moisture - loss);
    }
  }
  state.dayCount += 1;
  state.day += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.season += 1;
    if (state.season >= SEASONS.length) {
      state.season = 0;
      state.year += 1;
      if (journalComplete(state)) {
        state.screen = 'end';
        state.ended = true;
      }
    }
  }
  startDay(state, rng);
  const bits = [];
  if (grown > 0) bits.push(`${grown} crop${grown > 1 ? 's' : ''} grew`);
  if (wilted > 0) bits.push(`${wilted} wilted`);
  if (bits.length > 0) state.message = `Day ${state.day} — ${bits.join(', ')}.`;
  saveGame(state);
  return { grown, wilted };
}

export function journalComplete(state) {
  return CROPS.every((c) => state.journal[c.id]);
}

export function journalCount(state) {
  return CROPS.filter((c) => state.journal[c.id]).length;
}

export function canFulfillOrder(state, order) {
  return Object.keys(order.needs).every((id) => (state.harvest[id] || 0) >= order.needs[id]);
}

export function fulfillOrder(state, order) {
  if (order.done || !canFulfillOrder(state, order)) return false;
  for (const id of Object.keys(order.needs)) state.harvest[id] -= order.needs[id];
  state.coins += order.reward;
  state.ordersDone += 1;
  order.done = true;
  state.message = `Order fulfilled: ${order.name} (+${order.reward} coins)`;
  saveGame(state);
  return true;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop || state.coins < crop.seedPrice) return false;
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  saveGame(state);
  return true;
}

export function sellHarvest(state, cropId, count) {
  const have = state.harvest[cropId] || 0;
  if (have <= 0) return 0;
  const crop = cropById(cropId);
  const n = Math.min(count, have);
  state.harvest[cropId] -= n;
  state.coins += n * crop.sellPrice;
  saveGame(state);
  return n * crop.sellPrice;
}

export function buyBed(state) {
  if (state.beds.length >= MAX_BEDS) return false;
  const price = [0, 0, 120, 200, 320][state.beds.length];
  if (state.coins < price) return false;
  state.coins -= price;
  state.beds.push(createBed());
  state.message = `New bed built! ${state.beds.length} beds now.`;
  saveGame(state);
  return true;
}

export function buyBrassCan(state) {
  if (state.brassCan || state.coins < BRASS_CAN_PRICE) return false;
  state.coins -= BRASS_CAN_PRICE;
  state.brassCan = true;
  state.message = 'Brass Can bought — watering now covers 3 plots in a row!';
  saveGame(state);
  return true;
}

export function buySprinkler(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.sprinkler || state.coins < SPRINKLER_PRICE) return false;
  state.coins -= SPRINKLER_PRICE;
  bed.sprinkler = true;
  state.message = `Sprinkler installed on bed ${bedIndex + 1} — auto-waters every morning.`;
  saveGame(state);
  return true;
}

export function buyFertilizer(state) {
  if (state.coins < 15) return false;
  state.coins -= 15;
  state.fertilizer += 1;
  saveGame(state);
  return true;
}

export function saveGame(state) {
  try {
    const data = {
      coins: state.coins, day: state.day, season: state.season, year: state.year,
      beds: state.beds, seeds: state.seeds, harvest: state.harvest,
      brassCan: state.brassCan, fertilizer: state.fertilizer,
      ordersDone: state.ordersDone, journal: state.journal, dayCount: state.dayCount,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage can be off: the game still plays, it just does not persist.
  }
}

export function loadGame() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data.coins !== 'number' || !Array.isArray(data.beds)) return null;
    const state = createGameState();
    Object.assign(state, {
      coins: data.coins, day: data.day, season: data.season, year: data.year,
      beds: data.beds, seeds: data.seeds || {}, harvest: data.harvest || {},
      brassCan: !!data.brassCan, fertilizer: data.fertilizer || 0,
      ordersDone: data.ordersDone || 0, journal: data.journal || {},
      dayCount: data.dayCount || 0,
    });
    state.screen = 'play';
    state.message = 'Welcome back, Keeper. Your garden waited for you.';
    return state;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}
