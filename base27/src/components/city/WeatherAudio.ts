// Thunder uses a quiet, low-pass rumble built locally. No autoplay, external
// sound assets or audio context is created before the visitor enables sound.
let context: AudioContext | undefined;
let volume: GainNode | undefined;
let enabled = false;
let timer: number | undefined;
let rumble: AudioBufferSourceNode | undefined;
export function weatherSoundEnabled() {
  return enabled;
}
export function setWeatherSound(next: boolean) {
  enabled = next;
  if (!next) {
    window.clearTimeout(timer);
    if (volume && context) volume.gain.setTargetAtTime(0, context.currentTime, 0.06);
    return;
  }
  try {
    context ??= new AudioContext();
    volume ??= context.createGain();
    volume.gain.setTargetAtTime(0.16, context.currentTime, 0.08);
    volume.disconnect();
    volume.connect(context.destination);
    void context.resume().catch(() => {});
  } catch {
    enabled = false;
  }
}
export function cancelThunder() {
  window.clearTimeout(timer);
  if (rumble) {
    try {
      rumble.stop();
    } catch {
      /* Already ended. */
    }
    rumble = undefined;
  }
}
export function thunder() {
  if (!enabled || !context || !volume || context.state !== "running") return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (!enabled || document.hidden || !context || !volume || context.state !== "running") return;
    const seconds = 3.5,
      rate = context.sampleRate,
      buffer = context.createBuffer(1, Math.round(rate * seconds), rate),
      data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      last = (last + 0.026 * (Math.random() * 2 - 1)) * 0.975;
      data[i] = last * 3.6 * Math.min(1, t / 0.28) * Math.exp(-t * 0.88);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    rumble = source;
    source.onended = () => {
      if (rumble === source) rumble = undefined;
      source.disconnect();
      filter.disconnect();
    };
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 110;
    source.connect(filter);
    filter.connect(volume);
    source.start();
  }, 1700);
}
