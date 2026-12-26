const assert = require("node:assert/strict");
const test = require("node:test");
const items = require("./items");
const { SPRITES, COLORS, spritePixels } = require("./sprites");

test("every item has its own sprite, and there are no others", () => {
  assert.deepEqual(Object.keys(SPRITES).sort(), Object.keys(items).sort());
  assert.equal(new Set(Object.values(SPRITES)).size, Object.keys(items).length);
});

test("the drawings are 14 wide, at most 14 high and use known colors", () => {
  for (const [id, drawing] of Object.entries(SPRITES)) {
    const rows = drawing.trim().split("\n").map((row) => row.trim());
    assert.ok(rows.length <= 14, id);
    for (const row of rows) {
      assert.equal(row.length, 14, `${id}: ${row}`);
      assert.ok([...row].every((letter) => letter === "." || COLORS[letter]), `${id}: ${row}`);
    }
  }
});

test("a sprite is 16 x 16 with an outline around the drawing", () => {
  for (const id of Object.keys(SPRITES)) {
    const pixels = spritePixels(id);
    assert.ok(pixels.length === 16 && pixels.every((row) => row.length === 16), id);
    const drawn = pixels.flat().filter(Boolean).length;
    assert.ok(drawn > SPRITES[id].replace(/[^a-zA-Z]/g, "").length, id);
  }
});
