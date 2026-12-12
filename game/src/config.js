// Thornwood Pact: shared constants, seasons and the starting deck list.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;
export const MAX_HP = 70;
export const START_ENERGY = 3;
export const HAND_SIZE = 5;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_HINTS = [
  'Spring: +1 Bloom on Bloom cards',
  'Summer: +2 damage on attack cards',
  'Autumn: +1 Thorn on Thorn cards',
  'Winter: +3 Block on Block cards',
];
export const SEASON_COLORS = ['#7bc47f', '#f2c14e', '#e07b39', '#7fb3d5'];
export const START_DECK = [
  'vineWhip', 'vineWhip', 'thornLash', 'thornLash', 'sunbeam', 'sunbeam',
  'barkShield', 'barkShield', 'bloomBurst', 'rootSnare',
];
export const BEST_KEY = 'thornwood-pact-best';
