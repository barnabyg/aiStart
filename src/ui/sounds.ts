/**
 * What the cut-scenes sound like. Everything is made from three kinds of sound, listed as data beside
 * the scene that's making the noise, so that both keep the same time. `speaker.ts` plays them.
 */
import { noise } from "./iso.ts";

interface Heard {
  /** Seconds since the scene began. */
  at: number;
  lasts: number;
  /** 0 to 1. */
  loud: number;
  /** Swells and carries on, instead of being struck and dying away. */
  held?: boolean;
  /** How many times a second it comes and goes. */
  flutter?: number;
}
export type Sound = Heard & (
  /** A steady pitch, in hertz, or one that slides to another. */
  | { kind: "tone"; wave: OscillatorType; pitch: number; to?: number }
  /** Noise around a pitch. The narrower it is, the more it whistles. */
  | { kind: "hiss"; pitch: number; to?: number; narrow: number }
  /** A throat: the pitches it goes through, and how open the mouth is at each, 0 to 1. */
  | { kind: "voice"; pitches: number[]; mouth: number[] }
);

const range = (n: number) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => i);
/** When something that happens every `every` seconds does so, starting at `from` and stopping short of `until`. */
const beats = (from: number, until: number, every: number) => range(Math.ceil((until - from) / every - 1e-6)).map((i) => from + i * every);

/** How long something let go with `Iso.drop` takes to land. */
export const LANDS_AFTER = 0.36;

// --- Things -----------------------------------------------------------------------------

/** Something lands. 1 is a crate; a server rack is about 2. */
export const thud = (at: number, size = 1, loud = 0.5): Sound[] => [
  { kind: "tone", wave: "sine", at, lasts: 0.16 + size * 0.09, loud, pitch: 190 / size ** 0.5, to: 48 },
  { kind: "hiss", at, lasts: 0.07 + size * 0.03, loud: loud * 0.4, pitch: 520 / size ** 0.5, narrow: 0.8 },
];
/** A small, hard knock. Higher is smaller. */
export const tap = (at: number, pitch = 1500, loud = 0.3): Sound[] => [{ kind: "hiss", at, lasts: 0.05, loud, pitch, narrow: 2.5 }];
/** A switch, going down and coming to rest. */
export const click = (at: number, loud = 0.45): Sound[] => [...tap(at, 2600, loud), ...tap(at + 0.045, 1300, loud * 0.7)];
export const whoosh = (at: number, lasts = 0.4, loud = 0.16, pitch = 500, to = 1800): Sound[] => [{ kind: "hiss", at, lasts, loud, held: true, pitch, to, narrow: 1.2 }];
/** Something heavy on wheels, or being dragged. */
export const rumble = (from: number, until: number, loud = 0.14): Sound[] => [{ kind: "hiss", at: from, lasts: until - from, loud, held: true, flutter: 13, pitch: 240, narrow: 1 }];
/** Machines, left running. */
export const hum = (from: number, until: number, loud = 0.05): Sound[] => [
  { kind: "tone", wave: "triangle", at: from, lasts: until - from, loud, held: true, pitch: 118 },
  { kind: "tone", wave: "sine", at: from, lasts: until - from, loud: loud * 0.7, held: true, pitch: 237, flutter: 2 },
  { kind: "hiss", at: from, lasts: until - from, loud: loud * 0.6, held: true, pitch: 900, narrow: 0.7 },
];
export const powerUp = (at: number, lasts = 0.8, loud = 0.14): Sound[] => [{ kind: "tone", wave: "triangle", at, lasts, loud, held: true, pitch: 90, to: 480 }];
export const powerDown = (at: number, lasts = 0.8, loud = 0.22): Sound[] => [{ kind: "tone", wave: "triangle", at, lasts, loud, held: true, pitch: 420, to: 45 }];
/** Keys, never quite evenly. */
export const typing = (from: number, until: number, loud = 0.16): Sound[] => beats(from, until, 0.085).flatMap((at, i) => tap(at + noise(i) * 0.03, 1900 + noise(i + 30) * 900, loud * (0.6 + noise(i + 60) * 0.4)));
/** A pen, or a brush. */
export const scribble = (from: number, until: number, loud = 0.09): Sound[] => [{ kind: "hiss", at: from, lasts: until - from, loud, held: true, flutter: 8, pitch: 2900, narrow: 2 }];
/** Feet. `pace` is what the figure's walk is multiplied by: it takes a step each half turn. */
export const steps = (from: number, until: number, pace = 9, loud = 0.12): Sound[] => beats(from, until, Math.PI / pace).flatMap((at, i) => tap(at, i % 2 ? 420 : 520, loud * 1.6));
/** Someone opens a page, or throws one. */
export const paper = (at: number, loud = 0.12): Sound[] => [{ kind: "hiss", at, lasts: 0.22, loud, held: true, flutter: 21, pitch: 2400, to: 4200, narrow: 0.9 }];

// --- Notes ------------------------------------------------------------------------------

/** The pitch some semitones above middle C. */
export const above = (semitones: number) => 261.63 * 2 ** (semitones / 12);
/** A small bell. */
export const bell = (at: number, semitones: number, loud = 0.2, lasts = 0.9): Sound[] => [
  { kind: "tone", wave: "sine", at, lasts, loud, pitch: above(semitones) },
  { kind: "tone", wave: "sine", at, lasts: lasts * 0.5, loud: loud * 0.35, pitch: above(semitones) * 3 },
];
/** What a machine says when it has something to report. */
export const beep = (at: number, semitones = 12, loud = 0.06, lasts = 0.09): Sound[] => [{ kind: "tone", wave: "square", at, lasts, loud, pitch: above(semitones) }];
/** Notes one after another, plucked. */
export const tune = (at: number, notes: number[], every = 0.1, loud = 0.16): Sound[] => notes.flatMap((n, i): Sound[] => [
  { kind: "tone", wave: "triangle", at: at + i * every, lasts: i === notes.length - 1 ? 0.9 : 0.4, loud, pitch: above(n) },
  { kind: "tone", wave: "sine", at: at + i * every, lasts: 0.25, loud: loud * 0.4, pitch: above(n + 12) },
]);
/** It worked. The same few notes each time, so that they come to stand for the company. */
export const joy = (at: number, key = 0): Sound[] => tune(at, [0, 4, 7, 12].map((n) => n + key));
/** It didn't. */
export const gloom = (at: number, every = 0.34): Sound[] => tune(at, [3, 2, -2, -5], every, 0.17);

// --- People and cats --------------------------------------------------------------------

/** A few people clapping, each in their own time. */
export const claps = (from: number, until: number, people = 4): Sound[] => range(people).flatMap((who) =>
  beats(from + noise(who) * 0.15, until, 0.17 + noise(who + 5) * 0.06).flatMap((at, i) => tap(at + noise(i * 7 + who) * 0.02, 950 + who * 170, 0.2)));

/** Who's talking, by the pitch of their voice. */
export const VOICES = { you: 215, first: 260, second: 175, eldest: 125, stranger: 235, suit: 105, machine: 160 };
const OPEN: Record<string, number> = { a: 1, e: 0.55, i: 0.3, o: 0.7, u: 0.2, y: 0.3 };
/** Says something, in the sense that it has the right number of syllables. The bubble has the words. */
export function speak(at: number, text: string, pitch: number, loud = 0.3, each = 0.115): Sound[] {
  const syllables = text.toLowerCase().match(/[aeiouy]+/g) ?? ["u"];
  const asks = text.trim().endsWith("?");
  return syllables.map((vowels, i): Sound => {
    const last = i === syllables.length - 1;
    const start = pitch * (1.08 - (0.16 * i) / syllables.length + (noise(i + text.length) - 0.5) * 0.14), end = last ? start * (asks ? 1.35 : 0.8) : start * 0.96;
    return { kind: "voice", at: at + i * each, lasts: last ? each * 1.6 : each * 0.85, loud, held: true, pitches: [start, end], mouth: [0.1, OPEN[vowels[0]!]!, 0.15] };
  });
}
/** A bigger cat has a lower voice. */
export const meow = (at: number, size = 1, loud = 0.26, lasts = 0.5): Sound[] => [
  { kind: "voice", at, lasts, loud, held: true, pitches: [480 / size, 690 / size, 640 / size, 430 / size], mouth: [0.05, 0.9, 0.75, 0.1] },
];
/** The start of a meow that turns into a question. */
export const mrow = (at: number, size = 1, loud = 0.22): Sound[] => [
  { kind: "voice", at, lasts: 0.3, loud, held: true, flutter: 24, pitches: [330 / size, 420 / size, 620 / size], mouth: [0.05, 0.35, 0.5] },
];
/** In, then out, for as long as it's happy. */
export const purr = (from: number, until: number, loud = 0.13): Sound[] => beats(from, until, 0.85).map((at, i) => (
  { kind: "hiss", at, lasts: 0.8, loud: i % 2 ? loud : loud * 0.7, held: true, flutter: 24, pitch: i % 2 ? 260 : 330, narrow: 1.4 }));
/** Paws are quieter than feet, and quicker. */
export const paws = (from: number, until: number, pace = 11): Sound[] => steps(from, until, pace, 0.045);
export const snore = (at: number, loud = 0.12): Sound[] => [
  { kind: "hiss", at, lasts: 0.75, loud, held: true, flutter: 28, pitch: 300, to: 420, narrow: 2 },
  { kind: "hiss", at: at + 0.95, lasts: 0.7, loud: loud * 0.5, held: true, pitch: 1300, to: 700, narrow: 1.5 },
];
/** A lot of people, none of them near enough to follow. */
export const crowd = (from: number, until: number, loud = 0.1): Sound[] => [
  { kind: "hiss", at: from, lasts: until - from, loud, held: true, flutter: 5, pitch: 420, narrow: 1.5 },
  { kind: "hiss", at: from, lasts: until - from, loud: loud * 0.6, held: true, flutter: 7, pitch: 1050, narrow: 2 },
];

// --- Outdoors ---------------------------------------------------------------------------

/** A cow, with nothing to add. */
export const moo = (at: number, loud = 0.3): Sound[] => [
  { kind: "voice", at, lasts: 0.95, loud, held: true, pitches: [118, 162, 150, 104], mouth: [0.05, 0.35, 0.45, 0.1] },
];

export const crickets = (from: number, until: number, loud = 0.02): Sound[] => beats(from, until, 0.42).map((at) => (
  { kind: "tone", wave: "sine", at, lasts: 0.24, loud, held: true, flutter: 32, pitch: 4300 }));
export const rain = (from: number, until: number, loud = 0.1): Sound[] => [
  { kind: "hiss", at: from, lasts: until - from, loud, held: true, pitch: 3400, narrow: 0.4 },
  { kind: "hiss", at: from, lasts: until - from, loud: loud * 0.7, held: true, pitch: 800, narrow: 0.5 },
];
export const birds = (from: number, until: number, loud = 0.05): Sound[] => beats(from, until, 0.31).filter((_, i) => noise(i + 3) > 0.35).flatMap((at, i) => range(1 + noise(i) * 3).map((k): Sound => (
  { kind: "tone", wave: "sine", at: at + k * 0.09, lasts: 0.08, loud, held: true, pitch: 2700 + noise(i + 9) * 900, to: 3500 + noise(i + 12) * 700 })));
/** Goes up at `at` and bursts at `bursts`. */
export const rocket = (at: number, bursts: number, loud = 0.4): Sound[] => [
  { kind: "tone", wave: "sine", at, lasts: bursts - at, loud: loud * 0.08, held: true, pitch: 600, to: 2100 },
  ...thud(bursts, 2.5, loud),
  { kind: "hiss", at: bursts + 0.05, lasts: 1.1, loud: loud * 0.4, flutter: 19, pitch: 3200, to: 1500, narrow: 0.8 },
];
