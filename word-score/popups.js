// The pop-up switches in the shop's Settings tab.
const fs = require("node:fs");

// types are the kinds of pop-up that src/main.js shows.
const SWITCHES = [
  { id: "levelUp", label: "Level up", types: ["milestone"] },
  { id: "scroll", label: "Scroll", types: ["scroll"] },
  { id: "click", label: "Click", types: ["click", "double", "triple", "combo"] },
  { id: "hotkey", label: "Hotkey", types: ["hotkey"] },
  { id: "windowSwitch", label: "Window switch", types: ["window_switch"] },
];

class PopupSettings {
  constructor(file) {
    this.file = file;
    this.off = new Set();
    try {
      const { popupsOff } = JSON.parse(fs.readFileSync(file, "utf8"));
      this.off = new Set(popupsOff);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Unable to read the pop-up settings, showing all:", error);
      }
    }
  }

  list() {
    return SWITCHES.map(({ id, label }) => ({ id, label, on: !this.off.has(id) }));
  }

  set(id, on) {
    if (!SWITCHES.some((item) => item.id === id)) {
      return;
    }
    if (on) {
      this.off.delete(id);
    } else {
      this.off.add(id);
    }
    this.save();
  }

  // Shows every pop-up again.
  reset() {
    this.off.clear();
    this.save();
  }

  save() {
    try {
      fs.writeFileSync(this.file, JSON.stringify({ popupsOff: [...this.off] }));
    } catch (error) {
      console.error("Unable to save the pop-up settings:", error);
    }
  }

  shows(type) {
    const item = SWITCHES.find(({ types }) => types.includes(type));
    return !item || !this.off.has(item.id);
  }
}

module.exports = { PopupSettings };
