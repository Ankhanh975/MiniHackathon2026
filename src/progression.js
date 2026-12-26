const { pointsPerLevel, rewards } = require("../word-score/settings");

const activityRewards = {
  hotkey: {
    type: "hotkey",
    label: "HOTKEY",
    points: rewards.hotkey,
    cooldownMs: 0,
  },
  scroll: {
    type: "scroll",
    label: "SCROLL",
    points: rewards.scroll,
    cooldownMs: 350,
  },
  window_switch: {
    type: "window_switch",
    label: "WINDOW SWITCH",
    points: rewards.windowSwitch,
    cooldownMs: 0,
  },
};

function getActivityReward(activityType) {
  if (!Object.prototype.hasOwnProperty.call(activityRewards, activityType)) {
    return undefined;
  }

  return { ...activityRewards[activityType] };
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
    points: reward.points * scrollCount,
    x: position.x,
    y: position.y,
    direction,
    count: scrollCount,
  };
}

function getLevelForScore(score) {
  let level = 1;
  let pointsAtLevel = 0;
  let pointsToNextLevel = pointsPerLevel;

  while (score >= pointsAtLevel + pointsToNextLevel) {
    pointsAtLevel += pointsToNextLevel;
    level += 1;
    pointsToNextLevel = level * pointsPerLevel;
  }

  return level;
}

// A reward can pass several levels at once. Only the highest one is celebrated.
function getReachedLevel(previousScore, nextScore) {
  const previousLevel = getLevelForScore(previousScore);
  const level = getLevelForScore(nextScore);
  if (level <= previousLevel) {
    return undefined;
  }
  return {
    level,
    points: (level * (level - 1) * pointsPerLevel) / 2,
  };
}

module.exports = {
  activityRewards,
  getActivityReward,
  getScrollReward,
  getReachedLevel,
};