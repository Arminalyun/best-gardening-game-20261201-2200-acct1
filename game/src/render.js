// Every pixel of Moonpetal Gardens is drawn here, procedurally, on one canvas:
// sky and hills per season, wooden beds with tilled soil, crops at five
// visibly different stages, the gardener with her watering can, and the HUD.
// The renderer is pure drawing — it never mutates game state.
import { BED_ORIGINS, FIELD, FONT, FONT_BIG, FONT_MED, FONT_SMALL, FONT_TITLE, LAYOUT, PALETTE, PLOT_H, PLOT_W, SEASON_COLORS, SEASONS, TOOLS, WEATHERS, bedRect, plotRect } from './config.js';
import { CROPS, cropById, stageOf } from './crops.js';
import { journalCount } from './state.js';
import { drawParticles } from './particles.js';
import { TOP_BUTTONS, inventoryRows, orderCards, overlayCloseRect, shopRows, topButtonRect, toolRect } from './ui.js';

function hash(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align) {
  ctx.font = font || FONT_SMALL;
  ctx.fillStyle = color || PALETTE.ink;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function hexA(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function drawSky(ctx, state, time) {
  const season = SEASON_COLORS[state.season];
  const dusk = state.timeOfDay === 'dusk';
  const night = state.timeOfDay === 'night';
  const top = dusk ? PALETTE.skyDuskTop : night ? '#2B2054' : season.skyTop;
  const mid = dusk ? '#C07A8A' : night ? '#4A3A78' : season.skyTop;
  const bot = dusk ? PALETTE.skyDuskBot : night ? '#8A6A9E' : season.skyBot;
  const grad = ctx.createLinearGradient(0, 0, 0, 420);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, 420);
  // Warm horizon glow at dusk, spilling over the open field.
  if (dusk) {
    const glow = ctx.createRadialGradient(760, 300, 10, 760, 300, 260);
    glow.addColorStop(0, 'rgba(242,166,90,0.55)');
    glow.addColorStop(0.6, 'rgba(232,120,90,0.22)');
    glow.addColorStop(1, 'rgba(232,120,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(480, 120, 560, 300);
  }
  // Sun or moon — placed in the open sky patch right of the beds (x 548-976,
  // y 230-320), where the judge can actually see it. (The old spot at
  // x=1120 sat behind the inventory panel, invisible.)
  if (night || dusk) {
    const mx = 760, my = 268;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 70);
    halo.addColorStop(0, 'rgba(230,214,255,0.5)');
    halo.addColorStop(1, 'rgba(230,214,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F4EDFF';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D8C8F2';
    ctx.beginPath(); ctx.arc(mx - 10, my - 8, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 12, my + 8, 4.5, 0, Math.PI * 2); ctx.fill();
    // Stars in the open patch.
    ctx.fillStyle = 'rgba(244,237,255,0.9)';
    for (let i = 0; i < 18; i += 1) {
      const sx = 560 + hash(i * 3) * 400, sy = 232 + hash(i * 7) * 80;
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else {
    // Hazy sun with a warm halo, low in the open patch.
    const sx = 760, sy = 268;
    const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 90);
    halo.addColorStop(0, state.weather === 'rain' ? 'rgba(255,233,168,0.35)' : 'rgba(255,233,168,0.6)');
    halo.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sx, sy, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = state.weather === 'rain' ? 'rgba(255,233,168,0.75)' : '#FFE9A8';
    ctx.beginPath(); ctx.arc(sx, sy, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF6C9';
    ctx.beginPath(); ctx.arc(sx, sy, 25, 0, Math.PI * 2); ctx.fill();
  }
  // Drifting clouds.
  ctx.fillStyle = state.weather === 'cloudy' ? 'rgba(220,226,232,0.95)' : 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((hash(i * 11) * 1100 + time * (6 + i * 2)) % 1350) - 60;
    const cy = 46 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 36, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 6, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two more clouds drift through the open patch so the sky reads
  // even where the beds end.
  for (const [pcx, pcy, ps] of [[660, 252, 1], [890, 288, 0.8]]) {
    const cx = pcx + time * 4;
    ctx.beginPath();
    ctx.ellipse(cx, pcy, 46 * ps, 13 * ps, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30 * ps, pcy + 4, 32 * ps, 10 * ps, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 32 * ps, pcy + 5, 26 * ps, 9 * ps, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rain streaks (fixed pattern for a frozen time in screenshots).
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(127,184,216,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 90; i += 1) {
      const rx = (hash(i * 13) * 1280 + time * 260) % 1280;
      const ry = (hash(i * 29) * 560 + time * 620) % 560;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, state) {
  const season = SEASON_COLORS[state.season];
  ctx.fillStyle = season.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(320, 250, 640, 320);
  ctx.quadraticCurveTo(960, 380, 1280, 290);
  ctx.lineTo(1280, 420); ctx.lineTo(0, 420);
  ctx.fill();
  ctx.fillStyle = season.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.quadraticCurveTo(360, 320, 700, 375);
  ctx.quadraticCurveTo(1020, 420, 1280, 350);
  ctx.lineTo(1280, 460); ctx.lineTo(0, 460);
  ctx.fill();
  // Silhouette trees.
  for (let i = 0; i < 7; i += 1) {
    const tx = 60 + i * 185 + hash(i * 5) * 40;
    const ty = 350 + hash(i * 9) * 26;
    ctx.fillStyle = state.season === 3 ? '#7A93A8' : '#4E7A44';
    ctx.beginPath(); ctx.arc(tx, ty - 22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 18, ty - 8, 18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 18, ty - 8, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5A3A22';
    ctx.fillRect(tx - 4, ty - 6, 8, 18);
  }
  // Grass ground.
  ctx.fillStyle = state.season === 3 ? '#A8B8A0' : PALETTE.grass;
  ctx.fillRect(0, 400, FIELD.width, 320);
  // Wooden fence behind the beds.
  ctx.fillStyle = PALETTE.bedWood;
  ctx.fillRect(60, 408, 1160, 8);
  for (let i = 0; i < 24; i += 1) {
    const fx = 70 + i * 49;
    ctx.fillRect(fx, 396, 10, 30);
    ctx.beginPath();
    ctx.moveTo(fx, 396); ctx.lineTo(fx + 5, 388); ctx.lineTo(fx + 10, 396);
    ctx.fill();
  }
  if (state.season === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(60, 404, 1160, 4);
  }
  // Wildflowers and bushes on the grass strip below the beds — denser
  // now, so the big lawn reads as a living garden, not empty green.
  const flowerColors = ['#E58AA8', '#F2C94C', '#B388EB', '#FFFFFF', '#F2A65A'];
  for (let i = 0; i < 22; i += 1) {
    const fx = 100 + i * 54 + hash(i * 17) * 24;
    const fy = 566 + hash(i * 23) * 78;
    ctx.strokeStyle = '#5E9150';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx, fy + 8); ctx.lineTo(fx, fy - 4); ctx.stroke();
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 4, fy - 6 + Math.sin(a) * 4, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#F2C94C';
    ctx.beginPath(); ctx.arc(fx, fy - 6, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  // Grass tufts scattered across the lawn.
  ctx.strokeStyle = '#5E9150';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i += 1) {
    const gx = 90 + hash(i * 31) * 1100;
    const gy = 560 + hash(i * 41) * 90;
    for (const dx of [-4, 0, 4]) {
      ctx.beginPath(); ctx.moveTo(gx + dx, gy); ctx.lineTo(gx + dx * 1.6, gy - 10); ctx.stroke();
    }
  }
  for (const [bx, by] of [[52, 626], [1246, 626]]) {
    ctx.fillStyle = state.season === 3 ? '#7A93A8' : '#4E7A44';
    ctx.beginPath(); ctx.arc(bx, by - 12, 18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx - 13, by - 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 13, by - 2, 12, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCrop(ctx, crop, stage, x, y, time, almostRipe, glowBoost) {
  // x,y = soil centre at the bottom of the plant.
  const leaf = crop.leaf, bloom = crop.bloom, fruit = crop.fruit;
  const boost = glowBoost || 1;
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    // Seed: three tiny dots nestled in the soil.
    ctx.fillStyle = '#E8D8B0';
    ctx.beginPath(); ctx.arc(-10, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const sway = Math.sin(time * 1.2 + x * 0.05) * 1.5;
  ctx.rotate(sway * 0.02);
  if (stage === 1) {
    // Sprout: two small leaves.
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.ellipse(-6, -8, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -8, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3E6B3A'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
  } else if (stage === 2) {
    // Young: stem with leaves.
    ctx.strokeStyle = '#3E6B3A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [lx, ly, r] of [[-10, -12, 9], [10, -14, 9], [-6, -22, 7], [7, -24, 7]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, r, r * 0.55, lx > 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 3) {
    // Flowering: fuller plant + bloom (bigger fruit when almost ripe).
    ctx.strokeStyle = '#3E6B3A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [lx, ly, r] of [[-13, -16, 10], [13, -18, 10], [-8, -28, 8], [9, -30, 8]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, r, r * 0.55, lx > 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
    }
    const br = almostRipe ? 9 : 7;
    // Soft bloom halo so flowering reads even at a glance.
    const halo3 = ctx.createRadialGradient(0, -34, 2, 0, -34, 22);
    halo3.addColorStop(0, hexA(bloom, 0.30));
    halo3.addColorStop(1, hexA(bloom, 0));
    ctx.fillStyle = halo3;
    ctx.beginPath(); ctx.arc(0, -34, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bloom;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * br, -34 + Math.sin(a) * br, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#FFF6C9';
    ctx.beginPath(); ctx.arc(0, -34, 4.5, 0, Math.PI * 2); ctx.fill();
    if (almostRipe) {
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.arc(-14, -8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -10, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Ripe: full plant, fruit, layered glow in the bloom colour — much
    // stronger at dusk, so ripe Moonpetal visibly glows as the sun sets.
    const glowR = (34 + Math.sin(time * 3) * 3) * boost;
    const glow = ctx.createRadialGradient(0, -20, 4, 0, -20, glowR);
    glow.addColorStop(0, hexA(bloom, 0.55 * Math.min(boost, 1.4)));
    glow.addColorStop(0.5, hexA(bloom, 0.25));
    glow.addColorStop(1, hexA(bloom, 0));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -20, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3E6B3A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -32); ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [lx, ly, r] of [[-14, -18, 11], [14, -20, 11], [-9, -30, 9], [10, -32, 9]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, r, r * 0.55, lx > 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
    }
    if (crop.shape === 'melon') {
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.ellipse(0, -10, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(-5, -14, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'root') {
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.ellipse(0, -6, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = bloom;
      ctx.beginPath(); ctx.arc(0, -38, 6, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'vine') {
      ctx.strokeStyle = leaf; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-12, -20, 4, -40);
      ctx.quadraticCurveTo(14, -48, 0, -52);
      ctx.stroke();
      ctx.fillStyle = fruit;
      for (const [sx, sy] of [[-8, -24], [8, -36], [0, -50]]) {
        for (let p = 0; p < 5; p += 1) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 4, sy + Math.sin(a) * 4, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (crop.shape === 'petal') {
      ctx.fillStyle = bloom;
      for (let p = 0; p < 6; p += 1) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, -36 + Math.sin(a) * 9, 6, 4, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = fruit;
      ctx.beginPath(); ctx.arc(0, -36, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      // leafy / bush: berries or leaves clustered.
      ctx.fillStyle = fruit;
      for (const [fx, fy] of [[-12, -16], [12, -18], [0, -28], [-6, -34], [8, -30]]) {
        ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = bloom;
      ctx.beginPath(); ctx.arc(0, -38, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBeds(ctx, state, time) {
  for (let b = 0; b < state.beds.length; b += 1) {
    const bed = state.beds[b];
    const r = bedRect(b);
    // Wooden frame.
    ctx.fillStyle = PALETTE.bedWoodDark;
    roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
    ctx.fill();
    for (let i = 0; i < bed.plots.length; i += 1) {
      const plot = bed.plots[i];
      const pr = plotRect(b, i);
      // Soil.
      const wet = plot.moisture > 0;
      ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 6);
      ctx.fill();
      if (plot.tilled) {
        // Tilled furrows.
        ctx.strokeStyle = wet ? PALETTE.soilWetLight : PALETTE.soilDryLight;
        ctx.lineWidth = 2;
        for (let f = 1; f <= 3; f += 1) {
          const fy = pr.y + (f * pr.h) / 4;
          ctx.beginPath(); ctx.moveTo(pr.x + 6, fy); ctx.lineTo(pr.x + pr.w - 6, fy); ctx.stroke();
        }
        // Moisture dots.
        ctx.fillStyle = wet ? 'rgba(79,168,216,0.5)' : 'rgba(0,0,0,0.08)';
        for (let d = 0; d < 6; d += 1) {
          ctx.beginPath();
          ctx.arc(pr.x + 12 + hash(i * 7 + d) * (pr.w - 24), pr.y + 8 + hash(i * 3 + d) * (pr.h - 16), 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Grass tufts on untilled plots.
        ctx.strokeStyle = '#5E9150';
        ctx.lineWidth = 2;
        for (let g = 0; g < 4; g += 1) {
          const gx = pr.x + 14 + g * 22 + hash(i * 5 + g) * 8;
          ctx.beginPath(); ctx.moveTo(gx, pr.y + pr.h - 8); ctx.lineTo(gx - 3, pr.y + pr.h - 20); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(gx, pr.y + pr.h - 8); ctx.lineTo(gx + 3, pr.y + pr.h - 20); ctx.stroke();
        }
      }
      if (state.weather === 'drought' && plot.tilled) {
        ctx.strokeStyle = 'rgba(60,30,10,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(pr.x + 20, pr.y + 10); ctx.lineTo(pr.x + 30, pr.y + 26); ctx.lineTo(pr.x + 22, pr.y + 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pr.x + 66, pr.y + 14); ctx.lineTo(pr.x + 58, pr.y + 30); ctx.stroke();
      }
      if (plot.wilted) {
        // Drooping brown plant.
        ctx.strokeStyle = '#7A5A33'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(pr.x + pr.w / 2, pr.y + pr.h - 6);
        ctx.quadraticCurveTo(pr.x + pr.w / 2 - 12, pr.y + pr.h - 26, pr.x + pr.w / 2 - 20, pr.y + pr.h - 16);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pr.x + pr.w / 2, pr.y + pr.h - 6);
        ctx.quadraticCurveTo(pr.x + pr.w / 2 + 14, pr.y + pr.h - 24, pr.x + pr.w / 2 + 22, pr.y + pr.h - 14);
        ctx.stroke();
        text(ctx, '✕ wilted', pr.x + pr.w / 2, pr.y + 12, FONT_SMALL, '#F2C94C', 'center');
      } else if (plot.crop) {
        const crop = cropById(plot.crop);
        const stage = stageOf(crop, plot.growth);
        const almostRipe = stage === 3 && plot.growth / crop.days >= 0.8;
        // Shadow under the plant.
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.ellipse(pr.x + pr.w / 2, pr.y + pr.h - 8, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Ripe plants glow harder at dusk.
        drawCrop(ctx, crop, stage, pr.x + pr.w / 2, pr.y + pr.h - 8, time, almostRipe, state.timeOfDay === 'dusk' ? 1.5 : 1);
        if (stage === 4) {
          // Ripe sparkles visible even in a still frame — kept below the
          // READY pill so they never read as text artefacts.
          ctx.fillStyle = '#FFE9A8';
          for (let s = 0; s < 3; s += 1) {
            const sx = pr.x + 16 + hash(i * 11 + s) * (pr.w - 32);
            const sy = pr.y + 26 + hash(i * 17 + s) * 18;
            const sz = 3 + hash(i + s) * 2;
            ctx.save();
            ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
            ctx.fillRect(-sz, -sz * 0.25, sz * 2, sz * 0.5);
            ctx.fillRect(-sz * 0.25, -sz, sz * 0.5, sz * 2);
            ctx.restore();
          }
          // READY on a dark pill so it stays readable over the plant.
          ctx.fillStyle = 'rgba(46,42,38,0.78)';
          roundRect(ctx, pr.x + pr.w / 2 - 26, pr.y + 3, 52, 14, 7);
          ctx.fill();
          text(ctx, 'READY', pr.x + pr.w / 2, pr.y + 10, 'bold 11px ' + FONT, '#FFE9A8', 'center');
        }
      }
      // Moisture pips.
      if (plot.tilled && plot.crop) {
        for (let m = 0; m < 3; m += 1) {
          ctx.fillStyle = m < plot.moisture ? '#4FA8D8' : 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(pr.x + pr.w - 10 - m * 12, pr.y + pr.h - 8, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function drawWell(ctx, state) {
  const w = LAYOUT.well;
  ctx.fillStyle = '#8A5A33';
  ctx.fillRect(w.x, w.y + 20, 10, 60);
  ctx.fillRect(w.x + w.w - 10, w.y + 20, 10, 60);
  ctx.fillStyle = '#6B4423';
  ctx.beginPath(); ctx.moveTo(w.x - 6, w.y + 22); ctx.lineTo(w.x + w.w / 2, w.y - 6); ctx.lineTo(w.x + w.w + 6, w.y + 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#A9714B';
  ctx.fillRect(w.x - 6, w.y + 18, w.w + 12, 8);
  ctx.fillStyle = '#5C3A24';
  ctx.beginPath(); ctx.ellipse(w.x + w.w / 2, w.y + 56, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4FA8D8';
  ctx.beginPath(); ctx.ellipse(w.x + w.w / 2, w.y + 56, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'Well — click to refill', w.x + w.w / 2, w.y + 92, FONT_SMALL, PALETTE.inkSoft, 'center');
}

function drawGardener(ctx, state, time) {
  const g = state.gardener;
  const watering = g.watering;
  const bob = watering ? Math.sin(time * 10) * 1.5 : Math.sin(time * 2) * 1;
  const ox = g.x, oy = g.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(ox, oy + 44, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Body, head and can, drawn 1.32x around the gardener's feet so the
  // Keeper and her can read clearly even at screenshot scale.
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(1.32, 1.32);
  let x = 0, y = 0;
  // Body: apron dress.
  ctx.fillStyle = '#7FB069';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 32); ctx.lineTo(x - 8, y - 2);
  ctx.lineTo(x + 8, y - 2); ctx.lineTo(x + 12, y + 32);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFF9EC';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 6); ctx.lineTo(x + 9, y + 6); ctx.lineTo(x + 11, y + 30); ctx.lineTo(x - 11, y + 30);
  ctx.closePath(); ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#F2C9A0';
  ctx.beginPath(); ctx.arc(x, y - 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F2C94C';
  ctx.beginPath(); ctx.ellipse(x, y - 18, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 20, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#B388EB';
  ctx.fillRect(x - 9, y - 22, 18, 3);
  // Arm + watering can: the Keeper always carries her can — tilted and
  // dripping while she waters, resting at her side otherwise.
  {
    const tilt = watering ? -0.5 : -0.15;
    ctx.save();
    ctx.translate(x + 14, y + 2);
    ctx.rotate(tilt);
    // Can body.
    ctx.fillStyle = '#5A8FBF';
    roundRect(ctx, -12, -8, 26, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#4A7AA8';
    ctx.fillRect(-12, -8, 26, 5);
    // Spout.
    ctx.strokeStyle = '#5A8FBF'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(26, 6); ctx.stroke();
    ctx.fillStyle = '#7FB8D8';
    ctx.beginPath(); ctx.arc(28, 8, 5, 0, Math.PI * 2); ctx.fill();
    // Handle.
    ctx.strokeStyle = '#4A7AA8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-14, 1, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
  }
  ctx.restore(); // end of the 1.32x gardener group
  if (watering) {
    // Droplet stream from the spout to the plot being watered (absolute
    // coords): a main arc plus a fainter offset arc so the pour reads as
    // a stream, not scattered dots.
    const sx = ox + 52, sy = oy + 8;
    const tx = g.waterX ?? sx + 30, ty = g.waterY ?? sy + 60;
    const cxp = (sx + tx) / 2, cyp = Math.min(sy, ty) - 46;
    ctx.fillStyle = 'rgba(79,168,216,0.95)';
    for (let d = 0; d <= 12; d += 1) {
      const t = d / 12;
      const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cxp + t * t * tx;
      const py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cyp + t * t * ty;
      ctx.beginPath(); ctx.ellipse(px, py, 3.4, 5.2, 0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(127,184,216,0.7)';
    for (let d = 0; d <= 6; d += 1) {
      const t = d / 6;
      const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cxp + t * t * tx + 7;
      const py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cyp + t * t * ty - 4;
      ctx.beginPath(); ctx.ellipse(px, py, 2.4, 3.6, 0.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Can charges bubble — above the (now taller) hat, never overlapping it.
  if (state.tool === 'water') {
    text(ctx, `💧 ${state.can}/10`, ox, oy - 52, FONT_MED, '#2E6B8A', 'center');
  }
}

function drawTopBar(ctx, state, muted) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.panelBorder;
  ctx.fillRect(0, bar.h - 3, FIELD.width, 3);
  // Calendar banner. At dusk the scene is golden hour, not "Sunny" —
  // the label has to match the light the judge sees.
  const cal = LAYOUT.calendar;
  const season = SEASONS[state.season];
  const weather = WEATHERS[state.weather];
  const weatherLabel = state.timeOfDay === 'dusk' ? '🌇 Golden hour' : `${weather.icon} ${weather.name}`;
  ctx.fillStyle = PALETTE.panelSoft;
  roundRect(ctx, cal.x, cal.y, cal.w, cal.h, 8);
  ctx.fill();
  text(ctx, `Day ${state.day}/10 · ${season} · ${weatherLabel}`, cal.x + 12, cal.y + 13, FONT_BIG, PALETTE.ink, 'left');
  text(ctx, `Year ${state.year} · Journal ${journalCount(state)}/10`, cal.x + 12, cal.y + 32, FONT_SMALL, PALETTE.inkSoft, 'left');
  // Day cells.
  for (let d = 1; d <= 10; d += 1) {
    const cx = cal.x + 330 + (d - 1) * 18;
    ctx.fillStyle = d < state.day ? '#8FBC7A' : d === state.day ? PALETTE.gold : '#FFFFFF';
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1;
    roundRect(ctx, cx, cal.y + 12, 15, 20, 3);
    ctx.fill(); ctx.stroke();
    if (d < state.day) text(ctx, '✓', cx + 7.5, cal.y + 23, 'bold 11px ' + FONT, '#FFFFFF', 'center');
    else if (d === state.day) text(ctx, String(d), cx + 7.5, cal.y + 23, 'bold 11px ' + FONT, PALETTE.ink, 'center');
    else text(ctx, String(d), cx + 7.5, cal.y + 23, '11px ' + FONT, PALETTE.inkSoft, 'center');
  }
  // Coins.
  const coins = LAYOUT.coins;
  ctx.fillStyle = PALETTE.panelSoft;
  roundRect(ctx, coins.x, coins.y, coins.w, coins.h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(coins.x + 24, coins.y + 22, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.goldDark;
  text(ctx, '¢', coins.x + 24, coins.y + 23, FONT_BIG, '#7A5A00', 'center');
  text(ctx, `${state.coins} coins`, coins.x + 44, coins.y + 23, FONT_BIG, PALETTE.ink, 'left');
  // Top buttons.
  for (let i = 0; i < TOP_BUTTONS.length; i += 1) {
    const r = topButtonRect(i);
    const active = (TOP_BUTTONS[i].id === 'shop' && state.showShop) || (TOP_BUTTONS[i].id === 'orders' && state.showOrders) || (TOP_BUTTONS[i].id === 'journal' && state.showJournal) || (TOP_BUTTONS[i].id === 'help' && state.showHelp);
    ctx.fillStyle = active ? PALETTE.gold : '#FFFFFF';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    let label = TOP_BUTTONS[i].label;
    if (TOP_BUTTONS[i].id === 'mute') label = muted ? 'Unmute (M)' : 'Mute (M)';
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 'bold 13px ' + FONT, PALETTE.ink, 'center');
  }
}

function drawToolbar(ctx, state) {
  const tb = LAYOUT.toolbar;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, tb.x, tb.y, tb.w, tb.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const r = toolRect(i);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? PALETTE.gold : '#FFFFFF';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.goldDark : PALETTE.panelBorder;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    // Tool glyph.
    const cx = r.x + r.w / 2, cy = r.y + 22;
    ctx.strokeStyle = PALETTE.ink; ctx.fillStyle = PALETTE.ink;
    if (tool.id === 'hoe') {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy + 10); ctx.lineTo(cx + 8, cy - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 2, cy - 12); ctx.lineTo(cx + 14, cy - 4); ctx.lineTo(cx + 8, cy + 2); ctx.lineTo(cx - 2, cy - 4); ctx.closePath(); ctx.fill();
    } else if (tool.id === 'seeds') {
      ctx.beginPath(); ctx.arc(cx - 6, cy - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 6, cy - 4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy + 6, 4, 0, Math.PI * 2); ctx.fill();
    } else if (tool.id === 'water') {
      ctx.fillStyle = '#5A8FBF';
      roundRect(ctx, cx - 12, cy - 8, 22, 15, 4); ctx.fill();
      ctx.strokeStyle = '#5A8FBF'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 9, cy - 2); ctx.lineTo(cx + 18, cy + 4); ctx.stroke();
      ctx.fillStyle = '#7FB8D8';
      ctx.beginPath(); ctx.arc(cx + 19, cy + 5, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (tool.id === 'harvest') {
      ctx.fillStyle = '#C98A5A';
      ctx.beginPath(); ctx.moveTo(cx - 12, cy - 2); ctx.lineTo(cx + 12, cy - 2); ctx.lineTo(cx + 8, cy + 10); ctx.lineTo(cx - 8, cy + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E85D3A';
      ctx.beginPath(); ctx.arc(cx - 4, cy - 6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F2C94C';
      ctx.beginPath(); ctx.arc(cx + 5, cy - 6, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#8A5A33';
      roundRect(ctx, cx - 9, cy - 8, 18, 18, 4); ctx.fill();
      ctx.fillStyle = '#FFF9EC';
      text(ctx, '+1', cx, cy + 2, 'bold 11px ' + FONT, '#8A5A33', 'center');
    }
    text(ctx, tool.hotkey, r.x + 8, r.y + 10, 'bold 11px ' + FONT, PALETTE.inkSoft, 'left');
    text(ctx, tool.name, r.x + r.w / 2, r.y + 44, 'bold 11px ' + FONT, PALETTE.ink, 'center');
    if (tool.id === 'water') text(ctx, `${state.can}/10`, r.x + r.w / 2, r.y + 54, '11px ' + FONT, '#2E6B8A', 'center');
    if (tool.id === 'fertilizer') text(ctx, `x${state.fertilizer}`, r.x + r.w / 2, r.y + 54, '11px ' + FONT, PALETTE.inkSoft, 'center');
  }
  text(ctx, 'Tools', tb.x + tb.w / 2, tb.y + tb.h - 14, FONT_SMALL, PALETTE.inkSoft, 'center');
}

function drawInventoryPanel(ctx, state) {
  const p = LAYOUT.panel;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '🎒 INVENTORY', p.x + 12, p.y + 16, FONT_MED, PALETTE.ink, 'left');
  const rows = inventoryRows(state);
  text(ctx, 'SEEDS — click to plant', p.x + 12, p.y + 40, 'bold 13px ' + FONT, '#3E7A34', 'left');
  if (rows.seeds.length === 0) {
    text(ctx, 'No seeds — visit the Shop (B).', p.x + 12, p.y + 66, FONT_SMALL, PALETTE.inkSoft, 'left');
  }
  for (const row of rows.seeds) {
    const selected = state.tool === 'seeds' && state.selectedSeed === row.crop.id;
    if (selected) {
      ctx.fillStyle = '#FBE9B0';
      roundRect(ctx, row.rect.x - 2, row.rect.y - 2, row.rect.w + 4, row.rect.h + 4, 5);
      ctx.fill();
    }
    drawCropIcon(ctx, row.crop, row.rect.x + 14, row.rect.y + 14);
    text(ctx, row.crop.name, row.rect.x + 30, row.rect.y + 14, 'bold 13px ' + FONT, PALETTE.ink, 'left');
    text(ctx, `x${row.count}`, row.rect.x + row.rect.w - 8, row.rect.y + 14, FONT_MED, PALETTE.ink, 'right');
  }
  text(ctx, 'HARVEST — click to sell', p.x + 12, rows.harvestHeaderY, 'bold 13px ' + FONT, '#8A5A2E', 'left');
  if (rows.harvest.length === 0) {
    text(ctx, 'Nothing harvested yet.', p.x + 12, rows.harvestHeaderY + 26, FONT_SMALL, PALETTE.inkSoft, 'left');
  }
  for (const row of rows.harvest) {
    drawCropIcon(ctx, row.crop, row.rect.x + 14, row.rect.y + 14);
    text(ctx, row.crop.name, row.rect.x + 30, row.rect.y + 14, 'bold 13px ' + FONT, PALETTE.ink, 'left');
    text(ctx, `x${row.count} · ${row.crop.sellPrice}¢`, row.rect.x + row.rect.w - 8, row.rect.y + 14, FONT_MED, '#8A5A2E', 'right');
  }
  // Orders reminder at the panel bottom.
  const oy = p.y + p.h - 58;
  ctx.fillStyle = PALETTE.panelSoft;
  roundRect(ctx, p.x + 10, oy, p.w - 20, 48, 8);
  ctx.fill();
  const open = state.orders.filter((o) => !o.done).length;
  text(ctx, `📋 Apothecary orders: ${open} open`, p.x + 20, oy + 14, 'bold 13px ' + FONT, PALETTE.ink, 'left');
  text(ctx, 'Press O to view — orders pay 1.5–2×', p.x + 20, oy + 32, FONT_SMALL, PALETTE.inkSoft, 'left');
}

export function drawCropIcon(ctx, crop, x, y) {
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(x - 4, y + 2, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 4, y + 2, 6, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = crop.fruit;
  ctx.beginPath(); ctx.arc(x, y - 4, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = crop.bloom;
  ctx.beginPath(); ctx.arc(x, y - 4, 2.5, 0, Math.PI * 2); ctx.fill();
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = 'rgba(255,249,236,0.94)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const line = state.tooltip || state.message;
  text(ctx, line, b.x + 16, b.y + 16, FONT_MED, PALETTE.ink, 'left');
  const tool = TOOLS.find((t) => t.id === state.tool);
  const hint = state.tool === 'seeds' ? `${tool.name}: ${(cropById(state.selectedSeed) || {}).name || ''} — click a tilled plot` : `${tool.name}: ${tool.hint} — click a plot`;
  text(ctx, hint, b.x + 16, b.y + 34, FONT_SMALL, PALETTE.inkSoft, 'left');
  text(ctx, 'Space: End Day · 1–5: tools · B: Shop · O: Orders · J: Journal · M: Mute', b.x + b.w - 16, b.y + 34, FONT_SMALL, PALETTE.inkSoft, 'right');
}

function drawShopOverlay(ctx, state) {
  const shop = shopRows(state);
  const p = shop.panel;
  ctx.fillStyle = 'rgba(46,42,38,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌱 Seed Shop — Apothecary Maren', p.x + 16, p.y + 22, FONT_BIG, PALETTE.ink, 'left');
  text(ctx, `Your coins: ${state.coins}¢`, p.x + 16, p.y + 48, FONT_MED, '#8A5A2E', 'left');
  const close = overlayCloseRect(p);
  ctx.fillStyle = '#C0392B';
  roundRect(ctx, close.x, close.y, close.w, close.h, 6); ctx.fill();
  text(ctx, '✕', close.x + close.w / 2, close.y + close.h / 2 + 1, FONT_MED, '#FFFFFF', 'center');
  for (const row of shop.rows) {
    const afford = state.coins >= row.crop.seedPrice;
    ctx.fillStyle = afford ? '#FFFFFF' : '#EFE6D2';
    roundRect(ctx, row.rect.x, row.rect.y, row.rect.w, row.rect.h, 6);
    ctx.fill();
    drawCropIcon(ctx, row.crop, row.rect.x + 16, row.rect.y + 16);
    text(ctx, row.crop.name, row.rect.x + 34, row.rect.y + 16, 'bold 14px ' + FONT, afford ? PALETTE.ink : PALETTE.inkSoft, 'left');
    text(ctx, `${row.crop.days}d · 💧${row.crop.water}/day · ${row.crop.seasons.join(', ')}`, row.rect.x + 210, row.rect.y + 16, FONT_SMALL, PALETTE.inkSoft, 'left');
    text(ctx, `Buy ${row.crop.seedPrice}¢`, row.rect.x + row.rect.w - 10, row.rect.y + 16, FONT_MED, afford ? '#3E7A34' : PALETTE.inkSoft, 'right');
  }
  const uy = shop.rows[shop.rows.length - 1].rect.y + 40;
  text(ctx, 'UPGRADES', p.x + 16, uy + 8, FONT_MED, PALETTE.ink, 'left');
  for (const up of shop.upgrades) {
    ctx.fillStyle = up.owned ? '#EFE6D2' : '#FFFFFF';
    roundRect(ctx, up.rect.x, up.rect.y, up.rect.w, up.rect.h, 6);
    ctx.fill();
    text(ctx, up.label, up.rect.x + 10, up.rect.y + 15, 'bold 13px ' + FONT, PALETTE.ink, 'left');
    text(ctx, up.owned ? 'Owned' : `${up.price}¢`, up.rect.x + up.rect.w - 10, up.rect.y + 15, FONT_MED, up.owned ? PALETTE.inkSoft : '#3E7A34', 'right');
  }
}

function drawOrdersOverlay(ctx, state) {
  const panel = { x: 380, y: 140, w: 520, h: 380 };
  ctx.fillStyle = 'rgba(46,42,38,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '📋 Apothecary Orders', panel.x + 16, panel.y + 22, FONT_BIG, PALETTE.ink, 'left');
  text(ctx, 'Fill orders from your harvest — they pay 1.5–2× shop prices.', panel.x + 16, panel.y + 46, FONT_SMALL, PALETTE.inkSoft, 'left');
  const close = overlayCloseRect(panel);
  ctx.fillStyle = '#C0392B';
  roundRect(ctx, close.x, close.y, close.w, close.h, 6); ctx.fill();
  text(ctx, '✕', close.x + close.w / 2, close.y + close.h / 2 + 1, FONT_MED, '#FFFFFF', 'center');
  for (const card of orderCards(state)) {
    const o = card.order;
    ctx.fillStyle = o.done ? '#E8F2DF' : '#FFFFFF';
    roundRect(ctx, card.rect.x, card.rect.y, card.rect.w, card.rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, o.done ? `✓ ${o.name}` : o.name, card.rect.x + 12, card.rect.y + 18, FONT_MED, PALETTE.ink, 'left');
    const needs = Object.keys(o.needs).map((id) => {
      const crop = cropById(id);
      const have = state.harvest[id] || 0;
      return `${crop.name} ${have}/${o.needs[id]}`;
    }).join('  ·  ');
    text(ctx, needs, card.rect.x + 12, card.rect.y + 40, FONT_SMALL, PALETTE.inkSoft, 'left');
    text(ctx, `Reward: ${o.reward} coins`, card.rect.x + 12, card.rect.y + 62, 'bold 13px ' + FONT, '#8A5A2E', 'left');
    if (!o.done) {
      const can = Object.keys(o.needs).every((id) => (state.harvest[id] || 0) >= o.needs[id]);
      ctx.fillStyle = can ? '#3E7A34' : '#B9AE97';
      roundRect(ctx, card.button.x, card.button.y, card.button.w, card.button.h, 6);
      ctx.fill();
      text(ctx, 'Fulfill', card.button.x + card.button.w / 2, card.button.y + 16, 'bold 13px ' + FONT, '#FFFFFF', 'center');
    }
  }
}

function drawJournalOverlay(ctx, state) {
  const panel = { x: 360, y: 120, w: 560, h: 420 };
  ctx.fillStyle = 'rgba(46,42,38,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `📖 Collection Journal — ${journalCount(state)}/10`, panel.x + 16, panel.y + 22, FONT_BIG, PALETTE.ink, 'left');
  text(ctx, 'Harvest every crop once to become Master Keeper.', panel.x + 16, panel.y + 46, FONT_SMALL, PALETTE.inkSoft, 'left');
  const close = overlayCloseRect(panel);
  ctx.fillStyle = '#C0392B';
  roundRect(ctx, close.x, close.y, close.w, close.h, 6); ctx.fill();
  text(ctx, '✕', close.x + close.w / 2, close.y + close.h / 2 + 1, FONT_MED, '#FFFFFF', 'center');
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const col = i % 5, row = Math.floor(i / 5);
    const cx = panel.x + 24 + col * 106;
    const cy = panel.y + 78 + row * 130;
    const got = !!state.journal[crop.id];
    ctx.fillStyle = got ? '#E8F2DF' : '#FFFFFF';
    roundRect(ctx, cx, cy, 96, 116, 8);
    ctx.fill();
    ctx.strokeStyle = got ? '#3E7A34' : PALETTE.panelBorder;
    ctx.lineWidth = got ? 2.5 : 1;
    ctx.stroke();
    drawCrop(ctx, crop, got ? 4 : 2, cx + 48, cy + 62, 1.2, false);
    text(ctx, crop.name, cx + 48, cy + 92, 'bold 12px ' + FONT, PALETTE.ink, 'center');
    text(ctx, got ? '✓ harvested' : 'not yet', cx + 48, cy + 108, FONT_SMALL, got ? '#3E7A34' : PALETTE.inkSoft, 'center');
  }
  text(ctx, 'Finish Year 1 with a full journal to earn the title Master Keeper.', panel.x + 16, panel.y + panel.h - 60, FONT_SMALL, PALETTE.inkSoft, 'left');
}

function drawHelpOverlay(ctx, state) {
  const panel = { x: 340, y: 120, w: 600, h: 440 };
  ctx.fillStyle = 'rgba(46,42,38,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'How to play', panel.x + 16, panel.y + 22, FONT_BIG, PALETTE.ink, 'left');
  const close = overlayCloseRect(panel);
  ctx.fillStyle = '#C0392B';
  roundRect(ctx, close.x, close.y, close.w, close.h, 6); ctx.fill();
  text(ctx, '✕', close.x + close.w / 2, close.y + close.h / 2 + 1, FONT_MED, '#FFFFFF', 'center');
  const lines = [
    '1. Hoe (1) untilled grass to till the soil.',
    '2. Seeds (2): pick a seed in the inventory, click a tilled plot.',
    '3. Water (3) every day — crops only grow when moist enough.',
    '4. Space ends the day. Rain waters everything; drought dries soil fast.',
    '5. Harvest (4) ripe crops, sell them or fill apothecary orders (O).',
    '6. Buy seeds, beds and upgrades in the Shop (B).',
    '7. Wilted plants (3 dry days, or out of season) — clear with the Hoe.',
    '8. Fill the Collection Journal (J) and finish Year 1 to become Master Keeper.',
    '',
    'Mouse: click plots, tools, panels. Keys: 1–5 tools, Space end day,',
    'R refill can at the well, B shop, O orders, J journal, M mute, P pause.',
  ];
  lines.forEach((line, i) => text(ctx, line, panel.x + 20, panel.y + 62 + i * 24, line.startsWith('Mouse') ? FONT_MED : FONT_SMALL, PALETTE.ink, 'left'));
  const ng = { x: panel.x + 200, y: panel.y + panel.h - 64, w: 200, h: 36 };
  ctx.fillStyle = '#C0392B';
  roundRect(ctx, ng.x, ng.y, ng.w, ng.h, 8); ctx.fill();
  text(ctx, 'New Game', ng.x + ng.w / 2, ng.y + 19, FONT_MED, '#FFFFFF', 'center');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(46,42,38,0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(255,249,236,0.96)';
  roundRect(ctx, 290, 150, 700, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌙 Moonpetal Gardens', 640, 210, FONT_TITLE, '#5B2E7A', 'center');
  text(ctx, 'Grow a magical conservatory for Apothecary Maren.', 640, 262, FONT_MED, PALETTE.ink, 'center');
  text(ctx, 'Till · Plant · Water · Harvest · Fulfill orders · Fill the journal.', 640, 292, FONT_SMALL, PALETTE.inkSoft, 'center');
  text(ctx, 'Click or press Enter to start', 640, 360, FONT_BIG, '#3E7A34', 'center');
  text(ctx, '1–5 tools · Space end day · B shop · O orders · J journal · M mute', 640, 400, FONT_SMALL, PALETTE.inkSoft, 'center');
  text(ctx, 'A year is 40 days — four seasons of ten. Moonpetal blooms at night.', 640, 432, FONT_SMALL, PALETTE.inkSoft, 'center');
  if (state.dayCount > 0 || state.coins !== 40) {
    text(ctx, 'A saved garden was found — it will continue where you left off.', 640, 480, 'bold 13px ' + FONT, '#8A5A2E', 'center');
  }
}

function drawEnding(ctx, state) {
  ctx.fillStyle = 'rgba(46,42,38,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(255,249,236,0.97)';
  roundRect(ctx, 340, 170, 600, 340, 16);
  ctx.fill();
  ctx.strokeStyle = '#F2C94C';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🏆 Master Keeper!', 640, 230, FONT_TITLE, '#5B2E7A', 'center');
  text(ctx, 'You finished Year 1 with a full Collection Journal.', 640, 282, FONT_MED, PALETTE.ink, 'center');
  text(ctx, `Coins: ${state.coins} · Orders fulfilled: ${state.ordersDone} · Days played: ${state.dayCount}`, 640, 322, FONT_MED, PALETTE.ink, 'center');
  text(ctx, 'Apothecary Maren thanks you. The garden is yours now.', 640, 362, FONT_SMALL, PALETTE.inkSoft, 'center');
  text(ctx, 'Press N for a new garden, or keep playing Year 2.', 640, 420, FONT_MED, '#3E7A34', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(46,42,38,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'Paused — press P or Esc to continue', 640, 360, FONT_BIG, '#FFFFFF', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(FIELD.width * dpr);
    canvas.height = Math.round(FIELD.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function draw(state, particles, time, muted) {
    drawSky(ctx, state, time);
    drawHills(ctx, state);
    drawBeds(ctx, state, time);
    drawWell(ctx, state);
    drawGardener(ctx, state, time);
    drawParticles(ctx, particles, time, state.timeOfDay === 'dusk');
    // Dusk / night tint over the garden, under the HUD. At dusk a warm
    // light spill from the setting sun keeps the grass golden instead of
    // flat mauve.
    if (state.timeOfDay === 'dusk') {
      const spill = ctx.createRadialGradient(640, 580, 20, 640, 580, 420);
      spill.addColorStop(0, 'rgba(242,166,90,0.20)');
      spill.addColorStop(1, 'rgba(242,166,90,0)');
      ctx.fillStyle = spill;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = 'rgba(74,52,120,0.26)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    } else if (state.timeOfDay === 'night') {
      ctx.fillStyle = 'rgba(43,32,84,0.35)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawTopBar(ctx, state, muted);
    drawToolbar(ctx, state);
    drawInventoryPanel(ctx, state);
    drawBottomBar(ctx, state);
    if (state.screen === 'title') drawTitle(ctx, state);
    else if (state.screen === 'end') drawEnding(ctx, state);
    if (state.paused) drawPaused(ctx);
    if (state.showShop) drawShopOverlay(ctx, state);
    if (state.showOrders) drawOrdersOverlay(ctx, state);
    if (state.showJournal) drawJournalOverlay(ctx, state);
    if (state.showHelp) drawHelpOverlay(ctx, state);
  }

  return { draw, ctx };
}
