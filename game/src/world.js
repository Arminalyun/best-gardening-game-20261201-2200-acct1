// Plot actions: the verbs of the core loop — till, plant, water, harvest, fertilize.
// Each returns true when it changed the world, so callers know when to play a
// sound, spawn particles and save.
import { cropById, daysToRipe, isInSeason } from './crops.js';
import { seasonName, saveGame } from './state.js';

export function plotAt(state, bedIndex, plotIndex) {
  const bed = state.beds[bedIndex];
  return bed ? bed.plots[plotIndex] || null : null;
}

export function tillPlot(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot || plot.tilled) return false;
  plot.tilled = true;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  saveGame(state);
  return true;
}

export function clearWilted(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot || !plot.wilted) return false;
  plot.wilted = false;
  plot.crop = null;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.tilled = true;
  saveGame(state);
  return true;
}

export function plantSeed(state, bedIndex, plotIndex, cropId) {
  const plot = plotAt(state, bedIndex, plotIndex);
  const crop = cropById(cropId);
  if (!plot || !crop) return false;
  if (!plot.tilled || plot.crop || plot.wilted) return false;
  if ((state.seeds[cropId] || 0) <= 0) return false;
  if (!isInSeason(crop, seasonName(state))) {
    state.message = `${crop.name} is out of season — it would wilt.`;
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.pop = 1;
  state.message = `Planted ${crop.name}. Water it every day!`;
  saveGame(state);
  return true;
}

export function waterPlot(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot || !plot.tilled || state.can <= 0) return false;
  plot.moisture = Math.min(3, plot.moisture + 1);
  state.can -= 1;
  saveGame(state);
  return true;
}

/** Water a plot and, with the Brass Can, its two neighbours in the same row. */
export function waterRow(state, bedIndex, plotIndex) {
  const targets = [plotIndex];
  if (state.brassCan) {
    if (plotIndex % 4 > 0) targets.push(plotIndex - 1);
    if (plotIndex % 4 < 3) targets.push(plotIndex + 1);
  }
  let any = false;
  for (const i of targets) {
    if (waterPlot(state, bedIndex, i)) any = true;
  }
  return any;
}

export function refillCan(state) {
  if (state.can >= 10) return false;
  state.can = 10;
  state.message = 'Watering can refilled at the well.';
  saveGame(state);
  return true;
}

export function harvestPlot(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot || !plot.crop || plot.wilted) return false;
  const crop = cropById(plot.crop);
  if (plot.growth < crop.days) return false;
  state.harvest[plot.crop] = (state.harvest[plot.crop] || 0) + 1;
  state.journal[plot.crop] = true;
  const earned = crop.sellPrice;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.pop = 0;
  state.message = `Harvested ${crop.name} — worth ${earned} coins.`;
  saveGame(state);
  return true;
}

export function applyFertilizer(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot || !plot.crop || plot.wilted || state.fertilizer <= 0) return false;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.days) return false;
  state.fertilizer -= 1;
  plot.growth = Math.min(crop.days, plot.growth + 1);
  plot.pop = 1;
  state.message = `${crop.name} boosted — ${daysToRipe(crop, plot.growth)} day${daysToRipe(crop, plot.growth) === 1 ? '' : 's'} to ripe.`;
  saveGame(state);
  return true;
}

/** True when the plot needs the player's attention (dry crop, ripe crop, wilt). */
export function plotNeedsAttention(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot || !plot.crop) return null;
  if (plot.wilted) return 'wilted';
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.days) return 'ripe';
  if (plot.moisture < crop.water) return 'thirsty';
  return null;
}

/** One-line status for the tooltip under the garden. */
export function plotTooltip(state, bedIndex, plotIndex) {
  const plot = plotAt(state, bedIndex, plotIndex);
  if (!plot) return '';
  if (!plot.tilled) return 'Untilled grass — use the Hoe (1).';
  if (plot.wilted) return 'Wilted plant — clear it with the Hoe (1).';
  if (!plot.crop) return `Tilled soil — plant a seed (2). Moisture ${plot.moisture}/3.`;
  const crop = cropById(plot.crop);
  const stage = plot.growth >= crop.days ? 'Ripe' : `${crop.days - plot.growth} day${crop.days - plot.growth === 1 ? '' : 's'} to ripe`;
  return `${crop.name} · ${stage} · moisture ${plot.moisture}/3 (needs ${crop.water})`;
}
