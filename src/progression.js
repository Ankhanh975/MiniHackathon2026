const activityRewards = {
  key_press: {
    type: "typing",
    label: "TYPING",
    xp: 1,
    cooldownMs: 0,
  },
  hotkey: {
    type: "hotkey",
    label: "HOTKEY",
    xp: 5,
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

const XP_PER_LEVEL = 100;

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

function getScrollReward(scrollCount, position, direction) {
  const reward = getActivityReward("scroll");
  if (
    !reward ||
    !Number.isInteger(scrollCount) ||
    scrollCount < 1 ||
    !position ||
    !Number.isFinite(position.x) ||
    !Number.isFinite(position.y)
  ) {
    return undefined;
  }

  return {
    type: reward.type,
    label:
      scrollCount === 1
        ? reward.label
        : `${reward.label} COMBO x${scrollCount}`,
    xp: reward.xp * scrollCount,
    x: position.x,
    y: position.y,
    direction,
    count: scrollCount,
  };
}

function getReachedXpMilestones(previousXp, nextXp) {
  if (
    !Number.isFinite(previousXp) ||
    !Number.isFinite(nextXp) ||
    previousXp < 0 ||
    nextXp < previousXp
  ) {
    return [];
  }

  const milestones = [];
  for (
    let milestone = Math.floor(previousXp / XP_PER_LEVEL) * XP_PER_LEVEL + XP_PER_LEVEL;
    milestone <= nextXp;
    milestone += XP_PER_LEVEL
  ) {
    milestones.push({
      level: milestone / XP_PER_LEVEL + 1,
      xp: milestone,
    });
  }
  return milestones;
}

module.exports = {
  activityRewards,
  XP_PER_LEVEL,
  getActivityReward,
  getScrollReward,
  getTypingReward,
  getReachedXpMilestones,
};