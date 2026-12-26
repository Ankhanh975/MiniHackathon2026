const path = require("node:path");

// Electron names the folder of the saved data after the app. The app was called
// word-score before, so its folder keeps that name and nobody loses their score.
function useSaveFolder(app) {
  if (!app.commandLine.hasSwitch("user-data-dir")) {
    app.setPath("userData", path.join(app.getPath("appData"), "word-score"));
  }
}

module.exports = { useSaveFolder };
