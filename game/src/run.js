// ThornwoodRun: the whole run state and every rule. Screens are plain strings;
// the renderer and input read this state, and shots.js drives it with the same calls a player makes.
import { MAX_HP, START_ENERGY, HAND_SIZE, SEASONS, START_DECK } from './config.js';
import { createRandom, seededShuffle, seededPick } from './random.js';
import { CARD_DEFS, REWARD_POOL, makeCard } from './cards.js';
import { makeEnemy, rollIntent, ENEMY_ATTACK } from './enemies.js';
import { buildGroveMap, CHARMS } from './map.js';
import { enemyRect } from './layout.js';

let uidCounter = 1;

/** Horizontal centre of an enemy card, matching the renderer's geometry. */
function enemyCenterX(run, enemy) {
  const r = enemyRect(enemy.index, run.enemies.length);
  return r.x + r.w / 2;
}

export function newRun(seed) {
  const rng = createRandom(seed);
  const run = {
    seed, rng,
    screen: 'title',
    hp: MAX_HP, maxHp: MAX_HP, block: 0, bloom: 0, thorn: 0, poison: 0,
    energy: START_ENERGY, energyMax: START_ENERGY,
    season: 0, turn: 0, roomsCleared: 0, kills: 0,
    deck: START_DECK.map((id) => makeCard(id)),
    drawPile: [], discardPile: [], hand: [], exhausted: [],
    charms: [], gold: 0,
    map: buildGroveMap(), currentNode: 0, visited: [0],
    enemies: [], selectedEnemy: 0,
    rewardChoices: [], charmChoices: [],
    floaters: [], log: [],
    result: null, stats: { cardsPlayed: 0, damageDealt: 0 },
    message: 'The Thornwood waits. Choose a path.',
  };
  run.deck.forEach((c) => { c.uid = uidCounter++; });
  return run;
}

export function seasonName(run) { return SEASONS[run.season % 4]; }

function addFloater(run, x, y, text, color) {
  run.floaters.push({ x, y, text, color, t: 0 });
}
function say(run, text) { run.message = text; run.log.push(text); }

function applySeasonBonus(run, def, kind) {
  // Spring boosts Bloom, Summer boosts attacks, Autumn boosts Thorn, Winter boosts Block.
  const out = { damage: def.damage || 0, block: def.block || 0, bloom: def.bloom || 0, thorn: def.thorn || 0 };
  if (run.season === 0 && out.bloom > 0) out.bloom += 1;
  if (run.season === 1 && kind === 'attack' && out.damage > 0) out.damage += 2;
  if (run.season === 2 && out.thorn > 0) out.thorn += 1;
  if (run.season === 3 && out.block > 0) out.block += 3;
  if (def.id === 'acornToss' && run.season === 2) out.damage += 4;
  return out;
}

export function drawCards(run, n) {
  for (let i = 0; i < n; i += 1) {
    if (run.drawPile.length === 0) {
      if (run.discardPile.length === 0) return;
      run.drawPile = seededShuffle(run.discardPile, run.rng);
      run.discardPile = [];
      say(run, 'The discard pile is reshuffled into the deck.');
    }
    run.hand.push(run.drawPile.pop());
  }
}

function startTurn(run) {
  run.turn += 1;
  run.block = 0;
  run.energy = run.energyMax;
  if (run.charms.some((c) => c.id === 'sunstone') && run.season === 1) run.energy += 1;
  if (run.charms.some((c) => c.id === 'oakAmulet')) run.block += 2;
  if (run.poison > 0) {
    run.hp -= run.poison;
    addFloater(run, 640, 120, `-${run.poison} poison`, '#a05ad5');
    run.poison = Math.max(0, run.poison - 1);
  }
  if (run.bloom >= 6) {
    run.bloom -= 6;
    run.hp = Math.min(run.maxHp, run.hp + 3);
    addFloater(run, 640, 150, '+3 bloom heal', '#7bc47f');
    say(run, 'Bloom bursts into healing light (+3 HP).');
  }
  if (run.hp <= 0) { endRun(run, false); return; }
  drawCards(run, HAND_SIZE);
  say(run, `${seasonName(run)} — turn ${run.turn}. Draw ${HAND_SIZE}.`);
}

export function startCombat(run, node) {
  run.enemies = [];
  run.selectedEnemy = 0;
  run.turn = 0;
  run.block = 0; run.bloom = 0; run.thorn = 0;
  const ids = node.type === 'boss' ? ['rotMother']
    : node.type === 'elite' ? ['hollowOak', 'thornSprite']
    : node.id % 2 === 0 ? ['mossWolf', 'bogWisp'] : ['thornSprite', 'mossWolf'];
  ids.forEach((id, i) => { const e = makeEnemy(id, i); rollIntent(e, run.rng); run.enemies.push(e); });
  if (run.charms.some((c) => c.id === 'briarCrown')) run.thorn += 4;
  if (run.charms.some((c) => c.id === 'fireflyJar')) {
    run.enemies.forEach((e) => { e.hp -= 3; addFloater(run, 640, 200, '-3 fireflies', '#f2c14e'); });
    run.enemies = run.enemies.filter((e) => e.hp > 0);
  }
  run.drawPile = seededShuffle(run.deck, run.rng);
  run.discardPile = []; run.hand = [];
  run.screen = 'combat';
  say(run, `${node.label}: ${run.enemies.map((e) => e.name).join(' and ')} bar the path!`);
  startTurn(run);
}

function damageEnemy(run, enemy, amount, x) {
  let rest = amount;
  if (enemy.block > 0) {
    const soaked = Math.min(enemy.block, rest);
    enemy.block -= soaked; rest -= soaked;
  }
  if (rest > 0) {
    enemy.hp -= rest;
    run.stats.damageDealt += rest;
    addFloater(run, x, 190, `-${rest}`, '#ffd75e');
    enemy.flash = 0.25; enemy.shake = 0.3;
  }
  if (enemy.hp <= 0) {
    run.kills += 1;
    say(run, `${enemy.name} falls to the forest floor.`);
  }
}

function cleanupDead(run) {
  run.enemies = run.enemies.filter((e) => e.hp > 0);
  if (run.selectedEnemy >= run.enemies.length) run.selectedEnemy = 0;
  if (run.enemies.length === 0) winCombat(run);
}

function winCombat(run) {
  run.roomsCleared += 1;
  run.hand = []; run.discardPile = [];
  if (run.charms.some((c) => c.id === 'mossCharm')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const node = run.map.byId.get(run.currentNode);
  if (node.type === 'boss') { endRun(run, true); return; }
  run.rewardChoices = seededShuffle(REWARD_POOL.slice(), run.rng).slice(0, 3).map((id) => makeCard(id));
  run.rewardChoices.forEach((c) => { c.uid = uidCounter++; });
  run.screen = 'reward';
  say(run, 'Victory! Choose a new card for your deck, or skip.');
}

function endRun(run, won) {
  run.result = won ? 'victory' : 'defeat';
  run.screen = won ? 'victory' : 'defeat';
  run.floaters = [];
  say(run, won ? 'The Rot Mother falls. The Thornwood breathes again.' : 'The druid falls among the thorns. The forest keeps the pact.');
}

/** Play a card from hand (index) at the selected enemy. Returns true when played. */
export function playThornwoodCard(run, handIndex, targetIndex) {
  if (run.screen !== 'combat') return false;
  const card = run.hand[handIndex];
  if (!card) return false;
  const def = CARD_DEFS[card.id];
  if (run.energy < def.cost) { say(run, 'Not enough Sunlight.'); return false; }
  const target = run.enemies[targetIndex ?? run.selectedEnemy] || run.enemies[0];
  const bonus = applySeasonBonus(run, { ...def, id: card.id }, def.kind);
  run.energy -= def.cost;
  run.stats.cardsPlayed += 1;
  if (def.shift) { run.season = (run.season + 1) % 4; say(run, `The season turns to ${seasonName(run)}.`); }
  if (bonus.block > 0) { run.block += bonus.block + (card.upgraded ? 3 : 0); addFloater(run, 640, 120, `+${bonus.block} block`, '#7fb3d5'); }
  if (bonus.bloom > 0) run.bloom += bonus.bloom;
  if (bonus.thorn > 0) run.thorn += bonus.thorn;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.energy) run.energy += def.energy;
  const dmg = bonus.damage + (card.upgraded && def.damage ? 2 : 0);
  const targets = def.all ? run.enemies.slice() : (target ? [target] : []);
  targets.forEach((e, i) => {
    if (dmg > 0) damageEnemy(run, e, dmg, enemyCenterX(run, e));
    if (def.poison) { e.poison += def.poison; addFloater(run, enemyCenterX(run, e), 220, `poison ${e.poison}`, '#a05ad5'); }
    if (def.root) { e.root += def.root; addFloater(run, enemyCenterX(run, e), 250, `root ${e.root}`, '#8a6a4a'); }
    void i;
  });
  if (def.draw) drawCards(run, def.draw);
  run.hand.splice(handIndex, 1);
  run.discardPile.push(card);
  say(run, `${CARD_DEFS[card.id].name} played.`);
  cleanupDead(run);
  return true;
}

function enemyAct(run, enemy) {
  // Poison ticks first, then the declared intent lands.
  if (enemy.poison > 0) {
    enemy.hp -= enemy.poison;
    addFloater(run, enemyCenterX(run, enemy), 190, `-${enemy.poison} poison`, '#a05ad5');
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (enemy.hp <= 0) { run.kills += 1; return; }
  }
  if (enemy.intent === 'attack') {
    let dmg = enemy.intentValue;
    const soaked = Math.min(run.block, dmg);
    run.block -= soaked; dmg -= soaked;
    if (dmg > 0) {
      run.hp -= dmg;
      addFloater(run, 640, 120, `-${dmg}`, '#ff6b5e');
      if (run.thorn > 0) { enemy.hp -= run.thorn; addFloater(run, enemyCenterX(run, enemy), 190, `-${run.thorn} thorns`, '#7bc47f'); }
    }
  } else if (enemy.intent === 'block') {
    enemy.block += enemy.intentValue;
  } else if (enemy.intent === 'buff') {
    enemy.strength += enemy.intentValue;
    addFloater(run, enemyCenterX(run, enemy), 190, `+${enemy.intentValue} STR`, '#f2c14e');
  } else {
    run.poison += enemy.intentValue;
    addFloater(run, 640, 120, `poison ${enemy.intentValue}`, '#a05ad5');
  }
  if (enemy.root > 0) enemy.root = Math.max(0, enemy.root - 1);
  rollIntent(enemy, run.rng);
}

export function endTurn(run) {
  if (run.screen !== 'combat') return;
  run.hand.forEach((c) => run.discardPile.push(c));
  run.hand = [];
  run.enemies.slice().forEach((e) => enemyAct(run, e));
  cleanupDead(run);
  if (run.screen !== 'combat') return;
  if (run.hp <= 0) { endRun(run, false); return; }
  // The season turns every two turns, so card effects keep shifting mid-fight.
  if (run.turn % 2 === 0) run.season = (run.season + 1) % 4;
  startTurn(run);
  if (run.hp <= 0) endRun(run, false);
}

export function chooseReward(run, index) {
  if (run.screen !== 'reward') return;
  if (index >= 0 && run.rewardChoices[index]) {
    run.deck.push(run.rewardChoices[index]);
    say(run, `${CARD_DEFS[run.rewardChoices[index].id].name} joins the deck.`);
  }
  run.rewardChoices = [];
  run.screen = 'map';
}

export function chooseCharm(run, index) {
  if (run.screen !== 'shrine') return;
  const charm = run.charmChoices[index];
  if (!charm) { run.screen = 'map'; return; }
  run.charms.push(charm);
  if (charm.id === 'acornPouch') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
  say(run, `${charm.name} accepted: ${charm.text}`);
  run.charmChoices = [];
  run.screen = 'map';
}

export function restAt(run, mode) {
  if (run.screen !== 'rest') return;
  if (mode === 'heal') { run.hp = Math.min(run.maxHp, run.hp + 14); say(run, 'Moonlight closes the wounds (+14 HP).'); }
  else {
    const candidates = run.deck.filter((c) => !c.upgraded);
    if (candidates.length > 0) {
      const pick = seededPick(candidates, run.rng);
      pick.upgraded = true;
      say(run, `${CARD_DEFS[pick.id].name} is upgraded at the pool.`);
    }
  }
  run.screen = 'map';
}

export function moveToNode(run, nodeId) {
  if (run.screen !== 'map' && run.screen !== 'title') return false;
  const node = run.map.byId.get(nodeId);
  if (!node) return false;
  const current = run.map.byId.get(run.currentNode);
  if (run.screen === 'title' && nodeId !== 0) {
    // From the title, only the gate itself is open; entering it starts the run's first choice.
    if (nodeId !== 1 && nodeId !== 2) return false;
  } else if (!current.next.includes(nodeId)) {
    return false;
  }
  run.currentNode = nodeId;
  run.visited.push(nodeId);
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') { startCombat(run, node); return true; }
  if (node.type === 'rest') { run.screen = 'rest'; say(run, 'Rest: heal 14, or upgrade a card.'); return true; }
  if (node.type === 'shrine') {
    run.charmChoices = seededShuffle(CHARMS.slice(), run.rng).slice(0, 2);
    run.screen = 'shrine';
    say(run, 'The shrine offers a charm. Choose one, or leave it.');
    return true;
  }
  run.screen = 'map';
  return true;
}

export function restartRun(run) {
  const fresh = newRun(run.seed);
  Object.keys(fresh).forEach((k) => { run[k] = fresh[k]; });
  run.screen = 'map';
}

/** Rooms the player may enter next (used by the map and the autopilot). */
export function availableNodes(run) {
  const current = run.map.byId.get(run.currentNode);
  return current.next.map((id) => run.map.byId.get(id));
}
