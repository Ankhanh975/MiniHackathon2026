const fs = require("node:fs");
const path = require("node:path");

const VENV_PYTHON = path.join(__dirname, "..", ".venv", "Scripts", "python.exe");

// PYTHON wins if it is set, then the project's own .venv, then the default Python.
function getPythonPath(env = process.env, exists = fs.existsSync) {
  return env.PYTHON || (exists(VENV_PYTHON) ? VENV_PYTHON : "python");
}

module.exports = { VENV_PYTHON, getPythonPath };
