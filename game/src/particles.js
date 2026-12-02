// Particles and ambient life: watering splashes, harvest sparkles, floating
// coin text, drifting pollen and butterflies. All of it is drawn from a plain
// list, updated in fixed steps, so a staged screenshot freezes mid-action.
export function createParticles() {
  return { list: [], pollen: [], butterflies: [] };
}

export function spawnSplash(particles, x, y, rng) {
  for (let i = 0; i < 20; i += 1) {
    particles.list.push({
      kind: 'drop', x: x + (rng.next() - 0.5) * 26, y,
      vx: (rng.next() - 0.5) * 60, vy: 40 + rng.next() * 90,
      life: 0.5 + rng.next() * 0.3, maxLife: 0.8, size: 2.5 + rng.next() * 3,
    });
  }
  for (let i = 0; i < 8; i += 1) {
    particles.list.push({
      kind: 'splash', x: x + (rng.next() - 0.5) * 40, y: y + 4,
      vx: (rng.next() - 0.5) * 20, vy: -10 - rng.next() * 20,
      life: 0.4, maxLife: 0.4, size: 3 + rng.next() * 4,
    });
  }
}

export function spawnSparkle(particles, x, y, rng) {
  for (let i = 0; i < 16; i += 1) {
    particles.list.push({
      kind: 'spark', x: x + (rng.next() - 0.5) * 44, y: y + (rng.next() - 0.5) * 30,
      vx: (rng.next() - 0.5) * 24, vy: -20 - rng.next() * 30,
      life: 0.7 + rng.next() * 0.4, maxLife: 1.1, size: 2 + rng.next() * 3,
    });
  }
}

export function spawnFloatText(particles, x, y, text, color) {
  particles.list.push({
    kind: 'text', x, y, vx: 0, vy: -34, life: 1.2, maxLife: 1.2, size: 18, text, color: color || '#F2C94C',
  });
}

export function spawnGrowthPop(particles, x, y, rng) {
  for (let i = 0; i < 6; i += 1) {
    particles.list.push({
      kind: 'leaf', x: x + (rng.next() - 0.5) * 30, y: y - 6,
      vx: (rng.next() - 0.5) * 30, vy: -30 - rng.next() * 25,
      life: 0.6, maxLife: 0.6, size: 3 + rng.next() * 2,
    });
  }
}

export function seedAmbient(particles, rng, width, height) {
  particles.pollen = [];
  for (let i = 0; i < 46; i += 1) {
    particles.pollen.push({ x: rng.next() * width, y: 80 + rng.next() * (height - 200), s: 0.4 + rng.next() * 0.8, ph: rng.next() * 6.28 });
  }
  particles.butterflies = [];
  for (let i = 0; i < 5; i += 1) {
    particles.butterflies.push({ x: 200 + rng.next() * 800, y: 150 + rng.next() * 220, ph: rng.next() * 6.28, hue: rng.pick(['#F2A65A', '#B388EB', '#7FB8D8']) });
  }
}

export function updateParticles(particles, dt, time) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) { list.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'drop') p.vy += 260 * dt;
    if (p.kind === 'leaf' || p.kind === 'spark') p.vy -= 12 * dt;
  }
  for (const b of particles.butterflies) {
    b.ph += dt * 1.4;
    b.x += Math.sin(b.ph * 0.7) * 22 * dt + 12 * dt;
    b.y += Math.cos(b.ph) * 14 * dt;
    if (b.x > 1250) b.x = 30;
    if (b.x < 20) b.x = 1240;
  }
  for (const p of particles.pollen) {
    p.ph += dt * 0.6;
    p.y += Math.sin(p.ph) * 6 * dt - 3 * dt;
    if (p.y < 70) p.y = 560;
  }
  void time;
}

export function drawParticles(ctx, particles, time, dusk) {
  for (const p of particles.list) {
    const a = Math.max(0, Math.min(1, p.life / p.maxLife));
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(79,168,216,${a})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'splash') {
      ctx.fillStyle = `rgba(127,184,216,${a * 0.8})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(242,201,76,${a})`;
      const s = p.size * (0.6 + 0.4 * Math.sin(time * 6 + p.x));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-s, -s * 0.25, s * 2, s * 0.5);
      ctx.fillRect(-s * 0.25, -s, s * 0.5, s * 2);
      ctx.restore();
    } else if (p.kind === 'leaf') {
      ctx.fillStyle = `rgba(127,176,105,${a})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.x * 0.05, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'text') {
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = `rgba(46,42,38,${a})`;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a;
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
  }
  // Ambient pollen by day, glowing fireflies at dusk.
  for (const p of particles.pollen) {
    if (dusk) {
      ctx.fillStyle = `rgba(232,242,138,${0.5 + 0.4 * Math.sin(p.ph * 2)})`;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.ph * 0.5) * 8, p.y, p.s * 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,244,180,${0.45 + 0.3 * Math.sin(p.ph)})`;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.ph * 0.5) * 8, p.y, p.s * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Butterflies only by day — at dusk the fireflies take over.
  if (!dusk) {
    for (const b of particles.butterflies) {
      const flap = Math.sin(b.ph * 10) * 0.7;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = b.hue;
      ctx.beginPath();
      ctx.ellipse(-4, -2 * flap, 5, 3.4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(4, -2 * flap, 5, 3.4, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2E2A26';
      ctx.fillRect(-1, -3, 2, 6);
      ctx.restore();
    }
  }
}
