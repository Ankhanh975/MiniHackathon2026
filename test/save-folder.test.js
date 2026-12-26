const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const { useSaveFolder } = require("../src/save-folder");

function startApp(switches) {
  const paths = { appData: "AppData", userData: path.join("AppData", "typing-unbounded") };
  useSaveFolder({
    commandLine: { hasSwitch: (name) => switches.includes(name) },
    getPath: (name) => paths[name],
    setPath: (name, value) => {
      paths[name] = value;
    },
  });
  return paths.userData;
}

test("saved data stays in the folder from before the app was renamed", () => {
  assert.equal(startApp([]), path.join("AppData", "word-score"));
});

test("a folder given on the command line is used instead", () => {
  assert.equal(startApp(["user-data-dir"]), path.join("AppData", "typing-unbounded"));
});
