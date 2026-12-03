/**
 * Procedural Web Audio — an original ambient score with no audio files.
 * Muted by default; the AudioContext is only created after the user turns
 * sound on (a user gesture), so nothing plays unexpectedly.
 *
 * Graph:
 *   drone (organ-like partials) ─┬─ dry ──────────────┐
 *                                └─ reverb (convolver)┤
 *   rumble (brown noise + sub) ──────────────────────┤
 *   cockpit hum + engine ────────────────────────────┤
 *   static ──────────────────────────────────────────┤
 *   cues (scan, decode, warp…) ─┬─ dry ───────────────┤
 *                               └─ reverb             ┴─ master → horizon low-pass → limiter → out
 */
export type Sfx = "scanStart" | "decode" | "achievement" | "warp" | "ui" | "jump";

export interface AudioFrame {
  /** 0..1 fraction of the signal restored */
  signal: number;
  speed: number;
  boosting: boolean;
  /** 0..1 how close the ship is to a massive body */
  proximity: number;
  /** 0..1 autopilot warp intensity */
  travelWarp: number;
}

interface Voice {
  osc: OscillatorNode[];
  gain: GainNode;
}

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  horizon: BiquadFilterNode;
  reverbIn: GainNode;
  drone: GainNode;
  droneFilter: BiquadFilterNode;
  voices: Voice[];
  rumble: GainNode;
  sub: OscillatorNode;
  staticGain: GainNode;
  engineGain: GainNode;
  engineOsc: OscillatorNode;
  engineFilter: BiquadFilterNode;
  allOscillators: OscillatorNode[];
}

/** Two slowly alternating voicings (Hz), built from drawbar-like partials. */
const VOICINGS: number[][] = [
  [55, 82.41, 110, 130.81, 164.81], // A1 E2 A2 C3 E3
  [43.65, 87.31, 110, 130.81, 174.61], // F1 F2 A2 C3 F3
];
const VOICE_SECONDS = 38;

let engine: Engine | null = null;
let enabled = false;
let dilation = 0;
let voicing = 0;
let lastSwap = 0;

function noiseBuffer(ctx: AudioContext, seconds: number, brown = false): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 1234567;
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    const white = (seed / 2147483647) * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  return buf;
}

/** Long, dark stereo tail for the reverb (exponentially decaying noise). */
function impulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let seed = 99 + c * 7;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      const n = (seed / 2147483647) * 2 - 1;
      d[i] = n * Math.pow(1 - i / len, 3.2);
    }
  }
  return buf;
}

function create(): Engine | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  const allOscillators: OscillatorNode[] = [];

  // master chain
  const master = ctx.createGain();
  master.gain.value = 0;
  const horizon = ctx.createBiquadFilter();
  horizon.type = "lowpass";
  horizon.frequency.value = 18000;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 6;
  master.connect(horizon).connect(limiter).connect(ctx.destination);

  // reverb bus
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 6.5);
  const reverbIn = ctx.createGain();
  const reverbOut = ctx.createGain();
  reverbOut.gain.value = 0.7;
  reverbIn.connect(reverb).connect(reverbOut).connect(master);

  // drone: organ-like voices (fundamental + octave + fifth, slightly detuned)
  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = "lowpass";
  droneFilter.frequency.value = 600;
  droneFilter.Q.value = 0.4;
  const drone = ctx.createGain();
  drone.gain.value = 0.02;
  droneFilter.connect(drone);
  drone.connect(master);
  drone.connect(reverbIn);
  const voices: Voice[] = VOICINGS[0].map((f, i) => {
    const gain = ctx.createGain();
    gain.gain.value = 0.16 / (1 + i * 0.35);
    const partials = [1, 2, 3].map((mult, k) => {
      const o = ctx.createOscillator();
      o.type = k === 0 ? "triangle" : "sine";
      o.frequency.value = f * mult;
      o.detune.value = (k - 1) * 4 + (i % 2 ? 3 : -3);
      const pg = ctx.createGain();
      pg.gain.value = [1, 0.35, 0.18][k];
      o.connect(pg).connect(gain);
      o.start();
      allOscillators.push(o);
      return o;
    });
    gain.connect(droneFilter);
    return { osc: partials, gain };
  });
  // slow breathing of the filter
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.035;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 260;
  lfo.connect(lfoDepth).connect(droneFilter.frequency);
  lfo.start();

  // rumble near massive bodies: brown noise + sub sine
  const brown = ctx.createBufferSource();
  brown.buffer = noiseBuffer(ctx, 4, true);
  brown.loop = true;
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = "lowpass";
  rumbleFilter.frequency.value = 90;
  const rumble = ctx.createGain();
  rumble.gain.value = 0;
  brown.connect(rumbleFilter).connect(rumble).connect(master);
  brown.start();
  const sub = ctx.createOscillator();
  sub.frequency.value = 31;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.5;
  sub.connect(subGain).connect(rumble);
  sub.start();
  allOscillators.push(sub);

  // radio static (signal corruption)
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 2);
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2400;
  band.Q.value = 0.7;
  const staticGain = ctx.createGain();
  staticGain.gain.value = 0;
  noise.connect(band).connect(staticGain).connect(master);
  noise.start();

  // cockpit hum + engine
  const hum = ctx.createOscillator();
  hum.frequency.value = 60;
  const humGain = ctx.createGain();
  humGain.gain.value = 0.006;
  hum.connect(humGain).connect(master);
  hum.start();
  allOscillators.push(hum);
  const engineOsc = ctx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 42;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 160;
  const engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(master);
  engineOsc.start();
  allOscillators.push(engineOsc);

  return {
    ctx,
    master,
    horizon,
    reverbIn,
    drone,
    droneFilter,
    voices,
    rumble,
    sub,
    staticGain,
    engineGain,
    engineOsc,
    engineFilter,
    allOscillators,
  };
}

export function setAudioEnabled(on: boolean): void {
  enabled = on;
  if (on && !engine) engine = create();
  if (!engine) return;
  if (on && engine.ctx.state === "suspended") void engine.ctx.resume();
  engine.master.gain.setTargetAtTime(on ? 0.7 : 0, engine.ctx.currentTime, 0.4);
}

/**
 * Time dilation at the event horizon: everything slows, drops an octave and
 * goes muffled toward silence (0 = normal, 1 = frozen at the horizon).
 */
export function setTimeDilation(w: number): void {
  dilation = w;
  if (!engine || !enabled) return;
  const t = engine.ctx.currentTime;
  engine.horizon.frequency.setTargetAtTime(18000 * Math.pow(1 - w, 3) + 80, t, 0.25);
  for (const o of engine.allOscillators) o.detune.setTargetAtTime(-1200 * w, t, 0.4);
}

/** Called every frame from the HUD loop. */
export function updateAudio(f: AudioFrame): void {
  if (!engine || !enabled) return;
  const e = engine;
  const t = e.ctx.currentTime;

  // drone: near-silence in open space, swelling near massive bodies
  e.drone.gain.setTargetAtTime(0.018 + f.proximity * 0.075 + f.travelWarp * 0.02, t, 1.5);
  e.droneFilter.frequency.setTargetAtTime(420 + f.proximity * 700 + f.signal * 300, t, 2);
  // slow chord drift between the two voicings
  if (t - lastSwap > VOICE_SECONDS) {
    lastSwap = t;
    voicing = (voicing + 1) % VOICINGS.length;
    e.voices.forEach((v, i) =>
      v.osc.forEach((o, k) => o.frequency.setTargetAtTime(VOICINGS[voicing][i] * (k + 1), t, 6)),
    );
  }

  e.rumble.gain.setTargetAtTime(f.proximity * f.proximity * 0.28 + f.travelWarp * 0.12, t, 0.8);
  e.staticGain.gain.setTargetAtTime((1 - f.signal) * 0.025, t, 0.6);

  const s = Math.min(f.speed / 210, 1);
  e.engineGain.gain.setTargetAtTime(0.008 + s * 0.035 + (f.boosting ? 0.015 : 0), t, 0.15);
  e.engineOsc.frequency.setTargetAtTime((40 + s * 46 + (f.boosting ? 16 : 0)) * (1 - dilation * 0.5), t, 0.2);
  e.engineFilter.frequency.setTargetAtTime(140 + s * 600, t, 0.2);
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  endFreq?: number,
  wet = 0.6,
) {
  if (!engine) return;
  const { ctx, master, reverbIn } = engine;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  o.detune.value = -1200 * dilation;
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + Math.min(0.02, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(master);
  if (wet > 0) {
    const send = ctx.createGain();
    send.gain.value = wet;
    g.connect(send).connect(reverbIn);
  }
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function sfx(name: Sfx): void {
  if (!engine || !enabled) return;
  const t = engine.ctx.currentTime;
  switch (name) {
    case "scanStart":
      // soft rising sonar sweep
      tone(240, t, 1.6, "sine", 0.035, 960, 0.5);
      tone(480, t + 0.05, 1.5, "sine", 0.012, 1920, 0.5);
      break;
    case "decode":
      // bell-like: inharmonic partials, long reverb tail
      [523.25, 1318.5, 2093].forEach((f, i) => tone(f, t + i * 0.012, 2.4 - i * 0.6, "sine", 0.05 / (i + 1), undefined, 0.9));
      [659.25, 783.99].forEach((f, i) => tone(f, t + 0.18 + i * 0.12, 1.8, "sine", 0.03, undefined, 0.9));
      break;
    case "achievement":
      tone(880, t, 0.9, "sine", 0.03, undefined, 0.8);
      tone(1318.5, t + 0.14, 1.1, "sine", 0.025, undefined, 0.8);
      break;
    case "warp":
      // the gate: a slow, deep swell
      tone(41, t, 6, "sine", 0.12, 27, 0.8);
      tone(82, t + 0.5, 5, "triangle", 0.03, 55, 0.9);
      break;
    case "ui":
      tone(660, t, 0.08, "sine", 0.02, undefined, 0.2);
      break;
    case "jump":
      tone(55, t, 2.8, "sine", 0.08, 150, 0.6);
      tone(110, t + 0.15, 2.4, "triangle", 0.025, 75, 0.7);
      break;
  }
}
