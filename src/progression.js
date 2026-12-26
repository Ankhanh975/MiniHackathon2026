const activityRewards = {
  key_press: {
    type: "typing",
    label: "TYPING",
    xp: 1,
    cooldownMs: 1000,
  },
  scroll: {
    type: "scroll",
    label: "SCROLL",
    xp: 2,
    cooldownMs: 350,
  },
  window_switch: {
    type: "window_switch",
    label: "WINDOW SWITCH",
    xp: 5,
    cooldownMs: 0,
  },
};

function getActivityReward(activityType) {
  const reward = activityRewards[activityType];
  return reward ? { ...reward } : undefined;
}

module.exports = { getActivityReward };