// Keeps the chips, multiplier and score, and scores the round after a pause.
class ScoreGame {
  constructor({ settings, score = 0, onChange }) {
    this.settings = settings;
    this.score = score;
    this.onChange = onChange;
    this.startRound();
  }

  startRound() {
    this.chips = 0;
    this.multiplier = this.settings.startingMultiplier;
  }

  // Any key press counts as typing, so a long word is not cut off by the pause.
  keyPressed() {
    if (this.chips > 0) {
      this.restartPause();
      this.report("typing");
    }
  }

  wordFinished(length, valid = true) {
    this.chips += length;
    this.multiplier = valid
      ? this.settings.nextMultiplier(this.multiplier, length)
      : this.settings.startingMultiplier;
    this.restartPause();
    this.report("word", { points: length, valid });
  }

  restartPause() {
    clearTimeout(this.pauseTimer);
    this.pauseTimer = setTimeout(() => this.scoreRound(), this.settings.pauseMs);
  }

  scoreRound() {
    const points = this.chips * this.multiplier;
    this.score += points;
    this.startRound();
    this.report("scored", { points });
  }

  // Adds points straight to the score and leaves the current round alone.
  addPoints(points) {
    this.score += points;
    this.report("points", { points });
  }

  reset() {
    clearTimeout(this.pauseTimer);
    this.score = 0;
    this.startRound();
    this.report("reset");
  }

  report(type, details) {
    this.onChange({
      type,
      chips: this.chips,
      multiplier: this.multiplier,
      score: this.score,
      ...details,
    });
  }
}

module.exports = { ScoreGame };
