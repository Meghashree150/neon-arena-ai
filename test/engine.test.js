import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, MODES, LEVELS } from '../public/engine.js';

test('each mode initializes its configured rivals and six cores', () => {
  for (const mode of Object.keys(MODES)) {
    const game = new Arena(mode, 'adaptive', () => .5);
    assert.equal(game.bots.length, MODES[mode].bots);
    assert.equal(game.cores.length, 6);
    assert.equal(game.health, 3);
  }
});
test('movement stays in the field and collects cores', () => {
  const game = new Arena();
  game.cores = [{ x: game.player.x, y: game.player.y }];
  game.bots = [];
  game.step(.05, { x: 1, y: 0 });
  assert.equal(game.score, 100);
  assert.equal(game.coresCollected, 1);
  game.player.x = 880;
  game.step(.05, { x: 1, y: 0 });
  assert.ok(game.player.x <= game.width - 19);
});
test('hits have a cooldown and end the run after three hits', () => {
  const game = new Arena();
  game.bots = [{ ...game.player, timer: 1, tx: game.player.x, ty: game.player.y }];
  game.step(.05);
  assert.equal(game.health, 2);
  game.step(.05);
  assert.equal(game.health, 2);
  for (let i = 0; i < 100 && !game.finished; i++) game.step(.05);
  assert.equal(game.health, 0);
  assert.equal(game.finished, true);
});
test('runs end at the configured duration and report results', () => {
  const game = new Arena('sprint', 'expert');
  game.bots = [];
  for (let i = 0; i < 1000 && !game.finished; i++) game.step(.05);
  assert.equal(game.finished, true);
  assert.equal(game.result().mode, 'sprint');
  assert.equal(game.result().seconds, 45);
  assert.equal(game.result().won, true);
  assert.ok(LEVELS.expert.speed > LEVELS.relaxed.speed);
});
test('dash moves faster and recharges before reuse', () => {
  const game = new Arena();
  game.bots = [];
  assert.equal(game.dash({ x: 1, y: 0 }), true);
  assert.equal(game.dash({ x: 1, y: 0 }), false);
  const x = game.player.x;
  game.step(.05);
  assert.ok(game.player.x - x > 25);
  for (let i = 0; i < 100; i++) game.step(.05);
  assert.equal(game.dash({ x: 1, y: 0 }), true);
});
test('shield absorbs a hit and magnet attracts nearby cores', () => {
  const game = new Arena();
  game.powerups = [{ type: 'shield', x: game.player.x, y: game.player.y }];
  game.bots = [{ ...game.player, timer: 1, tx: game.player.x, ty: game.player.y }];
  game.step(.05);
  assert.equal(game.health, 3);
  assert.equal(game.shield, false);
  assert.equal(game.powerupsCollected, 1);
  game.bots = [];
  game.powerups = [{ type: 'magnet', x: game.player.x, y: game.player.y }];
  const core = { x: game.player.x + 100, y: game.player.y };
  game.cores = [core];
  const x = core.x;
  game.step(.05);
  assert.ok(game.magnetTime > 0);
  assert.ok(core.x < x);
});
