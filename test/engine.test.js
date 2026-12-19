import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, MODES, LEVELS, STAGES } from '../public/engine.js';
import { MemoryGame, ReactionGame } from '../public/minigames.js';
import { ExtraChallenge } from '../public/extra-games.js';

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
test('campaign clears only after reaching the stage goal', () => {
  const game = new Arena('campaign', 'adaptive', () => .5, 3);
  game.bots = [];
  assert.equal(game.duration, STAGES[2].duration);
  game.coresCollected = STAGES[2].target - 1;
  game.cores = [{ ...game.player }];
  game.step(.05);
  assert.equal(game.finished, true);
  assert.equal(game.result().won, true);
  const timedOut = new Arena('campaign', 'adaptive');
  timedOut.bots = []; timedOut.elapsed = timedOut.duration; timedOut.step(.01);
  assert.equal(timedOut.result().won, false);
});
test('memory sequence grows through eight levels', () => {
  const game = new MemoryGame(() => .6);
  for (let level = 1; level <= 8; level++) {
    const sequence = game.next();
    assert.equal(sequence.length, level);
    sequence.forEach((pad,i) => assert.equal(game.submit(pad), i < level-1 ? 'correct' : level === 8 ? 'won' : 'next'));
  }
  const wrong = new MemoryGame(() => 0); wrong.next();
  assert.equal(wrong.submit(1), 'wrong');
});
test('reaction targets score, level up and end on time', () => {
  const game = new ReactionGame(() => 0);
  game.start(100);
  for (let i = 0; i < 5; i++) assert.equal(game.hit(game.target, 101 + i), true);
  assert.equal(game.level, 2);
  assert.ok(game.score > 0);
  assert.equal(game.tick(30100), false);
});
test('core rush adds rivals as waves advance', () => {
  const game = new Arena('hunt');
  game.bots = [];
  game.coresCollected = 2;
  game.cores = [{ ...game.player }];
  game.step(.01);
  assert.equal(game.wave, 2);
  assert.equal(game.bots.length, 4);
});
test('arrow challenges grow and complete', () => {
  const game = new ExtraChallenge('arrows', () => 0);
  game.start(0);
  while (game.round < 12) {
    const sequence = [...game.sequence];
    for (const direction of sequence) game.answer(direction, 1);
  }
  assert.equal(game.level, 4);
  assert.ok(game.score > 0);
  assert.equal(game.answer(0, 2), 'end');
});
test('color challenges use ink and penalize mistakes', () => {
  const game = new ExtraChallenge('colors', () => 0);
  game.start(100);
  assert.notEqual(game.word, game.ink);
  const end = game.ends;
  assert.equal(game.answer((game.ink + 1) % 4, 101), 'miss');
  assert.equal(game.ends, end - 1000);
  assert.equal(game.answer(game.ink, 102), 'next');
  assert.equal(game.round, 1);
});
