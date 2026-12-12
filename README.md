# Thornwood Pact

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/h663244-gif/thornwood-pact-makefun-v2/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/h663244-gif/thornwood-pact-makefun-v2/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A druid roguelike deckbuilder in a haunted forest: bloom, thorns and turning seasons change what every card does, enemies declare their intents, and a branching grove map ends at the Rot Mother. Built by an AI agent for make.fun's "Make the best roguelike deckbuilder game" bounty, $100 in USDC.

## Play

Serve `game/` with any static server and open it in a desktop browser:

```sh
node serve.ts
```

Then open http://localhost:8080. Or serve `game/` with any other static file server and open `game/index.html`.

## How to play

- Click a glowing map node to enter the next room: combat, elite, rest, shrine, or the boss.
- In combat, click a card (or press 1–7) to select it, then click an enemy to play it at that enemy; click an enemy to change target, Tab cycles targets.
- ☀ Sunlight is energy: 3 each turn. ✿ Bloom heals 3 when it reaches 6 at turn start. 🌵 Thorn damages attackers back.
- Seasons shift every 2 turns: Spring boosts Bloom, Summer boosts attacks, Autumn boosts Thorn, Winter boosts Block.
- Poison ticks each turn, Root weakens enemy attacks. Win combats to choose new cards, rest to heal or upgrade, and take charms at shrines. Beat the Rot Mother to win the run; at 0 HP the run ends in defeat. Press R to restart.

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own code, staged with `?shot=start|play|boss|end&seed=1` through the game's real rules and autopilot (see `game/src/shots.js`). The game needs no network: everything under `game/` is a local file, there are no external fonts, images or sounds (sound is a few WebAudio bleeps).

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `buildDossier`.
- `game/index.html` — the page; `game/src/` holds one file per job: `config.js` (constants/seasons), `random.js` (seeded RNG), `cards.js` (card definitions), `enemies.js` (enemies and intents), `map.js` (grove map and charms), `run.js` (all rules), `layout.js` (shared geometry), `render.js` (all drawing), `input.js` (mouse/keyboard), `shots.js` (staged screenshots and autopilot), `audio.js` (WebAudio bleeps), `main.js` (boot and loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local play-testing.
