const { rewards } = require("../word-score/settings");

function getClickCelebration(event) {
  if (
    event.button !== 1 ||
    !Number.isInteger(event.clicks) ||
    event.clicks < 1 ||
    !Number.isFinite(event.x) ||
    !Number.isFinite(event.y)
  ) {
    return undefined;
  }

  if (event.clicks === 1) {
    return {
      type: "click",
      clicks: 1,
      points: 0,
      x: event.x,
      y: event.y,
    };
  }

  const type = event.clicks === 2
    ? "double"
    : event.clicks === 3
      ? "triple"
      : "combo";

  return {
    type,
    clicks: event.clicks,
    points: rewards.doubleClick + (event.clicks - 2) * rewards.extraClick,
    x: event.x,
    y: event.y,
  };
}

module.exports = { getClickCelebration };
