// The word score panel: chips, multiplier and score. src/main.js starts it.
const { app, BrowserWindow, Menu, Tray, dialog, nativeImage, screen } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const { getPythonPath } = require("../src/python-path");
const { ScoreGame } = require("./score-game");
const settings = require("./settings");

const WINDOW = { width: 300, height: 210, margin: 16 };

let panel;
let tray;
let recorder;
let quitting = false;

function scoreFile() {
  return path.join(app.getPath("userData"), "score.json");
}

function loadScore() {
  try {
    const { score } = JSON.parse(fs.readFileSync(scoreFile(), "utf8"));
    return Number.isFinite(score) ? score : 0;
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Unable to read the saved score, starting at 0:", error);
    }
    return 0;
  }
}

function saveScore(score) {
  try {
    fs.writeFileSync(scoreFile(), JSON.stringify({ score }));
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
      { label: "Reset score", click: () => game.reset() },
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
      game.wordFinished(event.length, event.valid);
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
  let savedScore = loadScore();
  const game = new ScoreGame({
    settings,
    score: savedScore,
    onChange(event) {
      if (event.score !== savedScore) {
        saveScore(event.score);
      }
      panel.webContents.send("game-event", { ...event, pauseMs: settings.pauseMs });
      if (event.score > savedScore) {
        onScoreRaised(savedScore, event.score);
      }
      savedScore = event.score;
    },
  });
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
