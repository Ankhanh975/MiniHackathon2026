// The rules of the game. Change these numbers and restart the overlay.
module.exports = {
  // How long you must stop typing before the round is scored.
  pauseMs: 3000,

  // The multiplier at the start of every round.
  // Only items from the shop raise it.
  startingMultiplier: 1,

  // Items are bought with the score. If you change what an item does, change
  // its description too. An item without maxLevel can be bought again and again,
  // and its price is multiplied by priceGrowth each time.
  shop: {
    hands: {
      name: "Hands",
      description: "+1 chip per word",
      price: 1000,
      priceGrowth: 1.5,
      chipsPerWord: 1,
    },
    streak: {
      name: "Streak",
      description: "More multiplier each word",
      price: 20000,
      maxLevel: 1,
      // The first word adds 0.1, the second 0.2 and so on, up to 1 per word.
      step: 0.1,
      maxStep: 1,
    },
    plasma: {
      name: "Plasma",
      description: "Press . to balance both",
      price: 100000,
      maxLevel: 1,
    },
    even: {
      name: "Even#",
      description: "+1 multiplier every 2 words",
      price: 3000,
      maxLevel: 1,
      everyWords: 2,
      multiplier: 1,
    },
    stuntman: {
      name: "Stuntman",
      description: "+250 chips when scored",
      price: 40000,
      maxLevel: 1,
      chips: 250,
    },
    doppelganger: {
      name: "Doppelganger",
      description: "+1 multiplier for repeats",
      price: 5000,
      maxLevel: 1,
      multiplier: 1,
    },
    // Works once per round.
    doomScroller: {
      name: "Doom scroller",
      description: "+10 multiplier: scroll after 10 words",
      price: 2000,
      maxLevel: 1,
      minWords: 10,
      multiplier: 10,
    },
  },

  // Flames while chips x multiplier is more than timesAverage times the average
  // of the latest averageRounds rounds. There is no fire before minRounds rounds.
  fire: {
    timesAverage: 5,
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
