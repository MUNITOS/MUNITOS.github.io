/* Stronghold Crusader simulation worker. Uses the same game engine modules as the browser UI. */
self.__CRUSADER_SIM_WORKER__ = true;
importScripts('./game.js');

const engine = self.__CRUSADER_BUNDLE__.load('js/game/index.js');
const STEP = 0.05;
const LOOP_DELAY = 50;
const MAX_FRAME_SECONDS = 0.1;
const MAX_CATCH_UP_TICKS = 5;
const STATE_SEND_TICKS = 3;
const LARGE_ARMY_SEND_TICKS = 5;
const MASSIVE_ARMY_SEND_TICKS = 8;
let state = null;
let team = 'player';
let running = false;
let speed = 1;
let accumulator = 0;
let lastFrame = 0;
let frameTicks = 0;
let loopTimer = null;
let autoSellElapsed = 0;
let autoSellTeam = 'player';
let autoSellConfig = Object.create(null);

function compactState() {
  if (!state) return null;
  const snapshot = { ...state };
  // The map is immutable during a running match; the UI retains the init/load copy.
  delete snapshot.map;
  return snapshot;
}

function sendState() {
  const snapshot = compactState();
  if (snapshot) self.postMessage({ type: 'state', state: snapshot });
}

function stopLoop() {
  if (loopTimer !== null) {
    clearTimeout(loopTimer);
    loopTimer = null;
  }
}

function scheduleLoop() {
  if (running && loopTimer === null) loopTimer = setTimeout(runLoop, LOOP_DELAY);
}

function applyAutoSell() {
  if (!state || state.status !== 'playing') return false;
  const faction = state.factions?.[autoSellTeam];
  if (!faction?.resources) return false;
  const rules = autoSellConfig;
  if (!Object.values(rules).some((rule) => rule?.enabled === true)) return false;
  if (!state.buildings.some((building) => building.team === autoSellTeam && building.type === 'market' && building.hp > 0)) return false;

  let changed = false;
  for (const resource of engine.RESOURCE_KEYS) {
    if (resource === 'gold') continue;
    const rule = rules[resource];
    if (!rule || rule.enabled !== true) continue;
    const reserve = Number.isFinite(rule.reserve) ? Math.max(0, Math.min(999999, Math.floor(rule.reserve))) : 100;
    const amount = Math.min(1000, Math.floor((faction.resources[resource] || 0) - reserve));
    if (amount < 1) continue;
    const result = engine.applyAction(state, { type: 'trade', resource, amount, buy: false }, autoSellTeam);
    if (result?.ok) changed = true;
  }
  return changed;
}

function advanceAutoSell(seconds) {
  autoSellElapsed += seconds;
  let changed = false;
  while (autoSellElapsed >= 1) {
    autoSellElapsed -= 1;
    changed = applyAutoSell() || changed;
  }
  return changed;
}

function stepSimulation(seconds) {
  let remaining = Math.min(Math.max(Number(seconds) || 0, 0), 120);
  let changed = false;
  while (remaining > 0) {
    const dt = Math.min(STEP, remaining);
    engine.update(state, dt);
    changed = advanceAutoSell(dt) || changed;
    remaining -= dt;
  }
  return changed;
}

function runLoop() {
  loopTimer = null;
  if (!state || !running || state.status !== 'playing') return;

  const now = performance.now();
  const elapsed = Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  accumulator += elapsed * speed;

  let ticks = 0;
  let stateChanged = false;
  while (accumulator >= STEP && ticks < MAX_CATCH_UP_TICKS) {
    engine.update(state, STEP);
    accumulator -= STEP;
    ticks++;
    stateChanged = advanceAutoSell(STEP) || stateChanged;
  }

  if (ticks) {
    frameTicks += ticks;
    const unitCount = state.units?.length || 0;
    const sendInterval = unitCount >= 600 ? MASSIVE_ARMY_SEND_TICKS : unitCount >= 120 ? LARGE_ARMY_SEND_TICKS : STATE_SEND_TICKS;
    if (stateChanged || frameTicks >= sendInterval) {
      frameTicks = 0;
      sendState();
    }
  }
  scheduleLoop();
}

self.onmessage = (event) => {
  const message = event.data || {};
  try {
    if (message.type === 'init') {
      stopLoop();
      state = message.state;
      team = message.team || 'player';
      autoSellTeam = team;
      accumulator = 0;
      autoSellElapsed = 0;
      frameTicks = 0;
      lastFrame = performance.now();
      running = false;
      self.postMessage({ type: 'ready' });
      return;
    }
    if (message.type === 'control') {
      running = !!message.running;
      speed = Math.max(0.5, Math.min(3, Number(message.speed) || 1));
      if (!running) {
        accumulator = 0;
        stopLoop();
      } else {
        lastFrame = performance.now();
        scheduleLoop();
      }
      return;
    }
    if (message.type === 'auto-sell-config') {
      autoSellTeam = message.team || team;
      const incoming = message.settings && typeof message.settings === 'object' ? message.settings : {};
      const next = Object.create(null);
      for (const resource of engine.RESOURCE_KEYS) {
        if (resource === 'gold') continue;
        const rule = incoming[resource];
        next[resource] = {
          enabled: rule?.enabled === true,
          reserve: Number.isFinite(rule?.reserve) ? Math.max(0, Math.min(999999, Math.floor(rule.reserve))) : 100,
        };
      }
      autoSellConfig = next;
      return;
    }
    if (message.type === 'load') {
      state = message.state;
      team = message.team || 'player';
      autoSellTeam = team;
      accumulator = 0;
      autoSellElapsed = 0;
      sendState();
      if (running) {
        lastFrame = performance.now();
        scheduleLoop();
      }
      return;
    }
    if (message.type === 'action') {
      if (!state) throw new Error('بازی هنوز آماده نیست.');
      const result = engine.applyAction(state, message.action, message.team || team);
      self.postMessage({ type: 'action-result', id: message.id, result, state: compactState() });
      return;
    }
    if (message.type === 'step') {
      if (!state) throw new Error('بازی هنوز آماده نیست.');
      stepSimulation(message.seconds);
      self.postMessage({ type: 'step-result', id: message.id, state: compactState() });
    }
  }
  catch (error) {
    self.postMessage({ type: 'worker-error', id: message.id, error: error?.message || String(error) });
  }
};
