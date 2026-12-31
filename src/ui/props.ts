/**
 * What the cut-scenes and the live office are made of: the people, the furniture, the cat, and
 * ways for all of them to move.
 */
import { ease, INK, Iso, LIME, noise, PAPER, shade, UNIT } from "./iso.ts";
import type { Look, Pose } from "./iso.ts";
import type { Sound } from "./sounds.ts";

/** What the camera looks at, and how much closer it is than the scene's `size`. */
export interface View { centre: [x: number, y: number, z: number]; closer: number }

export interface Scene {
  /** Seconds until the last thing happens. Small movements carry on after that. */
  length: number;
  night: boolean;
  /** The backdrop, if not the usual one for day or night. */
  sky?: string;
  /** The point to centre on, and how much to fit in around it, in pixels at UNIT to the metre. */
  centre: [x: number, y: number, z: number];
  size: [width: number, height: number];
  /** Where the camera is, if it moves. It should end on `centre`, no closer than 1 unless what's lost is only backdrop. */
  camera?(t: number): View;
  /** What a screen reader says is in the picture. */
  alt: string;
  /** What there is to hear, in any order. Every cut-scene has some. The live office doesn't. */
  sounds?: Sound[];
  draw(s: Iso, t: number): void;
}

/** Moves the camera from one view to another. */
export function pan(t: number, start: number, length: number, from: View, to: View): View {
  const p = ease(t, start, length);
  const mix = (a: number, b: number) => a + (b - a) * p;
  return {
    centre: [mix(from.centre[0], to.centre[0]), mix(from.centre[1], to.centre[1]), mix(from.centre[2], to.centre[2])],
    closer: mix(from.closer, to.closer),
  };
}

// --- People and how they move -----------------------------------------------------------

export const YOU: Look = { shirt: "#e0701f", hair: "#2b1d14", skin: "#c98d62" };
export const TEAM: [Look, Look, Look] = [
  { shirt: "#2f74c9", hair: "#1b1a1a", skin: "#8a5a3c" },
  { shirt: "#e3c34a", hair: "#8c4a1f", skin: "#f0c9a4" },
  { shirt: "#8d6bb0", hair: "#d9d2c4", skin: "#d9a27a" },
];
export const NEWCOMER: Look = { shirt: "#c8475a", hair: "#3a2a4a", skin: "#a86f4a" };
export const BOARD: Look[] = ["#dcdcd6", "#5a3a22", "#8d8d8d"].map((hair, i) => ({
  shirt: ["#2b3a44", "#43384a", "#33473e"][i]!, hair, skin: ["#eec3a0", "#7d5236", "#d6a07c"][i]!, tie: "#b3261e",
}));

export const MANAGERS: [Look, Look] = [
  { shirt: "#a9c3dd", hair: "#c9803a", skin: "#f0c9a4", lanyard: "#1f8f7a" },
  { shirt: "#e4b9c4", hair: "#241a1a", skin: "#7d5236", lanyard: "#1f8f7a" },
];

/** Signs of life for someone with nothing else to do: a breath, and a blink now and then. */
export const idle = (t: number, who: number): Pose => ({
  blink: noise(Math.floor(t * 6) + who * 31) > 0.95, hop: 0.012 + Math.sin(t * 2.4 + who * 1.9) * 0.012,
});

/** 0 outside the time given, 1 inside it, and quick but smooth at both ends. */
export const during = (t: number, from: number, until: number, rise = 0.3) => ease(t, from, rise) * (1 - ease(t, until, rise));

/** An arm going up to wave, then coming down again. */
export function waves(t: number, from: number, until = Infinity, who = 0): Pose {
  const up = during(t, from + who * 0.08, until);
  return up ? { mood: "happy", arms: [0, up * (0.88 + Math.sin(t * 10 + who) * 0.09)] } : {};
}

/** Jumping about with both arms in the air. No two people keep the same time. */
export function cheers(t: number, from: number, until = Infinity, who = 0): Pose {
  const up = during(t, from, until);
  const at = Math.max(0, t - from);
  return up ? {
    mood: "happy", hop: up * Math.abs(Math.sin(at * (5.2 + noise(who) * 1.2))) * 0.42,
    arms: [up * (0.84 + Math.sin(at * 9 + who) * 0.08), up * (0.84 + Math.cos(at * 9 + who) * 0.08)],
  } : {};
}

// --- The cat ----------------------------------------------------------------------------

export const TABBY = "#7a828c", GINGER = "#d9903f";
/** The rival's own office cat, which came with it, and the shirts its people all wear. */
export const SNOWY = "#f1ece0", GOSLING = "#d8b93c";

export interface CatPose {
  size?: number;
  /** Height off the ground, in units. */
  z?: number;
  back?: boolean;
  /** Curled up. */
  asleep?: boolean;
  blink?: boolean;
  /** Walking phase: any increasing number. */
  walk?: number;
  /** Which way it looks or walks, -1 to 1. */
  gaze?: number;
  /** How far its head is down in a bowl, 0 to 1. */
  eating?: number;
  /** 1 is a normal cat. */
  girth?: number;
  /** How far a front paw is stretched out, up and to whichever side it's looking, 0 to 1. Only when sitting. */
  reach?: number;
  /** The colour of a lanyard, worn with a badge. */
  lanyard?: string;
}

/** It turned up one night and nobody has asked it to leave. */
export function cat(s: Iso, x: number, y: number, coat: string, t: number, pose: CatPose = {}) {
  const { ctx } = s;
  const { size = 1, z = 0, back, asleep, blink, walk, gaze = 0, eating = 0, girth = 1, reach = 0, lanyard } = pose;
  const dark = shade(coat, -0.3);
  ctx.save();
  ctx.translate(...s.at(x, y, z));
  ctx.scale(size, size);
  ctx.strokeStyle = INK;
  ctx.lineWidth /= size;
  const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, turn = 0) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, turn, 0, 7);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  };
  const limb = (draw: () => void, fill = dark) => {
    const line = ctx.lineWidth;
    for (const [width, colour] of [[3.4, INK], [3.4 - line * 1.6, fill]] as const) {
      ctx.beginPath(); draw();
      ctx.lineWidth = Math.max(1, width); ctx.strokeStyle = colour; ctx.stroke();
    }
    ctx.lineWidth = line; ctx.strokeStyle = INK;
  };
  const head = (cx: number, cy: number, shut: boolean) => {
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 1); ctx.lineTo(cx - 4.6, cy - 8); ctx.lineTo(cx - 1.4, cy - 4.6);
    ctx.lineTo(cx + 1.4, cy - 4.6); ctx.lineTo(cx + 4.6, cy - 8); ctx.lineTo(cx + 5, cy - 1);
    ctx.arc(cx, cy, 5.2, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = coat; ctx.fill(); ctx.stroke();
    if (back) return;
    ctx.fillStyle = INK;
    for (const e of [-2.1, 2.1]) {
      ctx.beginPath();
      if (shut) { ctx.arc(cx + e, cy - 0.8, 1.1, 0.2, Math.PI - 0.2); ctx.stroke(); }
      else { ctx.arc(cx + e + gaze, cy - 0.2, 0.95, 0, 7); ctx.fill(); }
    }
    ctx.beginPath(); ctx.arc(cx + gaze, cy + 2, 0.7, 0, 7); ctx.fillStyle = "#d98a8a"; ctx.fill();
  };
  const badge = (x: number, y: number) => {
    if (!lanyard || back) return;
    ctx.save();
    ctx.strokeStyle = lanyard;
    ctx.lineWidth *= 1.4;
    ctx.beginPath(); ctx.moveTo(x - 3, y - 6); ctx.lineTo(x, y); ctx.lineTo(x + 3, y - 6); ctx.stroke();
    ctx.restore();
    rect(ctx, x - 2, y, 4, 4.6, PAPER);
  };
  ctx.fillStyle = "rgb(19 35 29 / 0.18)";
  ctx.beginPath(); ctx.ellipse(0, 0, 9 * girth, 4, 0, 0, 7); ctx.fill();
  if (asleep) {
    const breath = Math.sin(t * 1.9) * 0.3;
    oval(0, -4.5 - breath / 2, 9.5, 5 + breath, coat);
    head(-5, -4, true);
    limb(() => { ctx.moveTo(8.5, -3); ctx.quadraticCurveTo(6, 1.8, -3, 0.6); });
  } else if (walk !== undefined) {
    const way = gaze < 0 ? -1 : 1, step = Math.sin(walk) * 2;
    ctx.scale(way, 1);
    limb(() => { ctx.moveTo(-8, -8); ctx.quadraticCurveTo(-13, -11, -11, -17 + step); });
    for (const [lx, off] of [[-6, step], [-3.5, -step], [3, -step], [5.5, step]] as const) {
      ctx.fillStyle = dark; ctx.fillRect(lx + off - 1, -5, 2, 5);
    }
    oval(-0.5, -7.5, 8.5 * girth, 4.2 * girth, coat);
    ctx.scale(way, 1);
    badge(way * 7.5, -5);
    head(way * 8.5, -11, false);
  } else {
    const flick = Math.sin(t * 1.7) * 2.5;
    limb(() => { ctx.moveTo(5 * girth, -2); ctx.quadraticCurveTo(12 * girth, 1, 11 * girth + flick * 0.4, -7 - flick); });
    oval(0, -6, 6 * girth, 6.8, coat);
    if (!back) for (const p of [-2.2, 2.2]) oval(p, -0.8, 1.9, 1.4, shade(coat, 0.35));
    badge(0, -6);
    if (reach > 0) {
      const way = gaze < 0 ? -1 : 1;
      limb(() => { ctx.moveTo(way * 3, -7); ctx.lineTo(way * (4 + 13 * reach), -7 - 9 * reach); }, coat);
    }
    head(eating * -4, -14.5 + eating * 9 + Math.max(0, Math.sin(t * 9)) * eating, !!blink || eating > 0.5);
  }
  ctx.restore();
}

/** The cat outside at night, looking in: ears, two bright eyes and not much else. Drawn flat on a window, with the sill at y. */
export function catOutside(c: CanvasRenderingContext2D, x: number, y: number, blink: boolean, size = 1, coat = "#0b1620") {
  c.save();
  c.translate(x, y - 6 * size);
  c.scale(size, size);
  c.lineWidth /= size;
  c.fillStyle = coat;
  c.beginPath(); c.moveTo(-6, 8); c.lineTo(-5.5, -7); c.lineTo(-2, -3.5); c.lineTo(2, -3.5); c.lineTo(5.5, -7); c.lineTo(6, 8); c.fill(); c.stroke();
  c.fillStyle = LIME;
  if (!blink) for (const e of [-2.5, 2.5]) { c.beginPath(); c.arc(e, 0.5, 1.2, 0, 7); c.fill(); }
  c.restore();
}

/** What it's made of, for a cat that's in charge. */
export const GOLD = "#e3b53a";

/** The statue in the lobby, on its plinth. It never moves. */
export function statue(s: Iso, x: number, y: number, size = 1) {
  s.box(x - 0.42 * size, y - 0.42 * size, 0, 0.84 * size, 0.84 * size, 0.14 * size, "#d9d6cc");
  s.box(x - 0.32 * size, y - 0.32 * size, 0.14 * size, 0.64 * size, 0.64 * size, 0.42 * size, "#efece2");
  cat(s, x, y, GOLD, 0, { size: size * 1.15, z: 0.56 * size });
}

/** A paw print, `r` across the pad and half as much again with its toes, pointing up unless turned. Drawn flat. */
export function pawPrint(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, turn = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = fill;
  c.beginPath(); c.ellipse(0, r * 0.35, r * 0.62, r * 0.5, 0, 0, 7); c.fill();
  for (const [dx, dy] of [[-0.8, -0.25], [-0.3, -0.7], [0.3, -0.7], [0.8, -0.25]] as const) { c.beginPath(); c.arc(dx * r, dy * r, r * 0.24, 0, 7); c.fill(); }
  c.restore();
}

/** A chip of the company's own, `size` across without its pins. What the middle of it does is between the cat and the chip. Drawn flat, from its centre. */
export function ownChip(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const half = size / 2, pin = size * 0.14;
  c.save();
  c.translate(x, y);
  c.beginPath();
  for (const k of [-0.3, 0, 0.3]) for (const side of [-1, 1]) {
    c.moveTo(k * size, side * half); c.lineTo(k * size, side * (half + pin));
    c.moveTo(side * half, k * size); c.lineTo(side * (half + pin), k * size);
  }
  c.stroke();
  rect(c, -half, -half, size, size, GOLD);
  pawPrint(c, 0, 0, size * 0.36, INK);
  c.restore();
}

// --- Colours ----------------------------------------------------------------------------

export const WOOD = "#c9a36b", CARD = "#c79c63", PINE = "#2f5d4b", WARM = "#ffe2a0";
export const CREAM = "#e9efdc", STEEL = "#5b6c66";

/** Machines the company owns are painted in its own colour. Rented ones come in whatever colour they come in. */
export const OURS = "#e0701f", RENTED = "#2b3a35";

// --- Furniture --------------------------------------------------------------------------

export function room(s: Iso, w: number, d: number, h: number, wall = CREAM, floor = "#cbd8b8") {
  s.box(-0.2, -0.2, -0.3, w + 0.2, d + 0.2, 0.3, floor);
  const line = shade(floor, -0.1);
  for (let x = 1; x < w; x++) s.poly([[x, 0, 0], [x, d, 0]], null, line, false);
  for (let y = 1; y < d; y++) s.poly([[0, y, 0], [w, y, 0]], null, line, false);
  s.box(-0.2, 0, 0, 0.2, d, h, wall);
  s.box(-0.2, -0.2, 0, w + 0.2, 0.2, h, wall);
}

export const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, outline = true) => {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  if (outline) c.strokeRect(x, y, w, h);
};

export function table(s: Iso, x: number, y: number, w: number, d: number, h: number, colour = WOOD) {
  for (const [lx, ly] of [[x, y], [x + w - 0.12, y], [x, y + d - 0.12], [x + w - 0.12, y + d - 0.12]] as const) {
    s.box(lx, ly, 0, 0.12, 0.12, h, shade(colour, -0.3));
  }
  s.box(x, y, h, w, d, 0.1, colour);
}

/** A desk with its worker behind it, facing us. */
export function desk(s: Iso, x: number, y: number, who: Look | null, pose: Pose = {}, screen = 1, lift = 0) {
  if (who) s.person(x + 1, y - 0.15, who, { sit: true, ...pose });
  s.ctx.save();
  s.ctx.translate(0, -lift * UNIT);
  table(s, x, y, 2, 1, 0.75);
  if (screen > 0) {
    s.box(x + 1.15, y + 0.4, 0.85, 0.1, 0.1, 0.2, STEEL);
    s.box(x + 0.8, y + 0.42, 1, 0.8, 0.08, 0.5 * screen, STEEL);
  }
  s.ctx.restore();
}

/** `z` is the height of whatever it stands on. `sway` leans the leaves over, in radians. */
export function plant(s: Iso, x: number, y: number, size = 1, z = 0, sway = 0) {
  s.box(x - 0.2 * size, y - 0.2 * size, z, 0.4 * size, 0.4 * size, 0.4 * size, "#b8643c");
  const { ctx } = s;
  ctx.save();
  ctx.translate(...s.at(x, y, z + 0.4 * size));
  ctx.scale(size, size);
  ctx.rotate(sway);
  ctx.fillStyle = "#3f8f5c";
  ctx.strokeStyle = INK;
  for (const a of [-1, 1, -0.5, 0.5, 0]) {
    ctx.beginPath();
    ctx.ellipse(a * 9, -11 + Math.abs(a) * 4, 4, 12, a, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** The front of a rack, drawn on whichever face it points. `lit` is 0–1 for each tray, bottom first. */
export function rackFront(c: CanvasRenderingContext2D, w: number, h: number, trays: number, t: number, lit: (row: number) => number, present = (_row: number) => true, led = LIME) {
  rect(c, 2, 2, w - 4, h - 4, "#0c1613");
  const each = (h - 8) / trays;
  for (let r = 0; r < trays; r++) {
    if (!present(r)) continue;
    const y = h - 4 - each * (r + 1);
    const on = lit(r);
    rect(c, 4, y + 1, w - 8, each - 2, "#40504a", false);
    const radius = Math.min(each * 0.34, w * 0.13);
    for (const fx of [0.24, 0.5]) {
      const [cx, cy] = [4 + (w - 8) * fx, y + each / 2];
      c.fillStyle = "#13211c";
      c.beginPath(); c.arc(cx, cy, radius, 0, 7); c.fill();
      c.save();
      c.strokeStyle = on > 0.5 ? "#8fb39c" : "#5c6f67";
      c.beginPath();
      for (let b = 0; b < 3; b++) {
        const a = b * 2.09 + (on > 0.5 ? t * 9 + r : r);
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a) * radius * 0.85, cy + Math.sin(a) * radius * 0.85);
      }
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      const blink = on * (noise(r * 9 + i + Math.floor(t * 7 + noise(r + i) * 5) * 3) > 0.3 ? 1 : 0.25);
      c.fillStyle = blink > 0.5 ? led : blink > 0.1 ? shade(led, -0.45) : "#26352f";
      c.fillRect(4 + (w - 8) * (0.7 + i * 0.07), y + each / 2 - 1.2, 2.4, 2.4);
    }
  }
}

/** A little neural network, sketched on an 80 by 42 whiteboard. `shown` is 0–1 for each layer. */
export function network(c: CanvasRenderingContext2D, shown: (layer: number) => number) {
  const layers = [[10, 3], [30, 4], [50, 4], [70, 2]] as const;
  const node = (l: number, n: number) => [layers[l]![0], 21 + (n - (layers[l]![1] - 1) / 2) * 9.5] as const;
  layers.forEach(([, count], l) => {
    c.save();
    c.globalAlpha *= shown(l);
    c.strokeStyle = c.fillStyle = "#1f6fd6";
    c.lineWidth *= 0.7;
    c.beginPath();
    for (let n = 0; n < count; n++) for (let m = 0; l && m < layers[l - 1]![1]; m++) {
      c.moveTo(...node(l - 1, m));
      c.lineTo(...node(l, n));
    }
    c.stroke();
    for (let n = 0; n < count; n++) { c.beginPath(); c.arc(...node(l, n), 2.6, 0, 7); c.fill(); }
    c.restore();
  });
}

/** A bicycle leaning on the left-hand wall, or on something else at `x`. */
export function bicycle(s: Iso, y: number, x = 0.25) {
  s.on("right", x, y, 0.95, (c) => {
    c.save();
    c.lineWidth *= 1.5;
    for (const x of [10, 44]) { c.beginPath(); c.arc(x, 14, 10, 0, 7); c.stroke(); }
    c.strokeStyle = "#b3261e";
    c.beginPath();
    c.moveTo(10, 14); c.lineTo(20, 0); c.lineTo(38, 0); c.lineTo(26, 14); c.lineTo(10, 14);
    c.moveTo(26, 14); c.lineTo(19, -4); c.moveTo(44, 14); c.lineTo(37, -5); c.lineTo(32, -6); c.moveTo(15, -4); c.lineTo(23, -4);
    c.stroke();
    c.restore();
  });
}

/** An office with nobody in it yet, in daylight. `drop` tips the chart on the wall off one of its nails. */
export function officeWalls(s: Iso, drop = 0) {
  room(s, 9.6, 6.8, 3.2, "#eef3e2", "#c3d2b0");
  for (const x of [1, 5.6]) s.on("left", x, 0, 2.7, (c) => {
    rect(c, 0, 0, 76, 32, "#bcd6dc");
    c.beginPath(); c.moveTo(38, 0); c.lineTo(38, 32); c.stroke();
  });
  s.on("right", 0, 5.2, 2.7, (c) => {
    c.save();
    c.rotate(drop);
    rect(c, 0, 0, 60, 34, PAPER);
    c.strokeStyle = "#1f6fd6";
    c.beginPath(); c.moveTo(8, 28); c.bezierCurveTo(26, 27, 42, 18, 50, 6); c.stroke();
    c.restore();
  });
}

/** Windows on the two faces we can see. `lit` picks each window's colour. */
export function tower(s: Iso, x: number, y: number, w: number, d: number, h: number, colour: string, seed: number, lit: (n: number) => string, z = 0) {
  s.box(x, y, z, w, d, h, colour);
  const face = (span: number, offset: number) => (c: CanvasRenderingContext2D) => {
    const cols = Math.max(2, Math.round(span / 0.45)), rows = Math.max(1, Math.floor(h / 0.55));
    const [cw, ch] = [(span * UNIT) / cols, (h * UNIT) / rows];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      c.fillStyle = lit(noise(seed * 31 + offset + i * 7 + j * 13));
      c.fillRect(i * cw + cw * 0.24, j * ch + ch * 0.26, cw * 0.52, ch * 0.5);
    }
  };
  s.on("left", x, y + d, z + h, face(w, 0));
  s.on("right", x + w, y + d, z + h, face(d, 500));
}

export function house(s: Iso, x: number, y: number, seed: number, glow: string) {
  const w = 1.3, h = 0.85, top = 1.5;
  const wall = ["#9fb0a2", "#b3a58c", "#8fa3a8"][Math.floor(seed * 3)]!;
  s.box(x, y, 0, w, w, h, wall);
  s.poly([[x + w, y, h], [x + w, y + w, h], [x + w, y + w / 2, top]], shade(wall, -0.32));
  s.poly([[x, y + w, h], [x + w, y + w, h], [x + w, y + w / 2, top], [x, y + w / 2, top]], ["#6b4a42", "#4b5a62", "#5d5340"][Math.floor(seed * 7) % 3]!);
  s.on("left", x, y + w, h, (c) => { rect(c, 5, 6, 8, 8, glow); rect(c, 20, 6, 8, 8, glow); });
  s.on("right", x + w, y + w, h, (c) => { rect(c, 5, 6, 8, 8, glow); rect(c, 20, 7, 8, 15, "#3a2c22"); });
}

/** Text along a face, broken between words to fit. */
export function wrap(text: string, width: number): string[] {
  const lines = [""];
  for (const word of text.split(" ")) {
    if ((lines.at(-1)! + word).length > width) lines.push("");
    lines[lines.length - 1] += word + " ";
  }
  return lines;
}
