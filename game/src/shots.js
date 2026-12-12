// Staged screenshots driven by the real rules: each shot plays the same Run a
// player would play, steered by a greedy autopilot, so every frame is a real game state.
import { CARD_DEFS } from './cards.js';
import { newRun, moveToNode, playThornwoodCard, endTurn, chooseReward, chooseCharm, restAt, availableNodes } from './run.js';

/** Play at most `n` cards this turn (keeps a readable hand for screenshots). */
export function playFewCards(run, n) {
  let played = 0;
  while (played < n && run.screen === 'combat' && run.hand.length > 0) {
    const idx = run.hand.findIndex((c) => run.energy >= CARD_DEFS[c.id].cost);
    if (idx === -1) break;
    const weakest = run.enemies.reduce((a, e, i) => (e.hp < run.enemies[a].hp ? i : a), 0);
    if (!playThornwoodCard(run, idx, weakest)) break;
    played += 1;
  }
  return played;
}

/**
 * Greedy autopilot turn: draw-first and energy-first cards, attacks at the
 * weakest enemy, block when a big attack is coming, heal when hurt.
 * Returns the number of cards played this turn.
 */
export function autopilotTurn(run) {
  let played = 0;
  let guard = 0;
  while (guard++ < 20 && run.screen === 'combat' && run.hand.length > 0) {
    const hand = run.hand;
    // 1) Draw / energy cards first.
    let idx = hand.findIndex((c) => CARD_DEFS[c.id].draw || CARD_DEFS[c.id].energy);
    // 2) Heal when hurt and a heal is affordable.
    if (idx === -1 && run.hp <= 30) idx = hand.findIndex((c) => CARD_DEFS[c.id].heal && run.energy >= CARD_DEFS[c.id].cost);
    // 3) Block when the strongest incoming attack exceeds current block.
    if (idx === -1) {
      const worst = Math.max(0, ...run.enemies.filter((e) => e.intent === 'attack').map((e) => e.intentValue));
      if (worst > run.block) idx = hand.findIndex((c) => CARD_DEFS[c.id].block && run.energy >= CARD_DEFS[c.id].cost);
    }
    // 4) Status cards, then the cheapest hard-hitting attack.
    if (idx === -1) idx = hand.findIndex((c) => (CARD_DEFS[c.id].poison || CARD_DEFS[c.id].root) && run.energy >= CARD_DEFS[c.id].cost);
    if (idx === -1) {
      let best = -1; let bestDmg = -1;
      hand.forEach((c, i) => {
        const def = CARD_DEFS[c.id];
        if (def.damage && run.energy >= def.cost && def.damage > bestDmg) { bestDmg = def.damage; best = i; }
      });
      idx = best;
    }
    // 5) Any other affordable card (bloom/thorn builders).
    if (idx === -1) idx = hand.findIndex((c) => run.energy >= CARD_DEFS[c.id].cost);
    if (idx === -1) break;
    const weakest = run.enemies.reduce((a, e, i) => (e.hp < run.enemies[a].hp ? i : a), 0);
    const before = run.hand.length;
    if (!playThornwoodCard(run, idx, weakest)) break;
    if (run.hand.length === before) break;
    played += 1;
  }
  return played;
}

/** Play one whole combat with the autopilot, ending in victory, defeat or a cap. */
export function autopilotCombat(run) {
  let turns = 0;
  while (run.screen === 'combat' && turns < 40) {
    autopilotTurn(run);
    if (run.screen !== 'combat') break;
    endTurn(run);
    turns += 1;
  }
  return { screen: run.screen, turns };
}

/**
 * Play a whole run: pick combat rooms first, heal at rest, take the first
 * charm, take the first reward card. Returns the run and a step count.
 */
export function autopilotRun(seed) {
  const run = newRun(seed);
  run.screen = 'map';
  let steps = 0;
  while (steps++ < 400 && run.screen !== 'victory' && run.screen !== 'defeat') {
    if (run.screen === 'map' || run.screen === 'title') {
      const next = availableNodes(run);
      const pick = next.find((n) => n.type === 'combat') || next.find((n) => n.type === 'elite')
        || next.find((n) => n.type === 'boss') || next[0];
      if (!pick) break;
      moveToNode(run, pick.id);
    } else if (run.screen === 'combat') {
      autopilotCombat(run);
    } else if (run.screen === 'reward') {
      chooseReward(run, 0);
    } else if (run.screen === 'shrine') {
      chooseCharm(run, 0);
    } else if (run.screen === 'rest') {
      restAt(run, run.hp < 45 ? 'heal' : 'upgrade');
    } else break;
  }
  return { run, steps, result: run.result, screen: run.screen };
}

/**
 * Stage a named shot on a fresh seeded run and return the screen to draw.
 * start: the grove map before the first room. play: mid-combat, turn 2.
 * boss: the Rot Mother fight, mid-turn. end: a whole autopilot run, finished.
 */
export function stageShot(name, run) {
  if (name === 'play') {
    run.screen = 'map';
    moveToNode(run, 1);
    endTurn(run);
    playFewCards(run, 1);
    return { screen: run.screen, result: null };
  }
  if (name === 'boss') {
    run.screen = 'map';
    // Walk the real map to the boss, winning each fight with the autopilot.
    let steps = 0;
    while (steps++ < 300 && run.screen !== 'victory' && run.screen !== 'defeat') {
      const atBoss = run.screen === 'combat' && run.map.byId.get(run.currentNode).type === 'boss';
      if (atBoss) break;
      if (run.screen === 'map') {
        const next = availableNodes(run);
        const pick = next.find((n) => n.type === 'boss') || next.find((n) => n.type === 'combat')
          || next.find((n) => n.type === 'elite') || next[0];
        if (!pick) break;
        moveToNode(run, pick.id);
      } else if (run.screen === 'combat') autopilotCombat(run);
      else if (run.screen === 'reward') chooseReward(run, 0);
      else if (run.screen === 'shrine') chooseCharm(run, 0);
      else if (run.screen === 'rest') restAt(run, 'heal');
      else break;
    }
    if (run.screen === 'combat') playFewCards(run, 2);
    return { screen: run.screen, result: run.result };
  }
  if (name === 'end') {
    const outcome = autopilotRun(run.seed);
    // Copy the finished run's state into the run the renderer draws.
    Object.keys(outcome.run).forEach((k) => { run[k] = outcome.run[k]; });
    return { screen: run.screen, result: run.result, steps: outcome.steps };
  }
  // Default: start — the map, before any room is entered.
  run.screen = 'map';
  return { screen: 'map', result: null };
}
