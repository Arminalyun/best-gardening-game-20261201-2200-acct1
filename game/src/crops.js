// Crop data — one table drives the whole game: growth time, water need, seasons,
// prices and the colours each growth stage draws with. No crop logic lives here,
// only the definitions and the small pure helpers over them.
export const CROPS = [
  { id: 'moonpetal', name: 'Moonpetal', days: 5, water: 2, seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], seedPrice: 16, sellPrice: 40, leaf: '#5E8F5A', bloom: '#B388EB', fruit: '#E6D6FF', shape: 'petal', blurb: 'Glows at night. The apothecary\'s favourite.' },
  { id: 'dew-lettuce', name: 'Dew Lettuce', days: 2, water: 2, seasons: ['Spring'], seedPrice: 4, sellPrice: 9, leaf: '#7FB069', bloom: '#A8D08A', fruit: '#C9E39A', shape: 'leafy', blurb: 'Fast cash, crisp and dewy.' },
  { id: 'cloud-carrot', name: 'Cloud Carrot', days: 3, water: 1, seasons: ['Spring', 'Autumn'], seedPrice: 5, sellPrice: 12, leaf: '#5E9150', bloom: '#F2A65A', fruit: '#E8823A', shape: 'root', blurb: 'Sweet roots, easy to please.' },
  { id: 'golden-turnip', name: 'Golden Turnip', days: 4, water: 1, seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], seedPrice: 8, sellPrice: 18, leaf: '#6FA85C', bloom: '#F2C94C', fruit: '#E8B020', shape: 'root', blurb: 'Steady gold in every season.' },
  { id: 'ember-chili', name: 'Ember Chili', days: 4, water: 1, seasons: ['Summer'], seedPrice: 9, sellPrice: 22, leaf: '#4E7A44', bloom: '#E85D3A', fruit: '#C0392B', shape: 'bush', blurb: 'Hot as a summer afternoon.' },
  { id: 'thornberry', name: 'Thornberry', days: 5, water: 1, seasons: ['Autumn', 'Winter'], seedPrice: 11, sellPrice: 26, leaf: '#3E6B3A', bloom: '#8A5A9E', fruit: '#5B2E7A', shape: 'bush', blurb: 'Thorny, frost-hardy, worth it.' },
  { id: 'frostberry', name: 'Frostberry', days: 6, water: 1, seasons: ['Winter'], seedPrice: 13, sellPrice: 30, leaf: '#7FA8C9', bloom: '#BFE3F2', fruit: '#8FD0E8', shape: 'bush', blurb: 'Ice-blue berries of deep winter.' },
  { id: 'honey-melon', name: 'Honey Melon', days: 7, water: 3, seasons: ['Summer'], seedPrice: 22, sellPrice: 55, leaf: '#5E9150', bloom: '#F2D06B', fruit: '#E8A020', shape: 'melon', blurb: 'Huge payoff — and very thirsty.' },
  { id: 'lantern-squash', name: 'Lantern Squash', days: 8, water: 2, seasons: ['Autumn'], seedPrice: 20, sellPrice: 48, leaf: '#6B8F3A', bloom: '#F2A65A', fruit: '#D97B29', shape: 'melon', blurb: 'Glows like a lantern in autumn.' },
  { id: 'star-anise', name: 'Star Anise Vine', days: 9, water: 2, seasons: ['Spring', 'Summer'], seedPrice: 28, sellPrice: 70, leaf: '#4E7A44', bloom: '#C98A5A', fruit: '#8A5A2E', shape: 'vine', blurb: 'The longest wait, the richest spice.' },
];

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Flowering', 'Ripe'];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

/** Growth stage 0..4 from watered days. Stage 4 (ripe) is ready to harvest. */
export function stageOf(crop, growth) {
  if (!crop) return 0;
  const ratio = growth / crop.days;
  if (ratio >= 1) return 4;
  if (ratio >= 0.6) return 3;
  if (ratio >= 0.4) return 2;
  if (ratio >= 0.2) return 1;
  return 0;
}

export function stageName(crop, growth) {
  return STAGE_NAMES[stageOf(crop, growth)];
}

export function isInSeason(crop, seasonName) {
  return crop.seasons.indexOf(seasonName) !== -1;
}

export function sellPrice(crop) {
  return crop.sellPrice;
}

/** Days of watering left until ripe (0 when ripe). */
export function daysToRipe(crop, growth) {
  return Math.max(0, crop.days - growth);
}
