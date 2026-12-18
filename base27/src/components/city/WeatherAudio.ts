// Thunder uses a quiet, low-pass rumble built locally. No autoplay, external
// sound assets or audio context is created before the first trusted interaction.
let context: AudioContext | undefined;
let volume: GainNode | undefined;
let timer: number | undefined;
let rumble: AudioBufferSourceNode | undefined;
let buffer: AudioBuffer | undefined;
let lastPulse = -Infinity;

// A trusted pointer release or key press is required by browser autoplay
// rules. Keep retrying only until the browser reports a running context.
export function bindWeatherAudio() {
  const events = ["pointerup", "touchend", "click", "keydown"] as const;
  function remove() { for (const event of events) window.removeEventListener(event, unlock, true); }
  function unlock(event: Event) {
    if (!event.isTrusted) return;
    try {
      if (!context) {
        context = new AudioContext();
        volume = context.createGain();
        volume.gain.value = .16;
        volume.connect(context.destination);
      }
      if (context.state === "running") remove();
      else void context.resume().then(() => { if (context?.state === "running") remove(); }).catch(() => {});
    } catch { /* Audio availability does not affect the city. */ }
  }
  if (context?.state !== "running") for (const event of events) window.addEventListener(event, unlock, { capture:true, passive:true });
  return remove;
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
export function thunder(now: number) {
  if (!context || !volume || context.state !== "running" || now-lastPulse<12000) return;
  lastPulse=now;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (document.hidden || !context || !volume || context.state !== "running") return;
    if (!buffer) {
      const rate=context.sampleRate;
      buffer=context.createBuffer(1,Math.round(rate*3.5),rate);
      const data=buffer.getChannelData(0);
      let last=0;
      for(let i=0;i<data.length;i++){
        const t=i/rate;
        last=(last+.026*(Math.random()*2-1))*.975;
        data[i]=last*3.6*Math.min(1,t/.28)*Math.exp(-t*.88);
      }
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
  }, 1100);
}
