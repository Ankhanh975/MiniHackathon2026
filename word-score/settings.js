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
};
