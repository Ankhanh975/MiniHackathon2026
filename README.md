# Typing Unbounded

A Windows desktop overlay that makes everyday computer use feel like a game. It has two parts:

- **Score panel** (`word-score`): each word you finish with Space or a period adds its length to your chips. When you pause, chips x multiplier is added to your score. Spend the score in the shop on treasure chests with items that raise chips and multiplier. [Rules and settings](word-score/README.md)
- **Pop-ups** (`src`): click combos, hotkeys, scrolling and switching windows add points straight to the same score. [Points](src/README.md)

The numbers are in `word-score/settings.js`. Typed words are checked in memory against a local English dictionary; text is never saved or transmitted.

## AI Usage

We used ChatGPT and OpenAI Codex to brainstorm project ideas, write and test sound feedback for keyboard and mouse events, and prepare the pitch slides, presentation script and demo video. The demo uses scripted inputs and screenshots of the Typing Unbounded interface.

Typing Unbounded runs locally without an AI model or an external AI service. It checks words against CMUdict and calculates points using rules in the application.

## Pre-existing Code & Templates

Before December 26, 2026, the repository contained only a placeholder README and an empty Markdown file. The first application code appeared on December 26. The repository history shows no imported application template.

Typing Unbounded uses the following third-party components.

| Component | Purpose |
| --- | --- |
| [Electron](https://www.electronjs.org/) | Displays the desktop overlay and score panel. |
| [get-windows](https://www.npmjs.com/package/get-windows) | Detects changes to the active window. |
| [pywin32](https://pypi.org/project/pywin32/) | Provides access to Windows input and window APIs. |
| [cmudict](https://pypi.org/project/cmudict/) | Provides the CMU Pronouncing Dictionary for offline word checks. |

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
