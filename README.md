# Typing Unbounded

A Windows desktop overlay that makes everyday computer use feel like a game. It has two parts:

- **Word score panel** (`word-score`): each word you finish with Space or a period adds its length to your chips. When you pause, chips x multiplier is added to your score. Spend the score in the shop on treasure chests with items that raise chips and multiplier. [Rules and settings](word-score/README.md)
- **Pop-ups** (`src`): click combos, hotkeys, scrolling and switching windows add points straight to the same score. [Points](src/README.md)

The numbers are in `word-score/settings.js`. Typed words are checked in memory against a local English dictionary; text is never saved or transmitted.

## Requirements

- Windows 10 or later
- Node.js and npm
- Python 3.10 or later

## Setup

```powershell
npm install
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

The app uses the Python in `.venv` if there is one, and `python` otherwise. To use a different one, set its path first:

```powershell
$env:PYTHON = "C:\Path\To\python.exe"
```

## Run

```powershell
npm start
```

Drag the panel to move it. To reset the score and items or quit, right-click the blue and red icon in the system tray. **Shop → Settings → Reset everything** also resets the settings.

Open **Shop → Settings** to mute sound effects or change their volume. Both preferences persist locally. Sounds cover key presses, mouse clicks and combos, scrolling, shortcuts, window switches, words, bonuses, scores, purchases, level-ups, startup and reset. Hiding a pop-up leaves its sound enabled. Held keys give one tap and rapid scroll ticks are spaced at least 45 ms apart.

## Tests

```powershell
npm test
python -m unittest discover -s word-score
.venv\Scripts\python.exe -m unittest discover -s test -p "test_*.py"
```
