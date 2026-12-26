const assert = require("node:assert/strict");
const test = require("node:test");
const {
  getActivityReward,
  getReachedXpMilestones,
  getScrollReward,
  getTypingReward,
} = require("../src/progression");

test("returns XP rewards for typing, scrolling, and switching windows", () => {
  assert.deepEqual(getActivityReward("key_press"), {
    type: "typing",
    label: "TYPING",
    xp: 1,
    cooldownMs: 0,
  });
  assert.deepEqual(getActivityReward("hotkey"), {
    type: "hotkey",
    label: "HOTKEY",
    xp: 5,
    cooldownMs: 0,
  });
  assert.deepEqual(getActivityReward("scroll"), {
    type: "scroll",
    label: "SCROLL",
    xp: 2,
    cooldownMs: 350,
  });
  assert.deepEqual(getActivityReward("window_switch"), {
    type: "window_switch",
    label: "WINDOW SWITCH",
    xp: 5,
    cooldownMs: 0,
  });
});

test("does not reward unrecognized activity", () => {
  assert.equal(getActivityReward("unknown"), undefined);
  assert.equal(getActivityReward("toString"), undefined);
});

test("batches every keypress into the XP reward and keeps its cursor position", () => {
  assert.deepEqual(getTypingReward(12, { x: 145, y: 90 }), {
    type: "typing",
    label: "TYPING x12",
    xp: 12,
    x: 145,
    y: 90,
  });
  assert.equal(getTypingReward(0, { x: 145, y: 90 }), undefined);
});

test("combines scroll events into one XP combo reward", () => {
  assert.deepEqual(getScrollReward(1, { x: 145, y: 90 }, "down"), {
    type: "scroll",
    label: "SCROLL",
    xp: 2,
    x: 145,
    y: 90,
    direction: "down",
    count: 1,
  });
  assert.deepEqual(getScrollReward(3, { x: 145, y: 90 }, "right"), {
    type: "scroll",
    label: "SCROLL COMBO x3",
    xp: 6,
    x: 145,
    y: 90,
    direction: "right",
    count: 3,
  });
  assert.equal(getScrollReward(0, { x: 145, y: 90 }, "down"), undefined);
});

test("returns each 100 XP milestone crossed by a reward", () => {
  assert.deepEqual(getReachedXpMilestones(99, 101), [
    { level: 1, xp: 100 },
  ]);
  assert.deepEqual(getReachedXpMilestones(95, 305), [
    { level: 1, xp: 100 },
    { level: 2, xp: 200 },
    { level: 3, xp: 300 },
  ]);
  assert.deepEqual(getReachedXpMilestones(100, 100), []);
});