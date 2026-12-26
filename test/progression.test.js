const assert = require("node:assert/strict");
const test = require("node:test");
const { getActivityReward } = require("../src/progression");

test("returns XP rewards for typing, scrolling, and switching windows", () => {
  assert.deepEqual(getActivityReward("key_press"), {
    type: "typing",
    label: "TYPING",
    xp: 1,
    cooldownMs: 1000,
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
});