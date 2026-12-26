const assert = require("node:assert/strict");
const test = require("node:test");
const { VENV_PYTHON, getPythonPath } = require("../src/python-path");

test("prefers PYTHON, then the project's .venv, then the default Python", () => {
  const exists = (file) => file === VENV_PYTHON;
  assert.equal(getPythonPath({ PYTHON: "C:\\python.exe" }, exists), "C:\\python.exe");
  assert.equal(getPythonPath({}, exists), VENV_PYTHON);
  assert.equal(getPythonPath({}, () => false), "python");
});
