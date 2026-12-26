const assert = require("node:assert/strict");
const test = require("node:test");
const { ScoreGame } = require("./score-game");

const gameSettings = require("./settings");

const settings = {
  pauseMs: 3000,
  startingMultiplier: 1,
  fire: { levels: [5, 10, 20], averageRounds: 4, minRounds: 3 },
  chests: {
    common: { name: "Common chest", price: 100, odds: { common: 90, rare: 10 } },
    rare: { name: "Rare chest", price: 500, odds: { common: 30, rare: 70 } },
  },
  items: {
    streak: { tier: "rare", sellPrice: 50, step: 0.1, maxStep: 1 },
    plasma: { tier: "rare", sellPrice: 60 },
    even: { tier: "common", sellPrice: 10, everyWords: 2, multiplier: 1 },
    stuntman: { tier: "rare", sellPrice: 40, chips: 250 },
    doppelganger: { tier: "common", sellPrice: 20, multiplier: 1 },
    doomScroller: { tier: "common", sellPrice: 30, minWords: 10, multiplier: 10 },
  },
};

function typeWords(game, count, length = 5) {
  for (let i = 0; i < count; i += 1) {
    game.wordFinished(length);
  }
}

function startGame(t, score, items, random) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = [];
  const game = new ScoreGame({ settings, score, items, random, onChange: (e) => events.push(e) });
  return { game, events };
}

test("without items, a word adds its length to the chips and the multiplier stays 1", (t) => {
  const { game } = startGame(t);
  game.wordFinished(5);
  game.wordFinished(3);
  assert.deepEqual([game.chips, game.multiplier, game.score], [8, 1, 0]);
});

test("an invalid word resets the multiplier and streak without removing its chips", (t) => {
  const { game } = startGame(t, 0, { even: 1 });
  game.wordFinished(5, true);
  game.wordFinished(5, true);
  game.wordFinished(4, false);
  assert.deepEqual([game.chips, game.multiplier, game.score], [14, 1, 0]);
  game.wordFinished(3, true);
  assert.deepEqual([game.chips, game.multiplier, game.score], [17, 1, 0]);
  game.wordFinished(3, true);
  assert.equal(game.multiplier, 2);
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
  const { game } = startGame(t, 50, { even: 1 });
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

test("a chest costs score, not points earned, and gives an item you don't own", (t) => {
  // 0.89 picks the common tier, 0.99 its last item.
  const rolls = [0.89, 0.99];
  const { game, events } = startGame(t, 260, { doomScroller: 1 }, () => rolls.shift());
  assert.equal(game.openChest("common"), true);
  assert.deepEqual([game.score, game.earned], [160, 260]);
  assert.deepEqual(game.items, { doomScroller: 1, doppelganger: 1 });
  const { type, chest, item } = events.at(-1);
  assert.deepEqual([type, chest, item.id], ["bought", "common", "doppelganger"]);
});

test("a chest can give an item of another tier", (t) => {
  const { game } = startGame(t, 100, {}, () => 0.95);
  game.openChest("common");
  assert.equal(game.owns("stuntman"), true);
});

test("opening chests until they are sold out gives every item once", (t) => {
  const { game } = startGame(t, 100000);
  for (let i = 0; i < 20; i += 1) {
    game.openChest("common");
    game.openChest("rare");
  }
  assert.deepEqual(Object.keys(game.items).sort(), Object.keys(settings.items).sort());
  assert.equal(game.shop().chests.some(({ canBuy }) => canBuy), false);
});

test("the odds of a finished tier go to the chest's own tier", (t) => {
  const { game } = startGame(t, 0, { even: 1, doppelganger: 1, doomScroller: 1 });
  assert.equal(game.chestOdds("common"), undefined);
  assert.deepEqual(game.chestOdds("rare"), { rare: 100 });
});

test("the shop refuses unknown, unaffordable and sold-out chests", (t) => {
  const { game, events } = startGame(t, 400, { even: 1, doppelganger: 1, doomScroller: 1 });
  assert.equal(game.openChest("rare"), false);
  assert.equal(game.openChest("common"), false);
  assert.equal(game.openChest("toString"), false);
  assert.deepEqual([game.score, events.length], [400, 0]);
});

test("selling adds to the score but not to the points earned, and removes the item", (t) => {
  const { game } = startGame(t, 100, { even: 1 });
  assert.equal(game.sell("even"), true);
  assert.equal(game.sell("even"), false);
  assert.equal(game.sell("toString"), false);
  assert.deepEqual([game.score, game.earned, game.items], [110, 100, {}]);
  game.wordFinished(5);
  game.wordFinished(5);
  assert.equal(game.multiplier, 1);
});

test("with the real prices, no chest can be opened and sold at a profit", () => {
  const { chests, items } = gameSettings;
  for (const [id, { price, odds }] of Object.entries(chests)) {
    const tiers = Object.entries(odds);
    assert.equal(tiers.reduce((sum, [, chance]) => sum + chance, 0), 100);
    assert.ok(odds[id] > 0, `${id} chests must be able to give ${id} items`);
    for (const { tier, sellPrice, name } of Object.values(items)) {
      if (odds[tier]) {
        assert.ok(sellPrice < price, `${name} sells for more than the ${id} chest`);
      }
    }
  }
});

test("the fire needs a few rounds, then a round worth over 5 times their average", (t) => {
  const { game, events } = startGame(t);
  for (let round = 0; round < 3; round += 1) {
    game.wordFinished(10);
    assert.equal(events.at(-1).fireLevel, 0);
    t.mock.timers.tick(3000);
  }
  game.wordFinished(50);
  assert.equal(events.at(-1).fireLevel, 0);
  game.wordFinished(1);
  assert.equal(events.at(-1).fireLevel, 1);
  t.mock.timers.tick(3000);
  assert.equal(events.at(-1).fireLevel, 0);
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
  assert.equal(events.at(-1).fireLevel, 1);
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

test("the fire grows with the round", (t) => {
  const { game, events } = startGame(t);
  game.rounds = [10, 10, 10];
  const levels = [50, 1, 50, 100, 1000].map((length) => {
    game.wordFinished(length);
    return events.at(-1).fireLevel;
  });
  assert.deepEqual(levels, [0, 1, 2, 3, 3]);
});
