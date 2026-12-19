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
