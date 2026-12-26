# MiniHackathon 2026 overlays

Two separate Windows desktop overlays that make everyday computer use feel like a game.

| App | What it does | Folder | Start it with |
| --- | --- | --- | --- |
| **Word Score** | Each word you finish with Space adds its length to your chips. When you pause, chips x multiplier is added to your score. | `word-score` | `npm start` |
| **Click Gold** | Clicks, typing, hotkeys, scrolling and switching windows earn gold, with pop-ups and a session panel. | `src` | `npm run start:gold` |

Their READMEs have the details: [Word Score](word-score/README.md) and [Click Gold](src/README.md).

## Requirements

- Windows 10 or later
- Node.js and npm
- Python 3.10 or later

## Setup

```powershell
npm install
python -m pip install -r requirements.txt
```

The second command is only needed for Click Gold. Word Score needs no Python packages.

If `python` does not start the Python you want to use, set its path before starting either app:

```powershell
$env:PYTHON = "C:\Path\To\python.exe"
```

## Tests

```powershell
npm test
python -m unittest discover -s word-score
python -m unittest discover -s test -p "test_*.py"
```

The last command tests Click Gold and needs its Python packages.
