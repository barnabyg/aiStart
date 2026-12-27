/**
 * The cut-scenes. Each is a drawing that depends only on the time since it began, so it can
 * be skipped to its end, frozen for people who prefer less motion, or drawn at any moment.
 */
import { PRODUCTS, TECHNIQUE_IDS, TECHNIQUES } from "../sim/config.ts";
import type { Family, ProductId, TechniqueId } from "../sim/config.ts";
import { clamp, ease, INK, Iso, LIME, noise, PAPER, shade, spring, UNIT } from "./iso.ts";
import type { Look, Pose } from "./iso.ts";
import { firstWords } from "./milestones.ts";
import type { Cue } from "./milestones.ts";

export interface Scene {
  /** Seconds until the last thing happens. Small movements carry on after that. */
  length: number;
  night: boolean;
  /** The backdrop, if not the usual one for day or night. */
  sky?: string;
  /** The point to centre on, and how much to fit in around it, in pixels at UNIT to the metre. */
  centre: [x: number, y: number, z: number];
  size: [width: number, height: number];
  /** What a screen reader says is in the picture. */
  alt: string;
  draw(s: Iso, t: number): void;
}

export const YOU: Look = { shirt: "#e0701f", hair: "#2b1d14", skin: "#c98d62" };
export const TEAM: [Look, Look, Look] = [
  { shirt: "#2f74c9", hair: "#1b1a1a", skin: "#8a5a3c" },
  { shirt: "#e3c34a", hair: "#8c4a1f", skin: "#f0c9a4" },
  { shirt: "#8d6bb0", hair: "#d9d2c4", skin: "#d9a27a" },
];
export const NEWCOMER: Look = { shirt: "#c8475a", hair: "#3a2a4a", skin: "#a86f4a" };
export const BOARD: Look[] = ["#dcdcd6", "#5a3a22", "#8d8d8d"].map((hair, i) => ({
  shirt: ["#2b3a44", "#43384a", "#33473e"][i]!, hair, skin: ["#eec3a0", "#7d5236", "#d6a07c"][i]!, tie: true,
}));

export const WOOD = "#c9a36b", CARD = "#c79c63", PINE = "#2f5d4b", WARM = "#ffe2a0";
const CREAM = "#e9efdc", STEEL = "#5b6c66";

// --- Shared furniture -------------------------------------------------------------------

export function room(s: Iso, w: number, d: number, h: number, rise = 1, wall = CREAM, floor = "#cbd8b8") {
  s.box(-0.2, -0.2, -0.3, w + 0.2, d + 0.2, 0.3, floor);
  const line = shade(floor, -0.1);
  for (let x = 1; x < w; x++) s.poly([[x, 0, 0], [x, d, 0]], null, line, false);
  for (let y = 1; y < d; y++) s.poly([[0, y, 0], [w, y, 0]], null, line, false);
  s.box(-0.2, 0, 0, 0.2, d, h * rise, wall);
  s.box(-0.2, -0.2, 0, w + 0.2, 0.2, h * rise, wall);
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

export function plant(s: Iso, x: number, y: number, size = 1) {
  s.box(x - 0.2 * size, y - 0.2 * size, 0, 0.4 * size, 0.4 * size, 0.4 * size, "#b8643c");
  const { ctx } = s;
  ctx.save();
  ctx.translate(...s.at(x, y, 0.4 * size));
  ctx.scale(size, size);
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

/** A bicycle leaning on the left-hand wall. */
export function bicycle(s: Iso, y: number, lift = 0) {
  s.on("right", 0.25, y, 0.95 + lift, (c) => {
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

/** Windows on the two faces we can see. `lit` picks each window's colour. */
function tower(s: Iso, x: number, y: number, w: number, d: number, h: number, colour: string, seed: number, lit: (n: number) => string, z = 0) {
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

function house(s: Iso, x: number, y: number, seed: number, glow: string) {
  const w = 1.3, h = 0.85, top = 1.5;
  const wall = ["#9fb0a2", "#b3a58c", "#8fa3a8"][Math.floor(seed * 3)]!;
  s.box(x, y, 0, w, w, h, wall);
  s.poly([[x + w, y, h], [x + w, y + w, h], [x + w, y + w / 2, top]], shade(wall, -0.32));
  s.poly([[x, y + w, h], [x + w, y + w, h], [x + w, y + w / 2, top], [x, y + w / 2, top]], ["#6b4a42", "#4b5a62", "#5d5340"][Math.floor(seed * 7) % 3]!);
  s.on("left", x, y + w, h, (c) => { rect(c, 5, 6, 8, 8, glow); rect(c, 20, 6, 8, 8, glow); });
  s.on("right", x + w, y + w, h, (c) => { rect(c, 5, 6, 8, 8, glow); rect(c, 20, 7, 8, 15, "#3a2c22"); });
}

/** Text along a face, broken between words to fit. */
function wrap(text: string, width: number): string[] {
  const lines = [""];
  for (const word of text.split(" ")) {
    if ((lines.at(-1)! + word).length > width) lines.push("");
    lines[lines.length - 1] += word + " ";
  }
  return lines;
}

// --- Scenes -----------------------------------------------------------------------------

const garage: Scene = {
  length: 5.4, night: true, centre: [4, 3.4, 1.1], size: [410, 330],
  alt: "A garage at night. Four people, a trestle table with two laptops, a bicycle and a whiteboard. A bare bulb flickers on.",
  draw(s, t) {
    const bulb = t < 2.9 ? 0 : t < 3.3 ? (Math.sin(t * 60) > 0 ? 0.7 : 0.1) : 1;
    room(s, 8, 6.4, 3.2, ease(t, 0, 0.8), "#c5ccb6", "#a9b39c");
    s.drop(t, 0.8, (z) => {
      s.on("left", 3, 0, 2.75 + z, (c) => {
        rect(c, 0, 0, 80, 42, PAPER);
        network(c, (l) => ease(t, 3.4 + l * 0.35, 0.3));
      });
      s.on("right", 0, 5.4, 2.7 + z, (c) => {
        rect(c, 0, 0, 40, 26, "#22384a");
        c.fillStyle = "#e8eed8";
        c.beginPath(); c.arc(28, 9, 4, 0, 7); c.fill();
        c.beginPath(); c.moveTo(20, 0); c.lineTo(20, 26); c.moveTo(0, 13); c.lineTo(40, 13); c.stroke();
      });
    });
    s.drop(t, 1, (z) => bicycle(s, 3.3, z));
    s.drop(t, 1.9, () => s.person(7.1, 0.9, YOU, { gaze: -0.8, ...(t > 4.9 ? { wave: Math.min(t, 6.4) } : {}) }));
    s.drop(t, 2.05, () => s.person(3.4, 2.4, TEAM[0], { sit: true, gaze: t > 3.6 ? 0.8 : 0 }));
    s.drop(t, 2.2, () => s.person(5.4, 2.4, TEAM[1], { sit: true, gaze: t > 3.6 ? 0.8 : 0 }));
    s.drop(t, 1.2, (z) => {
      s.ctx.translate(0, -z * UNIT);
      table(s, 2.4, 2.6, 4, 1.2, 0.8);
      for (const x of [3, 5]) s.box(x, 3, 0.9, 0.8, 0.06, 0.5, STEEL);
      s.box(4.2, 3.1, 0.9, 0.5, 0.5, 0.08, CARD);
    });
    s.drop(t, 1.4, (z) => {
      s.box(0.5, 4.6, z, 1, 1, 0.8, CARD);
      s.box(0.7, 4.7, 0.8 + z, 0.7, 0.7, 0.6, "#b98d55");
      s.box(1.8, 5, z, 0.8, 0.8, 0.6, CARD);
    });
    s.drop(t, 2.35, () => s.person(3.5, 5.3, TEAM[2], { gaze: t > 3.6 ? 0.9 : -0.4 }));
    s.dim(0.62 - bulb * 0.52);
    for (const x of [3.4, 5.4]) s.glow(x, 2.4, 1.3, 34, "#bfe0ff", ease(t, 2.4, 0.3) * 0.45);
    const [bx, by] = s.at(4.4, 3.4, 3.1);
    const { ctx } = s;
    s.fade(ease(t, 0.7, 0.4), () => {
      ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(bx, by - 60); ctx.lineTo(bx, by - 5); ctx.stroke();
      ctx.fillStyle = bulb > 0.5 ? "#fff6d0" : "#8b8f7c";
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, 7); ctx.fill(); ctx.stroke();
    });
    s.glow(4.4, 3.4, 3.1, 190, "#ffdf8e", bulb * 0.5);
  },
};

const rack: Scene = {
  length: 7, night: true, centre: [3.6, 3.2, 1.9], size: [400, 380],
  alt: "Two people wheel in an empty server rack. Eight trays slide into it one by one. It is plugged in, the room lights dim, and the rack lights up.",
  draw(s, t) {
    const roll = 5.5 * (1 - ease(t, 0.2, 1.4));
    const plugged = t > 4.9;
    const on = (r: number) => ease(t, 5.3 + r * 0.13, 0.2);
    room(s, 7.4, 6.4, 5.2, 1, "#dfe7d0");
    s.on("left", 5, 0, 1.6, (c) => {
      rect(c, 0, 0, 14, 16, PAPER);
      c.fillStyle = INK; c.fillRect(4, 5, 2, 5); c.fillRect(9, 5, 2, 5);
    });
    s.on("left", 1.2, 0, 4.7, (c) => {
      rect(c, 0, 0, 62, 20, "#f0d35c");
      c.fillStyle = INK; c.font = "700 9px Archivo, sans-serif"; c.fillText("DO NOT", 6, 9); c.fillText("TURN OFF", 6, 17);
    });
    s.person(6.8, 0.5, TEAM[1], { size: 1.75, gaze: -0.8, ...(t > 6 ? { hop: Math.max(0, Math.sin((t - 6) * 9)) * 0.25 * (t < 7.1 ? 1 : 0) } : {}) });
    const x = 1 + roll, y = 1.5, w = 2, d = 2.2, h = 4.4;
    s.fade(1 - (roll - 4.5), () => {
      s.box(x, y, 0.12, w, d, h, "#2b3a35");
      s.on("right", x + w, y + d, 0.12 + h, (c) =>
        rackFront(c, d * UNIT, h * UNIT, 8, t, on, (r) => t > 2 + r * 0.32 + 0.45));
      // Trays on their way in.
      const th = (h * UNIT - 8) / 8 / UNIT;
      for (let r = 0; r < 8; r++) {
        const p = ease(t, 2 + r * 0.32 - 0.1, 0.55);
        if (p <= 0 || p >= 1) continue;
        const out = (1 - p) * 3.4;
        const from = Math.max(0, out - 1.7);
        s.fade(p * 5, () => s.box(x + w + from, y + 0.15, 0.12 + 0.15 + r * th, out - from, d - 0.3, th * 0.8, "#6d8078"));
      }
    });
    const cable: [number, number, number][] = [[3, 1.7, 0.2], [3.5, 1.5, 0], [4.1, 1.7, 0], [4.8, 0.9, 0], [5.25, 0.05, 0.3], [5.25, 0.05, 1.3]];
    const reach = ease(t, 4.3, 0.6) * (cable.length - 1);
    if (reach > 0) {
      const shown = cable.slice(0, Math.floor(reach) + 1);
      const next = cable[Math.floor(reach) + 1], last = shown.at(-1)!, part = reach % 1;
      if (next) shown.push([0, 1, 2].map((i) => last[i]! + (next[i]! - last[i]!) * part) as [number, number, number]);
      const { ctx } = s;
      ctx.save();
      s.poly(shown, null, "#b3261e", false);
      ctx.lineWidth *= 2.4;
      ctx.strokeStyle = "#b3261e";
      ctx.stroke();
      ctx.restore();
    }
    // The pusher lets go and steps back to look.
    const aside = ease(t, 1.7, 0.9);
    const push = { x: x + w + 0.6, y: 2.7 };
    s.person(push.x + (3.5 - push.x) * aside, push.y + (5.8 - push.y) * aside, YOU, {
      size: 1.75, back: t < 1.7, gaze: 0.6, ...(t < 2.6 ? { walk: t * 10 } : {}), ...(t > 6.2 ? { wave: Math.min(t, 7.6) } : {}),
    });
    const flicker = t < 5.5 ? 0.45 + 0.35 * Math.sign(Math.sin(t * 38)) : 0.42;
    s.dim(plugged ? flicker : 0);
    s.glow(3.2, 2.6, 2.3, 150, LIME, on(7) * 0.4);
  },
};

const GUESSES = ["the", "Tuesday", "spoon", "the the", "moon", "hat"];
const NEON: Record<Family, string> = { Recurrent: "#7db4ff", Convolutional: "#ffa566", Attention: "#5fe0b4" };

/** How each architecture reads, as a moving diagram about 300 pixels wide. */
const READING: Record<Family, (c: CanvasRenderingContext2D, t: number) => void> = {
  Recurrent(c, t) {
    // One word at a time, carrying a memory along.
    const now = (t * 2.6) % 8;
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 44, heat = i <= now ? Math.max(0.25, 1 - (now - i) * 0.28) : 0.15;
      c.globalAlpha = heat;
      if (i < 6) { c.beginPath(); c.moveTo(x + 12, 0); c.lineTo(x + 32, 0); c.stroke(); }
      c.beginPath(); c.arc(x, -19, 9, 0.7, Math.PI - 0.7, true); c.stroke();
      c.beginPath(); c.arc(x, 0, 11, 0, 7); c.fill();
    }
  },
  Convolutional(c, t) {
    // A small window sliding across everything.
    const step = Math.floor(t * 7) % 27, wx = step % 9, wy = Math.floor(step / 9);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) {
      const inside = i >= wx && i < wx + 3 && j >= wy && j < wy + 3;
      c.globalAlpha = inside ? 1 : 0.14 + noise(i * 5 + j * 11) * 0.22;
      c.fillRect((i - 5.5) * 23, (j - 3) * 15, 20, 12);
    }
    c.globalAlpha = 1;
    c.strokeRect((wx - 5.5) * 23 - 2, (wy - 3) * 15 - 2, 70, 46);
  },
  Attention(c, t) {
    // Every word looks at every other word at once.
    const focus = Math.floor(t * 1.7) % 7, into = clamp(((t * 1.7) % 1) * 3);
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 44, fx = (focus - 3) * 44;
      if (i !== focus) {
        c.globalAlpha = into * (0.2 + 0.8 * noise(focus * 17 + i * 3));
        c.beginPath(); c.moveTo(fx, -8); c.quadraticCurveTo((x + fx) / 2, -14 - Math.abs(x - fx) * 0.45, x, -8); c.stroke();
      }
      c.globalAlpha = i === focus ? 1 : 0.4;
      c.beginPath(); c.roundRect(x - 16, -7, 32, 14, 3); c.fill();
    }
  },
};

function training(family: Family, budget: number): Scene {
  const racks = clamp(Math.floor(Math.log2(budget / 100)), 1, 5);
  const w = Math.max(5, racks * 1.9 + 0.8), first = (w - racks * 1.9 + 0.4) / 2;
  const colour = NEON[family];
  return {
    length: 7.2, night: true, centre: [w / 2 + 0.7, 2.3, 3.5 + racks * 0.25], size: [Math.max(400, w * 24 + 200), 405 + racks * 24],
    alt: `Pages of text stream into ${racks === 1 ? "a rack" : `${racks} racks`} of machines. Above, a diagram shows how a ${family} model reads, while it guesses the missing word in "The cat sat on the…". It gets as far as "hat".`,
    draw(s, t) {
      const { ctx } = s;
      s.box(-0.2, -0.2, -0.3, w + 0.2, 6.7, 0.3, "#31473e");
      for (let r = 0; r < racks; r++) {
        const x = first + r * 1.9;
        s.drop(t, r * 0.15, (z) => {
          s.box(x, 0.4, z, 1.5, 1.3, 3, "#2b3a35");
          s.on("left", x, 1.7, z + 3, (c) => rackFront(c, 1.5 * UNIT, 3 * UNIT, 8, t, (row) => ease(t, 0.7 + r * 0.15 + row * 0.05, 0.2)));
        });
        s.glow(x + 0.75, 1.8, 1.5, 70, LIME, ease(t, 0.9, 0.5) * 0.28);
      }
      // Pages, nearest the racks first so nearer ones overlap them.
      const pages = Array.from({ length: racks * 6 }, (_, i) => ({ i, p: (t * 0.3 + i / 6 + noise(i) * 0.1) % 1 }));
      for (const { i, p } of pages.sort((a, b) => b.p - a.p)) {
        const x = first + (i % racks) * 1.9 + 0.55 + (noise(i + 9) - 0.5) * 1.6 * (1 - p);
        const y = 6.3 - p * 4.5, z = 0.7 + Math.sin(p * Math.PI) * 1.1 + p * 0.9;
        s.fade(Math.min(p * 6, (1 - p) * 8) * ease(t, 0.8, 0.8), () => s.on("left", x, y, z, (c) => {
          const k = 1 - p * 0.35;
          c.scale(k, k);
          c.strokeStyle = INK;
          rect(c, 0, 0, 15, 19, PAPER);
          c.fillStyle = "#8fa396";
          for (let l = 0; l < 5; l++) c.fillRect(2.5, 3 + l * 3, l === 4 ? 6 : 10, 1.2);
        }));
      }
      s.drop(t, 0.5, () => s.person(w - 0.6, 5.6, YOU, { back: true }));

      const seen = ease(t, 1.3, 0.7);
      const [cx, base] = s.at(w / 2, 1, 3);
      const cy = base - 118 - racks * 13;
      s.fade(seen * 0.16, () => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(cx - 14, base + 14); ctx.lineTo(cx + 14, base + 14); ctx.lineTo(cx + 170, cy + 62); ctx.lineTo(cx - 170, cy + 62);
        ctx.fill();
      });
      s.fade(seen, () => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.save();
        READING[family](ctx, t);
        ctx.restore();
        ctx.font = "600 17px Archivo, sans-serif";
        const lead = "The cat sat on the ";
        const width = ctx.measureText(lead).width;
        const left = -(width + 66) / 2;
        ctx.fillStyle = PAPER;
        ctx.fillText(lead, left, 48);
        const n = Math.floor((t - 2.3) / 0.8);
        ctx.fillStyle = colour;
        if (n >= 0) ctx.fillText(GUESSES[Math.min(n, GUESSES.length - 1)]!, left + width, 48);
        ctx.fillRect(left + width, 53, 66, 2);
        ctx.restore();
      });
    },
  };
}

function words(score: number): Scene {
  const reply = firstWords(score);
  return {
    length: 6.2, night: true, centre: [5, 2.6, 2.2], size: [430, 400],
    alt: `The team watches a big screen. Someone types "say hello". The model answers: "${reply}" Everyone jumps for joy.`,
    draw(s, t) {
      room(s, 10, 5.2, 5.2, 1, "#8fa294", "#7d8f80");
      const typed = Math.floor(clamp((t - 0.7) / 0.9) * 11);
      const said = Math.floor(clamp((t - 2.7) / 1.6) * reply.length);
      s.dim(0.5);
      s.on("left", 0.7, 0, 4.8, (c) => {
        c.strokeStyle = INK;
        rect(c, 0, 0, 224, 88, "#0c1a15");
        c.font = "600 15px ui-monospace, monospace";
        c.fillStyle = "#8fb39c";
        c.fillText(("> say hello").slice(0, typed), 12, 24);
        c.fillStyle = LIME;
        let left = said;
        const lines = wrap(reply, 22);
        let end: [number, number] = [12 + c.measureText("> say hello".slice(0, typed)).width, 24];
        lines.forEach((line, i) => {
          const part = line.slice(0, Math.max(0, left));
          left -= line.length;
          if (part) end = [12 + c.measureText(part.trimEnd()).width, 48 + i * 20];
          c.fillText(part, 12, 48 + i * 20);
        });
        if (t < 2.3 || t > 2.7 ? Math.sin(t * 7) > -0.2 : true) c.fillRect(end[0] + 3, end[1] - 11, 7, 13);
      });
      const joy = t > 4.7;
      const crowd: [number, number, Look][] = [[1.6, 2.9, TEAM[0]], [3.9, 3.3, YOU], [6, 2.9, TEAM[1]], [8.2, 3.3, TEAM[2]]];
      crowd.forEach(([x, y, who], i) => {
        const jump = joy && t < 7.4 ? Math.abs(Math.sin((t - 4.7) * 6 + i)) * 0.5 : 0;
        s.person(x, y, who, { back: !joy, hop: jump, size: 1.15, ...(joy ? { wave: Math.min(t, 7.4) + i } : {}) });
      });
      s.glow(4.8, 0.6, 3, 190, LIME, 0.22 + (joy ? 0.12 : 0));
    },
  };
}

const STEPS = ["Try it", "Try it again", "Write it down"];

/** The same for every technique but for its name, so it can't say how strong one is. */
function technique(id: TechniqueId): Scene {
  const { name } = TECHNIQUES[id];
  const BINDER = "#c8475a", SHELF = { x: 7.3, z: 2.2 };
  return {
    length: 6.8, night: false, centre: [4.9, 2.6, 1.5], size: [440, 380],
    alt: `Your team ticks off the last of three steps on a whiteboard headed "${name}". Pages drop into a binder on the table. You carry it to an empty shelf, and everyone waves.`,
    draw(s, t) {
      room(s, 10, 5.4, 4, 1, "#eef3e2", "#c3d2b0");
      s.on("left", 0.5, 0, 3.7, (c) => {
        rect(c, 0, 0, 152, 76, PAPER);
        c.fillStyle = INK;
        c.font = "700 12px Archivo, sans-serif";
        c.fillText(name, 8, 16);
        c.fillRect(8, 20, c.measureText(name).width, 1.2);
        c.save();
        c.translate(88, 28);
        c.scale(0.75, 0.95);
        network(c, () => 1);
        c.restore();
        c.font = "600 10px Archivo, sans-serif";
        STEPS.forEach((step, i) => {
          const y = 28 + i * 15;
          rect(c, 9, y, 9, 9, "#ffffff");
          c.fillStyle = INK;
          c.fillText(step, 24, y + 8);
          // Two are done before we arrive. The last is ticked as we watch.
          const p = i < 2 ? 1 : ease(t, 3, 0.35);
          if (p <= 0) return;
          c.save();
          c.strokeStyle = "#2f8f5c";
          c.lineWidth *= 2;
          c.beginPath();
          c.moveTo(10, y + 4);
          c.lineTo(10 + 3 * clamp(p * 2), y + 4 + 4 * clamp(p * 2));
          if (p > 0.5) c.lineTo(13 + 8 * (p * 2 - 1), y + 8 - 11 * (p * 2 - 1));
          c.stroke();
          c.restore();
        });
      });
      // Room on the shelf for every technique there is.
      const slot = 0.44, width = TECHNIQUE_IDS.length * slot + 0.1;
      s.box(SHELF.x, 0, SHELF.z - 0.1, width, 0.55, 0.1, WOOD);
      const binder = (x: number, y: number, z: number) => {
        s.box(x, y, z, 0.32, 0.45, 0.72, BINDER);
        s.on("left", x, y + 0.45, z + 0.72, (c) => rect(c, 2, 3, 4.3, 8, PAPER, false));
      };
      const picked = t > 3.9, walked = ease(t, 4, 1.2), put = ease(t, 5.2, 0.5);
      if (put >= 1) binder(SHELF.x + 0.1, 0.06, SHELF.z);

      const cheer = t > 5.8;
      const joy = (i: number): Pose => (cheer ? { wave: Math.min(t, 7.8) + i, hop: t < 7.8 ? Math.abs(Math.sin((t - 5.8) * 6 + i)) * 0.3 : 0 } : {});
      s.person(1.5, 1.2, TEAM[0], { back: !cheer, ...(t > 2.7 && t < 3.5 ? { wave: 0.14 } : {}), ...joy(0) });
      const at = { x: 4.4 + 3.1 * walked, y: 2.1 - 0.8 * walked };
      const walking = walked > 0 && walked < 1;
      const you = () => s.person(at.x, at.y, YOU, { back: walked >= 1 && !cheer, gaze: picked ? 0.8 : 0, ...(walking ? { walk: t * 9 } : {}), ...joy(1) });
      const held = () => {
        if (!picked || put >= 1) return;
        const from = { x: at.x + 0.1, y: at.y + 0.2, z: 0.75 };
        s.fade(ease(t, 3.9, 0.2) * 3, () => binder(from.x + (SHELF.x + 0.1 - from.x) * put, from.y + (0.06 - from.y) * put, from.z + (SHELF.z - from.z) * put));
      };
      // Facing the shelf, you're between us and the binder.
      for (const draw of walked < 1 ? [you, held] : [held, you]) draw();

      s.person(2.7, 2.9, TEAM[1], { sit: true, gaze: cheer ? 0.6 : 0.8, ...joy(2), hop: 0 });
      s.person(6.4, 2.9, TEAM[2], { sit: true, gaze: cheer ? 0.6 : -0.8, ...joy(3), hop: 0 });
      table(s, 2.2, 3, 4.7, 1.3, 0.8, PINE);
      if (!picked) {
        s.box(4.1, 3.3, 0.9, 0.72, 0.6, 0.08, BINDER);
        const lands = (page: number) => 0.5 + page * 0.3;
        const page = (z: number) => s.on("top", 4.16, 3.35, z, (c) => {
          rect(c, 0, 0, 0.6 * UNIT, 0.5 * UNIT, PAPER);
          c.fillStyle = "#8fa396";
          for (let l = 0; l < 4; l++) c.fillRect(2.5, 2.5 + l * 2.6, l === 3 ? 6 : 10, 1);
        });
        // The pile is one block, or the outlines of its pages would turn it black.
        const pile = Array.from({ length: 7 }, (_, i) => i).filter((i) => t >= lands(i) + 0.55).length;
        s.box(4.16, 3.35, 0.98, 0.6, 0.5, pile * 0.04, PAPER);
        if (pile) page(0.98 + pile * 0.04);
        for (let i = pile; i < 7; i++) s.drop(t, lands(i), (z) => page(1.02 + i * 0.04 + z));
        s.drop(t, 3.3, (z) => s.box(4.1, 3.3, 1.26 + z, 0.72, 0.6, 0.06, BINDER));
      }
      plant(s, 9.3, 4.6);
    },
  };
}

function launch(market: "Enterprise" | "Consumer"): Scene {
  const N = 7, GAP = 2.1, mid = 3 * GAP + 0.7;
  return {
    length: 6, night: true, centre: [mid, mid, 0.9], size: [500, 370],
    alt: `A ${market === "Enterprise" ? "business district" : "neighbourhood"} at night. A ring of light spreads from your small office, and windows light up as it passes.`,
    draw(s, t) {
      const { ctx } = s;
      s.box(-1, -1, -0.3, N * GAP + 1.2, N * GAP + 1.2, 0.3, "#2c4038");
      for (let i = 0; i < N; i++) {
        s.poly([[i * GAP - 0.4, -1, 0], [i * GAP - 0.4, N * GAP + 0.2, 0]], null, "#3f584d", false);
        s.poly([[-1, i * GAP - 0.4, 0], [N * GAP + 0.2, i * GAP - 0.4, 0]], null, "#3f584d", false);
      }
      for (const start of [1.3, 3.3, 5.3, 7.3, 9.3].map((b) => (t > 9.3 ? b + Math.floor((t - 9.3) / 2) * 2 : b))) {
        const r = (t - start) * 2.7;
        if (r <= 0 || r > 9.5) continue;
        s.fade(1 - r / 9.5, () => {
          s.poly(Array.from({ length: 48 }, (_, i) => [mid + Math.cos(i / 7.64) * r, mid + Math.sin(i / 7.64) * r, 0]), null, LIME);
          ctx.lineWidth *= 3;
          ctx.stroke();
        });
      }
      const lots = Array.from({ length: N * N }, (_, n) => [n % N, Math.floor(n / N)] as const).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
      for (const [i, j] of lots) {
        const [x, y] = [i * GAP, j * GAP], seed = noise(i * 13 + j * 29 + 3);
        if (i === 3 && j === 3) {
          const press = 1 + 0.08 * Math.max(0, Math.sin((t - 1.1) * 12)) * (t > 1.1 && t < 1.4 ? 1 : 0);
          tower(s, x, y, 1.4, 1.4, 1.1 * press, "#e0701f", 5, () => WARM);
          s.poly([[x + 0.7, y + 0.7, 1.1], [x + 0.7, y + 0.7, 2]], null, PAPER, false);
          s.glow(x + 0.7, y + 0.7, 2, 26 + 8 * Math.sin(t * 5), LIME, ease(t, 0.6, 0.6));
          continue;
        }
        const hit = 1.3 + Math.hypot(x + 0.7 - mid, y + 0.7 - mid) / 2.7;
        const reached = ease(t, hit, 0.9);
        if (market === "Enterprise") {
          const front = i + j > 6;
          tower(s, x, y, 1.4, 1.4, front ? 0.65 + seed * 0.7 : 1.4 + seed * 3.2, "#4a6159", i * 7 + j, (n) =>
            n < reached * 0.55 ? LIME : n > 0.88 ? "#b8a878" : "#22352e");
        } else {
          house(s, x, y, seed, seed < reached * 0.75 ? LIME : seed > 0.9 ? "#b8a878" : "#22352e");
        }
      }
    },
  };
}

/** The first customer to hand their work over. */
const CUSTOMER: Look = { shirt: "#4f9a8a", hair: "#8c4a1f", skin: "#f0c9a4" };

/** What the customer sees: a terminal that fixes its own bug. Drawn 224 by 104. */
function terminal(c: CanvasRenderingContext2D, t: number) {
  rect(c, 0, 0, 224, 104, "#0c1a15");
  c.font = "600 13px ui-monospace, monospace";
  const typed = "> fix the login bug".slice(0, 2 + Math.floor(clamp((t - 0.5) / 0.9) * 17));
  c.fillStyle = "#8fb39c";
  c.fillText(typed, 10, 20);
  if (t < 1.9) c.fillRect(12 + c.measureText(typed).width, 9, 7, 13);
  c.fillStyle = LIME;
  const lines: [from: number, text: string][] = [[1.9, "reading 41 files"], [2.6, "found it: line 212"], [3.3, "testing"], [5.2, "fixed. so sorry."]];
  lines.forEach(([from, text], i) => c.fillText(text.slice(0, Math.floor(clamp((t - from) / 0.4) * text.length)), 10, 40 + i * 18));
  for (let i = 0; i < 9 && t > 3.6; i++) rect(c, 76 + i * 15, 66, 10, 10, t > 3.9 + i * 0.13 ? LIME : "#e0604c", false);
}

/** What the customer sees: an app that builds itself, then gets tried out. Drawn 224 by 104. */
function builder(c: CanvasRenderingContext2D, t: number) {
  rect(c, 0, 0, 224, 104, PAPER);
  rect(c, 0, 0, 224, 11, "#8fa396");
  ["#e0604c", "#f0d35c", LIME].forEach((dot, i) => { c.fillStyle = dot; c.beginPath(); c.arc(8 + i * 9, 5.5, 2.6, 0, 7); c.fill(); });
  c.fillStyle = INK;
  c.font = "600 13px Archivo, sans-serif";
  wrap("An app that feeds my cat".slice(0, Math.floor(clamp((t - 0.5) / 0.9) * 24)), 12).forEach((line, i) => c.fillText(line, 9, 32 + i * 16));
  // The app, one piece at a time.
  const piece = (from: number, x: number, y: number, draw: () => void) => {
    const grown = spring(t, from, 0.35);
    if (grown <= 0) return;
    c.save();
    c.translate(x, y);
    c.scale(grown, grown);
    draw();
    c.restore();
  };
  piece(1.9, 164, 57, () => rect(c, -50, -40, 100, 80, "#dfe9f5"));
  piece(2.5, 164, 41, () => {
    c.fillStyle = "#e0701f";
    c.beginPath();
    c.moveTo(-14, -4); c.lineTo(-13, -18); c.lineTo(-5, -12); c.lineTo(5, -12); c.lineTo(13, -18); c.lineTo(14, -4);
    c.arc(0, -1, 14, 0, Math.PI);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK;
    for (const x of [-5, 5]) { c.beginPath(); c.arc(x, -3, 1.8, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(-3, 4); c.lineTo(0, 6); c.lineTo(3, 4); c.stroke();
  });
  const clicks = [4.4, 4.9, 5.4], fed = clicks.filter((at) => t > at).length;
  const down = clicks.some((at) => t > at && t < at + 0.15);
  c.textAlign = "center";
  piece(3.1, 164, 70, () => {
    rect(c, -30, -9, 60, 18, down ? "#2c6e49" : "#3f9c6b");
    c.fillStyle = PAPER; c.font = "700 11px Archivo, sans-serif"; c.fillText("FEED", 0, 4);
  });
  piece(3.6, 164, 91, () => { c.fillStyle = INK; c.font = "600 10px Archivo, sans-serif"; c.fillText(`Dinners today: ${fed}`, 0, 0); });
  c.textAlign = "start";
  const p = ease(t, 3.6, 0.7);
  pointer(c, 40 + 148 * p, 92 - 25 * p, ease(t, 1.7, 0.3));
}

/** A mouse pointer that nobody is holding. */
function pointer(c: CanvasRenderingContext2D, x: number, y: number, shown: number) {
  c.save();
  c.globalAlpha *= shown;
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(0, 15); c.lineTo(4, 11.5); c.lineTo(7, 17); c.lineTo(9.5, 15.8); c.lineTo(6.8, 10.5); c.lineTo(11, 10); c.closePath();
  c.fillStyle = PAPER; c.fill(); c.stroke();
  c.restore();
}

function coding(product: ProductId): Scene {
  const typed = product === "cli";
  return {
    length: 6.4, night: true, centre: [5, 2.8, 2.2], size: [430, 410],
    alt: `Someone at home types a request and walks off to an armchair. Behind them, a big screen carries on alone: ${typed
      ? "it finds a bug, turns a row of red tests green and apologises" : "an app for feeding a cat builds itself, and the pointer tries it out"}. They're asleep before it's done.`,
    draw(s, t) {
      room(s, 10, 5.6, 5.2, 1, "#93a3ae", "#8a7f70");
      s.dim(0.45);
      s.on("left", 0.7, 0, 4.85, (c) => { c.strokeStyle = INK; (typed ? terminal : builder)(c, t); });
      s.glow(5, 0.4, 3, 190, typed ? LIME : "#cfe0ff", 0.2 + 0.14 * ease(t, 5.2, 0.5));

      plant(s, 0.7, 1.1, 1.3);
      // The chair's back and seat, then whoever is in it, then the arm nearest us.
      const walked = ease(t, 1.7, 1.5), seated = walked >= 1;
      s.box(7, 2.4, 0, 1.9, 0.4, 1.5, "#a9626a");
      s.box(7, 2.8, 0, 1.9, 1.1, 0.5, "#a9626a");
      s.box(7, 2.8, 0.5, 0.35, 1.1, 0.35, "#a9626a");
      const asleep = t > 4.2;
      if (seated) {
        s.ctx.save();
        // A sitting figure stops at the waist, so bring that down to the cushion and give them a lap.
        s.ctx.translate(0, 15 - 0.5 * UNIT);
        s.person(7.95, 3.2, CUSTOMER, { sit: true, size: 1.15, gaze: -0.8, asleep, hop: asleep ? 0.02 + Math.sin(t * 2.2) * 0.02 : 0 });
        s.ctx.restore();
        s.box(7.67, 3.2, 0.5, 0.56, 0.75, 0.22, "#33443c");
      }
      s.box(8.55, 2.8, 0.5, 0.35, 1.1, 0.35, "#a9626a");

      desk(s, 2.6, 3.2, t < 1.7 ? CUSTOMER : null, { size: 1.15, hop: Math.abs(Math.sin(t * 14)) * (t > 0.5 && t < 1.4 ? 0.04 : 0) });
      s.glow(4, 3.6, 1.2, 55, typed ? LIME : "#cfe0ff", 0.35);
      if (t >= 1.7 && !seated) s.person(3.6 + 4.3 * walked, 3.05 + 0.85 * walked, CUSTOMER, { size: 1.15, walk: t * 9, gaze: 0.8 });
      s.say(7.95, 3.2, "Zzz", spring(t, 4.4, 0.35), 2.15);
    },
  };
}

function board(amount: number): Scene {
  const bundles = clamp(Math.round(amount / 200), 3, 24);
  return {
    length: 7.4, night: false, centre: [4.4, 3, 1.1], size: [420, 330],
    alt: "Three people in suits file into a meeting room and sit down. You sign a contract, bundles of money land on the table, and one of them asks about revenue.",
    draw(s, t) {
      room(s, 9, 6, 3.3, 1, "#eef3e2", "#c3d2b0");
      for (const x of [0.7, 3.5, 6.3]) s.on("left", x, 0, 2.9, (c) => {
        rect(c, 0, 0, 54, 42, "#bcd6dc");
        c.save();
        c.beginPath(); c.rect(0, 0, 54, 42); c.clip();
        for (let i = 0; i < 6; i++) { const h = 8 + noise(i + x) * 24; rect(c, i * 10 - 2, 42 - h, 9, h, "#8fa9a4", false); }
        c.restore();
      });
      const seats = [2.7, 4.7, 6.7];
      const asking = t > 6.4;
      BOARD.forEach((who, i) => {
        const p = ease(t, 0.3 + i * 0.6, 1.5);
        const x = 10 + (seats[i]! - 10) * p;
        s.fade((10.2 - x) * 2, () => s.person(x, 1.9, who, p < 1 ? { walk: t * 10, gaze: -0.6 } : { sit: true, gaze: asking ? -1 : 0 }));
      });
      s.person(0.9, 3.6, YOU, { gaze: 1 });
      table(s, 1.6, 2.4, 6.4, 1.7, 0.8, PINE);
      s.drop(t, 2.6, (z) => s.on("top", 1.9, 2.9, 0.9 + z, (c) => {
        rect(c, 0, 0, 16, 22, PAPER);
        c.fillStyle = "#8fa396";
        for (let l = 0; l < 4; l++) c.fillRect(3, 3 + l * 3, 10, 1);
        c.save();
        c.beginPath(); c.rect(0, 14, 2 + 13 * ease(t, 3, 0.7), 8); c.clip();
        c.strokeStyle = "#1f6fd6";
        c.beginPath(); c.moveTo(3, 19); c.bezierCurveTo(6, 13, 7, 22, 9, 17); c.bezierCurveTo(10, 15, 11, 20, 14, 17); c.stroke();
        c.restore();
      }));
      for (let b = 0; b < bundles; b++) {
        const spot = b % 8, layer = Math.floor(b / 8);
        s.drop(t, 3.8 + b * (1.4 / bundles), (z) => {
          const [x, y] = [3.6 + (spot % 4) * 0.72, 2.75 + Math.floor(spot / 4) * 0.55];
          s.box(x, y, 0.9 + layer * 0.2 + z, 0.62, 0.42, 0.18, "#8cb87c");
          s.on("top", x + 0.24, y, 1.08 + layer * 0.2 + z, (c) => rect(c, 0, 0, 4, 0.42 * UNIT, PAPER, false));
        });
      }
      const lines: [number, number, string][] = [[0, 5.2, "Love it."], [1, 5.8, "Love it."], [2, 6.4, "And the revenue?"]];
      for (const [i, from, text] of lines) if (i === 2 || t < from + 0.6) s.say(seats[i]!, 1.9, text, spring(t, from, 0.3), 1.85);
    },
  };
}

function officeWalls(s: Iso) {
  room(s, 9.6, 6.8, 3.2, 1, "#eef3e2", "#c3d2b0");
  for (const x of [1, 5.6]) s.on("left", x, 0, 2.7, (c) => {
    rect(c, 0, 0, 76, 32, "#bcd6dc");
    c.beginPath(); c.moveTo(38, 0); c.lineTo(38, 32); c.stroke();
  });
  s.on("right", 0, 5.2, 2.7, (c) => {
    rect(c, 0, 0, 60, 34, PAPER);
    c.save();
    c.strokeStyle = "#1f6fd6";
    c.beginPath(); c.moveTo(8, 28); c.bezierCurveTo(26, 27, 42, 18, 50, 6); c.stroke();
    c.restore();
  });
}

const DESKS = [[1, 1.5], [3.9, 1.5], [6.8, 1.5], [1, 4.6], [6.4, 4.6]] as const;

function hire(role: "researcher" | "engineer"): Scene {
  return {
    length: 6, night: false, centre: [4.7, 3.4, 0.9], size: [440, 330],
    alt: "Your team is at work in a small office. A new colleague walks in with a box, unpacks at the empty desk, and everyone waves.",
    draw(s, t) {
      officeWalls(s);
      const greet = t > 3.4 && t < 5.4;
      [YOU, ...TEAM].forEach((who, i) => {
        const [x, y] = DESKS[i]!;
        desk(s, x, y, who, { gaze: t > 0.8 ? 0.9 : 0, ...(greet ? { wave: t + i * 0.7 } : {}) });
      });
      plant(s, 4.8, 5.2);
      const [x, y] = DESKS[4];
      const p = ease(t, 0.4, 2.3);
      const at = 10.4 + (x + 1 - 10.4) * p;
      s.fade((10.4 - at) * 2.5, () =>
        s.person(at, y - 0.15, NEWCOMER, p < 1 ? { walk: t * 9, carry: "box", gaze: -0.8 } : { sit: true, gaze: greet ? -0.8 : 0 }));
      desk(s, x, y, null, {}, spring(t, 3.2, 0.5));
      if (p >= 1) s.box(x + 0.15, y + 0.3, 0.85, 0.55, 0.45, 0.4, CARD);
      s.say(x + 1, y - 0.15, role === "engineer" ? "Who wrote this?" : "Is that axis labelled?", spring(t, 5, 0.35), 1.8);
    },
  };
}

const bankrupt: Scene = {
  length: 7, night: true, centre: [4.7, 3.4, 0.9], size: [440, 330],
  alt: "The office empties. The server rack is wheeled away, then the team leave with their boxes, then the desks go. You are left holding a plant as the lights go out.",
  draw(s, t) {
    officeWalls(s);
    const gone = ease(t, 0.5, 1.5) * 3;
    s.fade(1 - (gone - 1.6), () => {
      s.box(8.4 + gone, 0.15, 0, 1, 1, 2.3, "#2b3a35");
      s.on("left", 8.4 + gone, 1.15, 2.3, (c) => rackFront(c, UNIT, 2.3 * UNIT, 6, t, () => (t < 0.5 ? 1 : 0)));
    });
    const alone = ease(t, 4, 1.1);
    const you = () => s.person(2 + 2.6 * alone, 1.35 + 2.2 * alone, YOU, alone > 0 ? { carry: "plant", ...(alone < 1 ? { walk: t * 9 } : {}) } : { sit: true, gaze: 0.6 });
    if (alone === 0) you();
    DESKS.slice(0, 4).forEach(([x, y], i) => {
      const leave = i ? ease(t, [0, 1.7, 1.1, 2.2][i]!, 1.9) : 0;
      const wx = x + 1 + (10.8 - x) * leave;
      if (i) s.fade((10.6 - wx) * 2, () => s.person(wx, y - 0.15, TEAM[i - 1]!, leave > 0 ? { walk: t * 9 + i, carry: "box", gaze: 0.8 } : { sit: true, gaze: 0.6 }));
      s.fade(1 - ease(t, 3.3 + i * 0.15, 0.5), () => desk(s, x, y, null, {}, 1));
    });
    const off = t < 5.4 ? 0 : t < 5.9 ? (Math.sin(t * 45) > 0 ? 0.6 : 0.2) : 0.72;
    s.dim(off);
    // Drawn after the dark, so you stay in the last of the light.
    s.glow(4.6, 3.5, 0.6, 85, "#ffdf8e", ease(t, 5.4, 0.8) * 0.45);
    if (alone > 0) you();
  },
};

const ousted: Scene = {
  length: 6, night: true, centre: [2.9, 4, 2.2], size: [380, 400],
  alt: "Rain at night. You walk out of the office building carrying a box. Three figures watch from a lit window upstairs. A padlock appears on the door.",
  draw(s, t) {
    const { ctx } = s;
    s.box(-1.5, -1.5, -0.3, 9, 10.5, 0.3, "#8a998d");
    s.box(1.6, 3.6, 0, 1.6, 5.4, 0.02, "#b4c0b2");
    for (const z of [0, 2.14, 4.28]) {
      s.box(0, 0, z, 5, 3.6, 2.02, "#9db0a4");
      s.box(0, 0, z + 2.02, 5.08, 3.68, 0.12, "#7e9488");
    }
    for (const x of [0.4, 2, 3.6]) s.on("left", x, 3.6, 3.8, (c) => rect(c, 0, 0, 26, 28, "#2c423b"));
    for (const z of [1.7, 3.8, 5.9]) for (const y of [3.2, 1.6]) s.on("right", 5, y, z, (c) => rect(c, 0, 0, 30, 28, "#2c423b"));
    const shut = t > 3.2;
    s.on("left", 1.7, 3.6, 1.75, (c) => {
      rect(c, 0, 0, 36, 45, shut ? "#3c5148" : WARM);
      c.beginPath(); c.moveTo(18, 0); c.lineTo(18, 45); c.stroke();
    });
    s.dim(0.5);
    // Drawn after the dark so it stays lit.
    s.on("left", 0.5, 3.66, 6, (c) => {
      rect(c, 0, 0, 104, 36, WARM);
      c.fillStyle = "#2a2f2b";
      for (let i = 0; i < 3; i++) {
        const x = 24 + i * 28;
        c.beginPath(); c.arc(x, 14, 5.5, 0, 7); c.fill();
        c.beginPath(); c.roundRect(x - 8, 20, 16, 20, 5); c.fill();
      }
      if (t > 4.4) {
        c.save();
        c.translate(88, 26); c.rotate(-0.5 + Math.sin(Math.min(t, 6.5) * 9) * 0.35); c.fillRect(-1.5, -15, 3.5, 15);
        c.restore();
      }
    });
    s.glow(2.5, 3.7, 5.2, 110, WARM, 0.3);
    if (!shut) s.glow(2.4, 3.8, 1, 70, WARM, 0.5);
    const pop = spring(t, 3.7, 0.4);
    if (pop > 0) s.on("left", 2.39, 3.62, 0.95, (c) => {
      c.scale(pop, pop);
      c.beginPath(); c.arc(0, -4, 4, Math.PI, 0); c.lineWidth *= 1.8; c.strokeStyle = PAPER; c.stroke();
      rect(c, -6, -4, 12, 10, "#f0d35c", false);
    });
    const p = ease(t, 0.8, 3);
    s.fade(p * 8, () => s.person(2.4 + p * 0.3, 3.9 + p * 3.6, YOU, { carry: "box", gaze: 0, size: 1.15, ...(p < 1 ? { walk: t * 8 } : {}) }));
    s.glow(2.7, 7.5, 0.9, 70, "#cfe0ff", p * 0.25);
    const [cx, cy] = s.at(3, 4, 2);
    ctx.save();
    ctx.strokeStyle = "rgb(200 220 230 / 0.35)";
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = cx - 420 + noise(i) * 840, y = cy - 330 + ((noise(i + 400) + t * (0.9 + noise(i + 50) * 0.4)) % 1) * 660;
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13);
    }
    ctx.stroke();
    ctx.restore();
  },
};

function finished(worth: number): Scene {
  // One extra floor for roughly every 45% on the final score, so a great result looks like one.
  const floors = clamp(Math.round(2 + Math.log2(worth / 1000 + 1) * 1.9), 2, 16);
  const FLOOR = 0.75, W = 2.6, x = 5, y = 5;
  const top = floors * FLOOR, sky = Math.max(top, 5.5);
  return {
    length: 6.4, night: true, centre: [x + 1.3, y + 1.3, sky / 2 + 0.8], size: [430, sky * UNIT + 270],
    alt: `Fireworks over the city on New Year's Eve. Your headquarters rises to ${floors} floors, with you and your first team waving from the roof.`,
    draw(s, t) {
      const { ctx } = s;
      const [cx, cy] = s.at(x + 1.3, y + 1.3, sky + 2);
      for (let i = 0; i < 6; i++) {
        const cycle = 2.6, begin = 3.5 + i * 0.42;
        if (t < begin) continue;
        const round = Math.floor((t - begin) / cycle), p = ((t - begin) % cycle) / 1.5;
        if (p > 1) continue;
        const key = i * 11 + round * 5;
        const fx = cx + (noise(key) - 0.5) * 380, fy = cy + 10 - noise(key + 1) * 90 + p * p * 16;
        const r = (34 + noise(key + 2) * 26) * (1 - (1 - p) ** 3);
        ctx.save();
        ctx.globalAlpha = 1 - p ** 2;
        ctx.fillStyle = [LIME, "#ffa566", "#7db4ff", "#ffe2a0", "#ff9a8a"][Math.floor(noise(key + 3) * 5)]!;
        for (let a = 0; a < 18; a++) for (const k of [1, 0.6]) {
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a * 0.349 + k) * r * k, fy + Math.sin(a * 0.349 + k) * r * k, 2 * (1.2 - p * 0.7), 0, 7);
          ctx.fill();
        }
        ctx.restore();
      }
      s.box(-0.6, -0.6, -0.3, 14, 14, 0.3, "#2c4038");
      const lots = Array.from({ length: 25 }, (_, n) => [n % 5, Math.floor(n / 5)] as const).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
      for (const [i, j] of lots) {
        if (i === 2 && j === 2) {
          for (let f = 0; f < floors; f++) s.drop(t, 0.5 + f * (2.6 / floors), (z) =>
            tower(s, x, y, W, W, FLOOR, "#7d9a8c", f + 3, (n) => (n < 0.8 ? WARM : "#33473e"), f * FLOOR + z));
          s.drop(t, 3.3, () => {
            ctx.translate(0, -top * UNIT);
            const roof: [number, number, Look][] = [[x + 0.7, y + 0.7, TEAM[0]], [x + 1.9, y + 0.8, TEAM[1]], [x + 0.8, y + 1.9, TEAM[2]], [x + 1.9, y + 1.9, YOU]];
            roof.forEach(([px, py, who], k) => s.person(px, py, who, { size: 0.8, wave: t + k, hop: Math.max(0, Math.sin(t * 5 + k * 1.3)) * 0.2 }));
          });
          continue;
        }
        const seed = noise(i * 13 + j * 29 + 8);
        tower(s, i * 2.75 + 0.1, j * 2.75 + 0.1, 1.7, 1.7, i + j > 4 ? 0.6 + seed * 0.7 : 1 + seed * 2.4, "#435850", i * 5 + j, (n) => (n > 0.6 ? "#c9b478" : "#22352e"));
      }
    },
  };
}

export function sceneFor(cue: Cue): Scene {
  switch (cue.id) {
    case "garage": return garage;
    case "rack": return rack;
    case "training": return training(cue.family, cue.budget);
    case "words": return words(cue.score);
    case "technique": return technique(cue.technique);
    case "launch": return launch(PRODUCTS[cue.product].market);
    case "coding": return coding(cue.product);
    case "board": return board(cue.amount);
    case "hire": return hire(cue.role);
    case "finished": return finished(cue.worth);
    case "bankrupt": return bankrupt;
    case "ousted": return ousted;
  }
}
