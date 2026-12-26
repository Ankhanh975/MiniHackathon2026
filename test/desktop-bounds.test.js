const assert = require("node:assert/strict");
const test = require("node:test");
const { getVirtualDesktopBounds } = require("../src/desktop-bounds");

test("combines display bounds into one virtual desktop rectangle", () => {
  assert.deepEqual(
    getVirtualDesktopBounds([
      { bounds: { x: 0, y: 0, width: 1920, height: 1080 } },
      { bounds: { x: -1280, y: 120, width: 1280, height: 1024 } },
      { bounds: { x: 1920, y: -200, width: 2560, height: 1440 } },
    ]),
    { x: -1280, y: -200, width: 5760, height: 1440 },
  );
});

test("rejects missing or invalid display bounds", () => {
  assert.throws(() => getVirtualDesktopBounds([]), /without a display/);
  assert.throws(
    () => getVirtualDesktopBounds([{ bounds: { x: 0, y: 0, width: 0, height: 1 } }]),
    /invalid display bounds/,
  );
});
