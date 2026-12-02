// UI geometry and click classification: every clickable rect in the game lives
// here, so the renderer and the click handler can never disagree about where a
// button is. main.js asks classifyClick() what a point means, then acts on it.
import { LAYOUT } from './config.js';
import { CROPS } from './crops.js';

export const TOP_BUTTONS = [
  { id: 'end', label: 'End Day' },
  { id: 'shop', label: 'Shop (B)' },
  { id: 'orders', label: 'Orders (O)' },
  { id: 'journal', label: 'Journal (J)' },
  { id: 'mute', label: 'Mute (M)' },
  { id: 'help', label: 'Help (H)' },
];

export function topButtonRect(index) {
  return { x: 750 + index * 86, y: 8, w: 82, h: 40 };
}

export function toolRect(index) {
  return { x: LAYOUT.toolbar.x, y: LAYOUT.toolbar.y + index * 64, w: 66, h: 56 };
}

export function pointInRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** Inventory rows for the right panel: seeds with stock, then harvested crops.
 *  Rows start below the SEEDS header (panel.y + 54); the harvest header sits
 *  right after the last seed row. */
export function inventoryRows(state) {
  const seeds = [];
  const harvest = [];
  const px = LAYOUT.panel.x + 10;
  let y = LAYOUT.panel.y + 54;
  for (const crop of CROPS) {
    const n = state.seeds[crop.id] || 0;
    if (n > 0) {
      seeds.push({ crop, count: n, rect: { x: px, y, w: LAYOUT.panel.w - 20, h: 28 } });
      y += 30;
    }
  }
  const harvestHeaderY = y + 8;
  y = harvestHeaderY + 18;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n > 0) {
      harvest.push({ crop, count: n, rect: { x: px, y, w: LAYOUT.panel.w - 20, h: 28 } });
      y += 30;
    }
  }
  return { seeds, harvest, harvestHeaderY };
}

/** Shop overlay geometry: seed rows + upgrade rows, all clickable. */
export function shopRows(state) {
  const panel = { x: 320, y: 80, w: 640, h: 540 };
  const rows = [];
  let y = panel.y + 74;
  for (const crop of CROPS) {
    rows.push({ kind: 'shop-buy-seed', crop, rect: { x: panel.x + 16, y, w: panel.w - 32, h: 32 } });
    y += 34;
  }
  const upgrades = [];
  y += 8;
  upgrades.push({ kind: 'shop-brass', label: 'Brass Can — water 3 plots at once', price: 150, owned: state.brassCan, rect: { x: panel.x + 16, y, w: panel.w - 32, h: 30 } });
  y += 34;
  upgrades.push({ kind: 'shop-bed', label: 'New garden bed', price: [0, 0, 120, 200, 320][state.beds.length], owned: state.beds.length >= 5, rect: { x: panel.x + 16, y, w: panel.w - 32, h: 30 } });
  y += 34;
  upgrades.push({ kind: 'shop-fertilizer', label: 'Fertilizer — +1 growth stage', price: 15, owned: false, rect: { x: panel.x + 16, y, w: panel.w - 32, h: 30 } });
  return { panel, rows, upgrades };
}

/** Order cards inside the orders overlay. */
export function orderCards(state) {
  const panel = { x: 380, y: 140, w: 520, h: 380 };
  return state.orders.map((order, i) => ({
    order, index: i,
    rect: { x: panel.x + 16, y: panel.y + 56 + i * 100, w: panel.w - 32, h: 88 },
    button: { x: panel.x + panel.w - 140, y: panel.y + 56 + i * 100 + 48, w: 120, h: 30 },
  }));
}

export function overlayCloseRect(panel) {
  return { x: panel.x + panel.w - 44, y: panel.y + 8, w: 34, h: 28 };
}

/**
 * What does a click at game coordinates (x, y) mean? Returns a small
 * descriptor; main.js performs the action. Overlays take priority over the
 * garden underneath them.
 */
export function classifyClick(state, x, y) {
  // Top bar buttons.
  for (let i = 0; i < TOP_BUTTONS.length; i += 1) {
    if (pointInRect(x, y, topButtonRect(i))) return { kind: 'top', id: TOP_BUTTONS[i].id };
  }
  // Well refills the can.
  if (pointInRect(x, y, LAYOUT.well)) return { kind: 'well' };
  // Overlays first.
  if (state.showShop) {
    const shop = shopRows(state);
    if (pointInRect(x, y, overlayCloseRect(shop.panel))) return { kind: 'close-shop' };
    for (const row of shop.rows) {
      if (pointInRect(x, y, row.rect)) return { kind: 'shop-buy-seed', crop: row.crop };
    }
    for (const up of shop.upgrades) {
      if (pointInRect(x, y, up.rect)) return { kind: up.kind };
    }
    if (pointInRect(x, y, shop.panel)) return { kind: 'overlay-block' };
    return { kind: 'close-shop' };
  }
  if (state.showOrders) {
    const panel = { x: 380, y: 140, w: 520, h: 380 };
    if (pointInRect(x, y, overlayCloseRect(panel))) return { kind: 'close-orders' };
    for (const card of orderCards(state)) {
      if (pointInRect(x, y, card.button)) return { kind: 'order-fulfill', index: card.index };
    }
    if (pointInRect(x, y, panel)) return { kind: 'overlay-block' };
    return { kind: 'close-orders' };
  }
  if (state.showJournal) {
    const panel = { x: 360, y: 120, w: 560, h: 420 };
    if (pointInRect(x, y, overlayCloseRect(panel))) return { kind: 'close-journal' };
    if (pointInRect(x, y, panel)) return { kind: 'overlay-block' };
    return { kind: 'close-journal' };
  }
  if (state.showHelp) {
    const panel = { x: 340, y: 120, w: 600, h: 440 };
    if (pointInRect(x, y, overlayCloseRect(panel))) return { kind: 'close-help' };
    const ng = { x: panel.x + 200, y: panel.y + panel.h - 64, w: 200, h: 36 };
    if (pointInRect(x, y, ng)) return { kind: 'new-game' };
    if (pointInRect(x, y, panel)) return { kind: 'overlay-block' };
    return { kind: 'close-help' };
  }
  // Toolbar.
  for (let i = 0; i < 5; i += 1) {
    if (pointInRect(x, y, toolRect(i))) return { kind: 'tool', index: i };
  }
  // Inventory panel rows.
  const rows = inventoryRows(state);
  for (const row of rows.seeds) {
    if (pointInRect(x, y, row.rect)) return { kind: 'seed', crop: row.crop };
  }
  for (const row of rows.harvest) {
    if (pointInRect(x, y, row.rect)) return { kind: 'harvest', crop: row.crop };
  }
  // The garden itself.
  return { kind: 'garden', x, y };
}
