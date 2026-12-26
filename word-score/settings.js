// The rules of the game. Change these numbers and restart the overlay.
module.exports = {
  // How long you must stop typing before the round is scored.
  pauseMs: 3000,

  // The multiplier at the start of every round.
  // Only items from the shop raise it.
  startingMultiplier: 1,

  // The treasure chest is bought with the score and gives one item that you
  // don't own yet. Its price is multiplied by priceGrowth for each item you own.
  // odds are the chances of each tier in percent. Once you own a whole tier, its
  // chance is shared out among the others.
  chest: {
    price: 2000,
    priceGrowth: 1.15,
    odds: { common: 70, rare: 25, legendary: 5 },
  },

  // With the switch in Settings on, a chest opens after this much typing.
  // Pauses longer than pauseMs don't count.
  autoChestMs: 30000,

  // What each item does, its tier and its selling price are in items.js.
  items: require("./items"),

  // Flames while chips x multiplier is more than levels[0] times the average of
  // the latest averageRounds rounds. They grow at each of the next numbers.
  // There is no fire before minRounds rounds.
  fire: {
    levels: [5, 8, 12, 20, 35],
    averageRounds: 10,
    minRounds: 3,
  },

  // Points that go straight to the score, without the multiplier.
  rewards: {
    doubleClick: 10,
    extraClick: 15, // For the third click in a row and each one after it.
    hotkey: 5,
    scroll: 2, // For each step of the mouse wheel.
    windowSwitch: 5,
  },

  // Points needed for the first level-up. Each later level costs another
  // pointsPerLevel more than the previous one. Buying items does not lower it.
  pointsPerLevel: 1000,
};
