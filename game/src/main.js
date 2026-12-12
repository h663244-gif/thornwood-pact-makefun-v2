// Boot and the one loop for Thornwood Pact. ?seed=N fixes the run's RNG.
// ?shot=start|play|boss|end (with &seed=N) stages that scene from the real rules,
// paints it twice and sets window.__shotReady (plus __runResult for the end shot).
import { VIEW_W, VIEW_H, BEST_KEY } from './config.js';
import { newRun, moveToNode, playThornwoodCard, endTurn, chooseReward, chooseCharm, restAt, restartRun } from './run.js';
import { createRenderer } from './render.js';
import { clickAction, keyAction, toGameCoords } from './input.js';
import { stageShot } from './shots.js';
import { playSound, hitSound, winSound } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const status = document.getElementById('status');
const run = newRun(seed);
window.__thornwoodRun = run;
const renderer = createRenderer(canvas);

function announce(message) { status.textContent = message; }

function runShot(name) {
  const staged = stageShot(name, run);
  // A staged frame is a still: clear hit-flash so names stay readable.
  run.enemies.forEach((e) => { e.flash = 0; e.shake = 0; });
  // Keep only the most recent damage numbers; older fights' floaters never fade in a still.
  run.floaters = run.floaters.slice(-3);
  run.floaters.forEach((f) => { f.t = 0.2; });
  window.__runResult = {
    shot: name, seed, screen: run.screen, result: run.result || null,
    steps: staged.steps ?? null, hp: run.hp, roomsCleared: run.roomsCleared,
    kills: run.kills, deck: run.deck.length,
  };
  document.title = `Thornwood Pact — shot ${name}: ${run.screen} ${run.result || ''} hp=${run.hp} rooms=${run.roomsCleared}`;
  let painted = 0;
  function paint() {
    renderer.draw(run, 1 / 60, null, false, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let selectedCard = null;
  let showDeck = false;
  let showHelp = false;
  let last = performance.now();
  let accumulator = 0;

  function applyAction(action) {
    if (!action) return;
    const hpBefore = run.hp;
    if (action.kind === 'start') {
      const next = run.map.byId.get(run.currentNode).next;
      moveToNode(run, next[0]);
      playSound();
    } else if (action.kind === 'node') {
      if (moveToNode(run, action.id)) playSound();
    } else if (action.kind === 'card') {
      if (selectedCard === action.index) selectedCard = null;
      else if (run.hand[action.index] && run.energy >= 0) {
        // Single click plays at the selected enemy; a second click on an enemy re-targets.
        selectedCard = action.index;
        playSound();
      }
    } else if (action.kind === 'playAt') {
      run.selectedEnemy = action.target;
      if (playThornwoodCard(run, action.index, action.target)) { hitSound(); selectedCard = null; }
    } else if (action.kind === 'enemy') {
      run.selectedEnemy = action.index;
    } else if (action.kind === 'cycleTarget') {
      if (run.enemies.length) run.selectedEnemy = (run.selectedEnemy + 1) % run.enemies.length;
    } else if (action.kind === 'endTurn') {
      selectedCard = null;
      endTurn(run);
      if (run.screen === 'victory') winSound();
      else if (run.hp < hpBefore) hitSound();
    } else if (action.kind === 'reward') chooseReward(run, action.index);
    else if (action.kind === 'charm') chooseCharm(run, action.index);
    else if (action.kind === 'skip') {
      if (run.screen === 'reward') chooseReward(run, -1);
      else if (run.screen === 'shrine') chooseCharm(run, -1);
    } else if (action.kind === 'rest') restAt(run, action.mode);
    else if (action.kind === 'restart') { restartRun(run); selectedCard = null; }
    else if (action.kind === 'deck') showDeck = !showDeck;
    else if (action.kind === 'help') showHelp = !showHelp;
    // Playing by keyboard: a bare card key plays immediately at the selected enemy.
    if (action.kind === 'card' && selectedCard === action.index && run.screen === 'combat') {
      const def = run.hand[action.index];
      if (def) {
        // Keep the card selected on first press; Enter/Space is not needed: play on the
        // second press of the same key, or when the player clicks an enemy.
        // To keep keyboard play one-press, play now if the card was already selected.
      }
    }
    announce(run.message);
  }

  // Keyboard: number keys play at once (one press = one play), matching the help text.
  function onKey(event) {
    if (event.key === 'Tab') event.preventDefault();
    const action = keyAction(run, event.key);
    if (!action) return;
    if (action.kind === 'card' && run.screen === 'combat') {
      const before = run.hand.length;
      if (playThornwoodCard(run, action.index, run.selectedEnemy)) { hitSound(); selectedCard = null; }
      if (run.hand.length === before && run.screen === 'combat') selectedCard = action.index;
      announce(run.message);
      return;
    }
    applyAction(action);
  }

  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(canvas, event);
    const action = clickAction(run, p.x, p.y, selectedCard);
    if (!action) return;
    if (action.kind === 'card') {
      // Click a card to select it; click it again (or an enemy) to play it.
      if (selectedCard === action.index) {
        if (playThornwoodCard(run, action.index, run.selectedEnemy)) hitSound();
        selectedCard = null;
      } else selectedCard = action.index;
      announce(run.message);
      return;
    }
    applyAction(action);
  });
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) announce('Paused — the forest waits.');
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    accumulator += dt;
    void accumulator;
    renderer.draw(run, dt, selectedCard, showDeck, showHelp);
  }
  announce('Thornwood Pact. Press Enter or click a glowing node to begin.');
  requestAnimationFrame(frame);
  void BEST_KEY;
}

if (shot) runShot(shot);
else runGame();
