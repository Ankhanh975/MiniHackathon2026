// What each item does, one test per item and with the real numbers.
const assert = require("node:assert/strict");
const test = require("node:test");
const { ScoreGame } = require("./score-game");
const settings = require("./settings");

const NOON = new Date(2026, 0, 15, 12).getTime();
const tested = new Set();

// Owns only this item, unless more are given.
function testItem(id, title, run, others = []) {
  tested.add(id);
  test(`${settings.items[id].name}: ${title}`, (t) => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: NOON });
    const events = [];
    const game = new ScoreGame({
      settings,
      items: Object.fromEntries([id, ...others].map((owned) => [owned, 1])),
      random: () => 0.99,
      onChange: (event) => events.push(event),
    });
    const helpers = {
      game,
      events,
      wait: (ms) => t.mock.timers.tick(ms),
      setTime: (time) => t.mock.timers.setTime(time),
      // A dictionary word of 5 characters, unless something else is given.
      word: ({ length = 5, repeated = false, ...traits } = {}) =>
        game.wordFinished(length, true, repeated, traits),
      wrongWord: () => game.wordFinished(5, false),
      round: () => [game.chips, game.multiplier],
      endRound: () => {
        t.mock.timers.tick(settings.pauseMs);
        return events.at(-1);
      },
    };
    helpers.words = (count) => {
      for (let i = 0; i < count; i += 1) helpers.word();
    };
    run(helpers);
  });
}

testItem("doomScroller", "+10 once per round after 10 words", ({ game, words, round, endRound }) => {
  words(9);
  game.activity("scroll");
  assert.deepEqual(round(), [45, 1]);
  words(1);
  game.activity("scroll");
  game.activity("scroll");
  assert.deepEqual(round(), [50, 11]);
  endRound();
  words(10);
  game.activity("scroll");
  assert.deepEqual(round(), [50, 11]);
});

testItem("even", "+1 for every 2 words", ({ words, round }) => {
  words(5);
  assert.deepEqual(round(), [25, 3]);
});

testItem("doppelganger", "+1 for a repeated word", ({ word, round }) => {
  word();
  word({ repeated: true });
  assert.deepEqual(round(), [10, 2]);
});

testItem("thesaurusRex", "+20 chips from 8 characters", ({ word, round }) => {
  word({ length: 7 });
  assert.deepEqual(round(), [7, 1]);
  word({ length: 8 });
  assert.deepEqual(round(), [35, 1]);
});

testItem("tinyViolin", "+6 chips up to 3 characters", ({ word, round }) => {
  word({ length: 4 });
  word({ length: 3 });
  assert.deepEqual(round(), [13, 1]);
});

testItem("bubbleWrap", "+1 for a double letter", ({ word, round }) => {
  word({ doubleLetter: false });
  word({ doubleLetter: true });
  assert.deepEqual(round(), [10, 2]);
});

testItem("vowelMovement", "+2 chips per vowel", ({ word, round }) => {
  word({ vowels: 3 });
  word({ vowels: 0 });
  assert.deepEqual(round(), [16, 1]);
});

testItem("commaChameleon", "+1 for a comma", ({ word, round }) => {
  word({ mark: "!" });
  word({ mark: "," });
  assert.deepEqual(round(), [10, 2]);
});

testItem("dramaQueen", "+30 chips for !", ({ word, round }) => {
  word({ mark: "?" });
  word({ mark: "!" });
  assert.deepEqual(round(), [40, 1]);
});

testItem("curiousCat", "+4 for the first ? of a round", ({ word, round, endRound }) => {
  word({ mark: "?" });
  word({ mark: "?" });
  assert.deepEqual(round(), [10, 5]);
  endRound();
  word({ mark: "?" });
  assert.deepEqual(round(), [5, 5]);
});

testItem("nightOwl", "+5 at the start between 10 PM and 5 AM", ({ setTime, words, round, endRound }) => {
  for (const [day, hour, multiplier] of [[15, 21, 1], [15, 22, 6], [16, 4, 6], [16, 5, 1]]) {
    setTime(new Date(2026, 0, day, hour).getTime());
    words(2);
    assert.deepEqual(round(), [10, multiplier], `at ${hour}`);
    endRound();
  }
});

testItem("scrabbleGoblin", "+40 chips for a rare letter", ({ word, round }) => {
  word({ rareLetter: false });
  word({ rareLetter: true });
  assert.deepEqual(round(), [50, 1]);
});

testItem("coffeeBreak", "+150 chips after 5 minutes without a round", ({ wait, words, round, endRound }) => {
  words(1);
  assert.deepEqual(round(), [5, 1]);
  endRound();
  wait(5 * 60 * 1000);
  words(2);
  assert.deepEqual(round(), [160, 1]);
  endRound();
  words(1);
  assert.deepEqual(round(), [5, 1]);
});

testItem("shortcutSherpa", "+2 for a hotkey, 3 times per round", ({ game, words, round }) => {
  game.activity("hotkey");
  words(1);
  for (let i = 0; i < 5; i += 1) game.activity("hotkey");
  assert.deepEqual(round(), [5, 7]);
});

testItem("tabHoarder", "saves 25 chips per window switch, up to 250", ({ game, words, round, endRound }) => {
  game.activity("windowSwitch");
  game.activity("windowSwitch");
  words(1);
  assert.deepEqual(round(), [55, 1]);
  for (let i = 0; i < 20; i += 1) game.activity("windowSwitch");
  assert.deepEqual(round(), [55, 1]);
  endRound();
  words(1);
  assert.deepEqual(round(), [255, 1]);
  endRound();
  words(1);
  assert.deepEqual(round(), [5, 1]);
});

testItem("eraserHead", "+3 chips per Backspace, 20 times per round", ({ game, words, round }) => {
  words(1);
  game.activity("backspace");
  assert.deepEqual(round(), [8, 1]);
  for (let i = 0; i < 30; i += 1) game.activity("backspace");
  assert.deepEqual(round(), [65, 1]);
});

testItem("alliterator", "+1 for the same first letter", ({ word, round }) => {
  word();
  word({ alliterates: true });
  assert.deepEqual(round(), [10, 2]);
});

testItem("luckyPenny", "+40 chips 1 time in 10", ({ game, word, round }) => {
  word();
  game.random = () => 0.1;
  word();
  assert.deepEqual(round(), [10, 1]);
  game.random = () => 0.09;
  word();
  assert.deepEqual(round(), [55, 1]);
});

testItem("streak", "each word adds more than the one before, up to 1", ({ words, round }) => {
  words(3);
  assert.deepEqual(round(), [15, 1.6]);
  words(9);
  assert.deepEqual(round(), [60, 8.5]);
});

testItem("stuntman", "+250 chips when the round is scored", ({ words, round, endRound }) => {
  words(1);
  assert.deepEqual(round(), [5, 1]);
  assert.equal(endRound().points, 255);
});

testItem("rhymeTime", "+4 for a rhyme", ({ word, round }) => {
  word();
  word({ rhymes: true });
  assert.deepEqual(round(), [10, 5]);
});

testItem("wordSnake", "+2 for starting with the last letter", ({ word, round }) => {
  word();
  word({ chains: true });
  assert.deepEqual(round(), [10, 3]);
});

testItem("metronome", "+2 for words that take about as long", ({ wait, word, round }) => {
  word();
  for (const [ms, multiplier] of [[1000, 1], [1200, 3], [1500, 3], [1200, 5]]) {
    wait(ms);
    word();
    assert.equal(round()[1], multiplier, `after ${ms}`);
  }
});

testItem("speedDemon", "+8 for every 10 words within 12 seconds", ({ wait, word, round }) => {
  const type = (count, ms) => {
    for (let i = 0; i < count; i += 1) {
      word();
      wait(ms);
    }
  };
  type(9, 1000);
  assert.equal(round()[1], 1);
  type(10, 1000);
  assert.equal(round()[1], 9);
  type(1, 1000);
  assert.equal(round()[1], 17);
  type(30, 1400);
  assert.equal(round()[1], 17);
});

testItem("cliffhanger", "+5 for typing in the last second", ({ game, wait, word, round }) => {
  word();
  wait(1900);
  game.keyPressed();
  assert.deepEqual(round(), [5, 1]);
  wait(2100);
  game.keyPressed();
  assert.deepEqual(round(), [5, 6]);
  wait(2999);
  word();
  assert.deepEqual(round(), [10, 11]);
});

testItem("leftovers", "10% of the multiplier goes to the next round", ({ game, word, round, endRound }) => {
  word();
  game.multiplier = 41;
  endRound();
  word();
  assert.deepEqual(round(), [5, 5.1]);
  game.multiplier = 1000;
  endRound();
  word();
  assert.deepEqual(round(), [5, 26]);
});

testItem("glassCannon", "triples the final multiplier, or halves it", ({ word, wrongWord, endRound }) => {
  word();
  assert.deepEqual([endRound().points, endRound().finalMultiplier], [15, 3]);
  word();
  wrongWord();
  assert.equal(endRound().points, 5);
});

testItem("tacoCat", "doubles for a palindrome once per round", ({ game, word, round }) => {
  word();
  game.multiplier = 7;
  word({ palindrome: true });
  word({ palindrome: true });
  assert.deepEqual(round(), [15, 14]);
});

testItem("fibonacciRabbit", "words 5, 8 and 13 give chips", ({ words, round }) => {
  words(4);
  assert.deepEqual(round(), [20, 1]);
  words(1);
  assert.deepEqual(round(), [75, 1]);
  words(8);
  assert.deepEqual(round(), [65 + 50 + 80 + 130, 1]);
});

testItem("dragonsHoard", "+1 per 25,000 score, up to 20", ({ game, words, round, endRound }) => {
  for (const [score, multiplier] of [[24999, 1], [60000, 3], [9e6, 21]]) {
    game.score = score;
    words(2);
    assert.deepEqual(round(), [10, multiplier]);
    endRound();
  }
});

testItem("plasma", ". balances chips and multiplier", ({ game, words, round }) => {
  words(4);
  game.multiplier = 4;
  game.periodPressed();
  assert.deepEqual(round(), [12, 12]);
});

testItem("haikuMaster", "triples for a sentence of 17 syllables", ({ game, word, wrongWord, round }) => {
  const sentence = (...syllables) => {
    syllables.forEach((count) => word({ syllables: count }));
    game.periodPressed();
  };
  game.multiplier = 2;
  sentence(5, 5, 6);
  assert.equal(round()[1], 2);
  sentence(5, 7, 5);
  assert.equal(round()[1], 6);
  // A wrong word has no known syllables, but the next sentence starts anew.
  wrongWord();
  sentence(17);
  assert.equal(round()[1], 3);
  sentence(17);
  assert.equal(round()[1], 9);
});

testItem("goldenRetriever", "points also become chips, up to 500", ({ game, words, round }) => {
  game.addPoints(10);
  assert.deepEqual(round(), [0, 1]);
  words(1);
  game.addPoints(10);
  assert.deepEqual([...round(), game.score], [15, 1, 20]);
  game.addPoints(1000);
  assert.deepEqual(round(), [505, 1]);
});

testItem("autocorrupt", "wrong words add 2 instead", ({ wrongWord, round }) => {
  wrongWord();
  wrongWord();
  assert.deepEqual(round(), [10, 5]);
});

testItem(
  "collector",
  "10% more per item you own",
  ({ words, endRound }) => {
    words(1);
    assert.deepEqual([endRound().finalMultiplier], [1.3]);
  },
  ["plasma", "haikuMaster"],
);

testItem(
  "chainReaction",
  "times 1.5 when 4 others work on a word, 5 times per round",
  ({ word, round }) => {
    const traits = { mark: "!", rareLetter: true, vowels: 1 };
    word({ ...traits, length: 5 });
    assert.equal(round()[1], 1);
    word({ ...traits, length: 8 });
    assert.equal(round()[1], 1.5);
    for (let i = 0; i < 6; i += 1) word({ ...traits, length: 8 });
    // 1.5 five times, rounded to cents each time.
    assert.equal(round()[1], 7.61);
  },
  ["dramaQueen", "scrabbleGoblin", "vowelMovement", "thesaurusRex"],
);

// The chips and multiplier that count for a round with everything in it.
function playRound(items, happenings) {
  const game = new ScoreGame({ settings, items, random: () => 0, now: () => NOON, onChange: () => {} });
  happenings(game);
  const { chips, multiplier } = game;
  const final = game.finalRound();
  clearTimeout(game.pauseTimer);
  return { chips, multiplier, final };
}

test("extra copies add the same chips and multiplier again", () => {
  for (const [id, happenings, one, three] of [
    ["even", (game) => { game.wordFinished(5); game.wordFinished(5); }, [10, 2], [10, 4]],
    ["thesaurusRex", (game) => game.wordFinished(8), [28, 1], [68, 1]],
    ["luckyPenny", (game) => game.wordFinished(5), [45, 1], [125, 1]],
    ["streak", (game) => game.wordFinished(5), [5, 1.1], [5, 1.3]],
    ["autocorrupt", (game) => game.wordFinished(5, false), [5, 3], [5, 7]],
    ["goldenRetriever", (game) => { game.wordFinished(5); game.addPoints(9999); }, [505, 1], [1505, 1]],
    ["doomScroller", (game) => {
      for (let i = 0; i < 10; i += 1) game.wordFinished(5);
      game.activity("scroll");
      game.activity("scroll");
    }, [50, 11], [50, 31]],
  ]) {
    for (const [copies, expected] of [[1, one], [3, three]]) {
      const { chips, multiplier } = playRound({ [id]: copies }, happenings);
      assert.deepEqual([chips, multiplier], expected, `${copies} ${id}`);
    }
  }
});

test("extra copies of items that multiply add their bonus again", () => {
  const word = (traits) => (game) => game.wordFinished(5, true, false, traits);
  assert.equal(playRound({ tacoCat: 3 }, word({ palindrome: true })).multiplier, 4);
  assert.equal(playRound({ glassCannon: 2 }, word()).final.multiplier, 5);
  assert.equal(playRound({ stuntman: 3 }, word()).final.chips, 755);
  assert.equal(playRound({ collector: 2, even: 3 }, word()).final.multiplier, 2);
  const wrong = playRound({ glassCannon: 2 }, (game) => {
    game.multiplier = 11;
    game.wordFinished(5, false);
  });
  assert.equal(wrong.final.multiplier, 2);
});

test("extra copies of Plasma make the average bigger once per round", () => {
  const { chips, multiplier } = playRound({ plasma: 3 }, (game) => {
    game.wordFinished(19);
    for (let i = 0; i < 5; i += 1) game.periodPressed();
  });
  assert.deepEqual([chips, multiplier], [12, 12]);
});

test("every item has a test, a text, a tier and a selling price", () => {
  assert.deepEqual([...tested].sort(), Object.keys(settings.items).sort());
  for (const [id, { name, description, tier, sellPrice }] of Object.entries(settings.items)) {
    assert.ok(name && description, id);
    assert.ok(settings.chest.odds[tier] > 0, id);
    assert.ok(Number.isInteger(sellPrice) && sellPrice > 0, id);
  }
  assert.equal(Object.keys(settings.items).at(-1), "chainReaction");
});

test("items do nothing for someone who does not own them", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: NOON });
  const game = new ScoreGame({ settings, score: 1e6, onChange: () => {} });
  const traits = {
    vowels: 2, syllables: 17, doubleLetter: true, rareLetter: true,
    palindrome: true, alliterates: true, chains: true, rhymes: true, mark: "!",
  };
  for (let i = 0; i < 13; i += 1) game.wordFinished(8, true, true, traits);
  for (const type of ["scroll", "hotkey", "windowSwitch", "backspace"]) game.activity(type);
  game.addPoints(5);
  game.periodPressed();
  assert.deepEqual([game.chips, game.multiplier], [104, 1]);
  assert.deepEqual(game.finalRound(), { chips: 104, multiplier: 1 });
});
