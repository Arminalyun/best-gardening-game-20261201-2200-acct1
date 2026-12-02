// Moonpetal Gardens — every tunable number, colour and layout rect in one place.
// The whole game draws on a fixed 1280x720 logical field and scales to the window.
export const FIELD = { width: 1280, height: 720 };

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_BIG = 'bold 20px ' + FONT;
export const FONT_MED = 'bold 16px ' + FONT;
export const FONT_SMALL = '13px ' + FONT;
export const FONT_TITLE = 'bold 44px ' + FONT;

export const PALETTE = {
  skySpringTop: '#A8D8EA', skySpringBot: '#EAF6D8',
  skySummerTop: '#7FC4EE', skySummerBot: '#FFF3C4',
  skyAutumnTop: '#E8A85C', skyAutumnBot: '#FBE3B0',
  skyWinterTop: '#9DB8D2', skyWinterBot: '#E8EEF4',
  skyDuskTop: '#5B4A8A', skyDuskBot: '#E8A06A',
  hillFar: '#8FBC7A', hillNear: '#6FA85C',
  hillAutumnFar: '#C99A5B', hillAutumnNear: '#A87B45',
  hillWinterFar: '#B9C9D6', hillWinterNear: '#9FB4C6',
  grass: '#7FB069', grassDark: '#5E9150',
  soilDry: '#A9714B', soilDryLight: '#C08A5E', soilWet: '#5C3A24', soilWetLight: '#7A4E30',
  bedWood: '#8A5A33', bedWoodDark: '#6B4423',
  panel: '#FFF9EC', panelBorder: '#6B4A2F', panelSoft: '#F3E7CE',
  ink: '#2E2A26', inkSoft: '#6B5B4A',
  gold: '#F2C94C', goldDark: '#C79A1E',
  moonViolet: '#B388EB', moonGlow: '#E6D6FF',
  waterBlue: '#4FA8D8', rainBlue: '#7FB8D8',
  red: '#C0392B', green: '#3E7A34',
};

export const SEASON_COLORS = [
  { name: 'Spring', days: 10, skyTop: PALETTE.skySpringTop, skyBot: PALETTE.skySpringBot, hillFar: '#93C98A', hillNear: '#6FA85C', accent: '#E58AA8' },
  { name: 'Summer', days: 10, skyTop: PALETTE.skySummerTop, skyBot: PALETTE.skySummerBot, hillFar: PALETTE.hillFar, hillNear: PALETTE.hillNear, accent: '#F2C94C' },
  { name: 'Autumn', days: 10, skyTop: PALETTE.skyAutumnTop, skyBot: PALETTE.skyAutumnBot, hillFar: PALETTE.hillAutumnFar, hillNear: PALETTE.hillAutumnNear, accent: '#D97B29' },
  { name: 'Winter', days: 10, skyTop: PALETTE.skyWinterTop, skyBot: PALETTE.skyWinterBot, hillFar: PALETTE.hillWinterFar, hillNear: PALETTE.hillWinterNear, accent: '#7FA8C9' },
];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 10;
export const DAYS_PER_YEAR = 40;

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', hotkey: '1', hint: 'Till soil' },
  { id: 'seeds', name: 'Seeds', hotkey: '2', hint: 'Plant a seed' },
  { id: 'water', name: 'Water', hotkey: '3', hint: 'Water a plot' },
  { id: 'harvest', name: 'Harvest', hotkey: '4', hint: 'Pick ripe crops' },
  { id: 'fertilizer', name: 'Fertilizer', hotkey: '5', hint: '+1 growth stage' },
];

export const START_COINS = 40;
export const CAN_CAPACITY = 10;
export const BED_PRICES = [0, 0, 120, 200, 320];
export const BRASS_CAN_PRICE = 150;
export const SPRINKLER_PRICE = 250;
export const FERTILIZER_PRICE = 15;
export const MAX_BEDS = 5;
export const PLOTS_PER_BED = 8;
export const SAVE_KEY = 'moonpetal-gardens.save.v1';

// Layout rects on the 1280x720 field.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  calendar: { x: 10, y: 6, w: 520, h: 44 },
  coins: { x: 545, y: 6, w: 190, h: 44 },
  topButtons: { x: 750, y: 8, w: 520, h: 40 },
  toolbar: { x: 8, y: 66, w: 66, h: 480 },
  panel: { x: 1000, y: 66, w: 272, h: 480 },
  beds: { x: 90, y: 66, w: 896, h: 480 },
  bottomBar: { x: 8, y: 664, w: 1264, h: 48 },
  well: { x: 905, y: 560, w: 80, h: 96 },
};
// Bed frames: two columns, three rows. Bed i (0..4) -> grid position.
export const BED_ORIGINS = [
  { x: 96, y: 66 }, { x: 548, y: 66 },
  { x: 96, y: 228 }, { x: 548, y: 228 },
  { x: 96, y: 390 },
];
export const PLOT_W = 96;
export const PLOT_H = 64;
export const PLOT_GAP_X = 8;
export const PLOT_GAP_Y = 8;
export const BED_PAD = 10;

export function bedRect(index) {
  const o = BED_ORIGINS[index];
  return {
    x: o.x, y: o.y,
    w: BED_PAD * 2 + 4 * PLOT_W + 3 * PLOT_GAP_X,
    h: BED_PAD * 2 + 2 * PLOT_H + PLOT_GAP_Y,
  };
}

export function plotRect(bedIndex, plotIndex) {
  const o = BED_ORIGINS[bedIndex];
  const col = plotIndex % 4;
  const row = Math.floor(plotIndex / 4);
  return {
    x: o.x + BED_PAD + col * (PLOT_W + PLOT_GAP_X),
    y: o.y + BED_PAD + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W, h: PLOT_H,
  };
}

export const WEATHERS = {
  sun: { name: 'Sunny', icon: '☀', waterLoss: 1, growthBonus: 0 },
  rain: { name: 'Rainy', icon: '🌧', waterLoss: 0, growthBonus: 0 },
  drought: { name: 'Drought', icon: '☀', waterLoss: 2, growthBonus: 0 },
  cloudy: { name: 'Cloudy', icon: '☁', waterLoss: 1, growthBonus: 0 },
};
