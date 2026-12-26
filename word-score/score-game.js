// Above this, numbers in JavaScript stop being exact.
const MAX_SCORE = Number.MAX_SAFE_INTEGER;
// The most chips and the highest multiplier.
const MAX_BOX = 1e12;

// Keeps the chips, multiplier, score and items, and scores the round after a pause.
// What each item does is in items.js.
class ScoreGame {
  // items holds how many copies you own of each item, by id.
  // rounds holds the points of the latest rounds, for the fire.
  // earned is every point ever scored. Buying lowers the score but never this.
  constructor({
    settings,
    score = 0,
    earned = score,
    items = {},
    rounds = [],
    onChange,
    random = Math.random,
    now = Date.now,
  }) {
    this.settings = settings;
    this.score = score;
    this.earned = earned;
    this.items = { ...items };
    this.rounds = [...rounds];
    this.onChange = onChange;
    this.random = random;
    this.now = now;
    this.memory = {};
    this.lastScoredAt = now();
    this.startRound();
  }

  startRound() {
    this.chips = 0;
    this.multiplier = this.settings.startingMultiplier;
    // Words from the dictionary, all words, and all other words.
    this.words = 0;
    this.roundWords = 0;
    this.wrongWords = 0;
    // What items remember during a round, and how often they worked.
    this.round = {};
    this.useCounts = {};
    this.wordAt = undefined;
    this.wordMs = undefined;
    this.pauseEndsAt = undefined;
    this.startSentence();
  }

  startSentence() {
    this.syllables = 0;
  }

  // Lets the owned items react. Additions come first, then times, then balance,
  // so the order of the items makes no difference. Returns the items that worked.
  trigger(happening, event = {}) {
    let chips = 0;
    let multiplier = 0;
    let times = 1;
    let balance = false;
    let balanceTimes = 1;
    let noPenalty = false;
    const worked = [];
    for (const [id, item] of Object.entries(this.settings.items)) {
      if (!this.owns(id) || !item[happening]) {
        continue;
      }
      const change = item[happening]({
        event: { ...event, workedItems: worked.length },
        game: this,
        item,
        id,
      });
      if (!change) {
        continue;
      }
      const copies = this.items[id];
      chips += (change.chips ?? 0) * copies;
      multiplier += (change.multiplier ?? 0) * copies;
      times *= stackTimes(change.times ?? 1, copies);
      balanceTimes *= change.balanceTimes ?? 1;
      balance ||= Boolean(change.balance);
      noPenalty ||= Boolean(change.noPenalty);
      worked.push({ id, name: item.name, tier: item.tier, quiet: Boolean(item.quiet) });
    }
    this.chips = roundToCents(this.chips + chips);
    this.multiplier = roundToCents((this.multiplier + multiplier) * times);
    if (balance) {
      const average = roundToCents(((this.chips + this.multiplier) / 2) * balanceTimes);
      this.chips = average;
      this.multiplier = average;
    }
    return { worked, noPenalty };
  }

  // Counts a use of an item in this round. False once it was used max times.
  uses(id, max) {
    const count = this.useCounts[id] ?? 0;
    if (count >= max) {
      return false;
    }
    this.useCounts[id] = count + 1;
    return true;
  }

  // Any key press counts as typing, so a long word is not cut off by the pause.
  keyPressed() {
    if (this.chips > 0) {
      const worked = this.restartPause();
      this.report(worked.length > 0 ? "bonus" : "typing", { worked, pauseRestarted: true });
    }
  }

  // valid means that the word is in the dictionary. Invalid words keep the
  // streak count but deduct an increasing amount from the multiplier for each
  // wrong word in the round.
  // repeated means that it was already typed in this round.
  // traits are facts about the word that items use, from word_recorder.py.
  wordFinished(length, valid = true, repeated = false, traits = {}) {
    const chipsBefore = this.chips;
    const worked = this.restartPause();
    if (this.roundWords === 0) {
      worked.push(...this.trigger("start").worked);
    }
    this.roundWords += 1;
    this.chips = roundToCents(this.chips + length);

    const now = this.now();
    const ms = this.wordAt === undefined ? undefined : now - this.wordAt;
    if (valid) {
      this.words += 1;
      this.syllables += traits.syllables ?? NaN;
      const event = { ...traits, length, repeated, ms, previousMs: this.wordMs };
      worked.push(...this.trigger("word", event).worked);
    } else {
      this.syllables = NaN; // Nobody knows how to pronounce it.
      const result = this.trigger("wrongWord");
      worked.push(...result.worked);
      if (!result.noPenalty) {
        const penalty = 3 + this.wrongWords;
        this.multiplier = Math.max(
          this.settings.startingMultiplier,
          roundToCents(this.multiplier - penalty),
        );
      }
      this.wrongWords += 1;
    }
    this.wordAt = now;
    this.wordMs = ms;
    this.report("word", {
      points: roundToCents(this.chips - chipsBefore),
      valid,
      worked,
    });
  }

  periodPressed() {
    if (this.chips === 0) {
      return;
    }
    const worked = this.restartPause();
    worked.push(...this.trigger("period", { syllables: this.syllables }).worked);
    this.startSentence();
    this.report(worked.length > 0 ? "bonus" : "typing", { worked, pauseRestarted: true });
  }

  // type is scroll, hotkey, windowSwitch or backspace. These do not restart the
  // pause. Window switches also count between rounds.
  activity(type) {
    if (this.chips === 0 && type !== "windowSwitch") {
      return;
    }
    const { worked } = this.trigger(type);
    if (worked.length > 0) {
      this.report("bonus", { worked });
    }
  }

  // Returns the items that worked because typing went on.
  restartPause() {
    const now = this.now();
    const worked =
      this.pauseEndsAt === undefined
        ? []
        : this.trigger("resume", { msLeft: this.pauseEndsAt - now }).worked;
    this.pauseEndsAt = now + this.settings.pauseMs;
    clearTimeout(this.pauseTimer);
    this.pauseTimer = setTimeout(() => this.scoreRound(), this.settings.pauseMs);
    return worked;
  }

  // The chips and multiplier that are scored, with items such as Stuntman.
  finalRound() {
    let { chips, multiplier } = this;
    if (chips > 0) {
      for (const [id, item] of Object.entries(this.settings.items)) {
        if (this.owns(id) && item.score) {
          const change = item.score({ game: this, item, id });
          chips += (change.chips ?? 0) * this.items[id];
          multiplier *= stackTimes(change.times ?? 1, this.items[id]);
        }
      }
    }
    return { chips: roundToCents(chips), multiplier: roundToCents(multiplier) };
  }

  roundPoints() {
    const { chips, multiplier } = this.finalRound();
    return Math.min(Math.round(chips * multiplier), MAX_SCORE);
  }

  scoreRound() {
    const final = this.finalRound();
    const points = this.roundPoints();
    this.trigger("scored", { multiplier: this.multiplier });
    this.earn(points);
    this.rounds = [...this.rounds, points].slice(-this.settings.fire.averageRounds);
    this.lastScoredAt = this.now();
    this.startRound();
    this.report("scored", {
      points,
      finalChips: final.chips,
      finalMultiplier: final.multiplier,
    });
  }

  // Adds points straight to the score, without the multiplier.
  addPoints(points) {
    this.earn(points);
    const worked = this.chips > 0 ? this.trigger("points", { points }).worked : [];
    this.report("points", { points });
    if (worked.length > 0) {
      this.report("bonus", { worked });
    }
  }

  earn(points) {
    this.score = Math.min(this.score + points, MAX_SCORE);
    this.earned = Math.min(this.earned + points, MAX_SCORE);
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

  // Every copy counts.
  ownedCount() {
    return Object.keys(this.settings.items).reduce((sum, id) => sum + (this.items[id] ?? 0), 0);
  }

  // Every copy you own makes the next chest more expensive.
  chestPrice() {
    const { price, priceGrowth } = this.settings.chest;
    return Math.round((price * priceGrowth ** this.ownedCount()) / 10) * 10;
  }

  // Chances from 0 to 1.
  chestOdds() {
    const tiers = Object.entries(this.settings.chest.odds);
    const total = tiers.reduce((sum, [, weight]) => sum + weight, 0);
    return Object.fromEntries(tiers.map(([tier, weight]) => [tier, weight / total]));
  }

  // What the panel shows in the shop and in the list of your items.
  shop() {
    const all = Object.entries(this.settings.items);
    return {
      price: this.chestPrice(),
      odds: this.chestOdds(),
      canOpen: this.score >= this.chestPrice(),
      itemCount: all.length,
      items: all
        .filter(([id]) => this.owns(id))
        .map(([id, { name, description, tier, sellPrice }]) => ({
          id, name, description, tier, sellPrice, count: this.items[id],
        })),
    };
  }

  // The item works at once.
  openChest() {
    if (!this.shop().canOpen) {
      return false;
    }
    const id = this.pickItem();
    this.score -= this.chestPrice();
    this.items[id] = (this.items[id] ?? 0) + 1;
    const { name, description, tier } = this.settings.items[id];
    this.report("bought", {
      item: { id, name, description, tier, count: this.items[id] },
      // The items that flash past while the chest opens.
      flashing: Object.keys(this.settings.items),
    });
    return true;
  }

  pickItem() {
    const tiers = Object.entries(this.chestOdds());
    let roll = this.random();
    const [tier] = tiers.find(([, chance]) => (roll -= chance) < 0) ?? tiers.at(-1);
    const items = Object.keys(this.settings.items).filter(
      (id) => this.settings.items[id].tier === tier,
    );
    return items[Math.floor(this.random() * items.length)];
  }

  // Sells one copy. Raises the score but not the points earned, so it never gives levels.
  sell(id) {
    if (!Object.hasOwn(this.settings.items, id) || !this.owns(id)) {
      return false;
    }
    const { sellPrice } = this.settings.items[id];
    this.items[id] -= 1;
    if (this.items[id] === 0) {
      delete this.items[id];
      delete this.memory[id];
    }
    this.score = Math.min(this.score + sellPrice, MAX_SCORE);
    this.report("sold", { points: sellPrice });
    return true;
  }

  reset() {
    clearTimeout(this.pauseTimer);
    this.score = 0;
    this.earned = 0;
    this.items = {};
    this.rounds = [];
    this.memory = {};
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

// Each copy adds the same bonus again: times 3 becomes times 5 with two copies.
// Something that shrinks the multiplier shrinks it again with each copy.
function stackTimes(times, copies) {
  return times < 1 ? times ** copies : 1 + (times - 1) * copies;
}

// Keeps sums such as 0.1 + 0.2 from growing long tails.
function roundToCents(value) {
  return Math.min(Math.round(value * 100) / 100, MAX_BOX);
}

module.exports = { ScoreGame };
