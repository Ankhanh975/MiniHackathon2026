const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { PopupSettings } = require("./popups");

test("a switch hides its own pop-ups and is remembered", (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "popups-"));
  t.after(() => fs.rmSync(folder, { recursive: true }));
  const file = path.join(folder, "settings.json");

  const popups = new PopupSettings(file);
  assert.equal(popups.list().every(({ on }) => on), true);
  popups.set("click", false);
  popups.set("unknown", false);

  const restarted = new PopupSettings(file);
  for (const type of ["click", "double", "triple", "combo"]) {
    assert.equal(restarted.shows(type), false);
  }
  for (const type of ["milestone", "scroll", "hotkey", "window_switch"]) {
    assert.equal(restarted.shows(type), true);
  }
  restarted.set("click", true);
  assert.equal(new PopupSettings(file).shows("double"), true);

  restarted.set("windowSwitch", false);
  assert.equal(new PopupSettings(file).shows("window_switch"), false);
  assert.equal(new PopupSettings(file).shows("hotkey"), true);
  restarted.set("levelUp", false);
  assert.equal(new PopupSettings(file).autoChest, false);
  restarted.setAutoChest(true);
  assert.equal(new PopupSettings(file).autoChest, true);
  restarted.reset();
  assert.equal(new PopupSettings(file).autoChest, false);
  assert.equal(new PopupSettings(file).list().every(({ on }) => on), true);
});
