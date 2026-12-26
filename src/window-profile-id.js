function getWindowProfileId(windowInfo, platform = process.platform) {
  const owner = windowInfo.owner;
  const appIdentity = owner.path || owner.bundleId || owner.name || `process:${owner.processId}`;
  const normalizedAppIdentity = platform === "win32"
    ? appIdentity.toLowerCase()
    : appIdentity;

  return JSON.stringify([
    normalizedAppIdentity,
    windowInfo.owner.processId,
    windowInfo.id,
  ]);
}

module.exports = { getWindowProfileId };
