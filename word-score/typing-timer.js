// Adds up the time spent typing and calls onFull each time it reaches fullMs.
// A pause longer than pauseMs is not typing and does not count.
class TypingTimer {
  constructor({ fullMs, pauseMs, onFull }) {
    this.fullMs = fullMs;
    this.pauseMs = pauseMs;
    this.onFull = onFull;
    this.reset();
  }

  reset() {
    this.typedMs = 0;
    this.lastKeyAt = undefined;
  }

  keyPressed(now = Date.now()) {
    const gap = now - (this.lastKeyAt ?? now);
    this.lastKeyAt = now;
    if (gap > 0 && gap <= this.pauseMs) {
      this.typedMs += gap;
    }
    if (this.typedMs >= this.fullMs) {
      this.typedMs = 0;
      this.onFull();
    }
  }
}

module.exports = { TypingTimer };
