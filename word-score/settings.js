// The rules of the game. Change these numbers and restart the overlay.
module.exports = {
  // How long you must stop typing before the round is scored.
  pauseMs: 3000,

  // The multiplier at the start of every round.
  // Only items from the shop raise it.
  startingMultiplier: 1,

  // Chests are bought with the score and give one item that you don't own yet.
  // odds are the chances in percent of each tier. If you own every item of
  // another tier, its odds go to the chest's own tier. A chest is sold out once
  // you own every item of its own tier.
  // Keep each price above the sellPrice of everything that can be inside, so
  // that nobody can earn points by opening chests and selling the items.
  chests: {
    common: { name: "Common chest", price: 4000, odds: { common: 90, rare: 10 } },
    rare: {
      name: "Rare chest",
      price: 25000,
      odds: { common: 25, rare: 65, legendary: 10 },
    },
    legendary: {
      name: "Legendary chest",
      price: 90000,
      odds: { rare: 35, legendary: 65 },
    },
  },

  // The tier follows how easy an item is to use and how much it can score. If
  // you change what an item does, change its description too.
  items: {
    doomScroller: {
      name: "Doom scroller",
      description: "+10 multiplier: scroll after 10 words",
      tier: "common",
      reason: "Strong, but you have to stop and scroll in every round",
      sellPrice: 1000,
      // Works once per round.
      minWords: 10,
      multiplier: 10,
    },
    even: {
      name: "Even#",
      description: "+1 multiplier every 2 words",
      tier: "common",
      reason: "Works by itself, but grows slowly",
      sellPrice: 1200,
      everyWords: 2,
      multiplier: 1,
    },
    doppelganger: {
      name: "Doppelganger",
      description: "+1 multiplier for repeated words",
      tier: "common",
      reason: "Easy, but normal writing repeats few words",
      sellPrice: 1500,
      multiplier: 1,
    },
    streak: {
      name: "Streak",
      description: "More multiplier for each word in a row",
      tier: "rare",
      reason: "Works by itself and keeps growing in long rounds",
      sellPrice: 3000,
      // The first word adds 0.1, the second 0.2 and so on, up to 1 per word.
      step: 0.1,
      maxStep: 1,
    },
    stuntman: {
      name: "Stuntman",
      description: "+250 chips when the round is scored",
      tier: "rare",
      reason: "Works by itself, and is huge with a high multiplier",
      sellPrice: 3500,
      chips: 250,
    },
    plasma: {
      name: "Plasma",
      description: "Press . to balance chips and multiplier",
      tier: "legendary",
      reason: "One key press can multiply a round many times over",
      sellPrice: 20000,
    },
  },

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
