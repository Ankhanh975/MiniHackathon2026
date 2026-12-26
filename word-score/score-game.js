// Keeps the chips, multiplier, score and shop items, and scores the round after a pause.
class ScoreGame {
  // rounds holds the points of the latest rounds, for the fire.
  // earned is every point ever scored. Buying lowers the score but never this.
  constructor({ settings, score = 0, earned = score, items = {}, rounds = [], onChange }) {
    this.settings = settings;
    this.score = score;
    this.earned = earned;
    this.items = { ...items };
    this.rounds = [...rounds];
    this.onChange = onChange;
    this.startRound();
  }

  startRound() {
    this.chips = 0;
    this.multiplier = this.settings.startingMultiplier;
    this.words = 0;
  }

  // Any key press counts as typing, so a long word is not cut off by the pause.
  keyPressed() {
    if (this.chips > 0) {
      this.restartPause();
      this.report("typing");
    }
  }

  // valid means that the word is in the dictionary. Any other word still adds
  // chips, but ends the streak and puts the multiplier back to its start.
  wordFinished(length, valid = true) {
    const { hands, streak, even } = this.settings.shop;
    const points = length + this.level("hands") * hands.chipsPerWord;
    this.chips = roundToCents(this.chips + points);

    if (valid) {
      this.words += 1;
      let raise = 0;
      if (this.level("streak")) {
        raise += Math.min(this.words * streak.step, streak.maxStep);
      }
      if (this.level("even") && this.words % even.everyWords === 0) {
        raise += even.multiplier;
      }
      this.multiplier = roundToCents(this.multiplier + raise);
    } else {
      this.words = 0;
      this.multiplier = this.settings.startingMultiplier;
    }

    this.restartPause();
    this.report("word", { points, valid });
  }

  periodPressed() {
    if (this.chips === 0 || !this.level("plasma")) {
      this.keyPressed();
      return;
    }
    const average = roundToCents((this.chips + this.multiplier) / 2);
    this.chips = average;
    this.multiplier = average;
    this.restartPause();
    this.report("balanced");
  }

  restartPause() {
    clearTimeout(this.pauseTimer);
    this.pauseTimer = setTimeout(() => this.scoreRound(), this.settings.pauseMs);
  }

  scoreRound() {
    const points = Math.round(this.chips * this.multiplier);
    this.earn(points);
    this.rounds = [...this.rounds, points].slice(-this.settings.fire.averageRounds);
    this.startRound();
    this.report("scored", { points });
  }

  // Adds points straight to the score and leaves the current round alone.
  addPoints(points) {
    this.earn(points);
    this.report("points", { points });
  }

  earn(points) {
    this.score += points;
    this.earned += points;
  }

  // True while this round is worth far more than the average recent round.
  onFire() {
    const { timesAverage, minRounds } = this.settings.fire;
    if (this.rounds.length < minRounds) {
      return false;
    }
    const total = this.rounds.reduce((sum, points) => sum + points, 0);
    return this.chips * this.multiplier > timesAverage * (total / this.rounds.length);
  }

  level(id) {
    return this.items[id] ?? 0;
  }

  // What the shop shows for each item.
  shopItems() {
    return Object.entries(this.settings.shop).map(([id, item]) => {
      const level = this.level(id);
      const price = Math.round(item.price * (item.priceGrowth ?? 1) ** level);
      const soldOut = level >= (item.maxLevel ?? Infinity);
      return {
        id,
        name: item.name,
        description: item.description,
        level,
        price,
        soldOut,
        canBuy: !soldOut && this.score >= price,
      };
    });
  }

  // The effect starts with the next word or period.
  buy(id) {
    const item = this.shopItems().find((shopItem) => shopItem.id === id);
    if (!item?.canBuy) {
      return false;
    }
    this.score -= item.price;
    this.items[id] = item.level + 1;
    this.report("bought");
    return true;
  }

  reset() {
    clearTimeout(this.pauseTimer);
    this.score = 0;
    this.earned = 0;
    this.items = {};
    this.rounds = [];
    this.startRound();
    this.report("reset");
  }

  report(type, details) {
    this.onChange({
      type,
      chips: this.chips,
      multiplier: this.multiplier,
      score: this.score,
      onFire: this.onFire(),
      ...details,
    });
  }
}

// Keeps sums such as 0.1 + 0.2 from growing long tails.
function roundToCents(value) {
  return Math.round(value * 100) / 100;
}

module.exports = { ScoreGame };
