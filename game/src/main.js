// Boot and the one loop: input is read every frame, particles advance in fixed
// steps, the gardener walks toward her work, and the renderer paints the garden.
// Screens: title, play, paused, end. ?shot=farm|inventory|season|harvest
// (with &seed=N) stages that scene from a fresh state and sets
// window.__shotReady after two paints, for screenshots.
import { CAN_CAPACITY, TOOLS, plotRect } from './config.js';
import { cropById } from './crops.js';
import { buyBed, buyBrassCan, buyFertilizer, buySeed, clearSave, createGameState, endDay, fulfillOrder, loadGame, saveGame, sellHarvest, startDay } from './state.js';
import { applyFertilizer, clearWilted, harvestPlot, plantSeed, plotAt, plotTooltip, refillCan, tillPlot, waterRow } from './world.js';
import { createParticles, seedAmbient, spawnFloatText, spawnGrowthPop, spawnSparkle, spawnSplash, updateParticles } from './particles.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_JOURNAL, ACTION_MUTE, ACTION_NEW_GAME, ACTION_ORDERS, ACTION_PAUSE, ACTION_SHOP, createInput, plotAtPoint } from './input.js';
import { createRenderer } from './render.js';
import { classifyClick } from './ui.js';
import { createRandom } from './random.js';
import { stageShot } from './shots.js';
import { isMuted, playClick, playCoin, playHarvest, playPlant, playTill, playWater, startAmbient, toggleMute } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const rng = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const saved = loadGame();
const state = saved || createGameState();
if (!saved) startDay(state, rng);
const particles = createParticles();
seedAmbient(particles, rng, 1280, 720);
const renderer = createRenderer(canvas);
// Exposed for the automated play-test only (tools/sanity-check.mjs).
window.__moonpetal = state;

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const time = stageShot(name, state, particles, rng);
  let painted = 0;
  function paint() {
    renderer.draw(state, particles, time, isMuted());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let time = 0;
  let last = performance.now();
  let audioStarted = false;

  function wakeAudio() {
    if (!audioStarted) {
      audioStarted = true;
      startAmbient();
    }
  }

  function doEndDay() {
    const result = endDay(state, rng);
    playClick();
    if (result.wilted > 0) {
      announce(`Day ${state.day}. ${result.wilted} plant(s) wilted.`);
    }
    saveGame(state);
  }

  function applyToolToPlot(bed, plot) {
    const p = plotAt(state, bed, plot);
    if (!p) return;
    const tool = state.tool;
    if (tool === 'hoe') {
      if (p.wilted) {
        if (clearWilted(state, bed, plot)) { playTill(); state.message = 'Cleared the wilted plant.'; }
      } else if (!p.tilled) {
        if (tillPlot(state, bed, plot)) playTill();
      }
      return;
    }
    if (tool === 'seeds') {
      const rect = plotRect(bed, plot);
      if (plantSeed(state, bed, plot, state.selectedSeed)) {
        playPlant();
        spawnGrowthPop(particles, rect.x + rect.w / 2, rect.y + rect.h - 8, rng);
      } else if ((state.seeds[state.selectedSeed] || 0) <= 0) {
        state.message = `No ${(cropById(state.selectedSeed) || {}).name || 'seed'} left — buy more in the Shop (B).`;
      }
      return;
    }
    if (tool === 'water') {
      if (state.can <= 0) {
        state.message = 'The can is empty — click the well (or press R) to refill.';
        return;
      }
      const rect = plotRect(bed, plot);
      if (waterRow(state, bed, plot)) {
        playWater();
        state.gardener.tx = rect.x + rect.w / 2;
        state.gardener.waterX = rect.x + rect.w / 2;
        state.gardener.waterY = rect.y + rect.h / 2;
        state.gardener.watering = true;
        state.gardener.waterT = 0.6;
        spawnSplash(particles, rect.x + rect.w / 2, rect.y + rect.h - 10, rng);
      }
      return;
    }
    if (tool === 'harvest') {
      const crop = p.crop ? cropById(p.crop) : null;
      if (crop && p.growth >= crop.days) {
        const rect = plotRect(bed, plot);
        if (harvestPlot(state, bed, plot)) {
          playHarvest();
          spawnSparkle(particles, rect.x + rect.w / 2, rect.y + 20, rng);
          spawnFloatText(particles, rect.x + rect.w / 2, rect.y - 6, `+${crop.sellPrice}`, '#F2C94C');
        }
      }
      return;
    }
    if (tool === 'fertilizer') {
      if (applyFertilizer(state, bed, plot)) {
        playPlant();
        const rect = plotRect(bed, plot);
        spawnGrowthPop(particles, rect.x + rect.w / 2, rect.y + 20, rng);
      } else if (state.fertilizer <= 0) {
        state.message = 'No fertilizer left — buy some in the Shop (B).';
      }
    }
  }

  function handleClick(x, y) {
    wakeAudio();
    const hit = classifyClick(state, x, y);
    switch (hit.kind) {
      case 'top': {
        if (hit.id === 'end') doEndDay();
        else if (hit.id === 'shop') { state.showShop = !state.showShop; state.showOrders = false; state.showJournal = false; state.showHelp = false; }
        else if (hit.id === 'orders') { state.showOrders = !state.showOrders; state.showShop = false; state.showJournal = false; state.showHelp = false; }
        else if (hit.id === 'journal') { state.showJournal = !state.showJournal; state.showShop = false; state.showOrders = false; state.showHelp = false; }
        else if (hit.id === 'mute') { toggleMute(); }
        else if (hit.id === 'help') { state.showHelp = !state.showHelp; }
        playClick();
        break;
      }
      case 'well': {
        if (refillCan(state)) playWater();
        break;
      }
      case 'close-shop': state.showShop = false; playClick(); break;
      case 'close-orders': state.showOrders = false; playClick(); break;
      case 'close-journal': state.showJournal = false; playClick(); break;
      case 'close-help': state.showHelp = false; playClick(); break;
      case 'overlay-block': break;
      case 'tool': {
        state.tool = TOOLS[hit.index].id;
        playClick();
        break;
      }
      case 'seed': {
        state.selectedSeed = hit.crop.id;
        state.tool = 'seeds';
        playClick();
        break;
      }
      case 'harvest': {
        const earned = sellHarvest(state, hit.crop.id, 1);
        if (earned > 0) playCoin();
        break;
      }
      case 'shop-buy-seed': {
        if (buySeed(state, hit.crop.id)) playCoin();
        break;
      }
      case 'shop-brass': {
        if (buyBrassCan(state)) playCoin();
        break;
      }
      case 'shop-bed': {
        if (buyBed(state)) playCoin();
        break;
      }
      case 'shop-fertilizer': {
        if (buyFertilizer(state)) playCoin();
        break;
      }
      case 'order-fulfill': {
        const order = state.orders[hit.index];
        if (order && fulfillOrder(state, order)) playCoin();
        break;
      }
      case 'new-game': {
        clearSave();
        const fresh = createGameState();
        Object.assign(state, fresh);
        startDay(state, rng);
        state.screen = 'play';
        playClick();
        break;
      }
      case 'garden': {
        if (state.screen !== 'play' || state.paused) break;
        const at = plotAtPoint(hit.x, hit.y, state.beds.length);
        if (at) applyToolToPlot(at.bed, at.plot);
        break;
      }
      default:
        break;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    // Hover tooltip.
    const m = input.mouse();
    if (state.screen === 'play' && !state.paused) {
      const at = plotAtPoint(m.x, m.y, state.beds.length);
      state.tooltip = at ? plotTooltip(state, at.bed, at.plot) : '';
    }
    // Gardener walks toward her target plot column.
    const g = state.gardener;
    const dx = g.tx - g.x;
    if (Math.abs(dx) > 4) g.x += Math.sign(dx) * Math.min(Math.abs(dx), 220 * dt);
    if (g.watering) {
      g.waterT -= dt;
      if (g.waterT <= 0) g.watering = false;
    }
    updateParticles(particles, dt, time);
    for (const click of input.takeClicks()) {
      if (state.screen === 'title') {
        wakeAudio();
        state.screen = 'play';
        announce('Playing. Till a plot, plant a seed, water it daily.');
        continue;
      }
      if (state.screen === 'end') {
        handleClick(click.x, click.y);
        continue;
      }
      handleClick(click.x, click.y);
    }
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && state.screen === 'title') {
      state.screen = 'play';
      announce('Playing.');
    } else if (actions & ACTION_NEW_GAME && state.screen === 'end') {
      clearSave();
      const fresh = createGameState();
      Object.assign(state, fresh);
      startDay(state, rng);
      state.screen = 'play';
    }
    if (state.screen === 'play') {
      if (actions & ACTION_END_DAY && !state.paused) doEndDay();
      if (actions & ACTION_SHOP) { state.showShop = !state.showShop; state.showOrders = false; state.showJournal = false; state.showHelp = false; }
      if (actions & ACTION_ORDERS) { state.showOrders = !state.showOrders; state.showShop = false; state.showJournal = false; state.showHelp = false; }
      if (actions & ACTION_JOURNAL) { state.showJournal = !state.showJournal; state.showShop = false; state.showOrders = false; state.showHelp = false; }
      if (actions & ACTION_MUTE) toggleMute();
      if (actions & ACTION_HELP) state.showHelp = !state.showHelp;
      if (actions & ACTION_PAUSE) state.paused = !state.paused;
      const toolKey = input.toolKey();
      if (toolKey) state.tool = TOOLS[Number(toolKey) - 1].id;
      if (input.refillKey()) refillCan(state);
    }
    renderer.draw(state, particles, time, isMuted());
  }

  announce(saved ? 'Welcome back, Keeper.' : 'Moonpetal Gardens. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
