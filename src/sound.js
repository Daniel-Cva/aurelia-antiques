let context, volume, hum;
export function sound(on, flight) {
  if (!on) {
    window.speechSynthesis?.cancel();
    context?.suspend();
    return;
  }
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    volume = context.createGain();
    volume.gain.value = 0.11;
    volume.connect(context.destination);
    const buffer = context.createBuffer(
      1,
      context.sampleRate * 3,
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const air = context.createBufferSource();
    air.buffer = buffer;
    air.loop = true;
    hum = context.createBiquadFilter();
    hum.type = "lowpass";
    air.connect(hum).connect(context.destination);
    air.start();
  }
  context.resume();
  hum.frequency.setTargetAtTime(flight ? 185 : 32, context.currentTime, 0.5);
}
export function chime(...tones) {
  if (!context || context.state === "suspended") return;
  tones.forEach((hz, i) => {
    const osc = context.createOscillator(),
      gain = context.createGain(),
      t = context.currentTime + i * 0.18;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    osc.connect(gain).connect(volume);
    osc.start(t);
    osc.stop(t + 1.5);
  });
}
export function say(words) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(words);
  line.lang = "en-US";
  line.rate = 0.97;
  line.voice =
    speechSynthesis
      .getVoices()
      .find((v) => /Zira|Samantha|Aria|Female|Veena/.test(v.name)) || null;
  speechSynthesis.speak(line);
}
