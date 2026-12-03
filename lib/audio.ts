/**
 * Procedural Web Audio — no audio files. Muted by default; the AudioContext is
 * only created after the user turns sound on (a user gesture), so browsers
 * never block it and nothing plays unexpectedly.
 */
export type Sfx = "scanStart" | "decode" | "achievement" | "warp" | "ui" | "jump";

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  staticGain: GainNode;
  humGain: GainNode;
  humOsc: OscillatorNode;
  humFilter: BiquadFilterNode;
  masterFilter: BiquadFilterNode;
}

let engine: Engine | null = null;
let enabled = false;

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 1234567;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  return buf;
}

function create(): Engine | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = 0;
  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = "lowpass";
  masterFilter.frequency.value = 18000;
  master.connect(masterFilter).connect(ctx.destination);

  // radio static: looping noise through a band-pass, level follows signal corruption
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 2);
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2400;
  band.Q.value = 0.7;
  const staticGain = ctx.createGain();
  staticGain.gain.value = 0.05;
  noise.connect(band).connect(staticGain).connect(master);
  noise.start();

  // engine hum
  const humOsc = ctx.createOscillator();
  humOsc.type = "sawtooth";
  humOsc.frequency.value = 48;
  const humFilter = ctx.createBiquadFilter();
  humFilter.type = "lowpass";
  humFilter.frequency.value = 220;
  const humGain = ctx.createGain();
  humGain.gain.value = 0.0;
  humOsc.connect(humFilter).connect(humGain).connect(master);
  humOsc.start();

  return { ctx, master, staticGain, humGain, humOsc, humFilter, masterFilter };
}

export function setAudioEnabled(on: boolean): void {
  enabled = on;
  if (on && !engine) engine = create();
  if (!engine) return;
  if (on && engine.ctx.state === "suspended") void engine.ctx.resume();
  engine.master.gain.setTargetAtTime(on ? 0.6 : 0, engine.ctx.currentTime, 0.15);
}

let dilation = 0;

/**
 * Time dilation at the event horizon: everything slows, drops in pitch and
 * goes muffled (0 = normal, 1 = frozen at the horizon).
 */
export function setTimeDilation(w: number): void {
  dilation = w;
  if (!engine || !enabled) return;
  const t = engine.ctx.currentTime;
  engine.masterFilter.frequency.setTargetAtTime(18000 * Math.pow(1 - w, 3) + 120, t, 0.2);
}

/** Called every frame from the HUD loop with the current game state. */
export function updateAudio(signal: number, speed: number, boosting: boolean): void {
  if (!engine || !enabled) return;
  const t = engine.ctx.currentTime;
  // static fades as the signal is restored (signal: 0..1)
  engine.staticGain.gain.setTargetAtTime(0.012 + (1 - signal) * 0.07, t, 0.3);
  const s = Math.min(speed / 210, 1);
  engine.humGain.gain.setTargetAtTime(0.02 + s * 0.06, t, 0.1);
  engine.humOsc.frequency.setTargetAtTime((42 + s * 50 + (boosting ? 18 : 0)) * (1 - dilation * 0.6), t, 0.15);
  engine.humFilter.frequency.setTargetAtTime(160 + s * 700, t, 0.15);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number, endFreq?: number) {
  if (!engine) return;
  const { ctx, master } = engine;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(master);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function sfx(name: Sfx): void {
  if (!engine || !enabled) return;
  const t = engine.ctx.currentTime;
  switch (name) {
    case "scanStart":
      tone(320, t, 1.6, "sine", 0.05, 1280);
      break;
    case "decode":
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.07, 0.4, "triangle", 0.08));
      break;
    case "achievement":
      tone(880, t, 0.15, "square", 0.04);
      tone(1318.5, t + 0.12, 0.3, "square", 0.04);
      break;
    case "warp":
      tone(60, t, 3.5, "sawtooth", 0.12, 900);
      tone(90, t + 0.3, 3, "sine", 0.1, 2400);
      break;
    case "ui":
      tone(660, t, 0.06, "sine", 0.04);
      break;
    case "jump":
      tone(55, t, 2.6, "sine", 0.1, 140);
      tone(110, t + 0.15, 2.2, "triangle", 0.035, 70);
      break;
  }
}
