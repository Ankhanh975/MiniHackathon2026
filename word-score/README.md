# Word Score

A small panel that turns writing into points, in any app.

1. Type a word and press **Space** or `.`. Its number of characters is added to the blue **chips**. The red **multiplier** stays at 1 until you buy an item that raises it. A word that is not in the local English dictionary puts the multiplier back to 1 and ends the streak.
2. Stop typing for 3 seconds. Chips × multiplier is added to your **score**, and a new round starts.

The boxes catch fire while chips × multiplier is more than 5 times the average of your last 10 rounds. The flames and their bass grow at 8, 12, 20 and 35 times. There is no fire in the first 3 rounds.

Click combos, hotkeys, scrolling and switching windows also add [points](../src/README.md) straight to the score.

## Shop and items

You start without items. Open **Shop** to spend your score on treasure chests. A chest gives one item that you don't own yet.

| Chest | Price | Common | Rare | Legendary |
| --- | --- | --- | --- | --- |
| Common | 4,000 | 90% | 10% | |
| Rare | 25,000 | 25% | 65% | 10% |
| Legendary | 90,000 | | 35% | 65% |

If you own every item of another tier, its odds go to the chest's own tier. A chest is sold out once you own every item of its own tier. The shop shows the current odds.

**Items** lists what you own. Selling an item removes it and adds its price to your score, but not to your level progress. Every item sells for less than any chest it can come from.

| Item | Effect | Tier | Why | Sells for |
| --- | --- | --- | --- | --- |
| Doom scroller | 10 more multiplier when you scroll after writing at least 10 words, once per round. Scroll before the pause ends the round. | Common | Strong, but you have to stop and scroll in every round | 1,000 |
| Even# | 1 more multiplier for every 2 words | Common | Works by itself, but grows slowly | 1,200 |
| Doppelganger | 1 more multiplier each time you type a word that you already typed in the same round | Common | Easy, but normal writing repeats few words | 1,500 |
| Streak | The first word in a row adds 0.1 to the multiplier, the second 0.2, and so on, up to 1 per word. A pause ends the streak. | Rare | Works by itself and keeps growing in long rounds | 3,000 |
| Stuntman | 250 more chips when the round is scored, before the multiplication | Rare | Works by itself, and is huge with a high multiplier | 3,500 |
| Plasma | Pressing `.` sets chips and multiplier both to their average | Legendary | One key press can multiply a round many times over | 20,000 |

The word before the `.` is added first, so Plasma balances the whole sentence.

Shop and Items open and close separately and stay that way after a restart. The **Settings** tab in the shop can hide the level up, scroll, click and hotkey pop-ups. Their points still count.

## Run

The panel is part of the main app. See the [main README](../README.md).

It opens at the left edge of the screen. Drag it to move it. **−** shrinks it to your score while scoring continues, and **×** quits the app. To reset the score and items or quit the app, right-click the blue and red icon in the system tray.

## Change the rules

The pause length, the chests with their prices and odds, the items with their tiers and selling prices, the fire and the points for other actions are in `settings.js`.

## What counts

- Punctuation typed as part of a word counts as characters. Backspace takes characters away.
- Only Space and `.` finish a word. Enter, Tab, arrow keys, shortcuts and switching windows drop the unfinished word, so the length of a password you submit with Enter never appears. The part of a password before a `.` does count as a word.
- Holding a key down counts as one character. Pasted text does not count.
- Windows hides typing in apps that run as administrator, so those don't count.

The dictionary is CMUdict. The current word is held in memory only long enough to check it, and the words of the current round only until the round ends, to notice repeated words. The score, the total points earned, your items, the points of your last 10 rounds and the pop-up switches are saved in `%APPDATA%\word-score`. Typed text is never saved or sent.

## Tests

```powershell
node --test "word-score/*.test.js"
python -m unittest discover -s word-score
```
