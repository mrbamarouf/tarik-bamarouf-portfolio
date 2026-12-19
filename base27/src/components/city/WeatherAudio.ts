// Thunder uses a quiet, low-pass rumble built locally. No autoplay, external
// sound assets or audio context is created before the first trusted interaction.
let context: AudioContext | undefined;
let volume: GainNode | undefined;
let timer: number | undefined;
let rumble: AudioBufferSourceNode | undefined;
let buffer: AudioBuffer | undefined;
let lastPulse = -Infinity;
let preferAsyncOutput = true;

// Opening a hardware output synchronously can block the first swipe. On
// supported browsers unlock a silent graph in the trusted event and connect
// the default hardware sink asynchronously. No sound is played to unlock it.
function createOutput() {
  const canSelect = preferAsyncOutput && "setSinkId" in AudioContext.prototype;
  if (canSelect) {
    try {
      const silent = new AudioContext({
        sampleRate: 48000,
        sinkId: { type: "none" },
      } as AudioContextOptions);
      const output = silent as AudioContext & { setSinkId(id: string): Promise<void> };
      const activate = () => {
        if (silent.state === "suspended") void silent.resume().catch(() => {});
      };
      const fallback = () => {
        if (context !== silent) return;
        preferAsyncOutput = false;
        void silent.close().catch(() => {});
        context = undefined;
        buffer = undefined;
        volume = undefined;
        try {
          connect(new AudioContext());
        } catch {
          /* Retry on a trusted gesture. */
        }
      };
      void Promise.resolve()
        .then(() => output.setSinkId(""))
        .then(activate, fallback);
      return silent;
    } catch {
      preferAsyncOutput = false;
    }
  }
  return new AudioContext();
}
function connect(next: AudioContext) {
  context = next;
  volume = context.createGain();
  volume.gain.value = 0.16;
  volume.connect(context.destination);
}

// A trusted pointer release or key press is required by browser autoplay
// rules. Keep retrying only until the browser reports a running context.
export function bindWeatherAudio() {
  const events = ["pointerup", "touchend", "click", "keydown"] as const;
  function remove() {
    for (const event of events) window.removeEventListener(event, unlock, true);
  }
  function unlock(event: Event) {
    if (!event.isTrusted || context?.state === "running") return;
    try {
      if (!context) connect(createOutput());
      void context?.resume().catch(() => {});
    } catch {
      /* Audio availability does not affect the city. */
    }
  }
  for (const event of events)
    window.addEventListener(event, unlock, { capture: true, passive: true });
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
  if (!context || !volume || context.state !== "running" || now - lastPulse < 12000) return;
  lastPulse = now;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (document.hidden || !context || !volume || context.state !== "running") return;
    if (!buffer) {
      const rate = context.sampleRate;
      buffer = context.createBuffer(1, Math.round(rate * 3.5), rate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        last = (last + 0.026 * (Math.random() * 2 - 1)) * 0.975;
        data[i] = last * 3.6 * Math.min(1, t / 0.28) * Math.exp(-t * 0.88);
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
