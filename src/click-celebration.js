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
      xp: 0,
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
    xp: 10 + (event.clicks - 2) * 15,
    x: event.x,
    y: event.y,
  };
}

module.exports = { getClickCelebration };
