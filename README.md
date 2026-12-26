# Stick Man Productivity Overlay

A minimal Electron overlay for a future stick man productivity app. It follows
the active app window and keeps a separate drawing layer for each app.

## Run

```sh
npm install
npm start
```

Press `Ctrl+Shift+Space` to toggle drawing mode. Drawings are saved per app and
restored when you switch back to that app. The spinning test rectangle remains
visible as an overlay demo.