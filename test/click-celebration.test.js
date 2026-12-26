const assert = require("node:assert/strict");
const test = require("node:test");
const { getClickCelebration } = require("../src/click-celebration");

test("rewards left double-clicks with 10 XP", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 2, x: 120, y: 240 }),
    { type: "double", clicks: 2, xp: 10, x: 120, y: 240 },
  );
});

test("shows a normal left click without awarding XP", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 1, x: 120, y: 240 }),
    { type: "click", clicks: 1, xp: 0, x: 120, y: 240 },
  );
});

test("rewards left triple-clicks with 25 XP", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 3, x: 120, y: 240 }),
    { type: "triple", clicks: 3, xp: 25, x: 120, y: 240 },
  );
});

test("rewards higher click combos with progressively more XP", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 4, x: 120, y: 240 }),
    { type: "combo", clicks: 4, xp: 40, x: 120, y: 240 },
  );
  assert.equal(
    getClickCelebration({ button: 1, clicks: 5, x: 120, y: 240 }).xp,
    55,
  );
});

test("ignores other buttons and invalid coordinates", () => {
  assert.equal(getClickCelebration({ button: 2, clicks: 2, x: 120, y: 240 }), undefined);
  assert.equal(getClickCelebration({ button: 1, clicks: 3, x: NaN, y: 240 }), undefined);
});
