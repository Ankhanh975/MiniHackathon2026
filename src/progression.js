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

const pointsForLevel = (level) => (level * (level - 1) * pointsPerLevel) / 2;

function getLevelForScore(score) {
  // Solves score = level * (level - 1) / 2 * pointsPerLevel, because counting up
  // takes too long for scores in the trillions.
  const level = Math.floor((1 + Math.sqrt(1 + (8 * score) / pointsPerLevel)) / 2);
  // The square root is rounded, so it can be one level off.
  if (score < pointsForLevel(level)) {
    return level - 1;
  }
  return score >= pointsForLevel(level + 1) ? level + 1 : level;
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
    points: pointsForLevel(level),
  };
}

module.exports = {
  activityRewards,
  getActivityReward,
  getScrollReward,
  getReachedLevel,
};