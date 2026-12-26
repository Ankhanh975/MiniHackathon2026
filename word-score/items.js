// Every item in the treasure chest: its texts, its numbers and what it does.
// Its picture is in sprites.js.
//
// An item has functions named after what happens in the game:
//   start      the first word of a round is finished (before it counts)
//   word       a word from the dictionary is finished
//   wrongWord  any other word is finished
//   period     "." is pressed
//   resume     typing goes on after waiting; msLeft is what was left of the pause
//   scroll, hotkey, windowSwitch, backspace
//   points     a click, scroll, hotkey or window switch gave points
//   score      asks what to add when the round is scored; must not change anything
//   scored     the round was scored
//
// They get { event, game, item, id } and return what changes, or nothing:
//   chips, multiplier  added
//   times              multiplies the multiplier (in score: the final one)
//   balance            sets chips and multiplier to their average
//   balanceTimes       multiplies that average
//   noPenalty          a wrong word does not lower the multiplier
//
// The game applies chips, multiplier and times once more for each extra copy, so
// the functions are written for one copy. balanceTimes is used as it is.
//
// game.uses(id, max) counts how often an item worked in this round, and is false
// once it reached max. game.memory keeps things between rounds until the app
// closes. quiet items work so often that the panel does not announce them.
//
// The tier follows how easy an item is to use and how much it can score.
// score-game.test.js checks that chests can't be opened and sold for a profit.

module.exports = {
  // ---- Common ----
  doomScroller: {
    name: "Doom scroller",
    description: "Scroll after at least 10 words for +10 multiplier, once per round",
    tier: "common",
    sellPrice: 700,
    minWords: 10,
    multiplier: 10,
    scroll: ({ game, item, id }) =>
      game.roundWords >= item.minWords && game.uses(id, 1) && { multiplier: item.multiplier },
  },
  even: {
    name: "Even#",
    description: "+1 multiplier for every 2 words",
    tier: "common",
    sellPrice: 800,
    quiet: true,
    everyWords: 2,
    multiplier: 1,
    word: ({ game, item }) =>
      game.words % item.everyWords === 0 && { multiplier: item.multiplier },
  },
  doppelganger: {
    name: "Doppelganger",
    description: "+1 multiplier for a word you already typed in this round",
    tier: "common",
    sellPrice: 600,
    multiplier: 1,
    word: ({ event, item }) => event.repeated && { multiplier: item.multiplier },
  },
  thesaurusRex: {
    name: "Thesaurus Rex",
    description: "+20 chips for words of 8 or more characters",
    tier: "common",
    sellPrice: 700,
    minLength: 8,
    chips: 20,
    word: ({ event, item }) => event.length >= item.minLength && { chips: item.chips },
  },
  tinyViolin: {
    name: "Tiny Violin",
    description: "+6 chips for words of 3 or fewer characters",
    tier: "common",
    sellPrice: 500,
    maxLength: 3,
    chips: 6,
    word: ({ event, item }) => event.length <= item.maxLength && { chips: item.chips },
  },
  bubbleWrap: {
    name: "Bubble Wrap",
    description: "+1 multiplier for words with a double letter, like bubble",
    tier: "common",
    sellPrice: 600,
    multiplier: 1,
    word: ({ event, item }) => event.doubleLetter && { multiplier: item.multiplier },
  },
  vowelMovement: {
    name: "Vowel Movement",
    description: "+2 chips for every vowel",
    tier: "common",
    sellPrice: 600,
    quiet: true,
    chips: 2,
    word: ({ event, item }) => event.vowels > 0 && { chips: event.vowels * item.chips },
  },
  commaChameleon: {
    name: "Comma Chameleon",
    description: "+1 multiplier for a word that ends with a comma",
    tier: "common",
    sellPrice: 500,
    multiplier: 1,
    word: ({ event, item }) => event.mark === "," && { multiplier: item.multiplier },
  },
  dramaQueen: {
    name: "Drama Queen",
    description: "+30 chips for a word that ends with !",
    tier: "common",
    sellPrice: 500,
    chips: 30,
    word: ({ event, item }) => event.mark === "!" && { chips: item.chips },
  },
  curiousCat: {
    name: "Curious Cat",
    description: "+4 multiplier for your first question mark in a round",
    tier: "common",
    sellPrice: 400,
    multiplier: 4,
    word: ({ event, game, item, id }) =>
      event.mark === "?" && game.uses(id, 1) && { multiplier: item.multiplier },
  },
  nightOwl: {
    name: "Night Owl",
    description: "Start rounds with +5 multiplier between 10 PM and 5 AM",
    tier: "common",
    sellPrice: 500,
    fromHour: 22,
    toHour: 5,
    multiplier: 5,
    start: ({ game, item }) => {
      const hour = new Date(game.now()).getHours();
      return (hour >= item.fromHour || hour < item.toHour) && { multiplier: item.multiplier };
    },
  },
  scrabbleGoblin: {
    name: "Scrabble Goblin",
    description: "+40 chips for words with J, Q, X or Z",
    tier: "common",
    sellPrice: 600,
    chips: 40,
    word: ({ event, item }) => event.rareLetter && { chips: item.chips },
  },
  coffeeBreak: {
    name: "Coffee Break",
    description: "+150 chips in your first round after a break of 5 minutes",
    tier: "common",
    sellPrice: 400,
    breakMs: 5 * 60 * 1000,
    chips: 150,
    start: ({ game, item }) =>
      game.now() - game.lastScoredAt >= item.breakMs && { chips: item.chips },
  },
  shortcutSherpa: {
    name: "Shortcut Sherpa",
    description: "+2 multiplier for a hotkey in the middle of a round, 3 times per round",
    tier: "common",
    sellPrice: 600,
    uses: 3,
    multiplier: 2,
    hotkey: ({ game, item, id }) =>
      game.uses(id, item.uses) && { multiplier: item.multiplier },
  },
  tabHoarder: {
    name: "Tab Hoarder",
    description: "Each window switch saves 25 chips for your next round, up to 250",
    tier: "common",
    sellPrice: 600,
    chips: 25,
    maxChips: 250,
    windowSwitch: ({ game, item, id }) => {
      game.memory[id] = Math.min((game.memory[id] ?? 0) + item.chips, item.maxChips);
    },
    start: ({ game, id }) => {
      const chips = game.memory[id];
      game.memory[id] = 0;
      return chips > 0 && { chips };
    },
  },
  eraserHead: {
    name: "Eraser Head",
    description: "+3 chips for each Backspace, 20 times per round",
    tier: "common",
    sellPrice: 400,
    quiet: true,
    uses: 20,
    chips: 3,
    backspace: ({ game, item, id }) => game.uses(id, item.uses) && { chips: item.chips },
  },
  alliterator: {
    name: "Alliteration Alligator",
    description: "+1 multiplier when a word starts with the same letter as the one before",
    tier: "common",
    sellPrice: 700,
    multiplier: 1,
    word: ({ event, item }) => event.alliterates && { multiplier: item.multiplier },
  },
  luckyPenny: {
    name: "Lucky Penny",
    description: "Every word has a 1 in 10 chance of +40 chips",
    tier: "common",
    sellPrice: 600,
    chance: 0.1,
    chips: 40,
    word: ({ game, item }) => game.random() < item.chance && { chips: item.chips },
  },

  // ---- Rare ----
  streak: {
    name: "Streak",
    description: "The 1st word adds 0.1 multiplier, the 2nd 0.2, and so on, up to 1 per word",
    tier: "rare",
    sellPrice: 2400,
    quiet: true,
    step: 0.1,
    maxStep: 1,
    word: ({ game, item }) => ({
      multiplier: Math.min(game.words * item.step, item.maxStep),
    }),
  },
  stuntman: {
    name: "Stuntman",
    description: "+250 chips when the round is scored",
    tier: "rare",
    sellPrice: 2400,
    chips: 250,
    score: ({ item }) => ({ chips: item.chips }),
  },
  rhymeTime: {
    name: "Rhyme Time",
    description: "+4 multiplier when a word rhymes with one of the last 6 words",
    tier: "rare",
    sellPrice: 2000,
    multiplier: 4,
    word: ({ event, item }) => event.rhymes && { multiplier: item.multiplier },
  },
  wordSnake: {
    name: "Word Snake",
    description: "+2 multiplier when a word starts with the last letter of the one before",
    tier: "rare",
    sellPrice: 1800,
    multiplier: 2,
    word: ({ event, item }) => event.chains && { multiplier: item.multiplier },
  },
  metronome: {
    name: "Metronome",
    description: "+2 multiplier when a word takes about as long as the one before (within 20%)",
    tier: "rare",
    sellPrice: 1800,
    tolerance: 0.2,
    multiplier: 2,
    word: ({ event, item }) =>
      event.previousMs > 0 &&
      Math.abs(event.ms - event.previousMs) <= event.previousMs * item.tolerance && {
        multiplier: item.multiplier,
      },
  },
  speedDemon: {
    name: "Speed Demon",
    description: "+8 multiplier for every 10 words you type within 12 seconds",
    tier: "rare",
    sellPrice: 2200,
    words: 10,
    withinMs: 12000,
    multiplier: 8,
    word: ({ game, item, id }) => {
      const times = [...(game.round[id] ?? []), game.now()].slice(-item.words);
      const fast = times.length === item.words && times.at(-1) - times[0] <= item.withinMs;
      // The next bonus needs 10 new words.
      game.round[id] = fast ? [] : times;
      return fast && { multiplier: item.multiplier };
    },
  },
  cliffhanger: {
    name: "Cliffhanger",
    description: "+5 multiplier when you go on typing in the last second of the pause",
    tier: "rare",
    sellPrice: 2000,
    lastMs: 1000,
    multiplier: 5,
    resume: ({ event, item }) =>
      event.msLeft <= item.lastMs && { multiplier: item.multiplier },
  },
  leftovers: {
    name: "Leftovers",
    description: "10% of a round's multiplier is added to the next round, up to 25",
    tier: "rare",
    sellPrice: 2200,
    share: 0.1,
    max: 25,
    scored: ({ event, game, item, id }) => {
      game.memory[id] = Math.min(event.multiplier * item.share, item.max);
    },
    start: ({ game, id }) => {
      const multiplier = game.memory[id];
      game.memory[id] = 0;
      return multiplier > 0 && { multiplier };
    },
  },
  glassCannon: {
    name: "Glass Cannon",
    description: "Triples the final multiplier, but halves it if the round has a wrong word",
    tier: "rare",
    sellPrice: 2500,
    times: 3,
    brokenTimes: 0.5,
    score: ({ game, item }) => ({
      times: game.wrongWords === 0 ? item.times : item.brokenTimes,
    }),
  },
  tacoCat: {
    name: "Taco Cat",
    description: "Doubles the multiplier for a palindrome, like noon or level, once per round",
    tier: "rare",
    sellPrice: 1800,
    times: 2,
    word: ({ event, game, item, id }) =>
      event.palindrome && game.uses(id, 1) && { times: item.times },
  },
  fibonacciRabbit: {
    name: "Fibonacci Rabbit",
    description: "Words 5, 8, 13, 21, 34... of a round add 10 times their number in chips",
    tier: "rare",
    sellPrice: 2200,
    chipsTimes: 10,
    word: ({ game, item }) => {
      let [before, number] = [3, 5];
      while (number < game.words) {
        [before, number] = [number, before + number];
      }
      return number === game.words && { chips: number * item.chipsTimes };
    },
  },
  dragonsHoard: {
    name: "Dragon's Hoard",
    description: "Start rounds with +1 multiplier per 25,000 score you keep, up to 20",
    tier: "rare",
    sellPrice: 2200,
    every: 25000,
    max: 20,
    start: ({ game, item }) => {
      const multiplier = Math.min(Math.floor(game.score / item.every), item.max);
      return multiplier > 0 && { multiplier };
    },
  },

  // ---- Legendary ----
  plasma: {
    name: "Plasma",
    description:
      "Press . to set chips and multiplier both to their average. Once per round, each extra copy makes them 10% bigger",
    tier: "legendary",
    sellPrice: 8000,
    extraCopyShare: 0.1,
    // Only once per round, or pressing . again and again would add up.
    period: ({ game, item, id }) => {
      const extra = game.items[id] - 1;
      const bigger = extra > 0 && game.uses(id, 1);
      return { balance: true, balanceTimes: bigger ? 1 + extra * item.extraCopyShare : 1 };
    },
  },
  haikuMaster: {
    name: "Haiku Master",
    description: "Triples the multiplier for a sentence of exactly 17 syllables that ends with .",
    tier: "legendary",
    sellPrice: 6000,
    syllables: 17,
    times: 3,
    period: ({ event, item }) => event.syllables === item.syllables && { times: item.times },
  },
  goldenRetriever: {
    name: "Golden Retriever",
    description: "Points from clicks, scrolls and hotkeys are also added to chips, up to 500 per round",
    tier: "legendary",
    sellPrice: 6500,
    maxChips: 500,
    points: ({ event, game, item, id }) => {
      const used = game.round[id] ?? 0;
      const chips = Math.min(event.points, item.maxChips - used);
      game.round[id] = used + chips;
      return chips > 0 && { chips };
    },
  },
  autocorrupt: {
    name: "Autocorrupt",
    description: "Wrong words add 2 multiplier instead of taking it away",
    tier: "legendary",
    sellPrice: 6500,
    multiplier: 2,
    wrongWord: ({ item }) => ({ noPenalty: true, multiplier: item.multiplier }),
  },
  collector: {
    name: "The Collector",
    description: "Every item you own, copies included, makes the final multiplier 10% bigger",
    tier: "legendary",
    sellPrice: 7500,
    share: 0.1,
    score: ({ game, item }) => ({ times: 1 + game.ownedCount() * item.share }),
  },
  // Stays last, so that it sees which other items worked on the word.
  chainReaction: {
    name: "Chain Reaction",
    description: "Multiplier times 1.5 when 4 other items work on the same word, 5 times per round",
    tier: "legendary",
    sellPrice: 7500,
    minItems: 4,
    uses: 5,
    times: 1.5,
    word: ({ event, game, item, id }) =>
      event.workedItems >= item.minItems && game.uses(id, item.uses) && { times: item.times },
  },
};
