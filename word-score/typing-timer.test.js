const assert = require("node:assert/strict");
const test = require("node:test");
const { TypingTimer } = require("./typing-timer");

function startTimer() {
  const timer = { times: 0, now: 1000 };
  const typing = new TypingTimer({ fullMs: 30000, pauseMs: 3000, onFull: () => (timer.times += 1) });
  timer.press = (count, gap) => {
    for (let i = 0; i < count; i += 1) {
      timer.now += gap;
      typing.keyPressed(timer.now);
    }
  };
  timer.reset = () => typing.reset();
  return timer;
}

test("it is full after every 30 seconds of typing", () => {
  const timer = startTimer();
  timer.press(60, 500); // The first key only starts the clock.
  assert.equal(timer.times, 0);
  timer.press(1, 500);
  assert.equal(timer.times, 1);
  timer.press(59, 500);
  assert.equal(timer.times, 1);
  timer.press(1, 500);
  assert.equal(timer.times, 2);
});

test("longer pauses do not count, but the time before them is kept", () => {
  const timer = startTimer();
  timer.press(41, 500);
  timer.press(100, 3001);
  assert.equal(timer.times, 0);
  timer.press(20, 500);
  assert.equal(timer.times, 1);
});

test("reset starts over", () => {
  const timer = startTimer();
  timer.press(60, 500);
  timer.reset();
  timer.press(60, 500);
  assert.equal(timer.times, 0);
  timer.press(1, 500);
  assert.equal(timer.times, 1);
});
