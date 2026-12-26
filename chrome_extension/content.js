(() => {
  const badgeId = "google-docs-extension-test-badge";

  if (document.getElementById(badgeId)) {
    return;
  }

  const badge = document.createElement("div");
  badge.id = badgeId;
  badge.textContent = "Chrome extension is working";
  Object.assign(badge.style, {
    position: "fixed",
    right: "16px",
    bottom: "16px",
    zIndex: "2147483647",
    padding: "10px 14px",
    borderRadius: "8px",
    backgroundColor: "#202124",
    color: "#ffffff",
    font: "14px Arial, sans-serif",
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.3)",
  });

  document.body.appendChild(badge);
})();