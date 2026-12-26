const assert = require("node:assert/strict");
const test = require("node:test");
const { getWindowProfileId } = require("../src/window-profile-id");

function browserWindow(id, processId = 1234, appPath = "C:\\Browser\\browser.exe") {
  return {
    id,
    owner: {
      path: appPath,
      processId,
      name: "Browser",
    },
  };
}

test("separates native windows owned by the same browser process", () => {
  const firstWindow = getWindowProfileId(browserWindow(1001));
  const secondWindow = getWindowProfileId(browserWindow(1002));

  assert.notEqual(firstWindow, secondWindow);
});

test("normalizes Windows app paths without merging distinct windows", () => {
  const firstWindow = getWindowProfileId(
    browserWindow(1001, 1234, "C:\\Browser\\browser.exe"),
    "win32",
  );
  const sameWindow = getWindowProfileId(
    browserWindow(1001, 1234, "c:\\browser\\BROWSER.EXE"),
    "win32",
  );
  const secondWindow = getWindowProfileId(
    browserWindow(1002, 1234, "c:\\browser\\BROWSER.EXE"),
    "win32",
  );

  assert.equal(firstWindow, sameWindow);
  assert.notEqual(firstWindow, secondWindow);
});

test("does not reuse a profile across browser processes", () => {
  const firstProcess = getWindowProfileId(browserWindow(1001, 1234));
  const secondProcess = getWindowProfileId(browserWindow(1001, 5678));

  assert.notEqual(firstProcess, secondProcess);
});
