// All drawing for Thornwood Pact: one canvas, hand-painted forest art, no images.
// Every screen keeps the same header (HP / Sunlight / season / deck) and the map strip,
// so a single screenshot shows the deck, the hand, the energy counter, enemy intents and the map.
import { VIEW_W, VIEW_H, SEASONS, SEASON_HINTS, SEASON_COLORS, MAX_HP } from './config.js';
import { cardName, cardText, CARD_DEFS } from './cards.js';
import { intentLabel } from './enemies.js';
import { ROOM_ICONS } from './map.js';
import { seasonName } from './run.js';
import { handCardRect, enemyRect, mapStripRect, bigMapRect, END_TURN_RECT, DECK_RECT, HELP_RECT } from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_COMBAT = 'combat';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_SHRINE = 'shrine';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrapText(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.fillStyle = color;
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = s.split(' ');
  const lines = [''];
  words.forEach((w) => {
    const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w;
    if (ctx.measureText(trial).width > maxW && lines[lines.length - 1]) lines.push(w);
    else lines[lines.length - 1] = trial;
  });
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineH));
  return lines.length;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function drawForest(x0, y0, w, h, dark) {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, dark ? '#0d2417' : '#14351f');
    g.addColorStop(1, dark ? '#1a3a22' : '#2a5228');
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    // Distant pines, near trunks, fireflies: all procedural, no assets.
    ctx.fillStyle = dark ? '#0a1f13' : '#1c4526';
    for (let i = 0; i < 9; i += 1) {
      const tx = x0 + 40 + i * 140;
      ctx.beginPath(); ctx.moveTo(tx, y0 + h); ctx.lineTo(tx + 34, y0 + h * 0.18); ctx.lineTo(tx + 68, y0 + h); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#3a2a18';
    for (let i = 0; i < 5; i += 1) { const tx = x0 + 90 + i * 260; ctx.fillRect(tx, y0 + h * 0.42, 22, h * 0.58); }
    ctx.fillStyle = '#f2c14e';
    for (let i = 0; i < 12; i += 1) {
      const fx = x0 + ((i * 173) % w); const fy = y0 + 60 + ((i * 97) % (h - 120));
      ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHeader(run) {
    ctx.fillStyle = 'rgba(8,20,12,0.88)'; ctx.fillRect(0, 0, VIEW_W, 62);
    text(ctx, '🌿 THORNWOOD PACT', 150, 31, 24, '#e8d9a0', 'center');
    text(ctx, `❤ ${run.hp}/${run.maxHp}`, 330, 31, 22, '#ff8a7a', 'left');
    if (run.block > 0) text(ctx, `🛡 ${run.block}`, 470, 31, 22, '#7fb3d5', 'left');
    text(ctx, `✿ Bloom ${run.bloom}`, 580, 31, 20, '#7bc47f', 'left');
    text(ctx, `🌵 Thorn ${run.thorn}`, 730, 31, 20, '#c9e07a', 'left');
    const sc = SEASON_COLORS[run.season % 4];
    ctx.fillStyle = sc; rr(ctx, 860, 12, 140, 38, 19); ctx.fill();
    text(ctx, `${seasonName(run)}  •  ☀ ${run.energy}/${run.energyMax}`, 930, 31, 18, '#14210f');
    text(ctx, `Deck ${run.deck.length}  •  Draw ${run.drawPile.length}  •  Discard ${run.discardPile.length}`, 1260, 31, 15, '#e8d9a0', 'right');
  }

  function drawMapStrip(run, interactive) {
    ctx.fillStyle = 'rgba(8,20,12,0.72)'; ctx.fillRect(0, 62, VIEW_W, 68);
    text(ctx, 'GROVE MAP', 92, 96, 15, '#e8d9a0', 'left');
    run.map.nodes.forEach((node) => {
      node.next.forEach((nextId) => {
        const a = mapStripRect(node); const b = mapStripRect(run.map.byId.get(nextId));
        ctx.strokeStyle = 'rgba(232,217,160,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.cx, a.cy); ctx.lineTo(b.cx, b.cy); ctx.stroke();
      });
    });
    run.map.nodes.forEach((node) => {
      const r = mapStripRect(node);
      const isCurrent = node.id === run.currentNode;
      const isVisited = run.visited.includes(node.id);
      const isNext = run.map.byId.get(run.currentNode).next.includes(node.id);
      ctx.fillStyle = isCurrent ? '#f2c14e' : isVisited ? '#5d8a4a' : isNext ? '#2f6a3a' : '#243528';
      ctx.beginPath(); ctx.arc(r.cx, r.cy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isNext && interactive ? '#f2c14e' : '#e8d9a0'; ctx.lineWidth = isCurrent ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(r.cx, r.cy, 24, 0, Math.PI * 2); ctx.stroke();
      text(ctx, ROOM_ICONS[node.type], r.cx, r.cy, 22, isCurrent ? '#14210f' : '#f5ecd0');
    });
  }

  function drawEnemy(run, enemy, i) {
    const r = enemyRect(i, run.enemies.length);
    const shakeX = enemy.shake > 0 ? Math.sin(enemy.shake * 40) * 4 : 0;
    const x = r.x + shakeX;
    ctx.fillStyle = enemy.flash > 0 ? '#fff3c9' : '#20301f';
    rr(ctx, x, r.y, r.w, r.h, 14); ctx.fill();
    ctx.strokeStyle = run.selectedEnemy === i ? '#f2c14e' : '#4a6a3a'; ctx.lineWidth = run.selectedEnemy === i ? 4 : 2;
    rr(ctx, x, r.y, r.w, r.h, 14); ctx.stroke();
    ctx.fillStyle = enemy.color; ctx.beginPath(); ctx.arc(x + r.w / 2, r.y + 58, 38, 0, Math.PI * 2); ctx.fill();
    text(ctx, enemy.glyph, x + r.w / 2, r.y + 60, 40, '#f5ecd0');
    text(ctx, enemy.name, x + r.w / 2, r.y + 118, 19, '#f5ecd0');
    text(ctx, `HP ${Math.max(0, enemy.hp)}/${enemy.maxHp}`, x + r.w / 2, r.y + 142, 17, '#ff8a7a');
    let status = '';
    if (enemy.block > 0) status += `Block ${enemy.block} `;
    if (enemy.poison > 0) status += `Poison ${enemy.poison} `;
    if (enemy.root > 0) status += `Root ${enemy.root} `;
    if (enemy.strength > 0) status += `STR+${enemy.strength}`;
    if (status) text(ctx, status, x + r.w / 2, r.y + 164, 14, '#cfe0b8');
    // Intent badge: the readable plan the player answers.
    ctx.fillStyle = '#f2c14e'; rr(ctx, x + r.w / 2 - 78, r.y - 18, 156, 34, 17); ctx.fill();
    text(ctx, `INTENT  ${intentLabel(enemy)}`, x + r.w / 2, r.y - 1, 15, '#14210f');
  }

  function drawCard(run, card, rect, index, playable, selected) {
    const def = CARD_DEFS[card.id];
    ctx.fillStyle = selected ? '#fff3c9' : '#f5ecd0';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
    ctx.strokeStyle = selected ? '#f2c14e' : playable ? '#7bc47f' : '#8a8a7a';
    ctx.lineWidth = selected ? 4 : 2.5; rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
    ctx.fillStyle = '#2f6a3a'; ctx.beginPath(); ctx.arc(rect.x + rect.w - 26, rect.y + rect.h - 26, 19, 0, Math.PI * 2); ctx.fill();
    text(ctx, `☀${def.cost}`, rect.x + rect.w - 26, rect.y + rect.h - 25, 16, '#fff3c9');
    text(ctx, cardName(card), rect.x + rect.w / 2, rect.y + 30, 18, '#14210f');
    text(ctx, def.kind.toUpperCase(), rect.x + rect.w / 2, rect.y + 56, 12, '#6a7a5a');
    wrapText(ctx, cardText(card), rect.x + rect.w / 2, rect.y + 100, rect.w - 20, 15, '#243528', 19);
    text(ctx, `[${index + 1}]`, rect.x + rect.w / 2, rect.y + rect.h - 18, 13, '#8a8a7a');
    if (!playable) { ctx.fillStyle = 'rgba(20,30,20,0.35)'; rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill(); }
  }

  function drawButton(rect, label, enabled) {
    ctx.fillStyle = enabled ? '#f2c14e' : '#5a5a4a';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 18, '#14210f');
  }
  function drawFloaters(run, dt) {
    run.floaters = run.floaters.filter((f) => f.t < 1);
    run.floaters.forEach((f) => {
      f.t += dt;
      ctx.globalAlpha = Math.max(0, 1 - f.t);
      text(ctx, f.text, f.x, f.y - f.t * 40, 22, f.color);
      ctx.globalAlpha = 1;
    });
  }

  function drawCombat(run, dt, selectedCard) {
    drawForest(0, 130, VIEW_W, 370, false);
    run.enemies.forEach((e, i) => drawEnemy(run, e, i));
    if (run.enemies.length === 0) text(ctx, 'The clearing is quiet…', 640, 240, 24, '#f5ecd0');
    text(ctx, run.message, 640, 360, 17, '#f5ecd0');
    // Charms line
    if (run.charms.length) text(ctx, `Charms: ${run.charms.map((c) => c.name).join('  •  ')}`, 640, 388, 15, '#e8d9a0');
    text(ctx, SEASON_HINTS[run.season % 4], 640, 414, 15, SEASON_COLORS[run.season % 4]);
    drawButton(END_TURN_RECT, 'END TURN  [E]', true);
    drawButton(DECK_RECT, `View deck [D] (${run.deck.length})`, true);
    drawButton(HELP_RECT, 'Help [H]', true);
    text(ctx, `Turn ${run.turn}  •  Click a card, then an enemy — or press 1–${run.hand.length}`, 640, 486, 15, '#cfe0b8');
    run.hand.forEach((card, i) => {
      const def = CARD_DEFS[card.id];
      drawCard(run, card, handCardRect(i, run.hand.length), i, run.energy >= def.cost, selectedCard === i);
    });
  }

  function drawBigMap(run, showInstruction = true) {
    drawForest(0, 130, VIEW_W, 590, false);
    run.map.nodes.forEach((node) => {
      node.next.forEach((nextId) => {
        const a = bigMapRect(node); const b = bigMapRect(run.map.byId.get(nextId));
        ctx.strokeStyle = 'rgba(232,217,160,0.5)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(a.cx, a.cy); ctx.lineTo(b.cx, b.cy); ctx.stroke();
      });
    });
    run.map.nodes.forEach((node) => {
      const r = bigMapRect(node);
      const isCurrent = node.id === run.currentNode;
      const isNext = run.map.byId.get(run.currentNode).next.includes(node.id);
      const isVisited = run.visited.includes(node.id);
      ctx.fillStyle = isCurrent ? '#f2c14e' : isVisited ? '#5d8a4a' : isNext ? '#2f6a3a' : '#243528';
      ctx.beginPath(); ctx.arc(r.cx, r.cy, 38, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isNext ? '#f2c14e' : '#e8d9a0'; ctx.lineWidth = isNext ? 4 : 2;
      ctx.beginPath(); ctx.arc(r.cx, r.cy, 38, 0, Math.PI * 2); ctx.stroke();
      text(ctx, ROOM_ICONS[node.type], r.cx, r.cy - 4, 30, isCurrent ? '#14210f' : '#f5ecd0');
      text(ctx, node.label, r.cx, r.cy + 56, 17, '#f5ecd0');
      text(ctx, node.type.toUpperCase(), r.cx, r.cy + 76, 12, '#cfe0b8');
    });
    if (showInstruction) text(ctx, 'Choose the next room — click a glowing node. The boss waits at the far end.', 640, 560, 20, '#f5ecd0');
    text(ctx, SEASON_HINTS[run.season % 4], 640, 600, 16, SEASON_COLORS[run.season % 4]);
    text(ctx, run.message, 640, 660, 17, '#e8d9a0');
  }

  function drawChoiceList(run, choices, title, subtitle, kind) {
    ctx.fillStyle = 'rgba(8,20,12,0.82)'; ctx.fillRect(0, 130, VIEW_W, 590);
    text(ctx, title, 640, 190, 32, '#f2c14e');
    text(ctx, subtitle, 640, 224, 18, '#f5ecd0');
    choices.forEach((choice, i) => {
      const rect = { x: 340 + i * 210, y: 280, w: 190, h: 230 };
      if (kind === 'card') drawCard(run, choice, rect, i, true, false);
      else {
        ctx.fillStyle = '#f5ecd0'; rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
        ctx.strokeStyle = '#7bc47f'; ctx.lineWidth = 3; rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
        text(ctx, '◆', rect.x + 95, rect.y + 52, 36, '#2f6a3a');
        text(ctx, choice.name, rect.x + 95, rect.y + 100, 19, '#14210f');
        wrapText(ctx, choice.text, rect.x + 95, rect.y + 150, 160, 15, '#243528', 19);
        text(ctx, `[${i + 1}]`, rect.x + 95, rect.y + 205, 13, '#8a8a7a');
      }
    });
    text(ctx, 'Press 0 or click “Leave” to skip.', 640, 560, 17, '#cfe0b8');
    drawButton({ x: 556, y: 590, w: 168, h: 48 }, 'Leave / Skip', true);
  }

  function drawEnd(run, won) {
    ctx.fillStyle = won ? '#14351f' : '#2a1414';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawForest(0, 0, VIEW_W, VIEW_H, !won);
    text(ctx, won ? '🌿 THE FOREST BREATHES AGAIN 🌿' : '🍂 THE FOREST KEEPS THE PACT 🍂', 640, 220, 38, won ? '#f2c14e' : '#ff8a7a');
    text(ctx, won ? 'Rot Mother defeated — victory!' : 'Defeat — the druid falls among the thorns.', 640, 280, 22, '#f5ecd0');
    text(ctx, `Rooms cleared ${run.roomsCleared}  •  Enemies felled ${run.kills}  •  Cards played ${run.stats.cardsPlayed}  •  Damage dealt ${run.stats.damageDealt}`, 640, 330, 18, '#e8d9a0');
    text(ctx, `Deck: ${run.deck.length} cards  •  Charms: ${run.charms.map((c) => c.name).join(', ') || 'none'}`, 640, 366, 17, '#cfe0b8');
    text(ctx, 'Press R or click to start a new run.', 640, 430, 20, '#f5ecd0');
    drawButton({ x: 556, y: 470, w: 168, h: 52 }, 'New run [R]', true);
  }

  function draw(run, dt, selectedCard, showDeck, showHelp) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    run.enemies.forEach((e) => { if (e.flash > 0) e.flash -= dt; if (e.shake > 0) e.shake -= dt; });
    if (run.screen === 'title') {
      drawForest(0, 0, VIEW_W, VIEW_H, false);
      text(ctx, '🌿 THORNWOOD PACT 🌿', 640, 118, 48, '#f2c14e');
      text(ctx, 'A druid deckbuilder in a haunted forest', 640, 162, 22, '#f5ecd0');
      text(ctx, 'Bloom, thorns and seasons turn every card. Read each enemy intent, then answer it.', 640, 192, 17, '#cfe0b8');
      text(ctx, 'Click a glowing node, or press Enter, to begin.', 640, 218, 17, '#f5ecd0');
      drawBigMap(run, false);
      text(ctx, 'Mouse + keyboard  •  1–7 play cards  •  E end turn  •  D deck  •  R restart', 640, 700, 15, '#cfe0b8');
      return;
    }
    drawHeader(run);
    drawMapStrip(run, run.screen === 'map');
    if (run.screen === 'map') drawBigMap(run);
    else if (run.screen === 'combat') drawCombat(run, dt, selectedCard);
    else if (run.screen === 'reward') drawChoiceList(run, run.rewardChoices, 'CARD REWARD', 'Choose one card — or skip.', 'card');
    else if (run.screen === 'shrine') drawChoiceList(run, run.charmChoices, 'OLD SHRINE', 'Choose one charm — or leave it.', 'charm');
    else if (run.screen === 'rest') {
      ctx.fillStyle = 'rgba(8,20,12,0.82)'; ctx.fillRect(0, 130, VIEW_W, 590);
      text(ctx, '☾ MOONLIT POOL ☾', 640, 220, 34, '#7fb3d5');
      text(ctx, 'Rest a while. Heal 14 HP, or upgrade a random card.', 640, 266, 19, '#f5ecd0');
      drawButton({ x: 380, y: 340, w: 220, h: 56 }, 'Heal +14  [1]', true);
      drawButton({ x: 680, y: 340, w: 220, h: 56 }, 'Upgrade card  [2]', true);
    } else if (run.screen === 'victory') drawEnd(run, true);
    else if (run.screen === 'defeat') drawEnd(run, false);
    drawFloaters(run, dt);
    if (showDeck) {
      ctx.fillStyle = 'rgba(8,20,12,0.92)'; ctx.fillRect(60, 80, 1160, 560);
      text(ctx, `YOUR DECK — ${run.deck.length} cards  (press D to close)`, 640, 120, 24, '#f2c14e');
      run.deck.forEach((card, i) => {
        const col = i % 6, row = Math.floor(i / 6);
        drawCard(run, card, { x: 110 + col * 182, y: 150 + row * 120, w: 168, h: 108 }, i, true, false);
      });
    }
    if (showHelp) {
      ctx.fillStyle = 'rgba(8,20,12,0.92)'; ctx.fillRect(340, 180, 600, 340);
      text(ctx, 'HOW TO PLAY', 640, 220, 26, '#f2c14e');
      const lines = [
        'Play cards with the mouse or keys 1–7.',
        'Click an enemy to target it. Click a card, then an enemy.',
        '☀ Sunlight is your energy: 3 each turn.',
        '✿ Bloom: at 6+ Bloom, heal 3 at turn start.',
        '🌵 Thorn: attackers take Thorn damage back.',
        'Seasons shift every 2 turns and boost cards.',
        'Poison ticks, Root weakens enemy attacks.',
        'Clear the map to the Rot Mother and beat her.',
      ];
      lines.forEach((line, i) => text(ctx, line, 640, 262 + i * 30, 17, '#f5ecd0', 'center', 'normal'));
      text(ctx, 'Press H to close.', 640, 500, 15, '#cfe0b8');
    }
  }

  return { draw };
}

export function describeRun(run) {
  return `${seasonName(run)} turn ${run.turn}, HP ${run.hp}/${run.maxHp}, ${run.screen}, deck ${run.deck.length}, hand ${run.hand.length}`;
}
