/**
 * A small isometric drawing kit for the cut-scenes. World units are about a metre: x runs
 * down to the right, y down to the left, z up. There is no depth sorting, so scenes draw
 * from back to front.
 */
export const UNIT = 26;
const COS = Math.cos(Math.PI / 6);

export const INK = "#13231d";
export const LIME = "#cfe8a9";
export const PAPER = "#f3f7ec";

export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
/** 0 before `start`, 1 after `start + length`, eased in between. */
export const ease = (t: number, start: number, length: number) => {
  const p = clamp((t - start) / length);
  return p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
};
/** Like `ease`, but overshoots a little before settling. */
export const spring = (t: number, start: number, length: number) => {
  const p = clamp((t - start) / length) - 1;
  return p <= -1 ? 0 : 1 + 2.7 * p ** 3 + 1.7 * p ** 2;
};
/** A jolt that starts at `at` and dies away, for whatever has just been hit or dropped. */
export const jolt = (t: number, at: number, speed = 26) => (t < at ? 0 : Math.sin((t - at) * speed) * Math.exp((at - t) * 5));
/** A repeatable stand-in for randomness: the same input always gives the same 0–1 value. */
export const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Part of the way from one #rrggbb colour to another. */
export function blend(from: string, to: string, amount: number): string {
  const mix = (i: number) => {
    const [a, b] = [from, to].map((c) => parseInt(c.slice(i, i + 2), 16)) as [number, number];
    return Math.round(a + (b - a) * clamp(amount)).toString(16).padStart(2, "0");
  };
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}

const shades = new Map<string, string>();
/** Lightens (amount > 0) or darkens (amount < 0) a #rrggbb colour. */
export function shade(colour: string, amount: number): string {
  const key = colour + amount;
  let made = shades.get(key);
  if (!made) {
    made = blend(colour, amount > 0 ? "#ffffff" : "#000000", Math.abs(amount));
    shades.set(key, made);
  }
  return made;
}

export interface Look {
  shirt: string;
  hair: string;
  skin: string;
  /** The colour of a tie, worn with a white collar. */
  tie?: string;
  /** The colour of a lanyard, worn with a badge. */
  lanyard?: string;
}
export interface Pose {
  /** Overall scale. */
  size?: number;
  sit?: boolean;
  /** Turned away from us. */
  back?: boolean;
  /** Which way the eyes look, -1 to 1. */
  gaze?: number;
  asleep?: boolean;
  blink?: boolean;
  mood?: "happy" | "shock" | "sad";
  /** Hangs the head, 0 to 1. A quick one is a nod. */
  droop?: number;
  /** Leans to one side, in radians. */
  lean?: number;
  /** How far each arm is lifted, left and right as we see them: 0 at the side, 1 straight up, 1.25 with a hand on the head. */
  arms?: [left: number, right: number];
  /** Walking phase: any increasing number. */
  walk?: number;
  /** Seconds spent waving. */
  wave?: number;
  carry?: "box" | "plant" | "case" | "clipboard" | "extinguisher";
  /** Height off the ground, in units. */
  hop?: number;
}

type Point = [x: number, y: number, z: number];

export class Iso {
  readonly ctx: CanvasRenderingContext2D;
  /** Line width that comes out the same on screen at any zoom. */
  private readonly line: number;

  constructor(ctx: CanvasRenderingContext2D, zoom: number) {
    this.ctx = ctx;
    this.line = 1.3 / Math.max(0.8, zoom);
    ctx.lineJoin = ctx.lineCap = "round";
  }

  at(x: number, y: number, z = 0): [number, number] {
    return [(x - y) * COS * UNIT, (x + y) * 0.5 * UNIT - z * UNIT];
  }

  poly(points: Point[], fill: string | null, stroke: string | null = INK, close = true) {
    const { ctx } = this;
    ctx.beginPath();
    for (const [x, y, z] of points) ctx.lineTo(...this.at(x, y, z));
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = this.line; ctx.stroke(); }
  }

  box(x: number, y: number, z: number, w: number, d: number, h: number, colour: string) {
    if (w <= 0 || d <= 0 || h <= 0) return;
    const [X, Y, Z] = [x + w, y + d, z + h];
    this.poly([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], shade(colour, -0.14));
    this.poly([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], shade(colour, -0.32));
    this.poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], shade(colour, 0.12));
  }

  /**
   * Draws flat on a surface, in pixels of UNIT to the metre, with (0, 0) at the given point.
   * "left" and "right" are upright faces read left to right with v down; "top" is the ground,
   * with u along x and v along y.
   */
  on(face: "left" | "right" | "top", x: number, y: number, z: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(...this.at(x, y, z));
    if (face === "left") ctx.transform(COS, 0.5, 0, 1, 0, 0);
    else if (face === "right") ctx.transform(COS, -0.5, 0, 1, 0, 0);
    else ctx.transform(COS, 0.5, -COS, 0.5, 0, 0);
    draw(ctx);
    ctx.restore();
  }

  fade(alpha: number, draw: () => void) {
    if (alpha <= 0) return;
    this.ctx.save();
    this.ctx.globalAlpha *= clamp(alpha);
    draw();
    this.ctx.restore();
  }

  /** Drops something into place, with a small bounce: `draw` gets how far above its resting height it is. */
  drop(t: number, start: number, draw: (lift: number) => void) {
    const p = clamp((t - start) / 0.55);
    this.fade(p * 3, () => draw(p < 0.65 ? 2.6 * (1 - (p / 0.65) ** 2) : 0.16 * Math.sin(((p - 0.65) / 0.35) * Math.PI)));
  }

  /** Draws higher up: on a roof, a table or a cushion. */
  raised(z: number, draw: () => void) {
    this.ctx.save();
    this.ctx.translate(0, -z * UNIT);
    draw();
    this.ctx.restore();
  }

  /** A soft pool of light, added on top of what is there. */
  glow(x: number, y: number, z: number, radius: number, colour: string, strength: number) {
    if (strength <= 0) return;
    const { ctx } = this;
    const [cx, cy] = this.at(x, y, z);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, colour);
    g.addColorStop(1, "transparent");
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = clamp(strength);
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  /** Darkens the whole picture. */
  dim(amount: number) {
    if (amount <= 0) return;
    const { ctx } = this;
    ctx.save();
    ctx.resetTransform();
    ctx.fillStyle = `rgb(6 17 13 / ${clamp(amount)})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  person(x: number, y: number, look: Look, pose: Pose = {}) {
    const { ctx } = this;
    const { sit, back, asleep, blink, mood, gaze = 0, walk, wave, arms, carry, hop = 0, size = 1, droop = 0, lean = 0 } = pose;
    ctx.save();
    ctx.translate(...this.at(x, y));
    ctx.scale(size, size);
    ctx.lineWidth = this.line / size;
    ctx.strokeStyle = INK;
    ctx.fillStyle = "rgb(19 35 29 / 0.18)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5, 0, 0, 7);
    ctx.fill();
    ctx.translate(0, -hop * UNIT - (walk === undefined ? 0 : Math.abs(Math.sin(walk)) * 1.6));
    ctx.rotate(lean);

    const part = (x0: number, y0: number, w: number, h: number, r: number, fill: string) => {
      ctx.beginPath();
      ctx.roundRect(x0, y0, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };
    if (!sit) {
      const stride = walk === undefined ? 0 : Math.sin(walk) * 2.6;
      part(-5.5, -15 + Math.max(0, -stride), 5, 15 - Math.abs(stride) * 0.5, 2, "#33443c");
      part(0.5, -15 + Math.max(0, stride), 5, 15 - Math.abs(stride) * 0.5, 2, "#33443c");
    }
    const hugs = carry === "box" || carry === "plant";
    const arm = (side: number, up: boolean) => {
      const lifted = arms?.[side < 0 ? 0 : 1] ?? 0;
      const swing = walk === undefined ? 0 : Math.sin(walk) * 0.35;
      ctx.save();
      ctx.translate(side * 7, -29);
      ctx.rotate(lifted ? side * (-0.12 - 3 * lifted) : up ? side * (-2.6 + Math.sin(wave! * 11) * 0.3) : hugs ? -side * 0.55 : side * -0.12 + swing);
      part(-2, 0, 4, 13, 2, shade(look.shirt, -0.16));
      ctx.restore();
    };
    const hold = () => {
      ctx.save();
      if (carry === "case") part(6, -17, 11, 8, 1.5, "#6b4a2c");
      else if (carry === "extinguisher") { part(6, -25, 6, 13, 2.5, "#b3261e"); part(4, -27, 7, 2.5, 1, INK); }
      else if (carry === "clipboard") {
        // Tucked under one arm, which leaves the other free and the badge on show.
        part(-12.5, -28, 9, 13, 1, "#a87b46");
        part(-11.3, -26.3, 6.6, 10.3, 0.5, PAPER);
        ctx.beginPath(); ctx.moveTo(-10, -23.5); ctx.lineTo(-6.5, -23.5); ctx.moveTo(-10, -21); ctx.lineTo(-7.5, -21); ctx.stroke();
      } else if (carry) {
        // A plant is held to one side, so that we can still see who has it.
        if (carry === "plant") ctx.translate(6, 1.5);
        part(carry === "plant" ? -6 : -8, -25, carry === "plant" ? 12 : 16, 11, 1, carry === "plant" ? "#b8643c" : "#c9a36b");
        if (carry === "plant") {
          ctx.fillStyle = "#3f8f5c";
          for (const [lx, a] of [[-3, -0.6], [0, 0], [3, 0.6]] as const) {
            ctx.beginPath();
            ctx.ellipse(lx + a * 5, -31, 2.6, 7, a, 0, 7);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    };
    if (back) hold();
    arm(-1, false);
    part(-7.5, -32, 15, 19, 5, look.shirt);
    if (look.tie && !back) {
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      ctx.moveTo(-3.4, -32); ctx.lineTo(3.4, -32); ctx.lineTo(0, -25); ctx.fill();
      ctx.fillStyle = look.tie;
      ctx.fillRect(-1, -31, 2, 9);
    }
    if (look.lanyard && !back) {
      ctx.save();
      ctx.strokeStyle = look.lanyard;
      ctx.lineWidth *= 1.6;
      ctx.beginPath(); ctx.moveTo(-3.6, -32); ctx.lineTo(0, -22); ctx.lineTo(3.6, -32); ctx.stroke();
      ctx.restore();
      part(-2.6, -22, 5.2, 6, 1, PAPER);
    }
    arm(1, wave !== undefined);

    ctx.save();
    ctx.translate(0, droop * 4.5);
    ctx.beginPath();
    ctx.arc(0, -38.5, 7, 0, 7);
    ctx.fillStyle = back ? look.hair : look.skin;
    ctx.fill();
    ctx.stroke();
    if (!back) {
      ctx.beginPath();
      ctx.arc(0, -38.5, 7, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(gaze * 3, -43, -7, -39.5);
      ctx.fillStyle = look.hair;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      for (const e of [-2.4, 2.4]) {
        ctx.beginPath();
        if (asleep || blink) {
          ctx.arc(e + (blink ? gaze * 1.8 : 0), -38, 1.5, 0.3, Math.PI - 0.3);
          ctx.stroke();
          continue;
        }
        ctx.arc(e + gaze * 1.8, -37.3 + droop, mood === "shock" ? 1.25 : 0.95, 0, 7);
        ctx.fill();
      }
      if (mood) {
        const x = gaze * 1.6;
        ctx.beginPath();
        if (mood === "happy") ctx.arc(x, -35.6, 2.2, 0.25, Math.PI - 0.25);
        else if (mood === "sad") ctx.arc(x, -32.4, 2, Math.PI + 0.5, -0.5);
        else ctx.arc(x, -34, 1.3, 0, 7);
        if (mood === "shock") ctx.fill();
        else ctx.stroke();
      }
    }
    ctx.restore();
    if (!back) hold();
    ctx.restore();
  }

  /** A speech bubble whose tail points at the head of someone standing at x, y. `aside` moves the words but not the tail, to keep off other people's faces. */
  say(x: number, y: number, text: string, shown: number, height = 1.95, size = 1, aside = 0) {
    if (shown <= 0) return;
    const { ctx } = this;
    ctx.save();
    ctx.translate(...this.at(x, y, height));
    ctx.scale(shown * size, shown * size);
    ctx.font = "600 12px Archivo, sans-serif";
    const w = ctx.measureText(text).width + 14;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(0, 0);
    ctx.lineTo(4, -7);
    ctx.lineTo(aside + w / 2, -7);
    ctx.lineTo(aside + w / 2, -27);
    ctx.lineTo(aside - w / 2, -27);
    ctx.lineTo(aside - w / 2, -7);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = this.line;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.fillText(text, aside, -13);
    ctx.restore();
  }
}
