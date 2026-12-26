// Keeps the chips, multiplier, score and items, and scores the round after a pause.
class ScoreGame {
  // rounds holds the points of the latest rounds, for the fire.
  // earned is every point ever scored. Buying lowers the score but never this.
  constructor({ settings, score = 0, earned = score, items = {}, rounds = [], onChange, random = Math.random }) {
    this.settings = settings;
    this.score = score;
    this.earned = earned;
    this.items = { ...items };
    this.rounds = [...rounds];
    this.onChange = onChange;
    this.random = random;
    this.startRound();
  }

  startRound() {
    this.chips = 0;
    this.multiplier = this.settings.startingMultiplier;
    // Words in a row for Streak and Even#, and all words for Doom scroller.
    this.words = 0;
    this.roundWords = 0;
    this.doomScrolled = false;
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
  // repeated means that it was already typed in this round.
  wordFinished(length, valid = true, repeated = false) {
    const { streak, even, doppelganger } = this.settings.items;
    const doubled = valid && repeated && this.owns("doppelganger");
    this.roundWords += 1;
    this.chips = roundToCents(this.chips + length);

    if (valid) {
      this.words += 1;
      let raise = 0;
      if (this.owns("streak")) {
        raise += Math.min(this.words * streak.step, streak.maxStep);
      }
      if (this.owns("even") && this.words % even.everyWords === 0) {
        raise += even.multiplier;
      }
      if (doubled) {
        raise += doppelganger.multiplier;
      }
      this.multiplier = roundToCents(this.multiplier + raise);
    } else {
      this.words = 0;
      this.multiplier = this.settings.startingMultiplier;
    }

    this.restartPause();
    this.report("word", { points: length, valid, doubled });
  }

  // Doom scroller works once per round. Scrolling does not restart the pause.
  scrolled() {
    const { minWords, multiplier } = this.settings.items.doomScroller;
    if (this.doomScrolled || this.roundWords < minWords || !this.owns("doomScroller")) {
      return;
    }
    this.doomScrolled = true;
    this.multiplier = roundToCents(this.multiplier + multiplier);
    this.report("doom-scrolled", { points: multiplier });
  }

  periodPressed() {
    if (this.chips === 0 || !this.owns("plasma")) {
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

  // The chips that are scored, with Stuntman's chips added.
  finalChips() {
    if (this.chips === 0 || !this.owns("stuntman")) {
      return this.chips;
    }
    return roundToCents(this.chips + this.settings.items.stuntman.chips);
  }

  roundPoints() {
    return Math.round(this.finalChips() * this.multiplier);
  }

  scoreRound() {
    const finalChips = this.finalChips();
    const points = this.roundPoints();
    this.earn(points);
    this.rounds = [...this.rounds, points].slice(-this.settings.fire.averageRounds);
    this.startRound();
    this.report("scored", { points, finalChips });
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

  // 0 is no fire. It grows the further this round is above the average recent one.
  fireLevel() {
    const { levels, minRounds } = this.settings.fire;
    if (this.rounds.length < minRounds) {
      return 0;
    }
    const total = this.rounds.reduce((sum, points) => sum + points, 0);
    const average = total / this.rounds.length;
    const points = this.roundPoints();
    return levels.filter((times) => points > times * average).length;
  }

  owns(id) {
    return this.items[id] > 0;
  }

  // The items of a tier that can still come out of a chest.
  itemsLeft(tier) {
    return Object.keys(this.settings.items).filter(
      (id) => this.settings.items[id].tier === tier && !this.owns(id),
    );
  }

  // Chances in percent, or undefined when the chest is sold out.
  chestOdds(id) {
    if (this.itemsLeft(id).length === 0) {
      return undefined;
    }
    const odds = {};
    for (const [tier, chance] of Object.entries(this.settings.chests[id].odds)) {
      const target = this.itemsLeft(tier).length > 0 ? tier : id;
      odds[target] = (odds[target] ?? 0) + chance;
    }
    return odds;
  }

  // What the panel shows in the shop and in the list of your items.
  shop() {
    return {
      chests: Object.entries(this.settings.chests).map(([id, { name, price }]) => {
        const odds = this.chestOdds(id);
        return { id, name, price, odds, canBuy: Boolean(odds) && this.score >= price };
      }),
      items: Object.entries(this.settings.items)
        .filter(([id]) => this.owns(id))
        .map(([id, { name, description, tier, reason, sellPrice }]) => ({
          id, name, description, tier, reason, sellPrice,
        })),
    };
  }

  // The item works from the next word, period or scroll.
  openChest(id) {
    if (!this.shop().chests.find((chest) => chest.id === id)?.canBuy) {
      return false;
    }
    const itemId = this.pickItem(this.chestOdds(id));
    this.score -= this.settings.chests[id].price;
    this.items[itemId] = 1;
    const { name, tier } = this.settings.items[itemId];
    this.report("bought", { chest: id, item: { id: itemId, name, tier } });
    return true;
  }

  pickItem(odds) {
    const tiers = Object.entries(odds);
    let roll = this.random() * tiers.reduce((sum, [, chance]) => sum + chance, 0);
    const [tier] = tiers.find(([, chance]) => (roll -= chance) < 0) ?? tiers.at(-1);
    const items = this.itemsLeft(tier);
    return items[Math.floor(this.random() * items.length)];
  }

  // Raises the score but not the points earned, so it never gives levels.
  sell(id) {
    if (!Object.hasOwn(this.settings.items, id) || !this.owns(id)) {
      return false;
    }
    const { sellPrice } = this.settings.items[id];
    delete this.items[id];
    this.score += sellPrice;
    this.report("sold", { points: sellPrice });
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
      fireLevel: this.fireLevel(),
      ...details,
    });
  }
}

// Keeps sums such as 0.1 + 0.2 from growing long tails.
function roundToCents(value) {
  return Math.round(value * 100) / 100;
}

module.exports = { ScoreGame };
