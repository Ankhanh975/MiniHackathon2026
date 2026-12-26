// The sounds of the treasure chest, made in code: a tune that climbs while the
// items flash past, a tick for each item, and a fanfare that is longer for
// rarer items.
const chestSound = (() => {
  const NOTE_SECONDS = 0.115;
  // Steps above the start note. Each group of 8 notes starts 2 steps higher.
  const TUNE = [0, 4, 7, 12, 7, 12, 16, 12];
  const FANFARES = {
    common: [[0, 4, 7]],
    rare: [[0], [4], [7], [12, 16, 19]],
    legendary: [[0], [0], [0], [5, 9], [7, 11], [12, 16, 19], [14, 17, 21], [16, 19, 24, 28]],
  };
  let mixer;
  let tuneBus;

  const frequency = (step) => 261.63 * 2 ** (step / 12);

  function mix() {
    mixer ??= createMixer();
    mixer.context.resume();
    return mixer;
  }

  function note(output, { step, at, seconds, type = "square", gain = 0.12 }) {
    const { context } = mixer;
    const tone = new OscillatorNode(context, { type, frequency: frequency(step) });
    const envelope = new GainNode(context, { gain: 0 });
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(gain, at + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    tone.connect(envelope).connect(output);
    tone.start(at);
    tone.stop(at + seconds);
  }

  function noise(output, { at, seconds, from, to, gain }) {
    const { context } = mixer;
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = Math.random() * 2 - 1;
    }
    const source = new AudioBufferSourceNode(context, { buffer });
    const filter = new BiquadFilterNode(context, { type: "bandpass", frequency: from, Q: 1.5 });
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    const envelope = new GainNode(context, { gain });
    envelope.gain.setValueAtTime(gain, at);
    envelope.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    source.connect(filter).connect(envelope).connect(output);
    source.start(at);
  }

  return {
    startTune(seconds) {
      const { context, master } = mix();
      tuneBus = new GainNode(context);
      tuneBus.connect(master);
      const start = context.currentTime + 0.03;
      for (let i = 0; i * NOTE_SECONDS < seconds; i += 1) {
        const at = start + i * NOTE_SECONDS;
        const lift = Math.floor(i / 8) * 2;
        const progress = (i * NOTE_SECONDS) / seconds;
        note(tuneBus, { step: TUNE[i % 8] + lift, at, seconds: 0.16, gain: 0.05 + 0.07 * progress });
        if (i % 2 === 0) {
          note(tuneBus, { step: lift - 24, at, seconds: 0.2, type: "triangle", gain: 0.3 });
        }
        if (i % 4 === 2) {
          noise(tuneBus, { at, seconds: 0.06, from: 6000, to: 4000, gain: 0.15 });
        }
      }
    },
    // The lid flies open.
    pop() {
      const { context } = mix();
      noise(tuneBus, { at: context.currentTime, seconds: 0.35, from: 300, to: 3000, gain: 0.7 });
    },
    tick(progress) {
      const { context } = mix();
      const step = 12 + progress * 12;
      note(tuneBus, { step, at: context.currentTime, seconds: 0.04, type: "triangle", gain: 0.25 });
    },
    stopTune() {
      tuneBus?.gain.setTargetAtTime(0, mixer.context.currentTime, 0.02);
    },
    reveal(tier) {
      const { context, master } = mix();
      const start = context.currentTime + 0.02;
      const chords = FANFARES[tier];
      chords.forEach((chord, i) => {
        const last = i === chords.length - 1;
        for (const step of chord) {
          const at = start + i * 0.12;
          note(master, { step, at, seconds: last ? 0.5 + chords.length * 0.12 : 0.18, gain: 0.11 });
          note(master, { step: step - 12, at, seconds: last ? 0.8 : 0.18, type: "triangle", gain: 0.16 });
        }
      });
      if (tier !== "common") {
        noise(master, { at: start, seconds: 0.7, from: 200, to: 60, gain: 0.9 });
      }
      if (tier === "legendary") {
        // Glitter on top of the last chord.
        for (let i = 0; i < 14; i += 1) {
          const step = 24 + [0, 4, 7, 11, 12][i % 5] + Math.floor(i / 5) * 5;
          note(master, { step, at: start + 0.9 + i * 0.07, seconds: 0.25, type: "sine", gain: 0.1 });
        }
      }
    },
  };
})();
