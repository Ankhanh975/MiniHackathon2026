# Word Score

A Windows desktop overlay that turns writing into points, in any app. Each word you finish with Space adds its length to your chips. When you pause, chips x multiplier is added to your score.

The app is in the `word-score` folder. Its [README](word-score/README.md) explains the rules, how to change them and what is saved.

The `chrome_extension` folder holds a separate test extension for Google Docs. See its [README](chrome_extension/README.md).

## Requirements

- Windows 10 or later
- Node.js and npm
- Python 3.10 or later, with no extra packages

## Set up and run

```powershell
npm install
npm start
```

If `python` does not start the Python you want to use, set its path first:

```powershell
$env:PYTHON = "C:\Path\To\python.exe"
```

To quit, right-click the blue and red icon in the system tray.

## Tests

```powershell
npm test
python -m unittest discover -s word-score
```
