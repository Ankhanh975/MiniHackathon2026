const assert = require("node:assert/strict");
const test = require("node:test");
const {
  getActivityReward,
  getReachedLevel,
  getScrollReward,
} = require("../src/progression");
const settings = require("../word-score/settings");

test("returns rewards for hotkeys, scrolling and switching windows, but not typing", () => {
  assert.equal(getActivityReward("key_press"), undefined);
  assert.deepEqual(getActivityReward("hotkey"), {
    type: "hotkey",
    label: "HOTKEY",
    points: 5,
    cooldownMs: 0,
  });
  assert.deepEqual(getActivityReward("scroll"), {
    type: "scroll",
    label: "SCROLL",
    points: 2,
    cooldownMs: 350,
  });
  assert.deepEqual(getActivityReward("window_switch"), {
    type: "window_switch",
    label: "WINDOW SWITCH",
    points: 5,
    cooldownMs: 0,
  });
});

test("does not reward unrecognized activity", () => {
  assert.equal(getActivityReward("unknown"), undefined);
  assert.equal(getActivityReward("toString"), undefined);
});

test("combines scroll events into one combo reward", () => {
  assert.deepEqual(getScrollReward(1, { x: 145, y: 90 }, "down"), {
    type: "scroll",
    label: "SCROLL",
    points: 2,
    x: 145,
    y: 90,
    direction: "down",
    count: 1,
  });
  assert.deepEqual(getScrollReward(3, { x: 145, y: 90 }, "right"), {
    type: "scroll",
    label: "SCROLL COMBO x3",
    points: 6,
    x: 145,
    y: 90,
    direction: "right",
    count: 3,
  });
  assert.equal(getScrollReward(0, { x: 145, y: 90 }, "down"), undefined);
});

test("requires more points for each successive level", () => {
  const { pointsPerLevel: step } = settings;
  assert.equal(getReachedLevel(step - 1, step - 1), undefined);
  assert.deepEqual(getReachedLevel(step - 1, step), {
    level: 2,
    points: step,
  });
  assert.deepEqual(getReachedLevel(step * 3 - 1, step * 3), {
    level: 3,
    points: step * 3,
  });
  assert.deepEqual(getReachedLevel(step * 6 - 1, step * 6), {
    level: 4,
    points: step * 6,
  });
  assert.deepEqual(getReachedLevel(step * 2 + step / 2, step * 6 + 5), {
    level: 4,
    points: step * 6,
  });
  assert.equal(getReachedLevel(step * 6, step * 6 + 1), undefined);
});

test("finds the right level for every score, however high", () => {
  const { pointsPerLevel: step } = settings;
  for (const level of [2, 3, 50, 1000, 99999, 1234567, 4000000]) {
    const points = (level * (level - 1) * step) / 2;
    assert.deepEqual(getReachedLevel(points - 1, points), { level, points });
    assert.equal(getReachedLevel(points, points + 1), undefined);
  }
  assert.ok(getReachedLevel(0, Number.MAX_SAFE_INTEGER).level > 4000000);
});
