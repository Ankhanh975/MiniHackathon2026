// The word score panel: chips, multiplier and score. src/main.js starts it.
const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, screen } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const { getPythonPath } = require("../src/python-path");
const { ScoreGame } = require("./score-game");
const settings = require("./settings");

const WINDOW = { width: 300, height: 236, margin: 16 };
const SHOP_HEIGHT = 312;

let panel;
let tray;
let recorder;
let quitting = false;
// How far the open shop pushed the panel up to stay on the screen.
let shopShift = 0;
let shopOpen = false;

function scoreFile() {
  return path.join(app.getPath("userData"), "score.json");
}

function loadProgress() {
  try {
    const saved = JSON.parse(fs.readFileSync(scoreFile(), "utf8"));
    const score = Number.isFinite(saved.score) ? saved.score : 0;
    // Files from before the shop hold only the score.
    const earned = Number.isFinite(saved.earned) ? saved.earned : score;
    const items = Object.fromEntries(
      Object.entries(saved.items ?? {}).filter(
        ([id, level]) => Object.hasOwn(settings.shop, id) && Number.isInteger(level) && level > 0,
      ),
    );
    return { score, earned, items };
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Unable to read the saved score, starting at 0:", error);
    }
    return { score: 0, earned: 0, items: {} };
  }
}

function saveProgress(progress) {
  try {
    fs.writeFileSync(scoreFile(), progress);
  } catch (error) {
    console.error("Unable to save the score:", error);
  }
}

function createPanel() {
  const { workArea } = screen.getPrimaryDisplay();
  panel = new BrowserWindow({
    // The middle of the left edge of the main screen.
    x: workArea.x + WINDOW.margin,
    y: workArea.y + Math.round((workArea.height - WINDOW.height) / 2),
    width: WINDOW.width,
    height: WINDOW.height,
    title: "Word Score",
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    // Never takes the keyboard away from the app you are typing in.
    focusable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      backgroundThrottling: false,
    },
  });
  panel.setAlwaysOnTop(true, "screen-saver");
  return panel.loadFile(path.join(__dirname, "overlay.html"));
}

// The window only covers the shop while it is open, so it never blocks clicks
// on the app underneath.
function showShop(open) {
  if (open === shopOpen) {
    return;
  }
  shopOpen = open;
  const bounds = panel.getBounds();
  const height = WINDOW.height + (open ? SHOP_HEIGHT : 0);
  if (open) {
    const { workArea } = screen.getDisplayMatching(bounds);
    const lowestY = Math.max(workArea.y, workArea.y + workArea.height - height);
    shopShift = Math.max(0, bounds.y - lowestY);
  }
  const y = bounds.y + (open ? -shopShift : shopShift);
  panel.setBounds({ x: bounds.x, y, width: WINDOW.width, height });
}

function createTray(game) {
  // A square that is half chips blue, half multiplier red (pixels are BGRA).
  const size = 16;
  const pixels = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    pixels.set(i % size < size / 2 ? [235, 130, 45, 255] : [75, 70, 230, 255], i * 4);
  }
  tray = new Tray(nativeImage.createFromBitmap(pixels, { width: size, height: size }));
  tray.setToolTip("Word Score");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Reset score and items", click: () => game.reset() },
      { label: "Quit", click: () => app.quit() },
    ]),
  );
}

function stopWithError(message) {
  if (quitting) {
    return;
  }
  quitting = true;
  console.error(message);
  dialog.showErrorBox("Word Score stopped", message);
  app.quit();
}

function startRecorder(game) {
  recorder = spawn(
    getPythonPath(),
    [path.join(__dirname, "word_recorder.py")],
    { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
  );

  readline.createInterface({ input: recorder.stdout }).on("line", (line) => {
    const event = JSON.parse(line);
    if (event.type === "word") {
      game.wordFinished(event.length);
    } else if (event.type === "period") {
      game.periodPressed();
    } else if (event.type === "key") {
      game.keyPressed();
    }
  });

  let errors = "";
  recorder.stderr.on("data", (chunk) => {
    errors += chunk;
  });
  recorder.on("error", (error) => {
    stopWithError(`Python could not be started: ${error.message}`);
  });
  recorder.on("close", (code) => {
    stopWithError(`The typing detector stopped (code ${code}).\n${errors}`);
  });
}

// Returns the game, so the pop-ups can add their points to the same score.
async function startWordPanel({ onScoreRaised }) {
  await createPanel();
  const progress = loadProgress();
  let savedEarned = progress.earned;
  let savedProgress = JSON.stringify(progress);
  const game = new ScoreGame({
    settings,
    ...progress,
    onChange(event) {
      const { score, earned, items } = game;
      const newProgress = JSON.stringify({ score, earned, items });
      if (newProgress !== savedProgress) {
        saveProgress(newProgress);
        savedProgress = newProgress;
      }
      panel.webContents.send("game-event", {
        ...event,
        pauseMs: settings.pauseMs,
        shop: game.shopItems(),
      });
      // Levels follow the points earned, so buying never lowers them.
      if (earned > savedEarned) {
        onScoreRaised(savedEarned, earned);
      }
      savedEarned = earned;
    },
  });
  ipcMain.on("buy", (_event, id) => game.buy(id));
  ipcMain.on("show-shop", (_event, open) => showShop(open === true));
  game.report("start");
  panel.showInactive();
  createTray(game);
  startRecorder(game);
  return game;
}

app.on("before-quit", () => {
  quitting = true;
});
app.on("will-quit", () => {
  recorder?.kill();
});

module.exports = { startWordPanel };
