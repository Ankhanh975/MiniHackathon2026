// The rules of the game. Change these numbers and restart the overlay.
module.exports = {
  // How long you must stop typing before the round is scored.
  pauseMs: 3000,

  // The multiplier at the start of every round.
  startingMultiplier: 0,

  // Placeholder rule: every word raises the multiplier by 1.
  // wordLength is there for rules such as "long words are worth more".
  nextMultiplier(multiplier, wordLength) {
    return multiplier + 1;
  },

  // Points that go straight to the score, without the multiplier.
  rewards: {
    doubleClick: 10,
    extraClick: 15, // For the third click in a row and each one after it.
    hotkey: 5,
    scroll: 2, // For each step of the mouse wheel.
    windowSwitch: 5,
  },

  // Fireworks every time the score passes a multiple of this.
  pointsPerLevel: 1000,
};
