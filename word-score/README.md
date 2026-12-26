# Word Score

A small panel that turns writing into points, in any app.

1. Type a word and press **Space**. Its number of characters is added to the blue **chips**. The red **multiplier** goes up by 1 only for words in the local English dictionary; an unrecognized word resets the multiplier.
2. Stop typing for 3 seconds. Chips × multiplier is added to your **score**, and a new round starts.

Click combos, hotkeys, scrolling and switching windows also add [points](../src/README.md) straight to the score.

## Run

The panel is part of the main app. See the [main README](../README.md).

It opens at the left edge of the screen. Drag it to move it. To reset the score or quit the app, right-click the blue and red icon in the system tray.

## Change the rules

The pause length, the multiplier rule and the points for other actions are in `settings.js`. "+1 per word" is a placeholder.

## What counts

- Punctuation typed as part of a word counts as characters. Backspace takes characters away.
- Only Space finishes a word. Enter, Tab, arrow keys, shortcuts and switching windows drop the unfinished word, so the length of a password you submit with Enter never appears.
- Holding a key down counts as one character. Pasted text does not count.
- Windows hides typing in apps that run as administrator, so those don't count.

The local dictionary is provided by CMUdict. The current word is held in memory only long enough to check it; only the score is saved, in `%APPDATA%\word-score\score.json`, and typed text is never transmitted.

## Tests

```powershell
node --test word-score/score-game.test.js
python -m unittest discover -s word-score
```
