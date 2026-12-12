// Enemy definitions: forest spirits and beasts with visible intents.
// Intent kinds: attack (sword + number), block (shield), buff (up arrow), debuff (skull/poison).
export const ENEMY_DEFS = {
  mossWolf: { name: 'Moss Wolf', hp: 18, glyph: 'W', color: '#5d8a4a', pattern: ['attack', 'attack', 'debuff'] },
  bogWisp: { name: 'Bog Wisp', hp: 14, glyph: 'W', color: '#4a9a8a', pattern: ['debuff', 'attack', 'attack'] },
  thornSprite: { name: 'Thorn Sprite', hp: 16, glyph: 'S', color: '#8a6a4a', pattern: ['block', 'attack', 'attack'] },
  hollowOak: { name: 'Hollow Oak', hp: 30, glyph: 'O', color: '#6a4a2a', pattern: ['attack', 'buff', 'attack'] },
  rotMother: { name: 'Rot Mother', hp: 48, glyph: 'R', color: '#7a3a5a', pattern: ['attack', 'debuff', 'buff', 'attack'] },
};

export const ENEMY_ATTACK = { mossWolf: 6, bogWisp: 4, thornSprite: 5, hollowOak: 9, rotMother: 10 };

/** A live enemy with intent, statuses and a turn counter. */
export function makeEnemy(id, index) {
  const def = ENEMY_DEFS[id];
  return {
    id, index, name: def.name, glyph: def.glyph, color: def.color,
    hp: def.hp, maxHp: def.hp, block: 0, poison: 0, root: 0, strength: 0,
    patternIndex: index % def.pattern.length, intent: 'attack', intentValue: ENEMY_ATTACK[id],
    flash: 0, shake: 0,
  };
}

/** Roll the enemy's next intent from its pattern; called at combat start and after it acts. */
export function rollIntent(enemy, rng) {
  const def = ENEMY_DEFS[enemy.id];
  const kind = def.pattern[enemy.patternIndex % def.pattern.length];
  enemy.patternIndex += 1;
  enemy.intent = kind;
  if (kind === 'attack') {
    enemy.intentValue = ENEMY_ATTACK[enemy.id] + enemy.strength - Math.min(enemy.root * 2, 4);
    if (enemy.intentValue < 1) enemy.intentValue = 1;
  } else if (kind === 'block') {
    enemy.intentValue = 6 + enemy.strength;
  } else if (kind === 'buff') {
    enemy.intentValue = 3;
  } else {
    enemy.intentValue = 2;
  }
  void rng;
  return enemy;
}

/** Human-readable intent label drawn on the enemy card. */
export function intentLabel(enemy) {
  if (enemy.intent === 'attack') return `ATK ${enemy.intentValue}`;
  if (enemy.intent === 'block') return `BLOCK ${enemy.intentValue}`;
  if (enemy.intent === 'buff') return `+${enemy.intentValue} STR`;
  return `POISON ${enemy.intentValue}`;
}
