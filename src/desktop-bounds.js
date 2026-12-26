function getVirtualDesktopBounds(displays) {
  if (!Array.isArray(displays) || displays.length === 0) {
    throw new Error("Cannot position the overlay without a display.");
  }

  const bounds = displays.map((display) => display.bounds);
  if (
    bounds.some(
      (displayBounds) =>
        !displayBounds ||
        !Number.isFinite(displayBounds.x) ||
        !Number.isFinite(displayBounds.y) ||
        !Number.isFinite(displayBounds.width) ||
        !Number.isFinite(displayBounds.height) ||
        displayBounds.width <= 0 ||
        displayBounds.height <= 0,
    )
  ) {
    throw new Error("Cannot position the overlay with invalid display bounds.");
  }

  const left = Math.min(...bounds.map(({ x }) => x));
  const top = Math.min(...bounds.map(({ y }) => y));
  const right = Math.max(...bounds.map(({ x, width }) => x + width));
  const bottom = Math.max(...bounds.map(({ y, height }) => y + height));

  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

module.exports = { getVirtualDesktopBounds };
