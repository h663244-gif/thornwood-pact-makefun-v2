// Card definitions for Thornwood Pact. Every card is an original forest card;
// season bonuses are applied in run.js (playThornwoodCard) from the card's kind.
export const CARD_DEFS = {
  vineWhip: { name: 'Vine Whip', cost: 0, kind: 'attack', damage: 4, text: 'Deal 4 damage.' },
  thornLash: { name: 'Thorn Lash', cost: 1, kind: 'attack', damage: 6, thorn: 2, text: 'Deal 6 damage. Gain 2 Thorn.' },
  sunbeam: { name: 'Sunbeam', cost: 1, kind: 'attack', damage: 5, bloom: 1, text: 'Deal 5 damage. Gain 1 Bloom.' },
  barkShield: { name: 'Bark Shield', cost: 1, kind: 'skill', block: 8, text: 'Gain 8 Block.' },
  bloomBurst: { name: 'Bloom Burst', cost: 2, kind: 'attack', damage: 3, bloom: 5, text: 'Deal 3 damage. Gain 5 Bloom.' },
  rootSnare: { name: 'Root Snare', cost: 1, kind: 'skill', poison: 2, root: 2, text: 'Apply 2 Poison and 2 Root.' },
  sporeCloud: { name: 'Spore Cloud', cost: 1, kind: 'skill', poison: 3, all: true, text: 'Apply 3 Poison to ALL enemies.' },
  photosynthesis: { name: 'Photosynthesis', cost: 0, kind: 'skill', energy: 1, bloom: 2, draw: 1, text: 'Gain 1 Sunlight, 2 Bloom. Draw 1.' },
  acornToss: { name: 'Acorn Toss', cost: 1, kind: 'attack', damage: 4, text: 'Deal 4 damage. +4 in Autumn.' },
  seasonShift: { name: 'Season Shift', cost: 1, kind: 'skill', draw: 2, shift: true, text: 'Advance the season. Draw 2 cards.' },
  thornWall: { name: 'Thorn Wall', cost: 2, kind: 'skill', block: 12, thorn: 3, text: 'Gain 12 Block. Gain 3 Thorn.' },
  moonpetal: { name: 'Moonpetal', cost: 1, kind: 'skill', heal: 5, bloom: 3, text: 'Heal 5. Gain 3 Bloom.' },
  wildGrowth: { name: 'Wild Growth', cost: 1, kind: 'skill', draw: 2, bloom: 2, text: 'Draw 2 cards. Gain 2 Bloom.' },
  fireflySwarm: { name: 'Firefly Swarm', cost: 1, kind: 'attack', damage: 3, all: true, bloom: 1, text: 'Deal 3 damage to ALL enemies.' },
  deepRoots: { name: 'Deep Roots', cost: 2, kind: 'skill', block: 6, heal: 4, root: 1, all: true, text: 'Gain 6 Block. Heal 4. Root ALL 1.' },
  groveSong: { name: 'Grove Song', cost: 1, kind: 'skill', bloom: 4, draw: 1, text: 'Gain 4 Bloom. Draw 1 card.' },
};

/** Card ids offered as rewards (the stronger cards live here, not in the starter). */
export const REWARD_POOL = [
  'thornWall', 'sporeCloud', 'fireflySwarm', 'deepRoots', 'groveSong', 'acornToss',
  'seasonShift', 'wildGrowth', 'moonpetal', 'photosynthesis', 'bloomBurst', 'rootSnare',
];

/** A fresh card instance; upgraded cards carry +2 damage / +3 block. */
export function makeCard(id, upgraded = false) {
  return { uid: 0, id, upgraded };
}

/** Display name, with a + for upgraded cards. */
export function cardName(card) {
  const def = CARD_DEFS[card.id];
  return card.upgraded ? `${def.name}+` : def.name;
}

/** Display text, with upgraded numbers. */
export function cardText(card) {
  const def = CARD_DEFS[card.id];
  let text = def.text;
  if (card.upgraded) {
    text = text.replace(/(\d+) damage/, (m, n) => `${Number(n) + 2} damage`).replace(/(\d+) Block/, (m, n) => `${Number(n) + 3} Block`);
  }
  return text;
}
