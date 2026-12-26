const assert = require("node:assert/strict");
const test = require("node:test");
const { getClickCelebration } = require("../src/click-celebration");

test("rewards left double-clicks with 10 points", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 2, x: 120, y: 240 }),
    { type: "double", clicks: 2, points: 10, x: 120, y: 240 },
  );
});

test("shows a normal left click without awarding points", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 1, x: 120, y: 240 }),
    { type: "click", clicks: 1, points: 0, x: 120, y: 240 },
  );
});

test("rewards left triple-clicks with 25 points", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 3, x: 120, y: 240 }),
    { type: "triple", clicks: 3, points: 25, x: 120, y: 240 },
  );
});

test("rewards higher click combos with progressively more points", () => {
  assert.deepEqual(
    getClickCelebration({ button: 1, clicks: 4, x: 120, y: 240 }),
    { type: "combo", clicks: 4, points: 40, x: 120, y: 240 },
  );
  assert.equal(
    getClickCelebration({ button: 1, clicks: 5, x: 120, y: 240 }).points,
    55,
  );
});

test("ignores other buttons and invalid coordinates", () => {
  assert.equal(getClickCelebration({ button: 2, clicks: 2, x: 120, y: 240 }), undefined);
  assert.equal(getClickCelebration({ button: 1, clicks: 3, x: NaN, y: 240 }), undefined);
});
