# Word Score

A small panel that turns writing into points, in any app.

1. Type a word and press **Space** or `.`. Its number of characters is added to the blue **chips**. The red **multiplier** stays at 1 until you buy an item that raises it. A word that is not in the local English dictionary keeps the streak going but subtracts 3 from the multiplier; each later wrong word in the round subtracts 4, then 5, and so on. A pause starts a new round and restarts the penalty. The multiplier cannot drop below 1.
2. Stop typing for 3 seconds. Chips × multiplier is added to your **score**, and a new round starts.

The boxes catch fire while chips × multiplier is more than 5 times the average of your last 10 rounds. There is no fire in the first 3 rounds.

Click combos, hotkeys, scrolling and switching windows also add [points](../src/README.md) straight to the score.

## Shop

Click **Shop** in the panel to spend your score. Items are kept when you close the app.

| Item | Effect | Price |
| --- | --- | --- |
| Hands | 1 more chip per word for each one you buy | 1,000, then 1.5 times more each time |
| Streak | Each valid word since the pause adds 0.1 more to the multiplier, up to 1 per word. A pause ends the streak. | 20,000 |
| Plasma | Pressing `.` sets chips and multiplier both to their average | 100,000 |
| Even# | 1 more multiplier for every 2 words | 3,000 |
| Stuntman | 250 more chips when the round is scored, before the multiplication | 40,000 |
| Doppelganger | 1 more multiplier each time you type a word that you already typed in the same round | 5,000 |
| Doom scroller | 10 more multiplier when you scroll after writing at least 10 words, once per round. Scroll before the pause ends the round. | 2,000 |

The word before the `.` is added first, so Plasma balances the whole sentence.

The **Settings** tab can hide the level up, scroll, click and hotkey pop-ups. Their points still count.

## Run

The panel is part of the main app. See the [main README](../README.md).

It opens at the left edge of the screen. Drag it to move it. **−** shrinks it to your score while scoring continues, and **×** quits the app. To reset the score and items or quit the app, right-click the blue and red icon in the system tray.

## Change the rules

The pause length, the shop items and their prices, the fire and the points for other actions are in `settings.js`.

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
