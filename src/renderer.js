const canvas = document.getElementById("drawing-surface");
const context = canvas.getContext("2d");
const modeIndicator = document.getElementById("mode-indicator");
const storagePrefix = "stickman-overlay-drawings:";

let appId;
let strokes = [];
let currentStroke;

function resizeCanvas() {
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * pixelRatio);
  canvas.height = Math.round(window.innerHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  redraw();
}

function strokePoint(point) {
  return {
    x: point.x * window.innerWidth,
    y: point.y * window.innerHeight,
  };
}

function drawStroke(stroke) {
  if (stroke.points.length === 0) {
    return;
  }

  context.beginPath();
  context.strokeStyle = stroke.color;
  context.lineWidth = stroke.width;
  context.lineCap = "round";
  context.lineJoin = "round";

  const firstPoint = strokePoint(stroke.points[0]);
  context.moveTo(firstPoint.x, firstPoint.y);
  for (const point of stroke.points.slice(1)) {
    const position = strokePoint(point);
    context.lineTo(position.x, position.y);
  }
  context.stroke();
}

function redraw() {
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (const stroke of strokes) {
    drawStroke(stroke);
  }
}

function loadAppDrawing() {
  strokes = [];
  if (!appId) {
    redraw();
    return;
  }

  const savedDrawing = localStorage.getItem(storagePrefix + encodeURIComponent(appId));
  if (savedDrawing) {
    try {
      strokes = JSON.parse(savedDrawing);
      if (!Array.isArray(strokes)) {
        throw new TypeError("Saved app drawing must be an array.");
      }
    } catch (error) {
      strokes = [];
      console.error("Unable to load this app's saved drawing:", error);
    }
  }
  redraw();
}

function saveAppDrawing() {
  if (!appId) {
    return;
  }

  try {
    localStorage.setItem(
      storagePrefix + encodeURIComponent(appId),
      JSON.stringify(strokes),
    );
  } catch (error) {
    console.error("Unable to save this app's drawing:", error);
  }
}

function normalizedPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) / bounds.width,
    y: (event.clientY - bounds.top) / bounds.height,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  if (!appId) {
    return;
  }

  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  currentStroke = {
    color: "#ff4d6d",
    width: 4,
    points: [normalizedPoint(event)],
  };
  strokes.push(currentStroke);
  redraw();
});

canvas.addEventListener("pointermove", (event) => {
  if (!currentStroke) {
    return;
  }

  currentStroke.points.push(normalizedPoint(event));
  redraw();
});

function finishStroke() {
  if (currentStroke) {
    currentStroke = undefined;
    saveAppDrawing();
  }
}

canvas.addEventListener("pointerup", finishStroke);
canvas.addEventListener("pointercancel", finishStroke);

window.addEventListener("resize", resizeCanvas);
window.overlay.onTargetAppChanged((target) => {
  appId = target.appId;
  currentStroke = undefined;
  loadAppDrawing();
});
window.overlay.onDrawingModeChanged((enabled) => {
  document.body.classList.toggle("drawing-mode", enabled);
  modeIndicator.hidden = !enabled;
});

resizeCanvas();
