// The word score panel: chips, multiplier and score. src/main.js starts it.
const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, screen } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const { getPythonPath } = require("../src/python-path");
const { getReachedLevel } = require("../src/progression");
const { PopupSettings } = require("./popups");
const { ScoreGame } = require("./score-game");
const settings = require("./settings");
const { TypingTimer } = require("./typing-timer");

// The size until the panel has measured itself.
const WINDOW = { width: 300, height: 344, margin: 16 };

let panel;
let tray;
let recorder;
let quitting = false;
// How far growing pushed the panel back to stay on the screen.
let shift = { x: 0, y: 0 };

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
        ([id, level]) => Object.hasOwn(settings.items, id) && Number.isInteger(level) && level > 0,
      ),
    );
    const rounds = Array.isArray(saved.rounds) ? saved.rounds.filter(Number.isFinite) : [];
    return { score, earned, items, rounds };
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Unable to read the saved score, starting at 0:", error);
    }
    return { score: 0, earned: 0, items: {}, rounds: [] };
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
    title: "Typing Unbounded",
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
      autoplayPolicy: "no-user-gesture-required",
      backgroundThrottling: false,
    },
  });
  panel.setAlwaysOnTop(true, "screen-saver");
  return panel.loadFile(path.join(__dirname, "overlay.html"));
}

// The window is only as big as what it shows, so it never blocks clicks on the
// app underneath. On a small screen the panel scrolls instead.
function resizePanel(size) {
  const bounds = panel.getBounds();
  const { workArea } = screen.getDisplayMatching(bounds);
  const width = Math.round(size.width);
  const height = Math.min(Math.round(size.height), workArea.height);
  // Go back to where the panel was before it was pushed, then push it as needed.
  const x = bounds.x + shift.x;
  const y = bounds.y + shift.y;
  const lastX = Math.max(workArea.x, workArea.x + workArea.width - width);
  const lastY = Math.max(workArea.y, workArea.y + workArea.height - height);
  shift = { x: Math.max(0, x - lastX), y: Math.max(0, y - lastY) };
  panel.setBounds({ x: x - shift.x, y: y - shift.y, width, height });
}

function createTray(game) {
  // A square that is half chips blue, half multiplier red (pixels are BGRA).
  const size = 16;
  const pixels = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    pixels.set(i % size < size / 2 ? [235, 130, 45, 255] : [75, 70, 230, 255], i * 4);
  }
  tray = new Tray(nativeImage.createFromBitmap(pixels, { width: size, height: size }));
  tray.setToolTip("Typing Unbounded");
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
  dialog.showErrorBox("Typing Unbounded stopped", message);
  app.quit();
}

function playInputSound(name) {
  if (!quitting && panel && !panel.isDestroyed()) {
    panel.webContents.send("input-sound", name);
  }
}

function startRecorder(game, onTap) {
  recorder = spawn(
    getPythonPath(),
    [path.join(__dirname, "word_recorder.py")],
    { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
  );

  readline.createInterface({ input: recorder.stdout }).on("line", (line) => {
    const event = JSON.parse(line);
    if (event.type === "tap") {
      playInputSound("key");
      onTap();
    } else if (event.type === "word") {
      game.wordFinished(event.length, event.valid, event.repeated, event.traits);
    } else if (event.type === "period") {
      game.periodPressed();
    } else if (event.type === "backspace") {
      game.keyPressed();
      game.activity("backspace");
    } else if (event.type === "key") {
      game.keyPressed();
    }
  });

  // If the detector stops, its close event reports it.
  recorder.stdin.on("error", () => {});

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

// Returns the game, so the pop-ups can add their points to the same score, and
// the pop-up switches.
async function startWordPanel({ onScoreRaised }) {
  const popups = new PopupSettings(path.join(app.getPath("userData"), "settings.json"));
  ipcMain.handle("get-popups", () => popups.list());
  ipcMain.handle("get-auto-chest", () => popups.autoChest);
  // Before the panel loads, because it sends its size at once.
  ipcMain.on("resize", (_event, size) => resizePanel(size));
  await createPanel();
  const progress = loadProgress();
  let savedEarned = progress.earned;
  let savedProgress = JSON.stringify(progress);
  const game = new ScoreGame({
    settings,
    ...progress,
    onChange(event) {
      const { score, earned, items, rounds } = game;
      const newProgress = JSON.stringify({ score, earned, items, rounds });
      if (newProgress !== savedProgress) {
        saveProgress(newProgress);
        savedProgress = newProgress;
      }
      panel.webContents.send("game-event", {
        ...event,
        levelUp: earned > savedEarned && Boolean(getReachedLevel(savedEarned, earned)),
        pauseMs: settings.pauseMs,
        shop: game.shop(),
      });
      if (event.type === "scored" || event.type === "reset") {
        recorder?.stdin.write("round ended\n");
      }
      // Levels follow the points earned, so buying never lowers them.
      if (earned > savedEarned) {
        onScoreRaised(savedEarned, earned);
      }
      savedEarned = earned;
    },
  });
  ipcMain.on("open-chest", () => game.openChest());
  ipcMain.on("sell", (_event, id) => game.sell(id));
  // Without enough score nothing happens until the next time.
  const typingTimer = new TypingTimer({
    fullMs: settings.autoChestMs,
    pauseMs: settings.pauseMs,
    onFull: () => game.openChest(),
  });
  ipcMain.on("set-auto-chest", (_event, on) => {
    popups.setAutoChest(on === true);
    typingTimer.reset();
  });
  ipcMain.handle("reset-everything", () => {
    typingTimer.reset();
    popups.reset();
    game.reset();
    return popups.list();
  });
  ipcMain.on("close", () => app.quit());
  ipcMain.on("set-popup", (_event, id, on) => popups.set(id, on === true));
  game.report("start");
  panel.showInactive();
  createTray(game);
  startRecorder(game, () => {
    if (popups.autoChest) {
      typingTimer.keyPressed();
    }
  });
  return { game, popups };
}

app.on("before-quit", () => {
  quitting = true;
});
app.on("will-quit", () => {
  recorder?.kill();
});

module.exports = { startWordPanel, playInputSound };
