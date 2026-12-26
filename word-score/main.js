const { app, BrowserWindow, Menu, Tray, dialog, nativeImage, screen } = require("electron");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const { ScoreGame } = require("./score-game");
const settings = require("./settings");

const WINDOW = { width: 300, height: 210, margin: 16 };

let overlay;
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

function createOverlay() {
  const { workArea } = screen.getPrimaryDisplay();
  overlay = new BrowserWindow({
    x: workArea.x + workArea.width - WINDOW.width - WINDOW.margin,
    y: workArea.y + WINDOW.margin,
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
  overlay.setAlwaysOnTop(true, "screen-saver");
  return overlay.loadFile(path.join(__dirname, "overlay.html"));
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
    process.env.PYTHON || "python",
    [path.join(__dirname, "word_recorder.py")],
    { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
  );

  readline.createInterface({ input: recorder.stdout }).on("line", (line) => {
    const event = JSON.parse(line);
    if (event.type === "word") {
      game.wordFinished(event.length);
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

async function start() {
  await createOverlay();
  const game = new ScoreGame({
    settings,
    score: loadScore(),
    onChange(event) {
      if (event.type === "scored" || event.type === "reset") {
        saveScore(event.score);
      }
      overlay.webContents.send("game-event", { ...event, pauseMs: settings.pauseMs });
    },
  });
  game.report("start");
  overlay.showInactive();
  createTray(game);
  startRecorder(game);
}

// A second copy would count every word twice.
if (app.requestSingleInstanceLock()) {
  app.whenReady().then(start).catch((error) => stopWithError(String(error)));
} else {
  app.quit();
}

app.on("before-quit", () => {
  quitting = true;
});
app.on("will-quit", () => {
  recorder?.kill();
});
