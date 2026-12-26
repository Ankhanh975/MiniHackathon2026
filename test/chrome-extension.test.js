const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const extensionPath = path.join(__dirname, "..", "chrome_extension");

test("declares a standalone Manifest V3 extension for Google Docs", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(extensionPath, "manifest.json"), "utf8"),
  );

  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions ?? [], []);
  assert.deepEqual(manifest.content_scripts, [
    {
      matches: ["https://docs.google.com/*"],
      js: ["content.js"],
      run_at: "document_idle",
    },
  ]);
  assert.equal(manifest.action.default_popup, "popup.html");
});

test("adds one visible confirmation badge to the document", () => {
  const elements = new Map();
  const appended = [];
  const document = {
    body: {
      appendChild(element) {
        elements.set(element.id, element);
        appended.push(element);
      },
    },
    createElement() {
      return { style: {} };
    },
    getElementById(id) {
      return elements.get(id) ?? null;
    },
  };
  const source = fs.readFileSync(
    path.join(extensionPath, "content.js"),
    "utf8",
  );

  vm.runInNewContext(source, { document });
  vm.runInNewContext(source, { document });

  assert.equal(appended.length, 1);
  assert.equal(appended[0].textContent, "Chrome extension is working");
  assert.equal(appended[0].style.position, "fixed");
});