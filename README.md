# Click Gold Overlay

A Windows desktop overlay that adds a little game-like feedback to everyday computer use. Double-, triple-, and higher left-click combos, typing, scrolling, and switching windows trigger colorful animated gold rewards.

The overlay follows the active application window, stays on top, and lets mouse input pass through to the app underneath.

## Features

- Single left-clicks show a pop-up without gold; left-click combos trigger animated gold rewards.
- Double-click: **10 gold**; triple-click: **25 gold**; each additional click adds **15 gold**.
- Typing: **1 gold per key press**, batched into pop-ups every 150 ms near the text caret (falling back to the mouse position when the app doesn't expose one); modifier-only presses don't count, and shortcut key presses with Ctrl, Alt, or Windows earn a separate **5 GOLD HOTKEY** pop-up; scrolling: **2 gold per scroll event**, combined into **SCROLL COMBO** pop-ups in 350 ms batches; switching windows: **5 gold**.
- Fireworks celebrate each **100 gold** level milestone earned during an app run.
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
