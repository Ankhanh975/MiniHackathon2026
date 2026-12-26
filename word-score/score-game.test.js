const assert = require("node:assert/strict");
const test = require("node:test");
const { ScoreGame } = require("./score-game");

const settings = {
  pauseMs: 3000,
  startingMultiplier: 0,
  nextMultiplier: (multiplier) => multiplier + 1,
};

function startGame(t, score) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = [];
  const game = new ScoreGame({ settings, score, onChange: (e) => events.push(e) });
  return { game, events };
}

test("a word adds its length to the chips and raises the multiplier", (t) => {
  const { game } = startGame(t);
  game.wordFinished(5, true);
  game.wordFinished(3, true);
  assert.deepEqual([game.chips, game.multiplier, game.score], [8, 2, 0]);
});

test("an invalid word resets the multiplier without removing its chips", (t) => {
  const { game } = startGame(t);
  game.wordFinished(5, true);
  game.wordFinished(4, false);
  assert.deepEqual([game.chips, game.multiplier, game.score], [9, 0, 0]);
  game.wordFinished(3, true);
  assert.deepEqual([game.chips, game.multiplier, game.score], [12, 1, 0]);
});

test("a pause adds chips x multiplier to the score and starts a new round", (t) => {
  const { game, events } = startGame(t, 100);
  game.wordFinished(5);
  game.wordFinished(3);
  t.mock.timers.tick(2999);
  assert.equal(game.score, 100);
  t.mock.timers.tick(1);
  assert.deepEqual([game.chips, game.multiplier, game.score], [0, 0, 116]);
  assert.equal(events.at(-1).points, 16);
});

test("typing part of a word restarts the pause", (t) => {
  const { game } = startGame(t);
  game.wordFinished(4);
  t.mock.timers.tick(2000);
  game.keyPressed();
  t.mock.timers.tick(2000);
  assert.equal(game.score, 0);
  t.mock.timers.tick(1000);
  assert.equal(game.score, 4);
});

test("nothing is scored when no word was finished", (t) => {
  const { game, events } = startGame(t);
  game.keyPressed();
  t.mock.timers.tick(10000);
  assert.deepEqual(events, []);
});

test("reset clears the score and cancels the round", (t) => {
  const { game } = startGame(t, 50);
  game.wordFinished(4);
  game.reset();
  t.mock.timers.tick(10000);
  assert.deepEqual([game.chips, game.multiplier, game.score], [0, 0, 0]);
});

test("points from the pop-ups go straight to the score and leave the round alone", (t) => {
  const { game, events } = startGame(t, 100);
  game.wordFinished(4);
  game.addPoints(25);
  assert.deepEqual([game.chips, game.multiplier, game.score], [4, 1, 125]);
  assert.equal(events.at(-1).type, "points");
  t.mock.timers.tick(3000);
  assert.equal(game.score, 129);
});
