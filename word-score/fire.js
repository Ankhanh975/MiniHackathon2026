// Pixel flames that rise out of the chips and multiplier boxes.
const PIXEL = 2; // Screen pixels per flame pixel.
const FLAME_HEIGHTS = [0, 20, 30, 41, 52, 64]; // Screen pixels, by fire level.
const FRAME_MS = 50;
// Colors from the bottom of the tallest flame to its tip. Low flames only reach
// the first ones.
const FLAME_COLORS = {
  chips: [[45, 130, 235], [20, 160, 255], [0, 205, 255], [30, 240, 255], [190, 255, 255]],
  multiplier: [[230, 70, 75], [248, 104, 52], [255, 160, 60], [255, 232, 110], [255, 255, 255]],
};

const fireCanvas = document.getElementById("fire");
const fireContext = fireCanvas.getContext("2d");
let flameHeight = 0;
let targetHeight = 0;
let fireTimer;

// A fixed pseudo-random number from 0 to 1 for each point of a grid.
function gridNoise(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function smoothNoise(x, y) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const ease = (t) => t * t * (3 - 2 * t);
  const right = ease(x - left);
  const down = ease(y - top);
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(
    mix(gridNoise(left, top), gridNoise(left + 1, top), right),
    mix(gridNoise(left, top + 1), gridNoise(left + 1, top + 1), right),
    down,
  );
}

function flameColor(colors, height) {
  const place = Math.min(height / FLAME_HEIGHTS.at(-1), 1) * (colors.length - 1);
  const index = Math.min(Math.floor(place), colors.length - 2);
  return colors[index].map((from, i) => from + (colors[index + 1][i] - from) * (place - index));
}

function drawFlames(image, box, area, colors, seed, time) {
  const left = Math.round((box.left - area.left) / PIXEL);
  const width = Math.round(box.width / PIXEL);
  // Start behind the box, so its round corners don't leave a gap.
  const behind = 6;
  const bottom = Math.round((box.top - area.top) / PIXEL) + behind;
  for (let up = 0; up < bottom; up += 1) {
    const height = (up - behind) * PIXEL;
    const rise = height / flameHeight;
    const color = flameColor(colors, Math.max(0, height));
    for (let x = 0; x < width; x += 1) {
      // Two layers of noise move up, and a third bends them into tongues.
      const bend = (smoothNoise(x / 10 + seed, up / 9 - time * 2) - 0.5) * 12 * Math.max(0, rise);
      const across = x + bend;
      const noise =
        smoothNoise(across / 8 + seed, up / 14 - time * 2.4) * 0.65 +
        smoothNoise(across / 3.5 + seed, up / 6 - time * 4) * 0.35;
      const side = Math.abs((across / (width - 1)) * 2 - 1);
      // Low fires stay in the middle of the box, and high ones reach its sides.
      const narrow = 1.1 - 0.7 * (flameHeight / FLAME_HEIGHTS.at(-1));
      const inside = height < 0 ? side < 0.88 : noise * 1.9 - 0.3 - side ** 3 * narrow > rise;
      if (!inside) {
        continue;
      }
      const column = left + x;
      if (column < 0 || column >= image.width) {
        continue;
      }
      image.data.set([...color, 255], ((bottom - 1 - up) * image.width + column) * 4);
    }
  }
}

function drawFire() {
  flameHeight += (targetHeight - flameHeight) * 0.25;
  if (targetHeight === 0 && flameHeight < 2) {
    flameHeight = 0;
    clearInterval(fireTimer);
    fireTimer = undefined;
  }
  // There is no size while the panel is minimized.
  const width = Math.ceil(fireCanvas.offsetWidth / PIXEL);
  const height = Math.ceil(fireCanvas.offsetHeight / PIXEL);
  if (!width) {
    return;
  }
  if (fireCanvas.width !== width || fireCanvas.height !== height) {
    fireCanvas.width = width;
    fireCanvas.height = height;
  }
  const image = fireContext.createImageData(width, height);
  if (flameHeight) {
    const area = fireCanvas.getBoundingClientRect();
    Object.entries(FLAME_COLORS).forEach(([id, colors], index) => {
      const box = document.getElementById(id).getBoundingClientRect();
      drawFlames(image, box, area, colors, index * 50, performance.now() / 1000);
    });
  }
  fireContext.putImageData(image, 0, 0);
}

function setFire(level) {
  targetHeight = FLAME_HEIGHTS[Math.min(level, FLAME_HEIGHTS.length - 1)];
  document.body.classList.toggle("on-fire", level > 0);
  setFireSound(level);
  if (level > 0 && !fireTimer) {
    fireTimer = setInterval(drawFire, FRAME_MS);
  }
}
