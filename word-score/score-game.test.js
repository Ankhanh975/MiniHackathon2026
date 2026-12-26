const assert = require("node:assert/strict");
const test = require("node:test");
const { ScoreGame } = require("./score-game");

const gameSettings = require("./settings");

// The real items, with small numbers for everything else.
const settings = {
  pauseMs: 3000,
  startingMultiplier: 1,
  fire: { levels: [5, 10, 20], averageRounds: 4, minRounds: 3 },
  chest: { price: 100, priceGrowth: 1.5, odds: { common: 70, rare: 20, legendary: 10 } },
  items: gameSettings.items,
};
const allIds = Object.keys(settings.items);
const idsOf = (tier) => allIds.filter((id) => settings.items[id].tier === tier);
const own = (ids) => Object.fromEntries(ids.map((id) => [id, 1]));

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
  assert.deepEqual(events.at(-1).worked.map(({ id }) => id), ["plasma"]);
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

test("a chest costs score, not points earned, and gives an item", (t) => {
  // 0.69 picks the common tier, 0 its first item.
  const rolls = [0.69, 0];
  const [other, lucky] = idsOf("common");
  const { game, events } = startGame(t, 260, { [lucky]: 1 }, () => rolls.shift());
  assert.equal(game.chestPrice(), 150);
  assert.equal(game.openChest(), true);
  assert.deepEqual([game.score, game.earned], [110, 260]);
  assert.deepEqual(game.items, { [lucky]: 1, [other]: 1 });
  const { type, item, flashing } = events.at(-1);
  assert.deepEqual([type, item.id, item.tier], ["bought", other, "common"]);
  assert.deepEqual(flashing, allIds);
});

test("the odds decide the tier", (t) => {
  for (const [roll, tier] of [[0, "common"], [0.71, "rare"], [0.89, "rare"], [0.91, "legendary"]]) {
    const rolls = [roll, 0];
    const { game, events } = startGame(t, 100, {}, () => rolls.shift());
    game.openChest();
    assert.equal(events.at(-1).item.tier, tier);
    t.mock.timers.reset();
  }
});

test("each owned copy raises the price of the chest", (t) => {
  const { game } = startGame(t, 0, { [allIds[0]]: 2 });
  assert.equal(game.chestPrice(), 230);
  game.sell(allIds[0]);
  assert.equal(game.chestPrice(), 150);
});

test("a chest can give the same item again and is never empty", (t) => {
  const { game, events } = startGame(t, 1e15, own(allIds), () => 0);
  game.settings = { ...settings, chest: { ...settings.chest, priceGrowth: 1 } };
  const [first] = idsOf("common");
  for (let copies = 2; copies <= 50; copies += 1) {
    assert.equal(game.openChest(), true);
    assert.deepEqual([events.at(-1).item.id, events.at(-1).item.count], [first, copies]);
  }
  assert.equal(game.shop().items.find(({ id }) => id === first).count, 50);
});

test("selling takes one copy at a time", (t) => {
  const { game } = startGame(t, 0, { even: 2 });
  assert.equal(game.sell("even"), true);
  assert.deepEqual(game.items, { even: 1 });
  assert.equal(game.sell("even"), true);
  assert.deepEqual(game.items, {});
  assert.equal(game.sell("even"), false);
  assert.equal(game.score, 2 * settings.items.even.sellPrice);
});

test("huge rounds and scores stay exact numbers", (t) => {
  const { game } = startGame(t, 0, own(allIds));
  for (const id of allIds) {
    game.items[id] = 1e6;
  }
  const traits = {
    vowels: 2, syllables: 1, doubleLetter: true, rareLetter: true,
    palindrome: true, alliterates: true, chains: true, rhymes: true, mark: "!",
  };
  for (let i = 0; i < 100; i += 1) {
    game.wordFinished(8, true, true, traits);
    game.periodPressed();
  }
  t.mock.timers.tick(3000);
  assert.equal(game.score, Number.MAX_SAFE_INTEGER);
  assert.equal(game.earned, Number.MAX_SAFE_INTEGER);
  assert.ok(game.rounds.every(Number.isSafeInteger));
  game.sell("even");
  assert.equal(game.score, Number.MAX_SAFE_INTEGER);
});

test("a chest that costs too much stays closed", (t) => {
  const { game, events } = startGame(t, 99);
  assert.equal(game.openChest(), false);
  assert.deepEqual([game.score, game.items, events.length], [99, {}, 0]);
});

test("selling adds to the score but not to the points earned, and removes the item", (t) => {
  const { game } = startGame(t, 100, { even: 1 });
  assert.equal(game.sell("even"), true);
  assert.equal(game.sell("even"), false);
  assert.equal(game.sell("toString"), false);
  const { sellPrice } = settings.items.even;
  assert.deepEqual([game.score, game.earned, game.items], [100 + sellPrice, 100, {}]);
  game.wordFinished(5);
  game.wordFinished(5);
  assert.equal(game.multiplier, 1);
});

test("with the real prices, opening chests to sell the items always loses score", (t) => {
  const { game } = startGame(t);
  game.settings = gameSettings;
  let value = 0;
  for (const [tier, chance] of Object.entries(game.chestOdds())) {
    const prices = idsOf(tier).map((id) => settings.items[id].sellPrice);
    value += (chance * prices.reduce((sum, price) => sum + price, 0)) / prices.length;
  }
  // The first chest is the cheapest one.
  assert.ok(gameSettings.chest.priceGrowth >= 1);
  assert.ok(value < game.chestPrice(), `${value} >= ${game.chestPrice()}`);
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
  game.activity("scroll");
  assert.equal(game.multiplier, 1);
  game.wordFinished(5, false);
  game.activity("scroll");
  game.activity("scroll");
  assert.equal(game.multiplier, 11);
  t.mock.timers.tick(3000);
  assert.equal(game.score, 550);
  game.activity("scroll");
  assert.equal(game.multiplier, 1);
  typeWords(game, 10);
  game.activity("scroll");
  assert.equal(game.multiplier, 11);
});

test("scrolling does nothing without Doom scroller and does not restart the pause", (t) => {
  const { game } = startGame(t);
  typeWords(game, 10);
  t.mock.timers.tick(2000);
  game.activity("scroll");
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
