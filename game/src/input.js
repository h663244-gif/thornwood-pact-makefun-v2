// Keyboard and mouse input: hit-testing uses the same geometry the renderer draws.
import { handCardRect, enemyRect, bigMapRect, mapStripRect, END_TURN_RECT, DECK_RECT, HELP_RECT } from './layout.js';
import { VIEW_W, VIEW_H } from './config.js';

function inside(rect, x, y) { return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h; }

/** Convert a pointer event to 1280x720 game coordinates. */
export function toGameCoords(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return { x: ((event.clientX - r.left) / r.width) * VIEW_W, y: ((event.clientY - r.top) / r.height) * VIEW_H };
}

/**
 * Handle a click. Returns an action object the main loop applies, so input stays
 * dumb and all rules stay in run.js: {kind:'card',index}, {kind:'enemy',index},
 * {kind:'endTurn'|'deck'|'help'|'node',id|'rest',mode|'skip'|'restart'|'start'}.
 */
export function clickAction(run, x, y, selectedCard) {
  if (run.screen === 'victory' || run.screen === 'defeat') {
    if (inside({ x: 556, y: 470, w: 168, h: 52 }, x, y)) return { kind: 'restart' };
    return { kind: 'restart' };
  }
  if (run.screen === 'title') {
    // Any click on a next node starts; any other click also begins at the gate choice.
    for (const node of run.map.nodes) {
      if (inside(bigMapRect(node), x, y) && run.map.byId.get(run.currentNode).next.includes(node.id)) return { kind: 'node', id: node.id };
    }
    return { kind: 'start' };
  }
  if (run.screen === 'map') {
    for (const node of run.map.nodes) {
      if (inside(bigMapRect(node), x, y)) return { kind: 'node', id: node.id };
      if (inside(mapStripRect(node), x, y)) return { kind: 'node', id: node.id };
    }
    return null;
  }
  if (run.screen === 'reward') {
    for (let i = 0; i < run.rewardChoices.length; i += 1) {
      if (inside({ x: 340 + i * 210, y: 280, w: 190, h: 230 }, x, y)) return { kind: 'reward', index: i };
    }
    if (inside({ x: 556, y: 590, w: 168, h: 48 }, x, y)) return { kind: 'skip' };
    return null;
  }
  if (run.screen === 'shrine') {
    for (let i = 0; i < run.charmChoices.length; i += 1) {
      if (inside({ x: 340 + i * 210, y: 280, w: 190, h: 230 }, x, y)) return { kind: 'charm', index: i };
    }
    if (inside({ x: 556, y: 590, w: 168, h: 48 }, x, y)) return { kind: 'skip' };
    return null;
  }
  if (run.screen === 'rest') {
    if (inside({ x: 380, y: 340, w: 220, h: 56 }, x, y)) return { kind: 'rest', mode: 'heal' };
    if (inside({ x: 680, y: 340, w: 220, h: 56 }, x, y)) return { kind: 'rest', mode: 'upgrade' };
    return null;
  }
  if (run.screen === 'combat') {
    for (let i = 0; i < run.enemies.length; i += 1) {
      if (inside(enemyRect(i, run.enemies.length), x, y)) {
        if (selectedCard !== null && selectedCard !== undefined) return { kind: 'playAt', index: selectedCard, target: i };
        return { kind: 'enemy', index: i };
      }
    }
    for (let i = 0; i < run.hand.length; i += 1) {
      if (inside(handCardRect(i, run.hand.length), x, y)) return { kind: 'card', index: i };
    }
    if (inside(END_TURN_RECT, x, y)) return { kind: 'endTurn' };
    if (inside(DECK_RECT, x, y)) return { kind: 'deck' };
    if (inside(HELP_RECT, x, y)) return { kind: 'help' };
    return null;
  }
  return null;
}

/** Map a key press to an action; number keys play hand cards. */
export function keyAction(run, key) {
  const k = key.toLowerCase();
  if (k === 'r' && (run.screen === 'victory' || run.screen === 'defeat')) return { kind: 'restart' };
  if (k === 'enter' && run.screen === 'title') return { kind: 'start' };
  if (k === 'd') return { kind: 'deck' };
  if (k === 'h') return { kind: 'help' };
  if (run.screen === 'combat') {
    if (k === 'e' || k === ' ') return { kind: 'endTurn' };
    if (k === 'tab') return { kind: 'cycleTarget' };
    const n = Number.parseInt(k, 10);
    if (Number.isInteger(n) && n >= 1 && n <= run.hand.length) return { kind: 'card', index: n - 1 };
  }
  if ((run.screen === 'reward' || run.screen === 'shrine')) {
    if (k === '0') return { kind: 'skip' };
    const n = Number.parseInt(k, 10);
    if (Number.isInteger(n) && n >= 1) return { kind: run.screen === 'reward' ? 'reward' : 'charm', index: n - 1 };
  }
  if (run.screen === 'rest') {
    if (k === '1') return { kind: 'rest', mode: 'heal' };
    if (k === '2') return { kind: 'rest', mode: 'upgrade' };
  }
  return null;
}
