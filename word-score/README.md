# Word Score

A small overlay that turns writing into points, in any app.

1. Type a word and press **Space**. Its number of characters is added to the blue **chips**, and the red **multiplier** goes up by 1.
2. Stop typing for 3 seconds. Chips × multiplier is added to your **score**, and a new round starts.

## Run

From the project folder, with Node.js packages installed and Python 3.10 or later:

```powershell
npx electron word-score
```

Drag the panel to move it. To reset the score or quit, right-click the blue and red icon in the system tray.

## Change the rules

The pause length and the multiplier rule are in `settings.js`. "+1 per word" is a placeholder.

## What counts

- Punctuation typed as part of a word counts as characters. Backspace takes characters away.
- Only Space finishes a word. Enter, Tab, arrow keys, shortcuts and switching windows drop the unfinished word, so the length of a password you submit with Enter never appears.
- Holding a key down counts as one character. Pasted text does not count.
- Windows hides typing in apps that run as administrator, so those don't count.

Only the score is saved, in `%APPDATA%\word-score\score.json`. Which keys you press is never stored or sent.

## Tests

```powershell
node --test word-score/score-game.test.js
python -m unittest discover -s word-score
```
