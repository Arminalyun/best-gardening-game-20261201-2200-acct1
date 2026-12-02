// Mouse + keyboard: converts raw events into game coordinates and queued
// actions. No game rules live here — main.js decides what a click means.
export const ACTION_END_DAY = 1;
export const ACTION_SHOP = 2;
export const ACTION_ORDERS = 4;
export const ACTION_JOURNAL = 8;
export const ACTION_MUTE = 16;
export const ACTION_HELP = 32;
export const ACTION_PAUSE = 64;
export const ACTION_CONFIRM = 128;
export const ACTION_NEW_GAME = 256;

export function createInput(canvas) {
  const clicks = [];
  let actions = 0;
  let mouse = { x: 0, y: 0 };
  let keys = new Set();

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    mouse = toGame(e.clientX, e.clientY);
  });
  canvas.addEventListener('click', (e) => {
    clicks.push(toGame(e.clientX, e.clientY));
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key === ' ') { actions |= ACTION_END_DAY; e.preventDefault(); }
    else if (e.key.toLowerCase() === 'b') actions |= ACTION_SHOP;
    else if (e.key.toLowerCase() === 'o') actions |= ACTION_ORDERS;
    else if (e.key.toLowerCase() === 'j') actions |= ACTION_JOURNAL;
    else if (e.key.toLowerCase() === 'm') actions |= ACTION_MUTE;
    else if (e.key.toLowerCase() === 'h') actions |= ACTION_HELP;
    else if (e.key.toLowerCase() === 'p' || e.key === 'Escape') actions |= ACTION_PAUSE;
    else if (e.key === 'Enter') actions |= ACTION_CONFIRM;
    else if (e.key.toLowerCase() === 'n') actions |= ACTION_NEW_GAME;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  return {
    takeClicks() {
      const out = clicks.slice();
      clicks.length = 0;
      return out;
    },
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    mouse() {
      return mouse;
    },
    toolKey() {
      for (const k of ['1', '2', '3', '4', '5']) {
        if (keys.has(k)) { keys.delete(k); return k; }
      }
      return null;
    },
    refillKey() {
      if (keys.has('r')) { keys.delete('r'); return true; }
      return false;
    },
  };
}

/** Hit-test: which bed/plot (if any) sits under a game coordinate. */
export function plotAtPoint(x, y, bedCount) {
  // Beds are laid out by BED_ORIGINS in config; re-derived here to keep
  // input free of render state. Plot size 96x64, gap 8, pad 10.
  const origins = [
    { x: 96, y: 66 }, { x: 548, y: 66 },
    { x: 96, y: 228 }, { x: 548, y: 228 },
    { x: 96, y: 390 },
  ];
  for (let b = 0; b < bedCount && b < origins.length; b += 1) {
    const o = origins[b];
    for (let i = 0; i < 8; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const px = o.x + 10 + col * 104;
      const py = o.y + 10 + row * 72;
      if (x >= px && x < px + 96 && y >= py && y < py + 64) return { bed: b, plot: i };
    }
  }
  return null;
}
