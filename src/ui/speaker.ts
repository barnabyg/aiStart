/** Plays the sounds of one cut-scene. All of it is made in the browser, so there are no recordings to load. */
import { clamp, noise } from "./iso.ts";
import type { Sound } from "./sounds.ts";

/** Seconds. A sound that can't start within this of its moment has missed it. */
const LATE = 0.12;

export class Speaker {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private waiting: Sound[] = [];
  private readonly sounds: Sound[];

  constructor(sounds: Sound[], on: boolean) {
    this.sounds = sounds;
    document.addEventListener("visibilitychange", this.hush);
    this.turn(on);
  }

  /** Turned on part of the way through a scene, it picks up whatever is still going on. */
  turn(on: boolean) {
    this.close();
    if (!on || !this.sounds.length) return;
    this.waiting = [...this.sounds];
    // A device with no way to make a sound still gets its scene.
    try {
      this.ctx = new AudioContext();
      this.out = room(this.ctx);
      if (document.hidden) this.hush();
    } catch { this.close(); }
  }

  /** Starts whatever is due by `time`. The scene keeps the time, so a scene that pauses takes its sound with it. */
  reach(time: number) {
    const { ctx, out } = this;
    // Browsers keep a page silent until the first click. Nothing is used up in the meantime.
    if (!ctx || !out || ctx.state !== "running") return;
    this.waiting = this.waiting.filter((s) => {
      if (s.at > time) return true;
      const late = time - s.at, left = s.lasts - late;
      if (late <= LATE) play(ctx, out, s, ctx.currentTime);
      else if (s.held && left > 0.5) play(ctx, out, { ...s, lasts: left }, ctx.currentTime);
      return false;
    });
  }

  stop() {
    document.removeEventListener("visibilitychange", this.hush);
    this.close();
  }

  private hush = () => {
    // Refused if it has just been closed, which is as quiet as it gets.
    void (document.hidden ? this.ctx?.suspend() : this.ctx?.resume())?.catch(() => {});
  };

  private close() {
    const { ctx, out } = this;
    this.ctx = this.out = null;
    if (!ctx) return;
    // Cut off dead, it would click.
    out?.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => void ctx.close().catch(() => {}), 150);
  }
}

const hisses = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Two seconds of noise, which every hiss takes a piece of. */
function hissFor(ctx: BaseAudioContext): AudioBuffer {
  let buffer = hisses.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    hisses.set(ctx, buffer);
  }
  return buffer;
}

/** Somewhere for the sounds to happen: a little echo, and a limit on how loud they get when they pile up. */
export function room(ctx: BaseAudioContext): GainNode {
  const way = ctx.createGain(), echo = ctx.createConvolver(), wet = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  const tail = ctx.createBuffer(2, ctx.sampleRate * 0.7, ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const samples = tail.getChannelData(side);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 4;
  }
  echo.buffer = tail;
  wet.gain.value = 0.22;
  way.connect(limit);
  way.connect(echo).connect(wet).connect(limit);
  limit.connect(ctx.destination);
  return way;
}

/** Plays one sound into `out`, starting at `when` on the context's own clock. */
export function play(ctx: BaseAudioContext, out: AudioNode, s: Sound, when: number) {
  const end = when + s.lasts;
  const level = ctx.createGain(), g = level.gain;
  g.setValueAtTime(0, when);
  if (s.held) {
    const edge = Math.min(0.25, s.lasts * 0.3);
    g.linearRampToValueAtTime(s.loud, when + edge);
    g.setValueAtTime(s.loud, end - edge);
    g.linearRampToValueAtTime(0, end);
  } else {
    g.linearRampToValueAtTime(s.loud, when + 0.004);
    g.exponentialRampToValueAtTime(0.0005, end);
  }
  const start = (node: AudioScheduledSourceNode, ...offset: number[]) => {
    (node as AudioBufferSourceNode).start(when, ...offset);
    node.stop(end + 0.02);
  };
  let last: AudioNode = level;
  if (s.flutter) {
    const gate = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain();
    gate.gain.value = depth.gain.value = 0.5;
    beat.frequency.value = s.flutter;
    beat.connect(depth).connect(gate.gain);
    start(beat);
    last = level.connect(gate);
  }
  last.connect(out);

  const slide = (p: AudioParam, from: number, to = from) => {
    p.setValueAtTime(from, when);
    if (to !== from) p.exponentialRampToValueAtTime(to, end);
  };
  /** Goes through each value in turn, evenly spaced. */
  const through = (p: AudioParam, values: number[]) => values.forEach((v, i) =>
    (i ? p.linearRampToValueAtTime(v, when + (s.lasts * i) / (values.length - 1)) : p.setValueAtTime(v, when)));

  if (s.kind === "tone") {
    const source = ctx.createOscillator();
    source.type = s.wave;
    slide(source.frequency, s.pitch, s.to);
    source.connect(level);
    start(source);
  } else if (s.kind === "hiss") {
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), makeup = ctx.createGain();
    source.buffer = hissFor(ctx);
    source.loop = true;
    band.type = "bandpass";
    band.Q.value = s.narrow;
    slide(band.frequency, s.pitch, s.to);
    // The lower and narrower the band, the less of the noise gets through. This makes up for it, so that `loud` means the same for all of them.
    makeup.gain.value = clamp(Math.sqrt((s.narrow * 4000) / s.pitch), 1, 4);
    source.connect(band).connect(makeup).connect(level);
    start(source, noise(s.at * 10 + s.pitch) * 1.5);
  } else {
    // A buzz, through the two bands that tell one vowel from another.
    const source = ctx.createOscillator();
    source.type = "sawtooth";
    through(source.frequency, s.pitches);
    for (const [shut, open, strength] of [[320, 950, 1], [1100, 2100, 0.6]] as const) {
      const band = ctx.createBiquadFilter(), part = ctx.createGain();
      band.type = "bandpass";
      band.Q.value = 4;
      through(band.frequency, s.mouth.map((o) => shut + (open - shut) * clamp(o)));
      part.gain.value = strength;
      source.connect(band).connect(part).connect(level);
    }
    start(source);
  }
}
