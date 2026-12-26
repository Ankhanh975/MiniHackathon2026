// Sounds that are made in code follow the same mute switch and volume as sounds.js.
function createMixer() {
  const toggle = document.getElementById("sound-enabled");
  const volume = document.getElementById("volume");
  const masterVolume = () => (toggle.checked ? Number(volume.value) / 100 : 0);

  const context = new AudioContext();
  const master = new GainNode(context, { gain: masterVolume() });
  // Keeps the loudest moments from distorting.
  master.connect(new DynamicsCompressorNode(context)).connect(context.destination);

  const update = () => master.gain.setTargetAtTime(masterVolume(), context.currentTime, 0.05);
  volume.addEventListener("input", update);
  toggle.addEventListener("change", update);
  return { context, master };
}
