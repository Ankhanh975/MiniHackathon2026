# UI Changer

A transparent overlay that rewards double- and triple-clicks with animated XP.

## Planned features
- Hide unwanted UI elements or regions.
- Create shortcuts as on-screen buttons or keyboard shortcuts.

The Windows input recorder uses Python and `win32api` to watch global left clicks and keyboard activity. Keyboard events are generic activity notifications; key identities and typed text are not sent or saved. Double-clicks earn 10 XP and triple-clicks earn 25 XP; each additional click in a combo adds 15 XP.

## Run
```sh
python -m pip install -r requirements.txt
npm install
npm start
```
