const assert = require("node:assert/strict");
const test = require("node:test");
const { ScoreGame } = require("./score-game");

const settings = {
  pauseMs: 3000,
  startingMultiplier: 1,
  fire: { timesAverage: 5, averageRounds: 4, minRounds: 3 },
  shop: {
    hands: { price: 100, priceGrowth: 1.5, chipsPerWord: 1 },
    streak: { price: 500, maxLevel: 1, step: 0.1, maxStep: 1 },
    plasma: { price: 1000, maxLevel: 1 },
    even: { price: 300, maxLevel: 1, everyWords: 2, multiplier: 1 },
    stuntman: { price: 40000, maxLevel: 1, chips: 250 },
    doppelganger: { price: 5000, maxLevel: 1, multiplier: 1 },
    doomScroller: { price: 2000, maxLevel: 1, minWords: 10, multiplier: 10 },
  },
};

function typeWords(game, count, length = 5) {
  for (let i = 0; i < count; i += 1) {
    game.wordFinished(length);
  }
}

function startGame(t, score, items) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = [];
  const game = new ScoreGame({ settings, score, items, onChange: (e) => events.push(e) });
  return { game, events };
}

test("without items, a word adds its length to the chips and the multiplier stays 1", (t) => {
  const { game } = startGame(t);
  game.wordFinished(5);
  game.wordFinished(3);
  assert.deepEqual([game.chips, game.multiplier, game.score], [8, 1, 0]);
});

test("invalid words preserve the streak and apply increasing multiplier penalties", (t) => {
  const { game } = startGame(t, 0, { streak: 1 });
  typeWords(game, 30);
  assert.deepEqual([game.words, game.multiplier], [30, 26.5]);

  game.wordFinished(4, false);
  assert.deepEqual([game.words, game.multiplier], [30, 23.5]);
  game.wordFinished(4, false);
  assert.deepEqual([game.words, game.multiplier], [30, 19.5]);
  game.wordFinished(4, false);
  assert.deepEqual([game.words, game.multiplier], [30, 14.5]);

  game.wordFinished(3, true);
  assert.deepEqual([game.words, game.multiplier], [31, 15.5]);
  game.wordFinished(4, false);
  assert.deepEqual([game.words, game.multiplier], [31, 9.5]);

  t.mock.timers.tick(3000);
  assert.deepEqual([game.words, game.multiplier], [0, 1]);
  typeWords(game, 30);
  game.wordFinished(4, false);
  assert.deepEqual([game.words, game.multiplier], [30, 23.5]);
});

test("an invalid word cannot lower the multiplier below its starting value", (t) => {
  const { game } = startGame(t);
  game.wordFinished(4, false);
  assert.deepEqual([game.chips, game.multiplier], [4, 1]);
});

test("a pause adds chips x multiplier to the score and starts a new round", (t) => {
  const { game, events } = startGame(t, 100);
  game.wordFinished(5);
  game.wordFinished(3);
  t.mock.timers.tick(2999);
  assert.equal(game.score, 100);
  t.mock.timers.tick(1);
  assert.deepEqual([game.chips, game.multiplier, game.score], [0, 1, 108]);
  assert.equal(events.at(-1).points, 8);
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

test("reset clears the score and items and cancels the round", (t) => {
  const { game } = startGame(t, 50, { hands: 2 });
  game.wordFinished(4);
  game.reset();
  t.mock.timers.tick(10000);
  assert.deepEqual([game.chips, game.multiplier, game.score], [0, 1, 0]);
  assert.deepEqual([game.earned, game.items], [0, {}]);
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

test("Hands adds 1 chip per word for each one bought", (t) => {
  const { game } = startGame(t, 0, { hands: 3 });
  typeWords(game, 2);
  assert.deepEqual([game.chips, game.multiplier], [16, 1]);
});

test("Even# adds 1 to the multiplier every 2 words", (t) => {
  const { game } = startGame(t, 0, { even: 1 });
  const multipliers = [1, 2, 3, 4, 5].map(() => {
    game.wordFinished(5);
    return game.multiplier;
  });
  assert.deepEqual(multipliers, [1, 2, 2, 3, 3]);
});

test("Streak raises the multiplier faster with each word, up to a limit", (t) => {
  const { game } = startGame(t, 0, { streak: 1 });
  typeWords(game, 3);
  assert.equal(game.multiplier, 1.6);
  typeWords(game, 7);
  assert.equal(game.multiplier, 6.5);
  typeWords(game, 2);
  assert.equal(game.multiplier, 8.5);
});

test("the streak starts again after the pause", (t) => {
  const { game } = startGame(t, 0, { streak: 1 });
  typeWords(game, 5);
  t.mock.timers.tick(3000);
  game.wordFinished(5);
  assert.equal(game.multiplier, 1.1);
});

test("Plasma balances chips and multiplier on a period, then the pause scores them", (t) => {
  const { game, events } = startGame(t, 0, { plasma: 1, even: 1 });
  typeWords(game, 4);
  game.periodPressed();
  assert.deepEqual([game.chips, game.multiplier, game.score], [11.5, 11.5, 0]);
  assert.equal(events.at(-1).type, "balanced");
  t.mock.timers.tick(3000);
  assert.equal(game.score, 132);
});

test("a period without Plasma only counts as typing", (t) => {
  const { game, events } = startGame(t);
  game.periodPressed();
  assert.deepEqual(events, []);
  typeWords(game, 2);
  game.periodPressed();
  assert.deepEqual([game.chips, game.multiplier], [10, 1]);
  assert.equal(events.at(-1).type, "typing");
});

test("buying takes the price from the score but not from the points earned", (t) => {
  const { game } = startGame(t, 260);
  assert.equal(game.buy("hands"), true);
  assert.equal(game.buy("hands"), true);
  assert.deepEqual([game.score, game.earned, game.items], [10, 260, { hands: 2 }]);
  assert.equal(game.shopItems()[0].price, 225);
});

test("the shop refuses unknown, unaffordable and sold-out items", (t) => {
  const { game, events } = startGame(t, 700);
  assert.equal(game.buy("plasma"), false);
  assert.equal(game.buy("toString"), false);
  assert.equal(game.buy("even"), true);
  assert.equal(game.buy("even"), false);
  assert.equal(game.score, 400);
  assert.equal(events.length, 1);
});

test("the fire needs a few rounds, then a round worth over 5 times their average", (t) => {
  const { game, events } = startGame(t);
  for (let round = 0; round < 3; round += 1) {
    game.wordFinished(10);
    assert.equal(events.at(-1).onFire, false);
    t.mock.timers.tick(3000);
  }
  game.wordFinished(50);
  assert.equal(events.at(-1).onFire, false);
  game.wordFinished(1);
  assert.equal(events.at(-1).onFire, true);
  t.mock.timers.tick(3000);
  assert.equal(events.at(-1).onFire, false);
  game.wordFinished(10);
  t.mock.timers.tick(3000);
  assert.deepEqual(game.rounds, [10, 10, 51, 10]);
});

test("Stuntman adds 250 chips when the round is scored", (t) => {
  const { game, events } = startGame(t, 0, { stuntman: 1, even: 1 });
  typeWords(game, 2);
  assert.equal(game.chips, 10);
  t.mock.timers.tick(3000);
  assert.deepEqual([game.score, game.chips], [520, 0]);
  assert.equal(events.at(-1).finalChips, 260);
});

test("the fire counts Stuntman's chips", (t) => {
  const { game, events } = startGame(t, 0, { stuntman: 1 });
  game.rounds = [50, 50, 50];
  game.wordFinished(1);
  assert.equal(events.at(-1).onFire, true);
});

test("Doppelganger adds 1 to the multiplier for a repeated dictionary word", (t) => {
  const { game } = startGame(t, 0, { doppelganger: 1 });
  game.wordFinished(5, true, false);
  assert.equal(game.multiplier, 1);
  game.wordFinished(5, true, true);
  game.wordFinished(5, true, true);
  assert.equal(game.multiplier, 3);
  game.wordFinished(5, false, true);
  assert.equal(game.multiplier, 1);
});

test("repeated words do nothing without Doppelganger", (t) => {
  const { game } = startGame(t);
  game.wordFinished(5, true, true);
  assert.equal(game.multiplier, 1);
});

test("Doom scroller adds 10 once per round, after 10 words", (t) => {
  const { game } = startGame(t, 0, { doomScroller: 1 });
  typeWords(game, 9);
  game.scrolled();
  assert.equal(game.multiplier, 1);
  game.wordFinished(5, false);
  game.scrolled();
  game.scrolled();
  assert.equal(game.multiplier, 11);
  t.mock.timers.tick(3000);
  assert.equal(game.score, 550);
  game.scrolled();
  assert.equal(game.multiplier, 1);
  typeWords(game, 10);
  game.scrolled();
  assert.equal(game.multiplier, 11);
});

test("scrolling does nothing without Doom scroller and does not restart the pause", (t) => {
  const { game } = startGame(t);
  typeWords(game, 10);
  t.mock.timers.tick(2000);
  game.scrolled();
  t.mock.timers.tick(1000);
  assert.equal(game.score, 50);
});
