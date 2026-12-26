# Word score panel

A small panel that turns writing into points, in any app.

1. Type a word and press **Space** or `.`. Its number of characters is added to the blue **chips**. The red **multiplier** stays at 1 until you buy an item that raises it. A word that is not in the local English dictionary keeps the streak going but subtracts 3 from the multiplier; each later wrong word in the round subtracts 4, then 5, and so on. A pause starts a new round and restarts the penalty. The multiplier cannot drop below 1.
2. Stop typing for 3 seconds. Chips × multiplier is added to your **score**, and a new round starts.

The boxes catch fire while chips × multiplier is more than 5 times the average of your last 10 rounds. The flames and their bass grow at 8, 12, 20 and 35 times. There is no fire in the first 3 rounds.

Click combos, hotkeys, scrolling and switching windows also add [points](../src/README.md) straight to the score.

## Shop and items

You start without items. Open **Shop** to spend your score on the treasure chest. It gives one item, which can be another copy of one you own. Click while it opens to skip to the item. With **Auto-open chests** on in Settings, a chest is bought at its normal price after every 30 seconds of typing. Pauses longer than 3 seconds don't count, and without enough score it waits for the next 30 seconds.

- The first chest costs 2,000. Each item you own, copies included, makes the next one 7% more expensive.
- The odds are 70% Common, 25% Rare and 5% Legendary. The shop shows the current price and odds.

**Items** shows what you own, with the number of copies. Click an item to read what it does or to sell one copy. Selling adds its price to your score, but not to your level progress. Opening chests just to sell the items loses score on average.

| Item | Effect | Tier | Sells for |
| --- | --- | --- | --- |
| Doom scroller | Scroll after at least 10 words for +10 multiplier, once per round | Common | 700 |
| Even# | +1 multiplier for every 2 words | Common | 800 |
| Doppelganger | +1 multiplier for a word you already typed in this round | Common | 600 |
| Thesaurus Rex | +20 chips for words of 8 or more characters | Common | 700 |
| Tiny Violin | +6 chips for words of 3 or fewer characters | Common | 500 |
| Bubble Wrap | +1 multiplier for words with a double letter, like bubble | Common | 600 |
| Vowel Movement | +2 chips for every vowel | Common | 600 |
| Comma Chameleon | +1 multiplier for a word that ends with a comma | Common | 500 |
| Drama Queen | +30 chips for a word that ends with ! | Common | 500 |
| Curious Cat | +4 multiplier for your first question mark in a round | Common | 400 |
| Night Owl | Start rounds with +5 multiplier between 10 PM and 5 AM | Common | 500 |
| Scrabble Goblin | +40 chips for words with J, Q, X or Z | Common | 600 |
| Coffee Break | +150 chips in your first round after a break of 5 minutes | Common | 400 |
| Shortcut Sherpa | +2 multiplier for a hotkey in the middle of a round, 3 times per round | Common | 600 |
| Tab Hoarder | Each window switch saves 25 chips for your next round, up to 250 | Common | 600 |
| Eraser Head | +3 chips for each Backspace, 20 times per round | Common | 400 |
| Alliteration Alligator | +1 multiplier when a word starts with the same letter as the one before | Common | 700 |
| Lucky Penny | Every word has a 1 in 10 chance of +40 chips | Common | 600 |
| Streak | The 1st word adds 0.1 multiplier, the 2nd 0.2, and so on, up to 1 per word | Rare | 2,400 |
| Stuntman | +250 chips when the round is scored | Rare | 2,400 |
| Rhyme Time | +4 multiplier when a word rhymes with one of the last 6 words | Rare | 2,000 |
| Word Snake | +2 multiplier when a word starts with the last letter of the one before | Rare | 1,800 |
| Metronome | +2 multiplier when a word takes about as long as the one before (within 20%) | Rare | 1,800 |
| Speed Demon | +8 multiplier for every 10 words you type within 12 seconds | Rare | 2,200 |
| Cliffhanger | +5 multiplier when you go on typing in the last second of the pause | Rare | 2,000 |
| Leftovers | 10% of a round's multiplier is added to the next round, up to 25 | Rare | 2,200 |
| Glass Cannon | Triples the final multiplier, but halves it if the round has a wrong word | Rare | 2,500 |
| Taco Cat | Doubles the multiplier for a palindrome, like noon or level, once per round | Rare | 1,800 |
| Fibonacci Rabbit | Words 5, 8, 13, 21, 34... of a round add 10 times their number in chips | Rare | 2,200 |
| Dragon's Hoard | Start rounds with +1 multiplier per 25,000 score you keep, up to 20 | Rare | 2,200 |
| Plasma | Press . to set chips and multiplier both to their average. Once per round, each extra copy makes them 10% bigger | Legendary | 8,000 |
| Haiku Master | Triples the multiplier for a sentence of exactly 17 syllables that ends with . | Legendary | 6,000 |
| Golden Retriever | Points from clicks, scrolls and hotkeys are also added to chips, up to 500 per round | Legendary | 6,500 |
| Autocorrupt | Wrong words add 2 multiplier instead of taking it away | Legendary | 6,500 |
| The Collector | Every item you own, copies included, makes the final multiplier 10% bigger | Legendary | 7,500 |
| Chain Reaction | Multiplier times 1.5 when 4 other items work on the same word, 5 times per round | Legendary | 7,500 |

- Only words from the dictionary make items work. Autocorrupt is the exception, and items for the start of a round work with any first word.
- Each extra copy of an item adds its effect again, limits included. For items that multiply, the bonus adds up: times 3 becomes times 5 with two copies and times 7 with three. Two Glass Cannons halve the multiplier twice after a wrong word.
- When several items work at once, chips and multiplier are added first and multiplied after that.
- The word before a `.` is added first, so Plasma balances the whole sentence.
- An item that says "in a round" starts counting again after the pause.

Shop and Items open and close separately and stay that way after a restart. The **Settings** tab in the shop can hide the level up, scroll, click, hotkey and window switch pop-ups. Their points still count. **Reset everything** clears the score, level, items and round history, sets the pop-up and sound settings back, and turns off Auto-open chests. It asks first and can't be undone.

## Run

The panel is part of the main app. See the [main README](../README.md).

It opens at the left edge of the screen. Drag it to move it. **−** shrinks it to your score while scoring continues, and **×** quits the app. To reset the score and items or quit the app, right-click the blue and red icon in the system tray.

## Change the rules

The pause length, the price and odds of the chest, the time between automatic chests, the fire and the points for other actions are in `settings.js`. The items, with their numbers, tiers and selling prices, are in `items.js`, and their pictures are in `sprites.js`.

## What counts

- Punctuation typed as part of a word counts as characters. Backspace takes characters away.
- Only Space and `.` finish a word. Enter, Tab, arrow keys, shortcuts and switching windows drop the unfinished word, so the length of a password you submit with Enter never appears. The part of a password before a `.` does count as a word.
- Holding a key down counts as one character. Pasted text does not count.
- Windows hides typing in apps that run as administrator, so those don't count.

The dictionary is CMUdict. The current word is held in memory only long enough to check it, and the words of the current round only until the round ends, to notice repeats, rhymes and the like. The panel gets only facts about a word, such as its length and number of vowels, never the word. The score, the total points earned, your items, the points of your last 10 rounds and the pop-up switches are saved in `%APPDATA%\word-score`, the name of the app before it became Typing Unbounded. Typed text is never saved or sent.

## Tests

```powershell
node --test "word-score/*.test.js"
python -m unittest discover -s word-score
```
