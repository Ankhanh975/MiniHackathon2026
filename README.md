# Click XP Overlay

A Windows desktop overlay that adds a little game-like feedback to everyday computer use. Double-, triple-, and higher left-click combos, typing, scrolling, and switching windows trigger colorful animated XP rewards.

The overlay follows the active application window, stays on top, and lets mouse input pass through to the app underneath.

## Features

- Single left-clicks show a pop-up without XP; left-click combos trigger animated XP rewards.
- Double-click: **10 XP**; triple-click: **25 XP**; each additional click adds **15 XP**.
- Typing: **1 XP per key press**, batched into pop-ups every 150 ms near the text caret (falling back to the mouse position when the app doesn't expose one); modifier-only presses don't count, and shortcut key presses with Ctrl, Alt, or Windows earn a separate **5 XP HOTKEY** pop-up; scrolling: **2 XP** at most once every 350 ms; switching windows: **5 XP**.
- Fireworks celebrate each **100 XP** level milestone earned during an app run.
- Transparent, click-through overlay that follows the active window.
- Python input recorder using `win32api` to detect global mouse, keyboard, and scroll activity.
- Keyboard input is reported only as generic key-press activity; key identities and typed text are not sent or saved.

## Requirements

- Windows 10 or later.
- Node.js and npm.
- Python 3.10 or later.

## Setup

Install the Python input dependency and the Node.js packages:

```powershell
python -m pip install -r requirements.txt
npm install
```

If `python` does not point to the Python installation you want to use, set `PYTHON` to its executable path before launching:

```powershell
$env:PYTHON = "C:\Path\To\python.exe"
```

## Run

```powershell
npm start
```

The Python recorder starts with the app and stops when the app exits.

## Tests

Run the JavaScript tests:

```powershell
npm test
```

Run the Python input-recorder tests:

```powershell
python -m unittest discover -s test -p "test_*.py"
```
