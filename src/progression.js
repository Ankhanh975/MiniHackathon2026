const activityRewards = {
  key_press: {
    type: "typing",
    label: "TYPING",
    xp: 1,
    cooldownMs: 0,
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
  if (!Object.prototype.hasOwnProperty.call(activityRewards, activityType)) {
    return undefined;
  }

  return { ...activityRewards[activityType] };
}

function getTypingReward(keyPresses, position) {
  const reward = getActivityReward("key_press");
  if (
    !reward ||
    !Number.isInteger(keyPresses) ||
    keyPresses < 1 ||
    !position ||
    !Number.isFinite(position.x) ||
    !Number.isFinite(position.y)
  ) {
    return undefined;
  }

  return {
    type: reward.type,
    label: keyPresses === 1 ? reward.label : `${reward.label} x${keyPresses}`,
    xp: reward.xp * keyPresses,
    x: position.x,
    y: position.y,
  };
}

module.exports = { getActivityReward, getTypingReward };