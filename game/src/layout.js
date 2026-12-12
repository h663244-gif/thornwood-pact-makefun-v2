// Fixed 1280x720 geometry shared by the renderer and the input handler,
// so a click and a drawing always agree about where a card, enemy or node sits.
import { VIEW_W } from './config.js';

export function handCardRect(index, count) {
  const w = 168, h = 196, gap = 12;
  const total = count * w + (count - 1) * gap;
  const x = (VIEW_W - total) / 2 + index * (w + gap);
  return { x, y: 500, w, h };
}
export function enemyRect(index, count) {
  const w = 210, h = 190, gap = 30;
  const total = count * w + (count - 1) * gap;
  const x = (VIEW_W - total) / 2 + index * (w + gap);
  return { x, y: 148, w, h };
}
export function mapNodeRect(node, index) {
  // The mini-map strip across the top of combat, and the big map on the map screen.
  void index;
  return { x: 96 + node.level * 138, y: 0, w: 0, h: 0 };
}
export function mapStripRect(node) {
  const cx = 260 + node.level * 120;
  const cy = 96;
  return { x: cx - 26, y: cy - 26, w: 52, h: 52, cx, cy };
}
export function bigMapRect(node) {
  const cx = 180 + node.level * 138;
  const cy = 310 + (node.y - 1) * 130;
  return { x: cx - 40, y: cy - 40, w: 80, h: 80, cx, cy };
}
export const END_TURN_RECT = { x: 1080, y: 500, w: 168, h: 56 };
export const DECK_RECT = { x: 1080, y: 570, w: 168, h: 44 };
export const HELP_RECT = { x: 32, y: 500, w: 168, h: 44 };
