const SCORED_DISPLAY_MS = 1200;

const elements = Object.fromEntries(
  ["score", "chips", "multiplier", "message", "pause-bar"].map((id) => [
    id,
    document.getElementById(id),
  ]),
);
let newRoundTimer;
let pauseAnimation;

function show(id, value) {
  const text = value.toLocaleString("en-US");
  elements[id].textContent = text;
  elements[id].classList.toggle("long", id !== "score" && text.length > 5);
}

function bump(id) {
  elements[id].animate(
    [{ transform: "scale(1.18) rotate(-2deg)" }, { transform: "none" }],
    { duration: 220, easing: "ease-out" },
  );
}

function showRound({ chips, multiplier }) {
  clearTimeout(newRoundTimer);
  show("chips", chips);
  show("multiplier", multiplier);
}

function restartPauseBar(pauseMs) {
  pauseAnimation?.cancel();
  pauseAnimation = elements["pause-bar"].animate(
    [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }],
    { duration: pauseMs },
  );
}

window.wordScore.onGameEvent((event) => {
  if (event.type === "typing") {
    restartPauseBar(event.pauseMs);
    return;
  }

  if (event.type === "points") {
    show("score", event.score);
    bump("score");
    return;
  }

  if (event.type === "scored") {
    // Leave the finished round on screen for a moment before clearing it.
    elements.message.textContent = `+${event.points.toLocaleString("en-US")}`;
    show("score", event.score);
    bump("score");
    newRoundTimer = setTimeout(() => {
      showRound(event);
      elements.message.textContent = "";
    }, SCORED_DISPLAY_MS);
    return;
  }

  showRound(event);
  show("score", event.score);
  if (event.type === "word") {
    elements.message.textContent = `+${event.points} chips`;
    bump("chips");
    bump("multiplier");
    restartPauseBar(event.pauseMs);
  } else {
    elements.message.textContent = "";
    pauseAnimation?.cancel();
  }
});
