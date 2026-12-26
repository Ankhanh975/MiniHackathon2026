# Word Score

A small panel that turns writing into points, in any app.

1. Type a word and press **Space**. Its number of characters is added to the blue **chips**. The red **multiplier** stays at 1 until you buy an item that raises it.
2. Stop typing for 3 seconds. Chips × multiplier is added to your **score**, and a new round starts.

Click combos, hotkeys, scrolling and switching windows also add [points](../src/README.md) straight to the score.

## Shop

Click **Shop** in the panel to spend your score. Items are kept when you close the app.

| Item | Effect | Price |
| --- | --- | --- |
| Hands | 1 more chip per word for each one you buy | 100, then 1.5 times more each time |
| Streak | The first word in a row adds 0.1 to the multiplier, the second 0.2, and so on, up to 1 per word. A pause ends the streak. | 500 |
| Plasma | Pressing `.` sets chips and multiplier both to their average | 1,000 |
| Even# | 1 more multiplier for every 2 words | 300 |

Plasma balances at the moment you press `.`, so a word like `end.` is added after that, when you press Space.

The Settings tab is empty for now.

## Run

The panel is part of the main app. See the [main README](../README.md).

It opens at the left edge of the screen. Drag it to move it. To reset the score and items or quit the app, right-click the blue and red icon in the system tray.

## Change the rules

The pause length, the shop items and their prices, and the points for other actions are in `settings.js`. The prices are starting values.

## What counts

- Punctuation typed as part of a word counts as characters. Backspace takes characters away.
- Only Space finishes a word. Enter, Tab, arrow keys, shortcuts and switching windows drop the unfinished word, so the length of a password you submit with Enter never appears.
- Holding a key down counts as one character. Pasted text does not count.
- Windows hides typing in apps that run as administrator, so those don't count.

Only the score, the total points earned and your items are saved, in `%APPDATA%\word-score\score.json`. The typing detector reports word lengths and when you press `.`. Which keys you press is never stored or sent.

## Tests

```powershell
node --test word-score/score-game.test.js
python -m unittest discover -s word-score
```
