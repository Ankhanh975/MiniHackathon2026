// The sound of the fire, made in code: a roar with crackles, and a bass that
// gets deeper and stronger at each fire level.
const setFireSound = (() => {
  // By fire level. The bass is a frequency in Hz.
  const LEVELS = [
    { roar: 0, bright: 300, bass: 82, bassGain: 0, crackles: 0 },
    { roar: 0.1, bright: 350, bass: 82, bassGain: 0.1, crackles: 3 },
    { roar: 0.15, bright: 450, bass: 69, bassGain: 0.18, crackles: 5 },
    { roar: 0.2, bright: 600, bass: 58, bassGain: 0.28, crackles: 7 },
    { roar: 0.26, bright: 800, bass: 49, bassGain: 0.4, crackles: 10 },
    { roar: 0.32, bright: 1100, bass: 41, bassGain: 0.55, crackles: 14 },
  ];
  const FADE_SECONDS = 0.25;
  const toggle = document.getElementById("sound-enabled");
  const volume = document.getElementById("volume");
  let parts;
  let level = 0;
  let crackleTimer;
  let suspendTimer;

  function masterVolume() {
    return toggle.checked ? Number(volume.value) / 100 : 0;
  }

  function createParts() {
    const context = new AudioContext();
    const master = new GainNode(context, { gain: masterVolume() });
    // Keeps the loudest level from distorting.
    master.connect(new DynamicsCompressorNode(context)).connect(context.destination);

    // Four seconds of noise with little treble, played in a loop.
    const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i += 1) {
      last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.02;
      samples[i] = last * 6;
    }
    const roarSource = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const roarFilter = new BiquadFilterNode(context, { type: "lowpass", frequency: 300 });
    const roar = new GainNode(context, { gain: 0 });
    roarSource.connect(roarFilter).connect(roar).connect(master);
    roarSource.start();

    // The sawtooth's overtones keep the bass audible on small speakers.
    const bass = new GainNode(context, { gain: 0 });
    const bassFilter = new BiquadFilterNode(context, { type: "lowpass", frequency: 180 });
    const tones = ["sine", "sawtooth"].map((type) => {
      const tone = new OscillatorNode(context, { type, frequency: LEVELS[1].bass });
      tone.connect(bassFilter);
      tone.start();
      return tone;
    });
    bassFilter.connect(bass).connect(master);
    // A slow flutter makes the bass rumble instead of hum.
    const flutter = new OscillatorNode(context, { frequency: 5.5 });
    const flutterDepth = new GainNode(context, { gain: 0 });
    flutter.connect(flutterDepth).connect(bass.gain);
    flutter.start();

    return { context, master, noise, roar, roarFilter, bass, tones, flutterDepth };
  }

  function crackle() {
    const { context, master, noise } = parts;
    const length = 0.01 + Math.random() * 0.03;
    const source = new AudioBufferSourceNode(context, { buffer: noise, playbackRate: 6 });
    const filter = new BiquadFilterNode(context, {
      type: "bandpass",
      frequency: 1500 + Math.random() * 3000,
    });
    const gain = new GainNode(context, { gain: 0.5 + Math.random() });
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + length);
    source.connect(filter).connect(gain).connect(master);
    source.start(0, Math.random() * 3, length);
    source.stop(context.currentTime + length);
    scheduleCrackle();
  }

  function scheduleCrackle() {
    clearTimeout(crackleTimer);
    if (level > 0) {
      crackleTimer = setTimeout(crackle, (Math.random() * 2000) / LEVELS[level].crackles);
    }
  }

  function updateVolume() {
    parts?.master.gain.setTargetAtTime(masterVolume(), parts.context.currentTime, 0.05);
  }
  volume.addEventListener("input", updateVolume);
  toggle.addEventListener("change", updateVolume);

  return (newLevel) => {
    newLevel = Math.min(newLevel, LEVELS.length - 1);
    if (newLevel === level) {
      return;
    }
    level = newLevel;
    parts ??= createParts();
    const { context, roar, roarFilter, bass, tones, flutterDepth } = parts;
    clearTimeout(suspendTimer);
    if (level > 0) {
      context.resume();
    } else {
      // Uses no audio while nothing burns.
      suspendTimer = setTimeout(() => context.suspend(), FADE_SECONDS * 6000);
    }
    const sound = LEVELS[level];
    const fade = (param, value) =>
      param.setTargetAtTime(value, context.currentTime, FADE_SECONDS);
    fade(roar.gain, sound.roar);
    fade(roarFilter.frequency, sound.bright);
    fade(bass.gain, sound.bassGain);
    fade(flutterDepth.gain, sound.bassGain * 0.3);
    if (level > 0) {
      tones.forEach((tone) => fade(tone.frequency, sound.bass));
    }
    scheduleCrackle();
  };
})();
