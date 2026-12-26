# Pop-ups

A transparent layer over all screens that shows animated pop-ups for what you do. Clicks pass through it to the app underneath. The points go straight to the score in the [word score panel](../word-score/README.md), without the multiplier.

| Action | Points |
| --- | --- |
| Single click | None, only a pop-up |
| Double-click | 10 |
| Triple-click | 25, and 15 more for each extra click |
| Hotkey with Ctrl, Alt or Windows | 5 |
| Scrolling | 2 per wheel step, combined into one pop-up every 350 ms |
| Switching windows | 5 |

Ordinary typing has no pop-up, because it already scores through words. Fireworks show each time you have earned another 1,000 points in total. Buying items does not lower that total.

To change these numbers, edit `rewards` and `pointsPerLevel` in [settings.js](../word-score/settings.js) and restart the app.

`input_recorder.py` detects clicks, scrolling and hotkeys. It never reports which keys were pressed.
