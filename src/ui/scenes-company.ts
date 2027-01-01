/** Cut-scenes about running a company: the customers, the money and the people who come with them. */
import { CONFIG as C, PRODUCTS } from "../sim/config.ts";
import type { Market, ProductId } from "../sim/config.ts";
import type { Role } from "../sim/game.ts";
import { blend, clamp, ease, INK, jolt, LIME, noise, PAPER, shade, spring, UNIT } from "./iso.ts";
import type { Iso, Look, Pose } from "./iso.ts";
import {
  bicycle, BOARD, CARD, cat, catOutside, cheers, desk, during, GINGER, GOLD, GOSLING, house, idle, MANAGERS, NEWCOMER, officeWalls, OURS, ownChip, pan, pawPrint, PINE, plant, rackFront, rect, RENTED, room, SNOWY, statue, TABBY, table, TEAM, tower, WARM,
  waves, STEEL, WOOD, wrap, YOU,
} from "./props.ts";
import type { Scene } from "./props.ts";
import {
  beep, bell, birds, claps, click, crickets, crowd, hum, joy, LANDS_AFTER, meow, mrow, paper, paws, powerDown, powerUp, purr, scribble, snore, speak, steps, tap, thud, tune, typing, VOICES, whoosh,
} from "./sounds.ts";
import type { Sound } from "./sounds.ts";

/** What the first customer across town has to say, and which building they say it from. */
const FIRST_ORDER: Record<ProductId, string> = {
  api: "Who approved this?", chat: "Say something rude.", cli: "Who installed this?", gui: "I made a list!", image: "That's my dog!",
  voice: "Set a timer for eggs.", studio: "Make the logo bigger.", agents: "Can it do Mondays?",
};

export function launch(product: ProductId): Scene {
  const { market } = PRODUCTS[product];
  const N = 7, GAP = 2.1, mid = 3 * GAP + 0.7, PRESS = 1.15, SPEED = 2.7;
  const offices = market === "Enterprise";
  const caller = offices ? [1, 3] : [2, 1];
  const height = (i: number, j: number) => {
    const seed = noise(i * 13 + j * 29 + 3);
    return !offices ? 1.5 : i + j > 6 ? 0.65 + seed * 0.7 : 1.4 + seed * 3.2;
  };
  const wide = { centre: [mid, mid, 0.9] as Scene["centre"], closer: 1 };
  return {
    length: 6.4, night: true, centre: wide.centre, size: [500, 370],
    alt: `A ${offices ? "business district" : "neighbourhood"} at night. On the roof of your small office, with your team and the cat around you, you press a button. Rings of light spread out from the aerial, windows light up as they pass, and a voice from across town says: "${FIRST_ORDER[product]}"`,
    sounds: [
      ...crickets(0, 1, 0.012), ...click(PRESS, 0.6),
      // One for each ring of light, and one for some of the windows it reaches.
      ...[0, 2, 4].flatMap((after) => bell(PRESS + 0.15 + after, 19, 0.15 - after * 0.02, 1.6)), ...joy(PRESS + 0.35), ...claps(PRESS + 0.45, 2.7, 3),
      ...Array.from({ length: 16 }, (_, i) => bell(1.9 + i * 0.17 + noise(i) * 0.1, [12, 14, 16, 19, 21, 24][Math.floor(noise(i + 20) * 6)]!, 0.035, 0.5)).flat(),
      ...speak(4.95, FIRST_ORDER[product], offices ? VOICES.suit : VOICES.stranger),
    ],
    camera: (t) => pan(t, PRESS + 0.1, 2.2, { centre: [mid, mid, 1.5], closer: 3 }, wide),
    draw(s, t) {
      const { ctx } = s;
      s.box(-1, -1, -0.3, N * GAP + 1.2, N * GAP + 1.2, 0.3, "#2c4038");
      for (let i = 0; i < N; i++) {
        s.poly([[i * GAP - 0.4, -1, 0], [i * GAP - 0.4, N * GAP + 0.2, 0]], null, "#3f584d", false);
        s.poly([[-1, i * GAP - 0.4, 0], [N * GAP + 0.2, i * GAP - 0.4, 0]], null, "#3f584d", false);
      }
      for (const start of [0, 2, 4, 6, 8].map((b) => PRESS + 0.15 + (t > 9.3 ? b + Math.floor((t - 9.3) / 2) * 2 : b))) {
        const r = (t - start) * SPEED;
        if (r <= 0 || r > 9.5) continue;
        s.fade(1 - r / 9.5, () => {
          s.poly(Array.from({ length: 48 }, (_, i) => [mid + Math.cos(i / 7.64) * r, mid + Math.sin(i / 7.64) * r, 0]), null, LIME);
          ctx.lineWidth *= 3;
          ctx.stroke();
        });
      }
      // Late traffic, each car keeping to its own street.
      const cars = [0, 1, 2, 3, 4].map((i) => {
        const along = ((t * (0.05 + noise(i) * 0.03) + noise(i + 7)) % 1) * (N * GAP + 1) - 0.8, street = [2, 5, 4, 6, 1][i]! * GAP - 0.52;
        return i % 2 ? { x: along, y: street, w: 0.42, d: 0.24, i } : { x: street, y: along, w: 0.24, d: 0.42, i };
      });
      const lots = Array.from({ length: N * N }, (_, n) => [n % N, Math.floor(n / N)] as const).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
      let depth = -1;
      for (const [i, j] of lots) {
        if (i + j > depth) {
          depth = i + j;
          for (const c of cars) if (Math.floor((c.x + c.y) / GAP) === depth - 1) {
            s.box(c.x, c.y, 0.02, c.w, c.d, 0.16, ["#8aa0ac", "#b5564c", "#c9b478"][c.i % 3]!);
            s.glow(c.x + (c.w > 0.3 ? 0.5 : 0.12), c.y + (c.d > 0.3 ? 0.5 : 0.12), 0.1, 9, WARM, 0.8);
          }
        }
        const [x, y] = [i * GAP, j * GAP], seed = noise(i * 13 + j * 29 + 3);
        if (i === 3 && j === 3) {
          const press = 1 + Math.abs(jolt(t, PRESS, 16)) * 0.1;
          tower(s, x, y, 1.4, 1.4, 1.1 * press, "#e0701f", 5, () => WARM);
          s.raised(1.1 * press, () => {
            s.poly([[x + 0.2, y + 0.2, 0], [x + 0.2, y + 0.2, 1.25]], null, PAPER, false);
            s.person(x + 0.75, y + 0.5, TEAM[0], { size: 0.42, ...idle(t, 1), gaze: 0.6, ...cheers(t, PRESS + 0.35, Infinity, 1) });
            s.person(x + 1.2, y + 0.45, TEAM[1], { size: 0.42, ...idle(t, 2), gaze: -0.6, ...cheers(t, PRESS + 0.45, Infinity, 2) });
            s.person(x + 0.35, y + 1.1, TEAM[2], { size: 0.42, ...idle(t, 3), gaze: 0.6, ...cheers(t, PRESS + 0.55, Infinity, 3) });
            s.box(x + 1.12, y + 1.15, 0, 0.16, 0.16, 0.24, STEEL_BLUE);
            s.box(x + 1.15, y + 1.18, 0.24, 0.1, 0.1, t > PRESS ? 0.02 : 0.07, "#e0604c");
            // The cat has been keeping an eye on that button.
            cat(s, x + 1.3, y + 0.82, TABBY, t, { size: 0.5, gaze: t < PRESS + 0.6 ? -1 : 0.6, blink: t > PRESS && t < PRESS + 0.35 });
            // Up on the toes, then down on the button.
            const wind = during(t, 0.55, PRESS - 0.05, 0.3);
            s.person(x + 0.85, y + 1.12, YOU, {
              size: 0.42, ...idle(t, 0), gaze: t < PRESS ? 0.7 : 0, hop: wind * 0.09, lean: t < PRESS + 0.2 ? ease(t, PRESS - 0.1, 0.12) * 0.12 : 0, arms: [0, 0.75 * wind], ...cheers(t, PRESS + 0.3, Infinity, 0),
            });
          });
          s.glow(x + 0.2, y + 0.2, 2.35, 26 + 8 * Math.sin(t * 5) + 30 * during(t, PRESS + 0.1, PRESS + 0.35, 0.2), LIME, 0.25 + 0.75 * ease(t, PRESS + 0.05, 0.2));
          continue;
        }
        const hit = PRESS + 0.15 + Math.hypot(x + 0.7 - mid, y + 0.7 - mid) / SPEED;
        const reached = ease(t, hit, 0.9), calling = i === caller[0] && j === caller[1] && t > 4.8;
        if (offices) {
          tower(s, x, y, 1.4, 1.4, height(i, j), "#4a6159", i * 7 + j, (n) => calling ? WARM : n < reached * 0.55 ? LIME : n > 0.88 ? "#b8a878" : "#22352e");
        } else {
          house(s, x, y, seed, calling ? WARM : seed < reached * 0.75 ? LIME : seed > 0.9 ? "#b8a878" : "#22352e");
        }
      }
      const [ci, cj] = caller as [number, number];
      s.say(ci * GAP + 0.7, cj * GAP + 0.7, FIRST_ORDER[product], spring(t, 4.9, 0.35), height(ci, cj) + 0.15, 1.15);
    },
  };
}
const STEEL_BLUE = "#8aa0ac";

/** The first customer to hand their work over. */
const CUSTOMER: Look = { shirt: "#4f9a8a", hair: "#8c4a1f", skin: "#f0c9a4" };

/** When the app is told to feed the cat. */
const DINNERS = [4.3, 4.85, 5.4];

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
  const fed = DINNERS.filter((at) => t > at).length;
  const down = DINNERS.some((at) => t > at && t < at + 0.15);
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

export function coding(product: ProductId): Scene {
  const typed = product === "cli";
  const LEAVES = 1.75;
  return {
    length: 6.6, night: true, centre: [5, 2.8, 2.2], size: [430, 410],
    alt: `Someone at home types a request, stretches and walks off to an armchair. Behind them, a big screen carries on alone: ${typed
      ? "it finds a bug, turns a row of red tests green and apologises. Their cat curls up on the warm laptop"
      : "an app for feeding a cat builds itself, and the pointer tries it out. Their cat has three dinners"}. The sky outside gets light, and the office cat looks in at the window. They're asleep before it's done.`,
    sounds: [
      ...crickets(0, 3.6, 0.012), ...typing(0.5, 1.4), { kind: "voice", at: LEAVES, lasts: 0.55, loud: 0.12, held: true, pitches: [260, 330, 190], mouth: [0.2, 1, 0.3] },
      ...steps(LEAVES + 0.4, LEAVES + 1.5), ...thud(LEAVES + 1.62, 1.4, 0.25), ...snore(4.4), ...snore(6.1),
      ...(typed
        ? [...[1.9, 2.6, 3.3].flatMap((at) => beep(at, 12, 0.04)), ...Array.from({ length: 9 }, (_, i) => beep(3.9 + i * 0.13, i * 2, 0.04)).flat(), ...tap(4.25, 700, 0.15), ...purr(4.7, 8), ...bell(5.2, 24, 0.12)]
        : [...[1.9, 2.5, 3.1, 3.6].flatMap((at, i) => bell(at, i * 4 + 4, 0.1, 0.4)),
          ...DINNERS.flatMap((at) => [...click(at, 0.3), ...Array.from({ length: 6 }, (_, k) => tap(at + 0.2 + k * 0.035, 2300 + noise(k) * 900, 0.2)).flat(), ...tap(at + 0.36, 800, 0.14), ...tap(at + 0.45, 800, 0.14)])]),
      ...birds(5.1, 7.6),
    ],
    draw(s, t) {
      // The whole night goes by.
      const dawn = ease(t, 4, 2.2);
      room(s, 10, 5.6, 5.2, "#93a3ae", "#8a7f70");
      s.dim(0.45 - dawn * 0.13);
      s.on("right", 0, 4.6, 4.1, (c) => {
        c.strokeStyle = INK;
        rect(c, 0, 0, 62, 50, blend("#152536", "#f0b48a", dawn));
        c.save();
        c.beginPath(); c.rect(0, 0, 62, 50); c.clip();
        const p = clamp(t / 4.8);
        c.fillStyle = "#e8eed8";
        c.beginPath(); c.arc(8 + p * 46, 34 - Math.sin(p * Math.PI) * 24 + p * 22, 5, 0, 7); c.fill();
        c.fillStyle = "#ffe2a0";
        c.beginPath(); c.arc(20, 62 - dawn * 20, 9, 0, 7); c.fill();
        c.fillStyle = blend("#0e1a26", "#7a6a70", dawn);
        for (let i = 0; i < 5; i++) { const h = 8 + noise(i + 4) * 11; c.fillRect(i * 13 - 1, 50 - h, 13, h); }
        // The office cat, on its rounds. Daylight shows which cat it is.
        catOutside(c, 46.5, 50 + 26 * (1 - ease(t, 2.3, 0.5)), (t > 3.4 && t < 3.55) || (t > 5.9 && t < 6.05), 1.7, blend("#0b1620", TABBY, dawn));
        c.restore();
        c.beginPath(); c.moveTo(31, 0); c.lineTo(31, 50); c.moveTo(0, 25); c.lineTo(62, 25); c.stroke();
      });
      s.on("left", 0.7, 0, 4.85, (c) => { c.strokeStyle = INK; (typed ? terminal : builder)(c, t); });
      s.glow(5, 0.4, 3, 190, typed ? LIME : "#cfe0ff", 0.2 + 0.14 * ease(t, 5.2, 0.5));
      s.glow(0.4, 3.6, 3, 130, "#ffb98a", dawn * 0.35);

      plant(s, 0.7, 1.1, 1.3);
      // The chair's back and seat, then whoever is in it, then the arm nearest us.
      const walked = ease(t, LEAVES + 0.35, 1.25), seated = walked >= 1;
      const sat = jolt(t, LEAVES + 1.6, 18) * 0.05;
      s.box(7, 2.4, 0, 1.9, 0.4, 1.5, "#a9626a");
      s.box(7, 2.8, 0, 1.9, 1.1, 0.5 + sat, "#a9626a");
      s.box(7, 2.8, 0.5, 0.35, 1.1, 0.35, "#a9626a");
      const asleep = t > 4.1;
      if (seated) {
        s.ctx.save();
        // A sitting figure stops at the waist, so bring that down to the cushion and give them a lap.
        s.ctx.translate(0, 15 - (0.5 + sat) * UNIT);
        const nod = asleep ? 0.75 + Math.sin(t * 2.2) * 0.12 : ease(t, 3.6, 0.5) * 0.5 * Math.abs(Math.sin((t - 3.6) * 5));
        s.person(7.95, 3.2, CUSTOMER, { sit: true, size: 1.15, gaze: -0.8, asleep: asleep || (t > 3.75 && t < 3.95), droop: nod, lean: asleep ? 0.1 * ease(t, 4.1, 0.6) : 0 });
        s.ctx.restore();
        s.box(7.67, 3.2, 0.5, 0.56, 0.75, 0.22, "#33443c");
      }
      s.box(8.55, 2.8, 0.5, 0.35, 1.1, 0.35, "#a9626a");

      const up = t > LEAVES;
      desk(s, 2.6, 3.2, up ? null : CUSTOMER, { size: 1.15, hop: Math.abs(Math.sin(t * 14)) * (t > 0.5 && t < 1.4 ? 0.04 : 0), ...(t > 1.45 ? { mood: "happy" } : {}) });
      s.glow(4, 3.6, 1.2, 55, typed ? LIME : "#cfe0ff", 0.35);
      s.box(2.95, 3.75, 0.85, 0.16, 0.16, 0.2, "#e8eed8");
      if (up && !seated) {
        const stretch = during(t, LEAVES, LEAVES + 0.5, 0.2);
        s.person(3.6 + 4.3 * walked, 3.05 + 0.85 * walked, CUSTOMER, { size: 1.15, gaze: 0.8, ...(walked > 0 ? { walk: t * 9 } : {}), arms: [stretch, stretch], ...(stretch > 0.3 ? { mood: "shock", blink: true } : {}) });
      }

      if (typed) {
        // Wherever there's a warm keyboard.
        const [strolls, leaps] = [ease(t, 2.7, 1), ease(t, 3.85, 0.4)];
        const [x, y] = [6 - 1.1 * strolls - 0.45 * leaps, 4.8 - 0.2 * strolls - 0.75 * leaps];
        const z = 0.85 * leaps + Math.sin(leaps * Math.PI) * 0.5;
        if (t > 4.6) cat(s, 4.4, 3.85, GINGER, t, { size: 1.15, z: 0.85, asleep: true });
        else cat(s, x, y, GINGER, t, { size: 1.15, z, gaze: -0.8, ...((strolls > 0 && strolls < 1) || (leaps > 0 && leaps < 1) ? { walk: t * 10 } : {}) });
      } else {
        const fed = DINNERS.reduce((sum, at) => sum + ease(t, at + 0.2, 0.3), 0);
        // The feeder it has got hold of, with a hopper on top and a spout over the bowl.
        const { ctx } = s;
        s.box(5.35, 4.1, 0, 0.6, 0.6, 1.05, "#c9d6d0");
        s.box(5.45, 4.2, 1.05, 0.4, 0.4, 0.3, "#8a5a2c");
        s.box(5.55, 4.7, 0.62, 0.22, 0.2, 0.14, STEEL);
        const [bx, by] = s.at(5.9, 5, 0);
        const dish = (y: number, rx: number, ry: number, fill: string) => { ctx.beginPath(); ctx.ellipse(bx, y, rx, ry, 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
        dish(by, 7.5, 3.6, "#41688f");
        dish(by - 3, 8.5, 3.8, "#5a86b8");
        dish(by - 3, 6, 2.3, "#33485c");
        ctx.fillStyle = "#c98a4a";
        for (const at of DINNERS) for (let k = 0; k < 6; k++) {
          const p = (t - at - k * 0.03) / 0.25;
          if (p > 0 && p < 1) { ctx.beginPath(); ctx.arc(bx - 6 + 5 * p + noise(k) * 4, by - 17 + 14 * p ** 2, 1.5, 0, 7); ctx.fill(); }
        }
        cat(s, 6.65, 5, GINGER, t, { size: 1.2, girth: 1 + fed * 0.16, gaze: t < DINNERS[0]! ? (t < 2 ? -0.4 : -1) : -0.3, eating: Math.max(...DINNERS.map((at) => during(t, at + 0.2, at + 0.42, 0.12))), blink: t > 6.1 && t < 6.5 });
      }
      s.say(7.95, 3.2, "Zzz", spring(t, 4.4, 0.35) * (1 + Math.sin(t * 2.2) * 0.04), 2.15);
    },
  };
}

/** The gap between one box of lunch and the next. */
const LANDS_EVERY = 0.125;
/** When the job is handed over, when each rack joins in, when lunch starts to arrive, when it's all there, and when the cat goes up. */
const ASKED = 1.2, JOINS = [1.45, 2.05, 2.65], LUNCH = 3.2, SERVED_ALL = 5, CLIMBS = 5.15;

/** What the agent does about it, and when each part is done. */
const JOBS: [done: number, text: string][] = [[1.75, "Compare 212 caterers"], [2.25, "Haggle"], [2.75, "Hire a van"], [3.2, "Book days 1 to 3,650"]];

/** Where each box of lunch ends up, from the bottom of the pile to the top, and from the back of each layer to the front. */
const LUNCHES = ([[0, 3, 2], [1, 2, 2], [2, 2, 1], [3, 1, 1]] as const).flatMap(([layer, across, deep]) =>
  Array.from({ length: across * deep }, (_, i) => ({ x: 5.05 + (i % across) * 0.86 + (3 - across) * 0.43, y: 3.5 + Math.floor(i / across) * 0.8 + (2 - deep) * 0.4, z: layer * 0.46 }))
    .sort((a, b) => a.x + a.y - b.x - b.y));

export const agents: Scene = {
  length: 6.8, night: false, centre: [4.5, 3.1, 1.6], size: [410, 360],
  alt: "In the office, you type \"Order some lunch\" and take your hands off the keyboard. On the wall, a list of jobs writes itself and ticks itself off, from comparing 212 caterers to hiring a van. Rack after rack of machines lights up and glows with the effort. Then boxes of lunch thump down into a pile taller than you are, as your team stares. The screen asks if there's anything else. The cat climbs to the top of the pile and starts on the box marked \"Thursday\".",
  sounds: [
    ...typing(0.2, 1.1), ...click(ASKED), ...JOINS.flatMap((at, i) => powerUp(at, 0.6, 0.08 + i * 0.02)), ...hum(JOINS[0]!, 9, 0.03), ...hum(JOINS[2]!, 9, 0.035),
    ...JOBS.flatMap(([at], i) => bell(at, 12 + i * 3, 0.12, 0.4)),
    ...LUNCHES.flatMap((_, i) => thud(LUNCH + i * LANDS_EVERY + LANDS_AFTER, 0.9, 0.26)), ...speak(LUNCH + 0.75, "How many?", VOICES.second, 0.22),
    ...speak(SERVED_ALL + 0.35, "Anything else?", VOICES.machine, 0.24), ...paws(CLIMBS, CLIMBS + 0.3), ...thud(CLIMBS + 0.4, 0.4, 0.12), ...mrow(CLIMBS + 0.55, 1, 0.18), ...paper(5.95), ...speak(6.1, "No.", VOICES.you, 0.26), ...purr(6.2, 9, 0.1),
  ],
  camera: (t) => pan(t, 2.5, 1.1, { centre: [3.9, 1.6, 2], closer: 1.45 }, { centre: [4.5, 3.1, 1.6], closer: 1 }),
  draw(s, t) {
    room(s, 8.6, 6.2, 4.2, "#e4e9da", "#b9c4a8");
    // The list on the wall, which it writes for itself.
    s.on("left", 0.6, 0, 4, (c) => {
      const asks = t > SERVED_ALL + 0.3;
      rect(c, 0, 0, 128, 69, "#0c1a15");
      c.font = "600 8.6px ui-monospace, monospace";
      c.fillStyle = "#8fb39c";
      const typed = "> Order some lunch".slice(0, 2 + Math.floor(clamp((t - 0.2) / 0.9) * 16));
      c.fillText(typed, 6, 12);
      if (t < ASKED) c.fillRect(8 + c.measureText(typed).width, 4.5, 5, 9);
      JOBS.forEach(([done, text], i) => {
        const shown = clamp((t - done + 0.4) / 0.25);
        if (shown <= 0) return;
        const y = 24.5 + i * 10.5;
        c.fillStyle = LIME;
        c.fillText(text.slice(0, Math.ceil(shown * text.length)), 17, y);
        c.save();
        c.strokeStyle = LIME;
        c.strokeRect(6, y - 6.5, 6.5, 6.5);
        if (t > done) { c.lineWidth *= 1.6; c.beginPath(); c.moveTo(7.2, y - 3.6); c.lineTo(9, y - 1.4); c.lineTo(13.5, y - 8); c.stroke(); }
        c.restore();
      });
      if (asks) { c.fillStyle = PAPER; c.fillText("Anything else?".slice(0, Math.ceil(clamp((t - SERVED_ALL - 0.3) / 0.4) * 14)), 6, 65); }
    });
    // One job, and it takes all three.
    JOINS.forEach((at, i) => {
      const x = 5.75 + i * 0.95, on = ease(t, at, 0.35), effort = ease(t, at + 0.3, 0.5) * (1 - 0.4 * ease(t, SERVED_ALL, 0.5));
      const shake = Math.sin(t * 47 + i * 2) * 0.018 * effort;
      s.box(x + shake, 0.12, 0, 0.82, 0.75, 2.35, "#2b3a35");
      s.on("left", x + shake, 0.87, 2.35, (c) => rackFront(c, 0.82 * UNIT, 2.35 * UNIT, 7, t * (1 + effort), (row) => ease(t, at + row * 0.05, 0.15), undefined, effort > 0.5 ? "#ffb08a" : LIME));
      s.glow(x + 0.4, 1, 1.3, 34 + 22 * effort, effort > 0.5 ? "#ff9a5a" : LIME, on * (0.2 + 0.3 * effort));
    });
    plant(s, 0.6, 0.75, 1.1, 0, during(t, JOINS[2]!, SERVED_ALL) * Math.sin(t * 7) * 0.05);

    // Nobody has anything to do but look.
    const falls = LUNCH + 0.25, amazed = t > falls;
    s.person(1.05, 2.3, TEAM[2], { ...idle(t, 3), gaze: amazed ? 0.9 : t > ASKED ? 0.2 : 0.7, ...(amazed ? { mood: "shock" } : {}) });
    const free = ease(t, ASKED + 0.15, 0.35);
    desk(s, 2.3, 2.2, YOU, {
      ...idle(t, 0), hop: t < ASKED ? Math.abs(Math.sin(t * 14)) * 0.03 : 0, gaze: amazed ? 0.9 : 0,
      arms: amazed ? [0, 0] : [free * 1.25, free * 1.25], ...(amazed ? { mood: "shock", droop: 0.2 * ease(t, 6, 0.3) } : t > ASKED ? { mood: "happy" } : {}),
    });
    s.person(0.9, 4.1, TEAM[1], { ...idle(t, 2), gaze: amazed ? 1 : 0.5, ...(amazed ? { mood: "shock" } : {}) });
    s.person(2.3, 4.9, TEAM[0], { ...idle(t, 1), gaze: amazed ? 1 : 0.4, arms: [0, 0.3 * during(t, falls + 0.5, 5.2)], ...(amazed ? { mood: "shock" } : {}) });

    // The cat waits until the last one is down, then goes up for a look.
    const leaps = ease(t, CLIMBS, 0.4), top = LUNCHES.at(-1)!, high = top.z + 0.46;
    const [cx, cy] = [3.95 + (top.x + 0.42 - 3.95) * leaps, 5 + (top.y + 0.42 - 5) * leaps];
    const office = () => cat(s, cx, cy, TABBY, t, {
      size: 1.25, z: high * leaps + Math.sin(leaps * Math.PI) * 0.7, gaze: t < falls ? -0.3 : leaps < 1 ? 1 : -0.4,
      ...(leaps > 0 && leaps < 1 ? { walk: t * 12 } : { asleep: t < falls + 0.2, eating: ease(t, 5.95, 0.3) * (0.8 + Math.sin(t * 7) * 0.15) }),
    });
    const bump = LUNCHES.reduce((sum, _, i) => sum + Math.abs(jolt(t, LUNCH + i * LANDS_EVERY + LANDS_AFTER, 22)), 0) * 0.008;
    s.raised(-Math.min(0.04, bump), () => LUNCHES.forEach(({ x, y, z }, i) => s.drop(t, LUNCH + i * LANDS_EVERY, (lift) => {
      s.box(x, y, z + lift, 0.8, 0.74, 0.44, i % 3 ? CARD : "#d8b27c");
      s.on("left", x, y + 0.74, z + lift + 0.44, (c) => {
        const label = i === LUNCHES.length - 1 ? "THURSDAY" : "LUNCH";
        c.fillStyle = INK; c.textAlign = "center"; c.font = `800 ${label === "LUNCH" ? 4.8 : 3.5}px Archivo, sans-serif`;
        c.fillText(label, 10.4, 7.4);
      });
    })));
    office();
    s.say(2.3, 4.9, "How many?", spring(t, falls + 0.5, 0.3) * (1 - ease(t, 5, 0.2)), 2);
    s.say(3.3, 2.05, "No.", spring(t, 6.1, 0.3), 1.8, 1.15, -12);
  },
};

/** The last of them is the one to worry about. */
const BOARD_VOICES = [185, 150, VOICES.suit] as const;

export function board(amount: number): Scene {
  const bundles = clamp(Math.round(amount / 200), 3, 24);
  const FALL = 3.35, COUNTED = FALL + 1.4, ASKS = 6;
  return {
    length: 7.2, night: false, centre: [4.4, 3, 1.1], size: [420, 330],
    alt: "Three people in suits, with briefcases, file into a meeting room and sit down. The cat follows them in and takes the last chair. You sign a contract and bundles of money thump on to the table. They nod. Then all of them turn to look at you, the cat included, and one asks about revenue. You shrink.",
    sounds: [
      ...[0, 1, 2].flatMap((i) => steps(0.2 + i * 0.45, 1.5 + i * 0.45, 10)), ...paws(1.6, 2.7), ...tap(3.05, 500, 0.15), ...tap(1.9 + LANDS_AFTER, 1700, 0.15), ...scribble(2.6, 3.2, 0.13),
      ...Array.from({ length: bundles }, (_, b) => thud(FALL + b * ((COUNTED - FALL) / bundles) + LANDS_AFTER, 0.8, 0.3)).flat(), ...joy(COUNTED + 0.1),
      ...speak(4.95, "Love it.", BOARD_VOICES[0]), ...speak(5.35, "Love it.", BOARD_VOICES[1]), ...speak(ASKS + 0.05, "And the revenue?", BOARD_VOICES[2]),
      { kind: "tone", wave: "sine", at: ASKS + 0.6, lasts: 0.7, loud: 0.09, held: true, pitch: 620, to: 190 },
    ],
    camera: (t) => pan(t, 2, 3.5, { centre: [4.4, 3, 1.1], closer: 1 }, { centre: [4.3, 2.8, 1.15], closer: 1.08 }),
    draw(s, t) {
      room(s, 9, 6, 3.3, "#eef3e2", "#c3d2b0");
      for (const x of [0.7, 3.5, 6.3]) s.on("left", x, 0, 2.9, (c) => {
        rect(c, 0, 0, 54, 42, "#bcd6dc");
        c.save();
        c.beginPath(); c.rect(0, 0, 54, 42); c.clip();
        c.fillStyle = "#e6f1f2";
        for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(((t * 1.6 + i * 40 + x * 9) % 90) - 15, 9 + i * 7, 11, 3, 0, 0, 7); c.fill(); }
        for (let i = 0; i < 6; i++) { const h = 8 + noise(i + x) * 24; rect(c, i * 10 - 2, 42 - h, 9, h, "#8fa9a4", false); }
        c.restore();
      });
      const seats = [2.7, 4.7, 6.7], asking = t > ASKS;
      BOARD.forEach((who, i) => {
        const p = ease(t, 0.1 + i * 0.45, 1.5);
        const x = 10 + (seats[i]! - 10) * p;
        // Two of them approve, one after the other. The third waits.
        const nod = i < 2 ? Math.max(0, Math.sin((t - 4.9 - i * 0.4) * 9)) * during(t, 4.9 + i * 0.4, 5.4 + i * 0.4, 0.15) : 0;
        s.fade((10.2 - x) * 2, () => s.person(x, 1.9, who, p < 1 ? { walk: t * 10, gaze: -0.6, carry: "case" }
          : { sit: true, ...idle(t, i + 5), gaze: asking ? -1 : t > FALL && t < COUNTED ? 0 : -0.4, droop: nod * 0.7, ...(asking ? { blink: false } : t > FALL && t < COUNTED + 0.4 && i < 2 ? { mood: "happy" } : {}) }));
        if (p >= 1) s.box(x - 0.72, 1.7, 0, 0.16, 0.5, 0.42, "#6b4a2c");
      });
      // Nobody has checked whether it has a vote.
      const SEAT = { x: 8.4, y: 2, z: 0.75 };
      const came = ease(t, 1.55, 1.15), leapt = ease(t, 2.75, 0.3);
      s.box(SEAT.x - 0.32, SEAT.y - 0.32, 0, 0.64, 0.64, SEAT.z, "#6b4a2c");
      const cx = 10.4 + (SEAT.x + 0.75 - 10.4) * came - 0.75 * leapt;
      s.fade(came * 5, () => cat(s, cx, SEAT.y + 0.1 * (1 - leapt), TABBY, t, {
        size: 1.2, z: SEAT.z * leapt + Math.sin(leapt * Math.PI) * 0.4, gaze: leapt < 1 || asking ? -1 : t > FALL && t < COUNTED ? -0.5 : -0.2,
        ...(leapt < 1 ? { walk: t * 11 } : { blink: t > 5.2 && t < 5.4 }),
      }));
      const sink = ease(t, ASKS + 0.25, 0.7), signing = during(t, 2.45, 3.2);
      s.raised(-0.32 * sink, () => s.person(0.9, 3.6, YOU, {
        ...idle(t, 0), gaze: asking ? 1 - 1.6 * ease(t, ASKS + 0.7, 0.3) : 1, arms: [0, signing * (0.35 + Math.sin(t * 22) * 0.03) + (t > COUNTED && !asking ? 0.12 : 0)], lean: signing * 0.12,
        droop: sink * 0.35, ...(t > FALL && !asking ? { mood: t < COUNTED ? "shock" : "happy" } : asking ? { mood: "sad" } : {}),
      }));
      const land = Array.from({ length: bundles }, (_, b) => FALL + b * ((COUNTED - FALL) / bundles));
      const thump = land.reduce((sum, at) => sum + Math.abs(jolt(t, at + 0.36, 20)), 0) * 0.018;
      s.raised(-Math.min(0.05, thump), () => {
        table(s, 1.6, 2.4, 6.4, 1.7, 0.8, PINE);
        s.drop(t, 1.9, (z) => s.on("top", 1.9, 2.9, 0.9 + z, (c) => {
          rect(c, 0, 0, 16, 22, PAPER);
          c.fillStyle = "#8fa396";
          for (let l = 0; l < 4; l++) c.fillRect(3, 3 + l * 3, 10, 1);
          c.save();
          c.beginPath(); c.rect(0, 14, 2 + 13 * ease(t, 2.6, 0.6), 8); c.clip();
          c.strokeStyle = "#1f6fd6";
          c.beginPath(); c.moveTo(3, 19); c.bezierCurveTo(6, 13, 7, 22, 9, 17); c.bezierCurveTo(10, 15, 11, 20, 14, 17); c.stroke();
          c.restore();
        }));
        land.forEach((at, b) => {
          const spot = b % 8, layer = Math.floor(b / 8);
          s.drop(t, at, (z) => {
            const [x, y] = [3.6 + (spot % 4) * 0.72, 2.75 + Math.floor(spot / 4) * 0.55];
            s.box(x, y, 0.9 + layer * 0.2 + z, 0.62, 0.42, 0.18, "#8cb87c");
            s.on("top", x + 0.24, y, 1.08 + layer * 0.2 + z, (c) => rect(c, 0, 0, 4, 0.42 * UNIT, PAPER, false));
          });
        });
      });
      plant(s, 8.4, 5.2, 0.9);
      // Each lets the last one finish. The third sits higher, clear of the others' faces.
      const lines: [seat: number, from: number, until: number, text: string][] = [[0, 4.9, 5.75, "Love it."], [1, 5.3, 5.95, "Love it."], [2, ASKS, Infinity, "And the revenue?"]];
      for (const [i, from, until, text] of lines) s.say(seats[i]!, 1.9, text, spring(t, from, 0.3) * (1 - ease(t, until, 0.15)), i === 2 ? 1.95 : 1.85, 1, i === 2 ? 40 : 0);
    },
  };
}

const DESKS = [[1, 1.5], [3.9, 1.5], [6.8, 1.5], [1, 4.6], [6.4, 4.6]] as const;

export function hire(role: Role): Scene {
  const SAYS = 4.7, engineer = role === "engineer";
  return {
    length: 6.2, night: false, centre: [4.7, 3.4, 0.9], size: [440, 345],
    alt: `Your team is at work in a small office, and the cat is asleep on the empty desk. A new colleague walks in with a box, stops to look round, and unpacks a small plant at the empty desk while everyone waves. The cat moves into the box. They ask "${engineer ? "Who wrote this?" : "Is that axis labelled?"}" and everyone sinks behind their screens. The cat sinks into the box.`,
    sounds: [
      ...typing(0, 0.75), ...typing(0.05, 0.7, 0.1), ...steps(0.45, 1.1), ...steps(1.8, 2.5), ...tap(2.65, 600, 0.25),
      ...[VOICES.first, VOICES.you, VOICES.second, VOICES.eldest].flatMap((pitch, i) => speak(2.8 + i * 0.13, "Hi", pitch, 0.18)), ...speak(3.4, "Hello", VOICES.stranger, 0.2),
      ...tap(3.2 + LANDS_AFTER, 900, 0.3), ...scribble(3.3, 3.75, 0.07), ...purr(3.8, 4.7, 0.09), ...speak(SAYS + 0.05, engineer ? "Who wrote this?" : "Is that axis labelled?", VOICES.stranger),
      // Down they go, one chair at a time.
      ...[0.1, 0, 0.22, 0.4].flatMap((after, i): Sound[] => [{ kind: "tone", wave: "triangle", at: SAYS + 0.6 + after, lasts: 0.35, loud: 0.07, held: true, pitch: 520 - i * 60, to: 190 }]),
      ...mrow(5.7, 1, 0.1),
    ],
    draw(s, t) {
      officeWalls(s);
      [YOU, ...TEAM].forEach((who, i) => {
        const [x, y] = DESKS[i]!;
        const duck = ease(t, SAYS + 0.35 + [0.1, 0, 0.22, 0.4][i]!, 0.45);
        const peek = i === 0 ? during(t, 5.85, 6.4, 0.25) * 0.5 : 0;
        const busy = t < 0.7;
        desk(s, x, y, who, {
          ...idle(t, i), hop: (busy ? Math.abs(Math.sin(t * 13 + i)) * 0.03 : 0) - 0.3 * (duck - peek), droop: 0.5 * duck,
          gaze: busy ? 0 : t < SAYS + 0.3 ? 0.9 : engineer ? -0.9 : [-0.9, -0.9, -0.9, 0.2][i]!, ...waves(t, 2.75, 3.9, i),
          ...(duck > 0 ? { mood: "shock" } : {}),
        });
      });
      plant(s, 4.8, 5.2);
      const [x, y] = DESKS[4];
      // In at the door, a look round, then on to the desk.
      const p = 0.42 * ease(t, 0.3, 0.9) + 0.58 * ease(t, 1.6, 1);
      const pausing = t > 1.15 && t < 1.65;
      const at = 10.4 + (x + 1 - 10.4) * p;
      const glare = t > SAYS;
      s.fade((10.4 - at) * 2.5, () =>
        s.person(at, y - 0.15, NEWCOMER, p < 1
          ? { ...(pausing ? {} : { walk: t * 9 }), carry: "box", gaze: pausing ? -Math.cos((t - 1.15) * 9) : -0.8 }
          : { sit: true, ...idle(t, 8), hop: 0.1 * jolt(t, 2.65, 16), gaze: glare ? (engineer ? 0 : -1) : t < 4 ? -0.8 : 0, droop: glare && engineer ? 0.25 : 0, ...waves(t, 3, 3.8), ...(t > 4 && !glare ? { mood: undefined } : {}) }));
      desk(s, x, y, null, {}, spring(t, 3.7, 0.4));
      const BOX = [x + 0.1, y + 0.2, 0.85, 0.65, 0.55, 0.4] as const, [bx, by, bz, bw, bd, bh] = BOX;
      if (p >= 1) {
        s.box(...BOX, CARD);
        if (t > 3.3) s.poly([[bx, by, bz + bh], [bx + bw, by, bz + bh], [bx + bw, by + bd, bz + bh], [bx, by + bd, bz + bh]], "#7d5c36");
      }
      // The desk was the cat's until today. The box will do.
      const moved = ease(t, 3.3, 0.35), hides = 0.62 * ease(t, SAYS + 0.55, 0.4) - 0.3 * during(t, 5.9, 9, 0.25);
      s.ctx.save();
      if (moved >= 1) {
        // Only what's above the near edges of the box can be seen.
        s.ctx.beginPath();
        for (const [ex, ey, ez] of [[bx, by + bd, 9], [bx, by + bd, bz + bh], [bx + bw, by + bd, bz + bh], [bx + bw, by, bz + bh], [bx + bw, by, 9]] as const) s.ctx.lineTo(...s.at(ex, ey, ez));
        s.ctx.clip();
      }
      cat(s, x + 1.2 + (bx + bw / 2 - x - 1.2) * moved, y + 0.6 + (by + bd / 2 - y - 0.6) * moved, TABBY, t, {
        size: 1, z: 0.85 + Math.sin(moved * Math.PI) * 0.6 - hides,
        ...(t < 2.5 ? { asleep: true } : moved > 0 && moved < 1 ? { walk: t * 10, gaze: -1 } : { gaze: t < 3.3 ? 0.5 : t < SAYS ? -0.6 : 0.8, blink: t > 4.2 && t < 4.35 }),
      });
      s.ctx.restore();
      if (p >= 1) {
        s.drop(t, 3.2, (z) => plant(s, x + 0.35, y + 0.85, 0.36, 0.85 + z * 0.3));
      }
      s.say(x + 1, y - 0.15, engineer ? "Who wrote this?" : "Is that axis labelled?", spring(t, SAYS, 0.35), 1.8, 1, engineer ? -34 : -48);
    },
  };
}

/** How long a plate has been left, and so how badly it wobbles. */
const wobble = (t: number, tended: number[]) => {
  const last = tended.filter((at) => at <= t).at(-1) ?? -0.8;
  return clamp((t - last) / 1.9) ** 1.6;
};

/** Your round of the plates: where you are when, before there's anybody to help. */
const rounds: [at: number, pole: number][] = [[0, 0], [0.75, 2], [1.45, 1], [2.15, 0], [2.8, 1]];

export const managers: Scene = {
  length: 6.8, night: false, centre: [4.8, 3.2, 1.2], size: [440, 370],
  alt: "You run between three spinning plates on poles, keeping them all up. Two people with lanyards walk in, one with a clipboard, steady the plates and set a fourth one spinning. The cat walks in behind them, wearing a lanyard of its own. You're left with empty hands. One of them says: \"Quick catch-up?\"",
  sounds: [
    { kind: "tone", wave: "sine", at: 0, lasts: 3.6, loud: 0.035, held: true, flutter: 5, pitch: 1180, to: 1320 }, { kind: "tone", wave: "sine", at: 0, lasts: 3.8, loud: 0.03, held: true, flutter: 7, pitch: 930, to: 890 },
    ...rounds.slice(1).flatMap(([at, pole]) => [...steps(at - 0.4, at - 0.02, 13), ...bell(at, 12 + pole * 2, 0.12, 0.5)]),
    ...steps(1.9, 2.8), ...steps(2.3, 3.5), ...paws(3, 4.6), ...tune(3.4, [0, 4]), ...bell(4.05, 19, 0.14), ...tune(4.6, [7, 12]),
    ...speak(5.65, "Quick catch-up?", VOICES.stranger), ...tune(6.4, [1, -4], 0.22, 0.12),
  ],
  camera: (t) => pan(t, 1.9, 1.6, { centre: [4.2, 2.9, 1.25], closer: 1.2 }, { centre: [4.8, 3.2, 1.2], closer: 1 }),
  draw(s, t) {
    const { ctx } = s;
    officeWalls(s);
    const HELD = [3.6, 3.6, 3, 4.4], POLES = [1.5, 3.7, 5.9, 8.1], ROW = 3.1, TALL = 2.15;
    let x = POLES[0]!, running = false;
    rounds.slice(1).forEach(([at, pole], i) => {
      const p = ease(t, at - 0.42, 0.42);
      x += (POLES[pole]! - POLES[rounds[i]![1]]!) * p;
      running ||= p > 0 && p < 1;
    });
    const off = ease(t, 3.75, 0.7);
    [TEAM[0], TEAM[1], TEAM[2]].forEach((who, i) => {
      const dx = [1, 3.9, 6.8][i]!;
      desk(s, dx, 0.7, who, { ...idle(t, i + 1), gaze: t < 3 ? clamp((x - dx - 1) * 0.5, -1, 1) : 0.3, ...(t < 2.9 ? { mood: "shock" } : t > 4.8 ? { mood: "happy" } : {}) });
    });
    const plate = (i: number) => {
      const up = i < 3 ? 1 : ease(t, 4, 0.35);
      if (up <= 0) return;
      const tended = rounds.filter(([, pole]) => pole === i).map(([at]) => at);
      const loose = i === 3 ? 0.5 * (1 - ease(t, HELD[3]!, 0.5)) : wobble(t, tended) * (1 - ease(t, HELD[i]!, 0.35));
      const lean = Math.sin(t * 7 + i * 2) * (0.03 + loose * 0.2);
      s.box(POLES[i]! - 0.2, ROW - 0.2, 0, 0.4, 0.4, 0.08, "#5b6c66");
      ctx.save();
      ctx.translate(...s.at(POLES[i]!, ROW, 0.08));
      ctx.rotate(lean);
      ctx.strokeStyle = INK;
      const line = ctx.lineWidth, top = -TALL * UNIT * up;
      ctx.lineWidth = line * 2.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, top); ctx.stroke();
      ctx.lineWidth = line;
      ctx.translate(0, top);
      ctx.rotate(Math.sin(t * 9 + i) * (0.05 + loose * 0.32));
      const oval = (rx: number, ry: number, y: number, fill: string) => { ctx.beginPath(); ctx.ellipse(0, y, rx, ry, 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
      oval(15, 5, 0, "#c9d6d0");
      oval(15, 5, -1.6, PAPER);
      oval(8, 2.4, -1.8, "#dfe9e2");
      // A mark on the rim, so it can be seen to turn.
      const turn = t * 8 + i * 2;
      for (const a of [turn, turn + Math.PI]) { ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11.5, -1.7 + Math.sin(a) * 3.7, 2, 0.9, 0, 0, 7); ctx.fillStyle = i === 3 ? "#1f8f7a" : "#e0701f"; ctx.fill(); }
      ctx.restore();
    };
    POLES.forEach((_, i) => plate(i));

    const freed = t > 3.6;
    const you = { x: x + 0.42 + (4.2 - x - 0.42) * off, y: ROW + 0.35 + 1.75 * off };
    const spare = ease(t, 4.7, 0.4), asked = t > 5.75;
    const people = [
      { depth: you.y, draw: () => s.person(you.x, you.y, YOU, {
        ...idle(t, 0), gaze: freed ? (t < 4.6 ? (t < 4.1 ? 0.9 : -0.9) : asked ? 0.8 : 0) : running ? 0 : -0.5, ...(running || (off > 0 && off < 1) ? { walk: t * 13 } : {}),
        arms: freed ? [0.3 * spare * (1 - 0.6 * ease(t, 6, 0.3)), 0.3 * spare * (1 - 0.6 * ease(t, 6, 0.3))] : [0.85, running ? 0.5 : 0.15],
        ...(freed ? (asked ? { mood: "sad", droop: 0.5 * ease(t, 5.95, 0.3) } : t > 4.7 ? { mood: "happy" } : {}) : { mood: "shock" }),
      }) },
      ...MANAGERS.map((who, i) => {
        // One takes a pole on either side. The other takes the last, sets up a fourth and comes over for a word.
        const p = ease(t, 1.7 + i * 0.45, i ? 1.5 : 1.15), on = i ? 0 : ease(t, 3.45, 0.5), over = i ? 0 : ease(t, 4.7, 0.6);
        const target = i ? (POLES[0]! + POLES[1]!) / 2 : POLES[2]! - 1;
        const mx = 11 + (target - 11) * p + 2.15 * on - 0.75 * over, my = ROW + 0.4 + 1.5 * over + (i ? 1.3 * Math.sin(p * Math.PI) : 0);
        const walking = [p, on, over].some((k) => k > 0 && k < 1);
        const holds = i ? during(t, 3.4, 4.6, 0.2) : Math.max(during(t, 2.8, 3.4, 0.2), during(t, 3.95, 4.55, 0.2));
        return { depth: my + 0.01 * i, draw: () => s.fade(p * 8, () => s.person(mx, my, who, {
          ...idle(t, i + 5), gaze: p < 1 || over ? -0.8 : i ? 0.6 : 0.4, ...(walking ? { walk: t * 9 } : {}), ...(i ? {} : { carry: "clipboard" }),
          arms: [i ? 0.7 * holds : 0, 0.7 * holds], ...(t > 4.7 ? { mood: "happy" } : {}),
        })) };
      }),
    ];
    // It has been promoted.
    const joins = ease(t, 2.8, 1.9);
    people.push({ depth: 6.1, draw: () => s.fade(joins * 8, () => cat(s, 11 - 5 * joins, 5.2 + 0.9 * joins, TABBY, t, {
      size: 1.25, lanyard: MANAGERS[0].lanyard, ...(joins < 1 ? { walk: t * 11, gaze: -1 } : { gaze: t < 5.6 ? 0 : -0.9, blink: t > 5.1 && t < 5.25 }),
    })) });
    for (const { draw } of people.sort((a, b) => a.depth - b.depth)) draw();
    plant(s, 8.9, 5.9);
    s.say(POLES[2]! + 0.4, ROW + 1.9, "Quick catch-up?", spring(t, 5.6, 0.3), 1.85, 1, 28);
  },
};

const SUITS = ["#7f8fa0", "#93877a", "#6f8a8c", "#8a8296"], JUMPERS = ["#c9873a", "#4f9a8a", "#d98fb0", "#6f9a4a", "#a9626a", "#5a78b8"];
const HAIR = ["#1b1a1a", "#5a3a22", "#8c4a1f", "#dcdcd6", "#c9803a", "#3a2a4a"], SKIN = ["#f0c9a4", "#8a5a3c", "#d9a27a", "#5f3d29", "#e3b48c"];

export function takeoff(market: Market): Scene {
  const offices = market === "Enterprise";
  const any = (list: string[], n: number) => list[Math.floor(noise(n) * list.length)]!;
  const customers: Look[] = Array.from({ length: 26 }, (_, i) => ({
    shirt: any(offices ? SUITS : JUMPERS, i * 3 + 1), hair: any(HAIR, i * 5 + 2), skin: any(SKIN, i * 7 + 3), ...(offices ? { tie: "#2f6fb0" } : {}),
  }));
  /** The line runs back from the hatch, turns at the kerb twice and goes out of the picture. */
  const corners: [number, number][] = [[6, 4.2], [6, 6], [1.2, 6], [1.2, 8.4], [15, 8.4]];
  const along = (d: number): [number, number, number] => {
    for (let i = 1; i < corners.length; i++) {
      const [[x, y], [u, v]] = [corners[i - 1]!, corners[i]!];
      const length = Math.abs(u - x) + Math.abs(v - y);
      if (d <= length || i === corners.length - 1) return [x + ((u - x) * d) / length, y + ((v - y) * d) / length, Math.sign(x - u) || 0.3];
      d -= length;
    }
    return [0, 0, 0];
  };
  const FLOOD = 1.5;
  const wide = { centre: [5.2, 4.7, 1] as Scene["centre"], closer: 1 };
  return {
    length: 6.6, night: false, centre: wide.centre, size: [500, 400],
    alt: `Your small orange office has a hatch on the street, and one customer. You look bored on the roof, where the cat is asleep on top of the "Now serving" sign. Then ${offices ? "people in suits" : "people in bright jumpers"} pour in and the queue doubles back twice and reaches the end of the street, while the ${offices ? "office blocks" : "houses"} behind light up. The cat sits up to look. You hold your head in your hands.`,
    sounds: [
      ...purr(0, 1.4, 0.09), ...bell(0.5, 24, 0.1), ...crowd(FLOOD - 0.2, 9), ...steps(FLOOD - 0.4, 3.6, 12), ...steps(FLOOD, 4, 13), ...steps(FLOOD + 0.2, 4.4, 11),
      ...whoosh(FLOOD, 0.9, 0.12, 300, 1400), ...tune(FLOOD + 0.55, [0, 4, 7, 12, 16, 19]), ...mrow(FLOOD + 0.8),
      // The bell on the counter, at first now and then.
      ...Array.from({ length: 14 }, (_, i) => bell(6.4 - 4.2 * (1 - i / 13) ** 0.8, 24, 0.08, 0.5)).flat(),
      ...Array.from({ length: 6 }, (_, i) => speak(2.6 + i * 0.62, ["Excuse me", "Is this the queue?", "Hello?", "After you", "One, please", "How long?"][i]!, 120 + noise(i) * 160, 0.11)).flat(),
    ],
    camera: (t) => pan(t, FLOOD + 0.1, 2.2, { centre: [6, 3, 1.7], closer: 1.75 }, wide),
    draw(s, t) {
      s.box(-1, -1, -0.3, 13.2, 11, 0.3, "#b9c6b0");
      s.box(-1, 5.1, 0, 13.2, 0.12, 0.05, "#dfe7d6");
      s.poly([[-1, 7.25, 0], [12.2, 7.25, 0]], null, "#a3b09a", false);
      const lit = (n: number) => (n < 0.15 + 0.7 * ease(t, FLOOD + n * 1.6, 0.6) ? "#fff0b8" : "#5c7078");
      const spots: [number, number][] = [[-0.5, -0.6], [1.6, -0.6], [9.6, -0.6], [-0.5, 1.7], [1.6, 1.7], [9.6, 1.7]];
      for (const [i, [x, y]] of spots.entries()) {
        if (offices) tower(s, x, y, 1.5, 1.5, 1.9 + noise(i + 5) * 1.5 - (y > 0 ? 0.5 : 0), "#8fa9a4", i + 3, lit);
        else house(s, x, y, noise(i + 2), lit(noise(i * 3 + 1)));
      }
      // The shop shakes a little while they pour in.
      const squeeze = 1 + 0.025 * Math.abs(Math.sin(t * 7)) * during(t, FLOOD + 0.5, 6);
      const [bx, by, bw, bd, bh] = [4.3, 0.6, 3.4, 2.6, 2.1 * squeeze];
      s.box(bx, by, 0, bw, bd, bh, "#e0701f");
      s.on("right", bx + bw, by + bd, bh, (c) => { rect(c, 12, 11, 17, 15, WARM); rect(c, 40, 11, 17, 15, WARM); });
      s.on("left", bx, by + bd, bh, (c) => {
        rect(c, 7, 22, 15, bh * UNIT - 22, "#8c4215");
        rect(c, 31, 16, 48, 21, "#3a2116");
      });
      s.ctx.save();
      // Whoever is on the hatch stands behind its sill.
      const [hx, hy] = s.at(bx, by + bd, bh);
      s.ctx.beginPath();
      for (const [u, v] of [[31, -20], [79, -20], [79, 37], [31, 37]] as const) s.ctx.lineTo(hx + u * 0.866, hy + u * 0.5 + v);
      s.ctx.clip();
      s.raised(-0.2, () => s.person(6.35, by + bd - 0.05, TEAM[1], { sit: true, size: 0.95, ...idle(t, 2), gaze: -0.4, hop: during(t, FLOOD, 9) * Math.abs(Math.sin(t * 12)) * 0.06, ...(t < FLOOD ? { mood: "happy" } : { mood: "shock" }) }));
      s.ctx.restore();
      s.box(bx + 1.15, by + bd, 0.66, 1.95, 0.26, 0.08, WOOD);
      // An awning, and the number being served.
      for (let i = 0; i < 6; i++) {
        const [a, b] = [bx + 1.1 + i * 0.34, bx + 1.1 + (i + 1) * 0.34];
        s.poly([[a, by + bd, bh - 0.35], [b, by + bd, bh - 0.35], [b, by + bd + 0.35, bh - 0.52], [a, by + bd + 0.35, bh - 0.52]], i % 2 ? PAPER : "#c8475a");
      }
      const you = { x: bx + 0.75, y: by + 1.5 };
      s.raised(bh, () => {
        const shocked = t > FLOOD + 0.55, held = 1.25 * ease(t, FLOOD + 0.8, 0.35);
        s.person(you.x, you.y, YOU, { size: 0.95, ...idle(t, 0), gaze: shocked ? (t < 3.4 ? 0.9 : Math.sin(t * 1.6)) : -0.6, droop: shocked ? 0 : 0.35, arms: [held, held], hop: jolt(t, FLOOD + 0.55, 14) * 0.12, ...(shocked ? { mood: "shock" } : {}) });
        for (const px of [bx + 1.75, bx + 3]) s.box(px, by + 1.9, 0, 0.08, 0.08, 0.35, STEEL_BLUE);
        s.box(bx + 1.6, by + 1.86, 0.35, 1.65, 0.14, 0.85, INK);
        s.on("left", bx + 1.6, by + 2, 1.2, (c) => {
          c.textAlign = "center";
          c.fillStyle = "#8fb39c"; c.font = "700 6.5px Archivo, sans-serif"; c.fillText("NOW SERVING", 21.5, 8);
          c.fillStyle = LIME; c.font = "700 13px ui-monospace, monospace";
          c.fillText(String(Math.floor(2 + 998 * ease(t, FLOOD + 0.4, 5.4) ** 1.5)).padStart(4, "0"), 21.5, 19.5);
        });
        // A good spot, until the noise started.
        cat(s, bx + 2.42, by + 1.93, TABBY, t, { size: 1, z: 1.2, ...(t < FLOOD + 0.75 ? { asleep: true } : { gaze: t < 3.6 ? 0.9 : Math.sin(t * 1.3 + 1), blink: t > 5.2 && t < 5.35 }) });
      });
      const queue = customers.map((who, i) => {
        // The first is already being served. The rest hurry in and stop behind whoever is ahead.
        const target = i * 0.78, start = startOf(i);
        const d = i ? Math.max(target, 19.5 - (t - start) * 9) : 0;
        const [x, y, way] = along(d);
        return { who, i, x, y, way, moving: d > target };
      }).filter(({ i }) => !i || t > startOf(i));
      for (const { who, i, x, y, way, moving } of queue.sort((a, b) => a.x + a.y - b.x - b.y)) {
        s.fade(i ? (t - startOf(i)) * 5 : 1, () => s.person(x, y, who, {
          size: 0.95, ...idle(t, i), back: i < 3 && !moving, ...(offices && i % 3 ? { carry: "case" } : {}),
          ...(moving ? { walk: t * 12 + i, gaze: way, mood: "happy" } : { gaze: way * 0.7 * (noise(Math.floor(t * 0.8 + i * 0.3) + i) > 0.35 ? 1 : -1), hop: 0.02 + Math.max(0, Math.sin(t * 3 + i * 1.7)) * 0.05 }),
        }));
        if (!offices && i === 6) cat(s, x + 0.12, y + 0.62, GINGER, t, { size: 0.9, girth: 1.35, ...(moving ? { walk: t * 13, gaze: way } : { gaze: 0.4 }) });
      }
      s.box(3.2, 3.6, 0, 0.1, 0.1, 0.9, STEEL_BLUE);
      s.on("left", 2.8, 3.72, 1.5, (c) => { rect(c, 0, 0, 25, 17, PAPER); c.fillStyle = INK; c.font = "700 6.5px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("QUEUE", 12.5, 7.5); c.fillText("HERE", 12.5, 14); });
    },
  };
  /** One, then a trickle, then everybody. */
  function startOf(i: number) {
    return i ? FLOOD - 0.5 + 1.1 * (i / 6) ** 0.62 : -9;
  }
}

/** The first coin, the downpour, the moment the last of the red goes, the cat's dinner turning up, when the bill for it has gone through, and when the cat gets on top of it. */
const PLINK = 1.3, POURS = 1.9, DRY = 3.95, SACK = 5, BILLED = 5.95, PERCHED = 6.3;
/** How deep the office is in the red to begin with, and where it all goes. */
const DEEP = 1.05, DRAIN = { x: 4.3, y: 3.3 };
const RED = "#c62f2f";
/** Where each coin lands and when. The first one is on its own, and lands in the bucket. */
const COINS = Array.from({ length: 46 }, (_, i) => {
  const a = noise(i + 2) * Math.PI * 2, r = 0.75 + 2.1 * noise(i + 60) ** 0.7;
  return { at: POURS + 1.9 * (i / 46) ** 0.75, x: clamp(DRAIN.x + Math.cos(a) * r * 1.15, 0.6, 7.6), y: clamp(DRAIN.y + 0.3 + Math.sin(a) * r, 1, 5.7) };
});
const depth = (t: number) => DEEP * (1 - clamp((t - POURS + 0.1) / (DRY - POURS + 0.1)) ** 1.5);
/** What the chart on the wall says, from -1 to 1. Nought is breaking even. It doesn't get there until the floor is dry. */
const standing = (t: number) => (t < 0 ? -ease(t, -2.4, 2.1) + Math.sin(t * 9) * 0.05 * clamp(-t) : -depth(t) / DEEP + 0.62 * ease(t, DRY, 0.7) - 0.55 * ease(t, SACK + LANDS_AFTER, BILLED - SACK - LANDS_AFTER));

export const profit: Scene = {
  length: 7, night: false, centre: [4.1, 3, 1.1], size: [390, 330],
  alt: "The office is flooded waist-deep in red. You bail it out with a bucket, one colleague holds a laptop over their head, one types at a floating desk, one is asleep in a rubber ring, and the cat sails about in a cardboard box. A gold coin lands in the bucket, then dozens more rain down. The red swirls away down a drain, and on the wall a red line climbs past zero and turns black. Everyone cheers. Then an enormous sack of cat food lands, and the line drops until it's only just above zero. The cat sits on the sack.",
  sounds: [
    ...whoosh(0.2, 0.3, 0.16, 400, 1100), ...whoosh(0.55, 0.3, 0.14, 1500, 500), ...typing(0.1, 1.2, 0.1), ...snore(0.1, 0.07),
    { kind: "hiss", at: 0, lasts: DRY - 0.4, loud: 0.05, held: true, flutter: 2, pitch: 420, narrow: 1 },
    ...bell(PLINK, 28, 0.3, 1), ...tap(PLINK, 900, 0.35),
    ...COINS.filter((_, i) => i % 2 === 0).flatMap(({ at }, i) => bell(at, [19, 24, 28, 31, 36][Math.floor(noise(i) * 5)]!, 0.09, 0.35)),
    // Down the drain, with a last gulp or two.
    { kind: "hiss", at: POURS + 0.5, lasts: DRY - POURS - 0.5, loud: 0.16, held: true, flutter: 9, pitch: 300, to: 900, narrow: 2.5 },
    ...[-0.42, -0.22, -0.04].map((after, i): Sound => ({ kind: "tone", wave: "sine", at: DRY + after, lasts: 0.15, loud: 0.26, pitch: 150 + i * 50, to: 330 + i * 110 })),
    ...bell(DRY + 0.2, 24, 0.25, 1.2), ...joy(DRY + 0.3), ...claps(DRY + 0.35, SACK + 0.2),
    ...thud(SACK + LANDS_AFTER, 2.6, 0.65), { kind: "tone", wave: "triangle", at: SACK + LANDS_AFTER + 0.08, lasts: BILLED - SACK - LANDS_AFTER - 0.08, loud: 0.17, held: true, pitch: 620, to: 210 },
    ...paws(BILLED - 0.55, PERCHED - 0.35), ...speak(BILLED + 0.2, "Still black!", VOICES.second, 0.32), ...purr(6.5, 9.5, 0.14), ...joy(6.65, 5),
  ],
  camera: (t) => pan(t, 1.5, 2.2, { centre: [3.9, 3.1, 1], closer: 1.2 }, { centre: [4.1, 3, 1.1], closer: 1 }),
  draw(s, t) {
    const { ctx } = s, [W, D] = [8, 6];
    const deep = depth(t), wet = t < DRY, swirl = during(t, POURS + 0.3, DRY - 0.1, 0.8);
    const landed = SACK + LANDS_AFTER, happy = DRY + 0.3, nervy = t > landed && t < BILLED + 0.15;
    const quake = Math.abs(jolt(t, landed, 18)) * 0.16;
    const bob = (who: number) => (Math.sin(t * 2.3 + who * 1.7) * 0.045) * clamp(deep * 3);
    /** How high something floats that sits this deep in the water. */
    const afloat = (draught: number, who: number) => Math.max(0, deep - draught + bob(who));

    room(s, W, D, 3.3, "#eef3e2", "#c3d2b0");
    // It leaves a mark.
    const stain = (c: CanvasRenderingContext2D, long: number) => {
      c.fillStyle = "rgb(198 47 47 / 0.2)"; c.fillRect(0, 0, long * UNIT, DEEP * UNIT);
      c.fillStyle = "rgb(198 47 47 / 0.45)"; c.fillRect(0, 0, long * UNIT, 1.6);
    };
    s.on("left", 0, 0, DEEP, (c) => stain(c, W));
    s.on("right", 0, D, DEEP, (c) => stain(c, D));
    s.on("right", 0, 4.6, 2.75, (c) => { rect(c, 0, 0, 76, 34, "#bcd6dc"); c.beginPath(); c.moveTo(38, 0); c.lineTo(38, 34); c.stroke(); });
    s.on("left", 1.4, 0, 3.05, (c) => {
      const [w, h, zero] = [134, 45, 21], now = Math.min(t, 7);
      const px = (at: number) => 15 + ((at + 2.6) / 10.1) * (w - 21), py = (v: number) => zero - v * (v > 0 ? 24 : 19);
      rect(c, 0, 0, w, h, "#fbfdf6");
      c.fillStyle = "rgb(198 47 47 / 0.13)"; c.fillRect(0.6, zero, w - 1.2, h - zero - 0.6);
      c.save();
      c.fillStyle = INK; c.font = "800 9px Archivo, sans-serif"; c.textAlign = "center";
      c.fillText("+", 7, 13); c.fillText("−", 7, 37);
      c.setLineDash([3, 2.5]); c.beginPath(); c.moveTo(13, zero); c.lineTo(w, zero); c.stroke(); c.setLineDash([]);
      const plot = (from: number, to: number, colour: string, width: number) => {
        if (to <= from) return;
        c.beginPath(); for (let at = from; at < to; at += 0.06) c.lineTo(px(at), py(standing(at))); c.lineTo(px(to), py(standing(to)));
        c.strokeStyle = colour; c.lineWidth = width; c.stroke();
      };
      plot(-2.5, Math.min(now, DRY), RED, 2.2);
      plot(DRY, now, "#101514", 3.2);
      c.fillStyle = wet ? RED : "#101514"; c.beginPath(); c.arc(px(now), py(standing(now)), 2.6 + 2.2 * during(t, DRY, DRY + 0.3, 0.15), 0, 7); c.fill();
      c.restore();
    });
    bicycle(s, 5.7);
    s.on("top", DRAIN.x, DRAIN.y, 0.01, (c) => {
      c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fillStyle = "#7f918a"; c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 0, 7.6, 0, 7); c.fillStyle = "#1a2622"; c.fill();
      c.save(); c.strokeStyle = "#7f918a"; c.lineWidth = 1.5; c.beginPath(); for (const k of [-4, 0, 4]) { c.moveTo(k, -7); c.lineTo(k, 7); } c.stroke(); c.restore();
    });

    const chart = (x: number) => clamp((3.6 - x) * 0.25, -0.7, 0.7);
    const mood = (who: number, before: Pose): Pose => (t < happy ? before : nervy ? { mood: "shock", gaze: chart(0) } : t < landed ? cheers(t, happy + who * 0.07, landed, who) : { mood: "happy" });
    const coin = (x: number, y: number, z: number, spin = 1) => {
      const [cx, cy] = s.at(x, y, z);
      for (const [dy, colour] of [[1.5, "#a87b1f"], [0, "#f5cb45"]] as const) {
        ctx.beginPath(); ctx.ellipse(cx, cy + dy - 1.5, 5, 0.9 + 1.9 * spin, 0, 0, 7); ctx.fillStyle = colour; ctx.fill(); ctx.stroke();
      }
    };
    const falls = (at: number) => clamp((t - at + 0.4) / 0.4) ** 1.6;

    // You, and what's in your bucket.
    const bails = t < 0.95 ? Math.abs(Math.sin((t - 0.2) * Math.PI / 0.75)) : 0;
    const bucket = t < 0.95 ? 0.1 + 0.55 * bails : 0.1 + 0.6 * ease(t, 0.95, 0.25) + 0.2 * ease(t, POURS - 0.2, 0.3) - 0.3 * ease(t, landed, 0.2);
    const you = { x: 2, y: 4.6 };
    const cheering = cheers(t, happy, landed, 0);
    const yours: Pose = { ...idle(t, 0), ...mood(0, { mood: t < PLINK ? "sad" : t < POURS ? "shock" : "happy", gaze: t < PLINK ? 0.5 : 0.9 }), hop: quake + (cheering.hop ?? 0), arms: [cheering.arms?.[0] ?? 0, bucket] };
    const pail = () => {
      const a = 0.12 + 3 * bucket, [bx, by] = s.at(you.x, you.y, yours.hop ?? 0);
      const [hx, hy] = [bx + 7 + 13 * Math.sin(a), by - 29 + 13 * Math.cos(a)];
      ctx.beginPath(); ctx.moveTo(hx - 5, hy + 1); ctx.lineTo(hx + 7, hy + 1); ctx.lineTo(hx + 5, hy + 11); ctx.lineTo(hx - 3, hy + 11); ctx.closePath(); ctx.fillStyle = "#8aa0ac"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(hx + 1, hy + 1, 6, 2.2, 0, 0, 7); ctx.fillStyle = t < PLINK - 0.1 ? RED : t > PLINK ? "#f5cb45" : "#40504a"; ctx.fill(); ctx.stroke();
      if (t > PLINK - 0.4 && t < PLINK) { const p = 1 - falls(PLINK); ctx.beginPath(); ctx.ellipse(hx + 1, hy - p * 150, 3, 5, 0, 0, 7); ctx.fillStyle = "#f5cb45"; ctx.fill(); ctx.stroke(); }
      s.fade(during(t, PLINK, PLINK + 0.2, 0.12), () => { ctx.save(); ctx.strokeStyle = "#a87b1f"; ctx.lineWidth *= 1.6; ctx.beginPath(); for (const k of [-0.9, 0, 0.9]) { ctx.moveTo(hx + 1 + Math.sin(k) * 9, hy - 2 - Math.cos(k) * 9); ctx.lineTo(hx + 1 + Math.sin(k) * 15, hy - 2 - Math.cos(k) * 15); } ctx.stroke(); ctx.restore(); });
      // Each bucketful goes over a shoulder, and straight back in.
      if (t < PLINK) for (let i = 0; i < 6; i++) {
        const p = (t - 0.55 + 0.02 - i * 0.02) / 0.42;
        if (p <= 0 || p >= 1) continue;
        ctx.beginPath(); ctx.arc(bx + 18 + p * (16 + i * 4), by - 40 - Math.sin(p * Math.PI * 0.8) * 22 + p * 26, 4.2 - i * 0.4, 0, 7); ctx.fillStyle = RED; ctx.fill(); ctx.stroke();
      }
    };
    /** Someone standing in it. Once the red is drawn, what's above it is drawn again. */
    const standers = [
      { x: 6.4, y: 1.5, draw: () => {
        const pose: Pose = { ...idle(t, 1), ...mood(1, { mood: t < POURS ? "sad" : "shock", gaze: -0.5 }) };
        const hop = quake + (pose.hop ?? 0);
        s.person(6.4, 1.5, TEAM[0], { ...pose, hop, arms: [0.93, 0.93] });
        const [x, y] = s.at(6.4, 1.5, hop);
        rect(ctx, x - 11, y - 47.5, 22, 3.2, STEEL); rect(ctx, x - 11, y - 50.5, 22, 3, "#8aa0ac");
      } },
      { x: you.x, y: you.y, draw: () => { s.person(you.x, you.y, YOU, yours); pail(); } },
    ];
    const deskUp = afloat(0.62, 3);
    const lift = () => s.raised(deskUp, () => { for (const [x, y] of [[1, 1.3], [2.88, 1.3], [1, 2.18], [2.88, 2.18]] as const) s.box(x, y, 0, 0.12, 0.12, 0.75, shade(WOOD, -0.3)); });
    for (const { at, x, y } of COINS) if (t > at && (wet || t < at + 9)) coin(x, y, Math.max(0.02, depth(at) - (t - at) * 1.6));
    if (wet) { lift(); for (const p of standers) p.draw(); }

    // The red itself: the faces we can see into, then the top, drawing in towards the drain as the last of it goes.
    if (wet) {
      const last = clamp(deep / 0.14), sides = last >= 1;
      const ripple = (k: number) => deep + Math.sin(k * 2.4 + t * 3) * 0.025 * last;
      const rim = Array.from({ length: 72 }, (_, i): [number, number, number] => {
        const a = (i / 72) * Math.PI * 2, [c, n] = [Math.cos(a), Math.sin(a)];
        const wall = Math.min(c > 0 ? (W - DRAIN.x) / c : c < 0 ? DRAIN.x / -c : 99, n > 0 ? (D - DRAIN.y) / n : n < 0 ? DRAIN.y / -n : 99);
        const r = sides ? wall : Math.min(wall, 5.4 * last + Math.sin(a * 5 + t * 4) * 0.12 * last);
        return [DRAIN.x + c * r, DRAIN.y + n * r, deep];
      });
      s.fade(0.84, () => {
        if (sides) {
          const across = Array.from({ length: 25 }, (_, i) => i / 24);
          s.poly([...across.map((p): [number, number, number] => [p * W, D, ripple(p * W)]), [W, D, 0], [0, D, 0]], shade(RED, -0.12), null);
          s.poly([...across.map((p): [number, number, number] => [W, p * D, ripple(W - D + p * D)]), [W, D, 0], [W, 0, 0]], shade(RED, -0.3), null);
          s.poly([[0, 0, deep], [W, 0, deep], ...across.map((p): [number, number, number] => [W, p * D, ripple(W - D + p * D)]), ...across.map((p): [number, number, number] => [W - p * W, D, ripple(W - p * W)])], "#dc4540", shade(RED, -0.4));
        } else s.poly(rim, "#dc4540", shade(RED, -0.4));
      });
      // Light on the ripples, then the swirl.
      ctx.save();
      s.fade(0.5 * last, () => {
        for (let i = 0; i < 16; i++) s.on("top", 0.5 + noise(i + 4) * 6.6, 0.5 + noise(i + 30) * 5, deep, (c) => {
          const long = 7 + 5 * Math.sin(t * 1.6 + i * 2); c.strokeStyle = "#ffb3a6"; c.beginPath(); c.moveTo(-long, long * 0.2); c.quadraticCurveTo(0, -3, long, -long * 0.2); c.stroke();
        });
      });
      s.fade(swirl, () => s.on("top", DRAIN.x, DRAIN.y, deep, (c) => {
        c.strokeStyle = "#8c1b1e";
        for (let arm = 0; arm < 3; arm++) {
          c.lineWidth = 2.4; c.beginPath();
          for (let k = 0; k <= 26; k++) { const r = (5 + k * 1.55) * Math.min(1, last + 0.2), a = arm * 2.094 + t * 7.5 - k * 0.14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          c.stroke();
        }
        c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fillStyle = "#5f0f14"; c.fill();
      }));
      ctx.restore();
      for (const { at, x, y } of COINS) s.fade(during(t, at, at + 0.15, 0.15) * 0.9, () => s.on("top", x, y, depth(at), (c) => { c.save(); c.strokeStyle = "#ffd0c6"; c.beginPath(); c.arc(0, 0, 3 + (t - at) * 30, 0, 7); c.stroke(); c.restore(); }));
    }

    // Everything above it or floating on it, from the back.
    const things: [near: number, draw: () => void][] = standers.map(({ x, y, draw }) => [x + y, () => {
      if (!wet) return draw();
      const [sx, sy] = s.at(x, y, deep);
      ctx.save();
      ctx.beginPath(); ctx.rect(sx - 200, sy - 300, 400, 300); ctx.ellipse(sx, sy, 9, 3, 0, 0, 7); ctx.clip();
      draw();
      ctx.restore();
      s.fade(0.7 * clamp(deep * 4), () => { ctx.save(); ctx.strokeStyle = "#ffb3a6"; ctx.beginPath(); ctx.ellipse(sx, sy, 12 + Math.sin(t * 3 + x), 4.5, 0, 0.1, Math.PI - 0.1); ctx.stroke(); ctx.restore(); });
    }]);
    things.push([3.4, () => {
      s.raised(deskUp, () => s.person(1.9, 1.15, TEAM[2], { sit: true, ...idle(t, 3), gaze: t < PLINK ? 0 : 0.5, droop: t < PLINK ? 0.3 : 0, ...mood(3, t > POURS ? { mood: "shock" } : {}), hop: 0 }));
      if (!wet) lift();
      s.raised(deskUp, () => { s.box(1, 1.3, 0.75, 2, 1, 0.1, WOOD); s.box(1.9, 1.85, 0.85, 0.9, 0.08, 0.5, STEEL); s.box(1.15, 1.7, 0.85, 0.22, 0.22, 0.24, OURS); });
    }]);
    // A rubber ring is no use for anything else, so there was never any doubt who would have it.
    const ring = { x: 6.95 + Math.sin(t * 0.8) * 0.12 * clamp(deep), y: 4.75 + Math.cos(t * 0.7) * 0.15 * clamp(deep) };
    things.push([ring.x + ring.y, () => s.raised(afloat(0.12, 5) + quake, () => {
      const [x, y] = s.at(ring.x, ring.y, 0.18);
      const tube = (from: number, to: number) => {
        ctx.save(); ctx.lineCap = "butt"; const line = ctx.lineWidth;
        ctx.beginPath(); ctx.ellipse(x, y, 15, 7, 0, from, to); ctx.lineWidth = 8 + line * 2; ctx.strokeStyle = INK; ctx.stroke();
        for (let i = 0; i < 4; i++) { const [a, b] = [from + ((to - from) * i) / 4, from + ((to - from) * (i + 1)) / 4]; ctx.beginPath(); ctx.ellipse(x, y, 15, 7, 0, a, b); ctx.lineWidth = 8; ctx.strokeStyle = i % 2 ? PAPER : "#e9a23b"; ctx.stroke(); }
        ctx.restore();
      };
      tube(Math.PI, Math.PI * 2);
      s.person(ring.x, ring.y, TEAM[1], { sit: true, ...idle(t, 2), gaze: -0.6, asleep: t < DRY, droop: t < DRY ? 0.5 : 0, lean: t < DRY ? Math.sin(t * 1.3) * 0.07 : 0, ...mood(2, {}), hop: 0 });
      tube(0, Math.PI);
    })]);
    things.push([8.2, () => s.raised(afloat(0.15, 7), () => plant(s, 7.3, 0.9, 1.05, 0, bob(4) * 4 + jolt(t, landed, 12) * 0.12))]);
    // The captain goes round with the water, faster and faster, and steps off as if that had been the plan.
    const stop = -2.5 + Math.min(t, DRY) * 0.35 + 6.2 * clamp((t - POURS) / (DRY - POURS)) ** 1.8, wide = 1.75 - 0.25 * ease(t, POURS, DRY - POURS);
    const boat = { x: DRAIN.x + Math.cos(stop) * wide, y: DRAIN.y + Math.sin(stop) * wide, z: afloat(0.1, 9) + (wet ? 0 : quake) };
    const sack = { x: 3.5, y: 4.75, w: 1.5, d: 0.85, h: 1.35 };
    const walked = ease(t, BILLED - 0.55, 0.5), leapt = ease(t, PERCHED - 0.35, 0.35), aboard = walked <= 0;
    things.push([boat.x + boat.y, () => {
      const [x, y, r, z, h] = [boat.x, boat.y, 0.52, boat.z, 0.5];
      s.poly([[x - r, y - r, z + h], [x + r, y - r, z + h], [x + r, y + r, z + h], [x - r, y + r, z + h]], shade(CARD, -0.45));
      if (aboard) cat(s, x, y, TABBY, t, { size: 1.15, z: z + 0.25, gaze: nervy ? -0.5 : Math.sin(stop) * 0.9, blink: t > 4.6 && t < 4.8 });
      s.poly([[x - r, y + r, z], [x + r, y + r, z], [x + r, y + r, z + h], [x - r, y + r, z + h]], shade(CARD, -0.14));
      s.poly([[x + r, y - r, z], [x + r, y + r, z], [x + r, y + r, z + h], [x + r, y - r, z + h]], shade(CARD, -0.32));
      s.on("left", x - r, y + r, z + h, (c) => pawPrint(c, 13.5, 7, 3.6, INK));
    }]);
    things.push([sack.x + sack.y + 1.6, () => {
      s.drop(t, SACK, (z) => {
        const flat = Math.abs(jolt(t, landed, 20)) * 0.25, h = sack.h - flat;
        s.box(sack.x, sack.y, z, sack.w, sack.d, h, "#e3b04b");
        s.on("left", sack.x, sack.y + sack.d, z + h, (c) => {
          rect(c, 0, 0, sack.w * UNIT, 4, "#c8475a");
          c.fillStyle = INK; c.font = "800 9.5px Archivo, sans-serif"; c.textAlign = "center";
          c.fillText("CAT", sack.w * UNIT / 2, 14); c.fillText("FOOD", sack.w * UNIT / 2, 23); pawPrint(c, sack.w * UNIT / 2, 29, 3.4, INK);
        });
      });
      if (!aboard) {
        const foot = { x: sack.x + sack.w + 0.5, y: sack.y + 0.5 }, top = { x: sack.x + sack.w / 2, y: sack.y + sack.d / 2 };
        const way = (a: "x" | "y") => boat[a] + (foot[a] - boat[a]) * walked + (top[a] - foot[a]) * leapt;
        cat(s, way("x"), way("y"), TABBY, t, { size: 1.3, z: sack.h * leapt + Math.sin(leapt * Math.PI) * 0.5, gaze: leapt < 1 ? -1 : 0, ...(leapt < 1 ? { walk: t * 14 } : { blink: t > 6.6 && t < 6.8 }) });
      }
    }]);
    for (const [, draw] of things.sort(([a], [b]) => a - b)) draw();
    for (const { at, x, y } of COINS) if (t > at - 0.4 && t <= at) coin(x, y, depth(at) + 6.5 * (1 - falls(at)), Math.abs(Math.cos(t * 16 + x)));
    s.glow(DRAIN.x, DRAIN.y, 0.3, 120, "#ffe9a0", 0.3 * ease(t, DRY - 0.2, 0.5));
    s.say(ring.x, ring.y, "Still black!", spring(t, BILLED + 0.2, 0.3), 1.85, 1.25, 12);
  },
};

/** A steel shutter on its way. */
const rattle = (from: number, until: number): Sound[] => Array.from({ length: Math.ceil((until - from) / 0.04) }, (_, i) => tap(from + i * 0.04, 900 + noise(i) * 700, 0.16)).flat();

/** When the lights go, when the shutter lands, when everyone gets a number, and when the cat is seen to. */
const FLICKER = 1.35, SHUT = 2.05, NUMBERS = 2.75, HOPS = 4.75, SERVED = 5.35;

/** The people waiting, from the front of the queue to the back, and the numbers they're given. */
const WAITING: { x: number; y: number; who: Look }[] = Array.from({ length: 9 }, (_, i) => ({
  x: 4.2 - Math.max(0, i - 4) * 0.88, y: 1.75 + Math.min(i, 4) * 0.86,
  who: { shirt: (i % 3 ? JUMPERS : SUITS)[i % 4]!, hair: HAIR[(i * 5 + 1) % HAIR.length]!, skin: SKIN[(i * 2 + 1) % SKIN.length]!, ...(i % 3 ? {} : { tie: "#2f6fb0" }) },
}));

export const waitlist: Scene = {
  length: 6.6, night: false, centre: [3.7, 2.9, 1.25], size: [350, 310],
  alt: "A waiting room with a queue at a hatch. The sign above it says it's serving number 41. The lights flicker, someone in the hatch looks alarmed, and a steel shutter comes down with \"Full\" painted on it. A machine on the wall spits out a long ribbon of tickets, and everyone gets a number in the thousands. Then the office cat strolls past the whole queue and jumps on the counter. The shutter opens just far enough for a hand to push out a bowl.",
  sounds: [
    ...crowd(0, SHUT, 0.05), ...bell(0.45, 19, 0.16), ...powerDown(FLICKER, 0.7, 0.12), ...rattle(SHUT - 0.45, SHUT), ...thud(SHUT, 1.8, 0.5),
    ...paper(NUMBERS), ...paper(NUMBERS + 0.25), ...paper(NUMBERS + 0.5), ...speak(NUMBERS + 0.75, "Four thousand and two?", VOICES.stranger, 0.24),
    ...paws(3.5, HOPS), ...thud(HOPS + 0.35, 0.4, 0.12), ...meow(HOPS + 0.42, 1, 0.2), ...rattle(SERVED - 0.15, SERVED + 0.1), ...tap(SERVED + 0.3, 1900, 0.2),
    ...speak(SERVED + 0.5, "Oi!", VOICES.suit, 0.28), ...purr(SERVED + 0.6, 9, 0.1),
  ],
  camera: (t) => pan(t, 2.1, 0.9, { centre: [4.3, 1.4, 1.5], closer: 1.65 }, { centre: [3.7, 2.9, 1.25], closer: 1 }),
  draw(s, t) {
    room(s, 7.6, 6, 3.7, "#dfe3cf", "#b9c4a8");
    // The hatch, and as much of the shutter as is down.
    const [HX, HW, HZ, HH] = [3.55, 2.1, 1, 1.45];
    const down = t < SHUT ? ease(t, SHUT - 0.45, 0.45) : 1 - 0.27 * ease(t, SERVED - 0.15, 0.25);
    // The lights come back for the cat, and stay on.
    const out = t > FLICKER && t < SERVED && noise(Math.floor(t * 14)) > 0.45;
    s.on("left", HX, 0, HZ + HH, (c) => {
      const [w, h] = [HW * UNIT, HH * UNIT];
      rect(c, 0, 0, w, h, out ? "#54503f" : "#ffe9ae");
      c.save();
      c.beginPath(); c.rect(0, 0, w, h); c.clip();
      for (let i = 0; i < 3; i++) rect(c, 3 + i * 18, 4, 13, h, out ? "#26312d" : "#3c4b45");
      c.restore();
    });
    s.ctx.save();
    // Whoever is on the hatch stands behind its sill.
    s.ctx.beginPath();
    for (const [x, z] of [[HX, HZ], [HX + HW, HZ], [HX + HW, HZ + HH], [HX, HZ + HH]] as const) s.ctx.lineTo(...s.at(x, 0, z));
    s.ctx.clip();
    const alarmed = t > FLICKER + 0.15;
    s.person(HX + 1.05, 0.05, TEAM[1], { ...idle(t, 2), sit: true, hop: 0.62, gaze: alarmed ? Math.sin(t * 9) : -0.2, mood: alarmed ? "shock" : "happy", ...(alarmed ? { arms: [1.25, 1.25] } : {}) });
    s.ctx.restore();
    s.on("left", HX, 0, HZ + HH, (c) => {
      const w = HW * UNIT, h = HH * UNIT * down;
      if (h <= 0) return;
      c.save();
      c.beginPath(); c.rect(0, 0, w, h); c.clip();
      rect(c, 0, 0, w, h, "#9aa8a4");
      c.strokeStyle = "#76857f";
      for (let y = h % 5; y < h; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.fillStyle = "#b3261e"; c.font = "800 17px Archivo, sans-serif"; c.textAlign = "center";
      c.fillText("FULL", w / 2, h - 13);
      c.restore();
      c.strokeStyle = INK; c.strokeRect(0, 0, w, h);
    });
    // The number being served, which has stopped going up.
    s.on("left", HX + 0.3, 0, 3.4, (c) => {
      rect(c, 0, 0, 39, 19, INK);
      c.textAlign = "center";
      c.fillStyle = "#8fb39c"; c.font = "700 5px Archivo, sans-serif"; c.fillText("NOW SERVING", 19.5, 6.5);
      c.fillStyle = t < SHUT || t > SERVED || t % 1 < 0.6 ? LIME : "#33443c"; c.font = "700 10px ui-monospace, monospace"; c.fillText(t < 0.45 ? "0040" : "0041", 19.5, 16.5);
    });
    // The ticket machine has never been so busy.
    s.on("left", 1.7, 0, 2.35, (c) => { rect(c, 0, 0, 17, 22, "#c8475a"); rect(c, 3, 15, 11, 2.5, INK); c.fillStyle = PAPER; c.font = "700 3.6px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("TAKE A", 8.5, 7); c.fillText("NUMBER", 8.5, 12.5); });
    const tape = ease(t, NUMBERS, 1.3) * 2.6;
    if (tape > 0) {
      const [hangs, lies] = [Math.min(tape, 1.7), Math.max(0, tape - 1.7)];
      s.poly([[1.85, 0.06, 1.72], [2.15, 0.06, 1.72], [2.15, 0.06 + hangs * 0.12, 1.72 - hangs], [1.85, 0.06 + hangs * 0.12, 1.72 - hangs]], PAPER);
      if (lies) s.poly([[1.85, 0.26, 0.02], [2.15, 0.26, 0.02], [2.25, 0.26 + lies, 0.02], [1.95, 0.26 + lies, 0.02]], PAPER);
    }
    plant(s, 0.65, 0.65, 1.1);

    s.box(HX - 0.15, 0, HZ - 0.12, HW + 0.3, 0.75, 0.12, WOOD);
    s.box(HX, 0, 0, HW, 0.55, HZ - 0.12, "#e0701f");
    // Past everyone, up, and first to be served.
    const [strolls, leaps] = [ease(t, 3.4, HOPS - 3.4), ease(t, HOPS, 0.35)];
    const seat = { x: HX + 1.4, y: 0.3 }, cx = 5.35, cy = 6.1 - 4.4 * strolls;
    const eats = ease(t, SERVED + 0.4, 0.3);
    const office = () => cat(s, cx + (seat.x - cx) * leaps, cy + (seat.y - cy) * leaps, TABBY, t, {
      size: 1.25, z: HZ * leaps + Math.sin(leaps * Math.PI) * 0.6, gaze: leaps < 1 ? 0.8 : -0.55,
      ...(leaps < 1 ? { walk: t * 12 } : { eating: eats * (0.8 + Math.sin(t * 7) * 0.15) }),
    });
    const bowl = ease(t, SERVED + 0.05, 0.3);
    if (leaps > 0.5) office();
    if (bowl > 0) {
      // The hand that feeds it.
      const y = 0.05 + 0.38 * bowl;
      if (t < SERVED + 0.75) s.box(HX + 1, 0, HZ + 0.05, 0.12, y * (1 - ease(t, SERVED + 0.45, 0.25)), 0.1, TEAM[1].skin);
      s.box(HX + 0.85, y, HZ, 0.42, 0.3, 0.14, "#5a78b8");
    }

    const bounce = Math.abs(jolt(t, SHUT, 16)) * 0.1;
    // From the back to the front, so that nobody nearer is behind anybody.
    for (const { who, x, y, i } of WAITING.map((w, i) => ({ ...w, i })).sort((a, b) => a.x + a.y - b.x - b.y)) {
      const has = ease(t, NUMBERS + 0.25 + i * 0.09, 0.25), watching = t > 3.9;
      s.person(x, y, who, {
        ...idle(t, i), hop: 0.012 + bounce, gaze: watching ? (cy > y + 0.3 ? 0.2 : 0.85) : has ? -0.3 : 0.6, arms: [0, has * 0.36],
        ...(t < FLICKER ? { mood: "happy" } : t < NUMBERS ? { mood: "shock" } : { mood: "sad", droop: watching ? 0 : has * 0.6 }),
      });
      // Each holds up the number they were given.
      if (has > 0.6) s.on("left", x + 0.33, y + 0.2, 1.28, (c) => {
        rect(c, 0, 0, 17, 9, PAPER);
        c.fillStyle = INK; c.font = "700 6.5px ui-monospace, monospace"; c.textAlign = "center"; c.fillText(String(4002 + i), 8.5, 7);
      });
    }
    if (leaps <= 0.5) s.fade((t - 3.4) * 5, office);
    const front = WAITING[0]!;
    s.say(front.x, front.y, "4,002?", spring(t, NUMBERS + 0.75, 0.3) * (1 - ease(t, HOPS - 0.2, 0.25)), 2, 1.1, -18);
    s.say(WAITING[1]!.x, WAITING[1]!.y, "Oi!", spring(t, SERVED + 0.5, 0.3), 2, 1.15);
  },
};

/** When the giant takes each step, when you sign, when it comes for its slice and has it, when each rack falls, and when the cat gets to the table. */
const STRIDES = [0.3, 0.85, 1.4], SIGNS = 1.95, TAKES = 2.75, HAS = 3.35, FALLS = [4.05, 4.4, 4.75], TUCKS_IN = 5.35;
/** The share of the cake that goes, as part of a circle. It's an honest slice. */
const SLICE = C.dealShare * Math.PI * 2;

/** A cloud, in puffs either side of a point on the screen. */
function puffs(c: CanvasRenderingContext2D, x: number, y: number, size: number, t: number, colour: string, at: readonly (readonly [number, number, number])[]) {
  for (const outlined of [true, false]) for (const [dx, dy, r] of at) {
    c.beginPath();
    c.arc(x + dx * size + Math.sin(t * 0.9 + dx) * 0.8, y + dy * size, r * size, 0, 7);
    // All the outlines go under all the puffs, so that they join up.
    if (outlined) c.stroke(); else { c.fillStyle = colour; c.fill(); }
  }
}

/** Part of a cake, from one angle to another, with the middle of its base at 0, 0. A slice faces us. */
function slab(c: CanvasRenderingContext2D, from: number, to: number) {
  const [rx, ry, h] = [26, 14, 12];
  const shape = (fill: string, draw: () => void) => { c.beginPath(); draw(); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
  const cut = (a: number) => shape("#f4dca4", () => { c.moveTo(0, -h); c.lineTo(Math.cos(a) * rx, Math.sin(a) * ry - h); c.lineTo(Math.cos(a) * rx, Math.sin(a) * ry); c.lineTo(0, 0); });
  const whole = to - from >= Math.PI * 2 - 1e-6;
  if (!whole) { cut(from); cut(to); }
  // The outside, as far round as we can see it.
  for (const [a, b] of whole ? [[0, Math.PI]] as const : from > Math.PI / 2 ? [[from, Math.PI], [0, to - Math.PI * 2]] as const : [[from, to]] as const) {
    shape("#f0cf8c", () => { c.ellipse(0, 0, rx, ry, 0, a, b); c.ellipse(0, -h, rx, ry, 0, b, a, true); });
    c.beginPath(); c.ellipse(0, -h * 0.45, rx, ry, 0, a, b); c.save(); c.strokeStyle = "#c8475a"; c.lineWidth *= 1.6; c.stroke(); c.restore();
  }
  shape("#e0701f", () => { if (!whole) c.moveTo(0, -h); c.ellipse(0, -h, rx, ry, 0, from, to); });
}

export const deal: Scene = {
  length: 6.9, night: false, centre: [3.4, 2.6, 3.25], size: [340, 350],
  alt: "You and a colleague stand at a table with a large orange cake on it. The room shakes, once for each footstep, and a giant in a suit rises behind the back wall with its head in a cloud. You sign a contract. An enormous arm comes over the wall and takes one thin slice of the cake. In return, a small cloud drifts in and three server racks drop out of it. While everyone looks at those, the office cat gets on the table and puts its face in the rest of the cake. Your colleague says that isn't in the contract.",
  sounds: [
    ...birds(0, 0.9), ...STRIDES.flatMap((at, i) => thud(at, 2.4 + i * 0.3, 0.35 + i * 0.12)), ...scribble(SIGNS, SIGNS + 0.6, 0.13),
    ...speak(TAKES - 0.35, "Just a slice.", 72, 0.42, 0.15), ...whoosh(TAKES, 0.5, 0.14, 300, 900), ...tap(HAS, 600, 0.3), ...whoosh(HAS + 0.05, 0.5, 0.12, 900, 300),
    ...FALLS.flatMap((at) => thud(at + LANDS_AFTER, 1.9, 0.5)), ...joy(FALLS[2]! + 0.5), ...hum(FALLS[2]! + LANDS_AFTER, 9, 0.04),
    ...paws(4.4, TUCKS_IN), ...thud(TUCKS_IN + 0.3, 0.4, 0.12), ...speak(5.95, "That's not in the contract.", VOICES.first, 0.28), ...purr(6, 10, 0.12),
  ],
  camera: (t) => pan(t, 0.75, 1.2, { centre: [2.9, 2.7, 1], closer: 1.75 }, { centre: [3.4, 2.6, 3.25], closer: 1 }),
  draw(s, t) {
    const { ctx } = s;
    const GIANT = 3.4, [gx, gy] = [-1.3, -1.3];
    const giant: Look = { shirt: "#5b7394", hair: "#e4e9e6", skin: "#d9a27a", tie: "#c8475a" };
    // It comes up over the wall a step at a time.
    const up = STRIDES.reduce((sum, at) => sum + ease(t, at - 0.22, 0.3), 0) / STRIDES.length;
    const LOW = 1.25, sunk = LOW + (1 - up) * 5.5;
    const reach = during(t, TAKES, HAS + 0.12, 0.55), holds = ease(t, HAS + 0.6, 0.45), taken = t >= HAS;
    const [hx, hy] = s.at(gx, gy, -sunk);
    ctx.save();
    // Nothing of it shows below the floor.
    ctx.beginPath(); ctx.rect(-400, -800, 800, 820); ctx.clip();
    s.raised(-sunk, () => {
      puffs(ctx, hx, hy - 40 * GIANT, GIANT, t, PAPER, [[-10, -2, 6], [10, -2, 6], [-6, -8, 7], [6, -8, 7], [0, -11, 7]].map(([a, b, r]) => [a!, b! - sunk * UNIT / GIANT, r!] as const));
      s.person(gx, gy, giant, { size: GIANT, blink: t > 4.9 && t < 5.05, gaze: taken ? 0.2 : 0, arms: [0, holds * 0.72], mood: "happy", droop: reach * 0.5 });
      puffs(ctx, hx, hy - 47 * GIANT, GIANT, t + 2, PAPER, [[-6, 0, 3.6], [6, 0, 3.6], [-2, -2, 4], [2.5, -1.5, 4]].map(([a, b, r]) => [a!, b! - sunk * UNIT / GIANT, r!] as const));
    });
    ctx.restore();
    room(s, 7.2, 5.6, 2.5, "#e6eedb", "#c3d2b0");
    s.on("left", 0.9, 0, 2.1, (c) => { rect(c, 0, 0, 34, 24, PINE); c.fillStyle = LIME; c.font = "800 8px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("NO", 17, 10); c.fillText("GIANTS", 17, 19); });

    const quake = STRIDES.reduce((sum, at) => sum + Math.abs(jolt(t, at, 18)), 0) * 0.14 + FALLS.reduce((sum, at) => sum + Math.abs(jolt(t, at + LANDS_AFTER, 18)), 0) * 0.05;
    plant(s, 0.55, 0.6, 1.1, 0, quake * 0.8);
    // What it gives for its slice.
    FALLS.forEach((at, i) => s.drop(t, at, (z) => {
      const x = 3.6 + i * 1.12;
      s.box(x, 0.25, z, 0.95, 0.85, 1.9, RENTED);
      s.on("left", x, 1.1, z + 1.9, (c) => rackFront(c, 0.95 * UNIT, 1.9 * UNIT, 7, t + i, () => ease(t, at + 0.7, 0.3)));
    }));
    const blew = ease(t, FALLS[0]! - 0.9, 0.8);
    if (blew > 0) puffs(ctx, ...s.at(5.2 + (1 - blew) * 3, 0.7, 4.7), blew, t, "#d5dfe2", [[-27, 2, 11], [-12, -5, 15], [8, -7, 16], [25, 1, 12], [0, 5, 13]]);

    const signing = during(t, SIGNS - 0.1, SIGNS + 0.6, 0.2), delivered = t > FALLS[0]! + LANDS_AFTER, spotted = t > 5.8;
    const awe = t > STRIDES[1]! && t < SIGNS - 0.1;
    s.person(1.2, 2, TEAM[0], { ...idle(t, 1), hop: 0.012 + quake, gaze: spotted ? 0.8 : delivered ? 1 : 0.5, mood: spotted ? "shock" : t < STRIDES[0]! || delivered ? "happy" : "shock" });
    s.person(0.75, 3.55, YOU, { ...idle(t, 0), hop: 0.012 + quake, gaze: spotted ? 0.7 : 0.9, lean: signing * 0.14, arms: [0, awe ? 1.25 : signing * (0.35 + Math.sin(t * 24) * 0.03)], mood: awe ? "shock" : spotted ? "sad" : "happy" });
    // The table, the contract and the company.
    s.raised(quake * 0.6, () => {
      table(s, 1.6, 2.2, 3.3, 1.9, 0.8, PINE);
      s.on("top", 1.75, 3.15, 0.91, (c) => {
        rect(c, 0, 0, 15, 20, PAPER);
        c.fillStyle = "#8fa396";
        for (let l = 0; l < 4; l++) c.fillRect(3, 3 + l * 3, 9, 1);
        c.save();
        c.beginPath(); c.rect(0, 13, 2 + 12 * ease(t, SIGNS, 0.6), 7); c.clip();
        c.strokeStyle = "#1f6fd6";
        c.beginPath(); c.moveTo(3, 17); c.bezierCurveTo(5, 12, 7, 20, 8, 16); c.bezierCurveTo(9, 14, 10, 19, 13, 16); c.stroke();
        c.restore();
      });
      const [cx, cy] = s.at(3.3, 2.95, 0.9);
      ctx.beginPath(); ctx.ellipse(cx, cy + 1, 32, 17.5, 0, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      const front = Math.PI / 2;
      if (taken) slab(ctx, front + SLICE / 2, front - SLICE / 2 + Math.PI * 2);
      else slab(ctx, 0, Math.PI * 2);
      ctx.restore();
    });
    // The cat waits until everyone is looking at the racks.
    const walked = ease(t, 4.35, TUCKS_IN - 4.35), leapt = ease(t, TUCKS_IN, 0.35), eats = ease(t, TUCKS_IN + 0.4, 0.25);
    const from = { x: 6.6, y: 4.9 }, foot = { x: 5.4, y: 3.7 }, spot = { x: 4.5, y: 3.2 };
    const way = (a: "x" | "y") => from[a] + (foot[a] - from[a]) * walked + (spot[a] - foot[a]) * leapt;
    s.fade((t - 4.3) * 5, () => cat(s, way("x"), way("y"), TABBY, t, {
      size: 1.3, z: 0.9 * leapt + Math.sin(leapt * Math.PI) * 0.5, gaze: -1, ...(leapt < 1 ? { walk: t * 12 } : { eating: eats * (0.85 + Math.sin(t * 7) * 0.12) }),
    }));
    // The arm is drawn last, as it comes over the wall and everything in front of it.
    const slice = (x: number, y: number) => { ctx.save(); ctx.translate(x, y); slab(ctx, Math.PI / 2 - SLICE / 2, Math.PI / 2 + SLICE / 2); ctx.restore(); };
    const [px, py] = s.at(gx, gy, -LOW), shoulder = [px + 7 * GIANT, py - 29 * GIANT] as const, rest = [px + 8.6 * GIANT, py - 16 * GIANT] as const;
    const [tx, ty] = s.at(3.3, 2.95, 0.9);
    if (reach > 0.02) {
      const hand = [rest[0] + (tx + 2 - rest[0]) * reach, rest[1] + (ty - 6 - rest[1]) * reach] as const;
      if (taken) slice(hand[0] - 2, hand[1] + 6);
      const thick = ctx.lineWidth;
      for (const [extra, colour] of [[thick * 2, INK], [0, shade(giant.shirt, -0.16)]] as const) {
        ctx.beginPath(); ctx.moveTo(...shoulder); ctx.lineTo(...hand);
        ctx.lineWidth = 12.5 + extra; ctx.strokeStyle = colour; ctx.stroke();
      }
      ctx.lineWidth = thick; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.arc(hand[0], hand[1], 7.5, 0, 7); ctx.fillStyle = giant.skin; ctx.fill(); ctx.stroke();
    } else if (taken) {
      const a = 0.12 + 3 * holds * 0.72;
      slice(shoulder[0] + Math.sin(a) * 14 * GIANT, shoulder[1] + Math.cos(a) * 14 * GIANT);
    }
    s.say(gx - 0.75, gy + 0.75, "Just a slice.", spring(t, TAKES - 0.35, 0.3) * (1 - ease(t, HAS + 0.5, 0.2)), 3.25, 1.35, -44);
    s.say(1.2, 2, "That's not in the contract.", spring(t, 5.95, 0.3), 2, 1.1, -6);
  },
};

/** When the roll is put down, when it stops, when you sign, and when the cat sets out and gets to the end of it. */
const PUT_DOWN = 1.75, UNROLLED = 3.05, YOU_SIGN = 3.3, SETS_OUT = 3.35, SITS = 5.35;
/** Where the contract lies on the floor. It's read from right to left, by anyone who reads it. */
const [STARTS, STOPS, NEAR, FAR] = [7.3, 0.9, 4.15, 3.05];
/** The ink everything is signed in, by hand or otherwise. */
const BLUE_INK = "#1f6fd6";

/** A roll of paper lying across the floor, or held above it. */
function paperRoll(s: Iso, x: number, y: number, z: number, long: number, radius: number) {
  const { ctx } = s, [from, to] = [s.at(x, y, z + radius), s.at(x, y + long, z + radius)], r = radius * UNIT, line = ctx.lineWidth;
  for (const [width, colour] of [[r * 2 + line * 2, INK], [r * 2, "#e3ead8"]] as const) {
    ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to);
    ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.stroke();
  }
  ctx.lineWidth = line; ctx.strokeStyle = INK;
  for (const part of [1, 0.62, 0.28]) { ctx.beginPath(); ctx.arc(...to, r * part, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke(); }
}

export const contract: Scene = {
  length: 6.7, night: false, centre: [4.1, 2.75, 0.95], size: [375, 300],
  alt: "Two people in suits walk into your office, one of them carrying a very fat roll of paper. They put it down and it unrolls right across the floor, covered in small print, until it stops at your feet. You sign the end of it. Then the office cat treads on their ink pad and walks the whole length of the contract, leaving a blue paw print on every clause, and sits down on your signature. One of the suits asks whether that's your lawyer.",
  sounds: [
    ...steps(0.1, 1.5, 10), ...steps(0.35, 1.6, 9.4), ...thud(PUT_DOWN, 1.5, 0.45), ...whoosh(PUT_DOWN + 0.1, UNROLLED - PUT_DOWN - 0.1, 0.14, 700, 2200), ...paper(PUT_DOWN + 0.25), ...paper(PUT_DOWN + 0.6), ...paper(UNROLLED - 0.2),
    ...tap(2.4 + LANDS_AFTER, 900, 0.2), ...scribble(YOU_SIGN, YOU_SIGN + 0.6, 0.13), ...joy(YOU_SIGN + 0.7), ...paws(SETS_OUT, SITS, 12),
    ...speak(5.55, "Is that your lawyer?", VOICES.suit, 0.32), ...mrow(6.45), ...purr(6.7, 10, 0.1),
  ],
  camera: (t) => pan(t, 1.55, 1.4, { centre: [6.2, 2.6, 1.05], closer: 1.55 }, { centre: [4.1, 2.75, 0.95], closer: 1 }),
  draw(s, t) {
    room(s, 8.6, 5.4, 3, "#e9efdc", "#c3d2b0");
    s.on("left", 1, 0, 2.45, (c) => { rect(c, 0, 0, 58, 25, PINE); c.fillStyle = LIME; c.textAlign = "center"; c.font = "800 7.5px Archivo, sans-serif"; c.fillText("WE PROMISE*", 29, 12); c.font = "600 4.5px Archivo, sans-serif"; c.fillText("*SUBJECT TO COMPUTE", 29, 20); });
    s.on("left", 4.6, 0, 2.6, (c) => {
      rect(c, 0, 0, 74, 38, "#bcd6dc");
      for (let i = 0; i < 8; i++) { const h = 9 + noise(i + 3) * 22; rect(c, i * 9.5 + 0.5, 38 - h, 8, h, "#8fa9a4", false); }
      c.beginPath(); c.moveTo(37, 0); c.lineTo(37, 38); c.stroke();
    });
    plant(s, 8, 0.65, 1.1);

    const rolls = ease(t, PUT_DOWN + 0.05, UNROLLED - PUT_DOWN - 0.05), end = STARTS + (STOPS - STARTS) * rolls;
    const walked = ease(t, SETS_OUT, SITS - SETS_OUT), sat = t >= SITS;
    const catX = 9.6 + (1.75 - 9.6) * walked;
    if (t >= PUT_DOWN) {
      s.poly([[end, FAR, 0.02], [STARTS, FAR, 0.02], [STARTS, NEAR, 0.02], [end, NEAR, 0.02]], PAPER);
      s.on("top", STOPS, FAR, 0.03, (c) => {
        const [long, wide] = [(STARTS - STOPS) * UNIT, (NEAR - FAR) * UNIT];
        c.save();
        c.beginPath(); c.rect((end - STOPS) * UNIT, 0, long, wide); c.clip();
        // Small print, in clauses, and one line of it that somebody has marked.
        for (let i = 0; i * 3.4 < long - 34; i++) {
          if (i % 9 === 8) continue;
          if (i === 21) { c.fillStyle = "#ffe07a"; c.fillRect(29 + i * 3.4, 3, 4.4, wide - 6); }
          c.fillStyle = i % 9 ? "#a9b8ac" : "#5b6c66";
          c.fillRect(30.4 + i * 3.4, 4, 1.4, (wide - 8) * (i % 9 ? 0.72 + noise(i) * 0.28 : 0.4));
        }
        c.strokeStyle = INK;
        c.beginPath(); c.moveTo(20, 4); c.lineTo(20, wide - 4); c.stroke();
        c.beginPath(); c.rect(0, 0, 30, 4 + (wide - 8) * ease(t, YOU_SIGN, 0.6)); c.clip();
        c.strokeStyle = BLUE_INK; c.lineWidth *= 1.3;
        c.beginPath(); c.moveTo(17, 5); c.bezierCurveTo(8, 9, 22, 12, 13, 15); c.bezierCurveTo(8, 18, 21, 19, 15, 23); c.stroke();
        c.restore();
        // Every clause, initialled.
        c.fillStyle = BLUE_INK;
        for (let i = 0; i < 14; i++) {
          const x = 6.8 - i * 0.36;
          if (catX > x) break;
          const [u, v] = [(x - STOPS) * UNIT, wide / 2 + (i % 2 ? 4 : -4)];
          c.beginPath(); c.arc(u, v, 1.9, 0, 7); c.fill();
          for (const [du, dv] of [[-2.8, -2.2], [-3.5, 0], [-2.8, 2.2]] as const) { c.beginPath(); c.arc(u + du, v + dv, 0.95, 0, 7); c.fill(); }
        }
      });
    }

    const signs = during(t, YOU_SIGN - 0.1, YOU_SIGN + 0.65, 0.2), arrives = t > PUT_DOWN + 0.5;
    // Everyone watches the paper come, and then the cat go.
    const watch = (x: number) => clamp(((t > SETS_OUT + 0.4 ? catX : t > PUT_DOWN ? end : 7) - x) / 2.5, -1, 1);
    s.person(2.75, 1.9, TEAM[1], { ...idle(t, 2), gaze: watch(2.75), mood: sat ? "shock" : arrives && t < UNROLLED + 0.3 ? "shock" : "happy", arms: arrives && t < UNROLLED + 0.3 ? [0.4, 0.4] : [0, 0] });
    s.person(1.35, 2.55, YOU, { ...idle(t, 0), gaze: signs > 0.3 ? 0 : watch(1.35), droop: signs * 0.9, lean: signs * 0.2, arms: [0, signs * (0.26 + Math.sin(t * 24) * 0.03)], mood: sat ? "sad" : "happy" });

    const suits: { who: Look; x: number; y: number; from: number }[] = [
      { who: { shirt: SUITS[2]!, hair: HAIR[4]!, skin: SKIN[0]!, tie: "#2f6fb0" }, x: 5.55, y: 1.95, from: 0.35 }, { who: { shirt: SUITS[0]!, hair: HAIR[0]!, skin: SKIN[1]!, tie: "#c8475a" }, x: 7.25, y: 2.15, from: 0.1 }];
    suits.forEach(({ who, x, y, from }, i) => {
      const p = ease(t, from, 1.35), px = 10.6 + i * 0.7 + (x - 10.6 - i * 0.7) * p, carries = i === 1 && t < PUT_DOWN;
      s.fade((10.4 + i * 0.7 - px) * 3, () => {
        s.person(px, y, who, p < 1 ? { walk: t * 10, gaze: -0.6, ...(carries ? { arms: [0.3, 0.3] } : { carry: "case" }) }
          : { ...idle(t, i + 5), gaze: watch(x), ...(carries ? { arms: [0.3, 0.3] } : i ? {} : { carry: "case" }), mood: sat ? (i ? "shock" : "sad") : "happy" });
        // It takes both arms, and then the floor.
        if (carries) {
          const falls = ease(t, PUT_DOWN - 0.25, 0.25);
          paperRoll(s, px + (STARTS - px) * falls, y + 0.25 + (FAR - y - 0.25) * falls, 0.62 * (1 - falls), 0.7 + (NEAR - FAR - 0.7) * falls, 0.42);
        }
      });
    });
    if (t >= PUT_DOWN) paperRoll(s, end, FAR, 0, NEAR - FAR, 0.42 - 0.3 * rolls);
    s.drop(t, 2.4, (z) => { s.box(7.55, 3.35, z, 0.7, 0.55, 0.12, STEEL); s.on("top", 7.62, 3.42, z + 0.13, (c) => rect(c, 0, 0, 14.5, 10.5, BLUE_INK)); });
    s.fade(t < SETS_OUT ? 0 : (8.9 - catX) * 3, () => cat(s, sat ? 1.5 : catX, 3.6, TABBY, t, { size: 1.35, ...(sat ? { gaze: 0.6, blink: t > 6.1 && t < 6.25 } : { walk: t * 13, gaze: -1 }) }));
    s.say(7.25, 2.15, "Is that your lawyer?", spring(t, 5.55, 0.3), 2, 1.15, -22);
  },
};

/** When you try the scissors, when the cat arrives, when it jumps, and when what's under the sheet can be seen. */
const SNIPS = [1.5, 1.95, 2.35], AT_RIBBON = 3.45, POUNCES = 4, UNVEILED = 4.55;
const RIBBON = "#c8475a", RIBBON_Y = 5;

/** A pair of scissors made for ceremonies, not for cutting. `open` is how far, 0 to 1. */
function scissors(c: CanvasRenderingContext2D, x: number, y: number, open: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.35);
  for (const side of [-1, 1]) {
    c.save();
    c.rotate(side * open * 0.42);
    c.beginPath(); c.moveTo(-2, -side * 1.5); c.lineTo(25, side * 0.4); c.lineTo(-2, side * 2.6); c.closePath();
    c.fillStyle = "#dfe6e4"; c.fill(); c.stroke();
    c.beginPath(); c.arc(-8, side * 4.5, 4.4, 0, 7);
    c.lineWidth *= 2.4; c.strokeStyle = GOLD; c.stroke();
    c.restore();
  }
  c.restore();
}

export const headquarters: Scene = {
  length: 7, night: false, sky: "#c9e2ea", centre: [3.7, 3.3, 1.6], size: [375, 310],
  alt: "The opening of your new headquarters. Your team stands behind a red ribbon, with something tall under a sheet behind them. You try to cut the ribbon with an enormous pair of gold scissors, three times, and it only bends. The cat walks up, watches the end of the ribbon swing and pounces on it. The ribbon comes down and takes the sheet with it, and underneath is a gold statue of the cat, far bigger than anyone. Confetti falls, everyone cheers and you say you asked for a plant.",
  sounds: [
    ...birds(0, 3.4), ...speak(0.35, "I declare this lobby…", VOICES.you, 0.3), ...SNIPS.flatMap((at) => click(at, 0.6)), ...speak(2.6, "Hm.", VOICES.you, 0.26),
    ...paws(2.5, AT_RIBBON), ...mrow(3.6, 1, 0.2), ...whoosh(POUNCES, 0.3, 0.14), ...whoosh(POUNCES + 0.25, 0.55, 0.2, 900, 300), ...thud(UNVEILED + 0.2, 0.7, 0.25),
    ...tune(UNVEILED, [0, 4, 7, 12, 16], 0.09, 0.16), ...bell(UNVEILED + 0.45, 19, 0.14, 1.8), ...claps(4.95, 6.7), ...speak(5.75, "I asked for a plant.", VOICES.you, 0.3), ...meow(6.6, 1, 0.2),
  ],
  camera: (t) => pan(t, POUNCES - 0.35, 1, { centre: [3.6, 4.2, 1.1], closer: 1.35 }, { centre: [3.7, 3.3, 1.6], closer: 1 }),
  draw(s, t) {
    const { ctx } = s;
    s.box(-3, -2.5, -0.3, 13, 11, 0.3, "#d8d5ca");
    for (let i = -2; i < 10; i++) s.poly([[i, 1.4, 0], [i, 8.5, 0]], null, "#c6c3b6", false);
    for (let i = 2; i < 9; i++) s.poly([[-3, i, 0], [10, i, 0]], null, "#c6c3b6", false);

    // The building, which is mostly glass and mostly out of the picture.
    tower(s, -1.6, -2, 10, 3.2, 7.5, "#5f8f86", 4, (n) => (n > 0.45 ? "#bfe0e6" : "#9fcad3"));
    s.on("left", 1.6, 1.2, 2.35, (c) => {
      rect(c, 0, 0, 104, 61, "#24483c");
      for (const x of [6, 53]) rect(c, x, 6, 45, 55, "#bfe0e6");
    });
    s.on("left", 1, 1.2, 4.75, (c) => {
      rect(c, 0, 0, 135, 19, "#24483c");
      c.fillStyle = GOLD; c.font = "800 14px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("HEADQUARTERS", 67.5, 14.5);
    });
    for (const x of [-0.8, 7]) plant(s, x, 1.9, 1.35, 0, Math.sin(t * 1.4 + x) * 0.04);

    // What the sheet is hiding, though the ears rather give it away.
    const X = 4.05, Y = 2.75, SIZE = 2.35, off = ease(t, POUNCES + 0.25, 0.55), [sx, sy] = s.at(X, Y);
    if (off > 0) statue(s, X, Y, SIZE);
    const shine = during(t, UNVEILED, 5.6, 0.4);
    s.glow(X, Y, 2.6, 105, "#ffe9a8", 0.35 * shine);
    ctx.save();
    ctx.translate(sx - off * 16, sy + off * 36);
    ctx.scale(1 + off * 0.15, 1 - off * 0.84);
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-29, 8); ctx.bezierCurveTo(-24, -30, -18, -60, -14, -96);
    ctx.lineTo(-12, -101); ctx.lineTo(-3, -91); ctx.lineTo(4, -91); ctx.lineTo(13, -101); ctx.lineTo(15, -96);
    ctx.bezierCurveTo(18, -60, 25, -30, 30, 8);
    for (let k = 0; k < 6; k++) ctx.quadraticCurveTo(30 - k * 9.8 - 4.9, 15 + (k % 2) * 3, 30 - (k + 1) * 9.8, 8);
    ctx.closePath();
    ctx.fillStyle = "#eef0ec"; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#bcc4c0";
    ctx.beginPath(); ctx.moveTo(-7, -76); ctx.quadraticCurveTo(-14, -30, -15, 6); ctx.moveTo(6, -70); ctx.quadraticCurveTo(8, -30, 7, 8); ctx.moveTo(12, -50); ctx.quadraticCurveTo(17, -24, 19, 6); ctx.stroke();
    ctx.restore();

    // Everyone who paid for it, and three who think they did.
    const seen = t > UNVEILED - 0.1, joy = UNVEILED + 0.45;
    const crowd = [
      { x: 6.2, y: 2.5, who: BOARD[0]! }, { x: 7.1, y: 3.1, who: BOARD[1]! }, { x: 1, y: 2.2, who: TEAM[2] },
      { x: 0.1, y: 3.1, who: TEAM[0] }, { x: 5.9, y: 4.1, who: TEAM[1] }, { x: 7.1, y: 4.45, who: NEWCOMER },
    ];
    crowd.forEach(({ x, y, who }, i) => s.person(x, y, who, {
      size: 1.12, ...idle(t, i), gaze: (x < 3 ? 1 : -1) * 0.8, mood: t > joy ? "happy" : seen ? "shock" : t > SNIPS[1]! ? undefined : "happy", ...cheers(t, joy, 6.6, i),
    }));
    // You're the only one who isn't clapping.
    const snip = Math.max(...SNIPS.map((at) => during(t, at - 0.04, at + 0.12, 0.07))), stuck = t > SNIPS[2]! + 0.15 && t < UNVEILED;
    const YOU_AT = [3, 4.55] as const;
    s.person(...YOU_AT, YOU, {
      size: 1.12, ...idle(t, 9), mood: seen ? "shock" : stuck ? "sad" : "happy", gaze: seen ? 0.9 : t > 2.7 ? 0.8 : 0.3,
      arms: t < POUNCES + 0.3 ? [0, 0.18] : [0, 0],
    });

    // The ribbon bends wherever it's cut, and comes down at both ends once it's pulled.
    const gone = ease(t, POUNCES + 0.12, 0.4), high = 0.95, [from, to] = [0, 7.4], cut = 3.75, tail = 5.3;
    for (const x of [from, to]) { s.box(x - 0.07, RIBBON_Y - 0.07, 0, 0.14, 0.14, 1.15, GOLD); }
    ctx.save();
    const thick = ctx.lineWidth;
    for (const [width, colour] of [[6.5, INK], [6.5 - thick * 2, RIBBON]] as const) {
      ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.beginPath();
      for (let k = 0; k <= 40; k++) {
        const x = from + ((to - from) * k) / 40, near = Math.exp(-(((x - cut) / 0.55) ** 2));
        const dip = near * (snip * 0.28 + SNIPS.reduce((sum, at) => sum + jolt(t, at + 0.12, 30) * 0.12, 0));
        const lies = 0.06 + Math.abs(Math.sin(x * 2.3)) * 0.05;
        ctx.lineTo(...s.at(x, RIBBON_Y + gone * (0.25 + Math.sin(x * 1.9) * 0.18), (high - dip - Math.sin((k / 40) * Math.PI) * 0.1) * (1 - gone) + lies * gone));
      }
      ctx.stroke();
    }
    ctx.restore();
    if (t < POUNCES + 0.3) scissors(ctx, s.at(...YOU_AT, 0)[0] + 14, s.at(...YOU_AT, 0)[1] - 27, 1 - snip);

    // The end of it that nobody tidied up. It's all the cat came for.
    const swing = Math.sin(t * 4.2) * 5, [bx, by] = s.at(tail, RIBBON_Y, high - 0.12);
    s.fade(1 - gone, () => {
      ctx.fillStyle = RIBBON; ctx.strokeStyle = INK;
      for (const [side, long] of [[-1, 11], [1, 18]] as const) {
        ctx.beginPath(); ctx.moveTo(bx - 1, by); ctx.lineTo(bx + side * 4 + swing * 0.5, by + long); ctx.lineTo(bx + side * 4 + 5 + swing * 0.5, by + long - 2); ctx.lineTo(bx + 3, by); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(bx + side * 6, by - 2, 6, 3.6, side * 0.4, 0, 7); ctx.fill(); ctx.stroke();
      }
    });
    const comes = ease(t, 2.5, AT_RIBBON - 2.5), leap = clamp((t - POUNCES) / 0.4);
    const cx = 9.2 + (5.9 - 9.2) * comes - 0.55 * leap, cy = 5.75;
    if (t > 2.5) cat(s, cx, cy, TABBY, t, {
      size: 1.3, z: Math.sin(leap * Math.PI) * 0.85,
      ...(t < AT_RIBBON ? { walk: t * 13, gaze: -1 } : leap > 0 && leap < 1 ? { gaze: -1, reach: 1 }
        : t < POUNCES ? { gaze: Math.sin(t * 4.2) * 0.9 - 0.1, reach: during(t, 3.65, 3.9, 0.1) * 0.6 } : { gaze: 0, blink: noise(Math.floor(t * 3)) > 0.8 }),
    });
    // It has kept a piece.
    if (leap >= 1) {
      const [hx, hy] = s.at(cx, cy);
      ctx.fillStyle = RIBBON; ctx.strokeStyle = INK;
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + side * 5, hy - 27, 5, 3, side * 0.5, 0, 7); ctx.fill(); ctx.stroke(); }
    }

    if (t > joy - 0.2) for (let i = 0; i < 60; i++) {
      const age = t - joy + 0.2 - noise(i) * 0.7;
      if (age < 0) continue;
      const fall = -175 + age * (70 + noise(i + 9) * 60), x = sx - 190 + noise(i + 30) * 380 + Math.sin(age * 4 + i) * 7;
      if (fall > 130) continue;
      ctx.save();
      ctx.translate(x, sy + fall); ctx.rotate(age * 5 + i);
      ctx.fillStyle = [LIME, "#ffa566", "#7db4ff", "#ffe2a0", "#ff9a8a"][i % 5]!;
      ctx.fillRect(-2.5, -1.5, 5, 3);
      ctx.restore();
    }
    s.say(...YOU_AT, "I declare this lobby…", spring(t, 0.35, 0.3) * (1 - ease(t, SNIPS[0]! - 0.12, 0.12)), 2.2, 1.05);
    s.say(...YOU_AT, "Hm.", spring(t, 2.6, 0.25) * (1 - ease(t, POUNCES - 0.1, 0.12)), 2.2, 1.05);
    s.say(...YOU_AT, "I asked for a plant.", spring(t, 5.75, 0.3), 2.2, 1.1, -18);
  },
};

/** When the other cat sets off, gets up on the table, and when each of them deals with a mug. */
const TROTS = 1.35, UP = 2.35, FIRST_MUG = 4, SECOND_MUG = 4.95, FALLS_FOR = 0.35, FRIENDS = 5.6;
/** Everyone at the other company wears the same shirt. There was a workshop about it. */
const GOSLINGS: Look[] = [
  { shirt: GOSLING, hair: "#8d8d8d", skin: "#f0c9a4", lanyard: "#2f5d4b" }, { shirt: GOSLING, hair: "#1b1a1a", skin: "#7d5236", lanyard: "#2f5d4b" }, { shirt: GOSLING, hair: "#8c4a1f", skin: "#e3b48c", lanyard: "#2f5d4b" },
];

/** A mug on a table, or on its way off the front of it, or in pieces. `gone` is when it went. */
function mug(s: Iso, x: number, y: number, z: number, colour: string, t: number, gone: number) {
  const { ctx } = s, push = ease(t, gone - 0.12, 0.14), fall = clamp((t - gone) / FALLS_FOR);
  if (fall >= 1) {
    for (let i = 0; i < 6; i++) {
      const [px, py] = s.at(x + (noise(i + gone) - 0.5) * 0.9, y + 1.05 + (noise(i + 9 + gone) - 0.5) * 0.6);
      ctx.beginPath(); ctx.moveTo(px - 3.6, py); ctx.lineTo(px + 0.5, py - 5); ctx.lineTo(px + 3.9, py + 1.1); ctx.closePath();
      ctx.fillStyle = colour; ctx.fill(); ctx.stroke();
    }
    return;
  }
  const [px, py] = s.at(x, y + push * 0.42 + fall * 0.6, z * (1 - fall * fall));
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-fall * 2.2);
  ctx.beginPath(); ctx.arc(4.6, -4.5, 2.6, 0, 7); ctx.stroke();
  rect(ctx, -4, -9, 8, 9, colour);
  ctx.restore();
}

export const buyout: Scene = {
  length: 6.8, night: false, centre: [4.9, 3.3, 1.15], size: [430, 340],
  alt: "Your office, with a banner that says \"Welcome, Goslings\". You and your team wave as three people in matching yellow shirts walk in with boxes, followed by a white cat with a badge. The white cat jumps up on the table, where your own cat is sitting, and the two stare at each other while everyone holds their breath. Your cat pushes a mug off the table. The white cat thinks about it and pushes off another. Everyone cheers.",
  sounds: [
    ...speak(0.4, "Welcome!", VOICES.you, 0.3), ...steps(0.3, 1.9, 9), ...steps(0.5, 2, 8, 0.09), ...paws(TROTS, UP), ...tap(UP + 0.35, 420, 0.22), ...hum(2.8, FIRST_MUG, 0.03),
    ...mrow(3.1, 1.1, 0.16), ...[[FIRST_MUG, 0], [SECOND_MUG, 1]].flatMap(([at, i]) => [...tap(at! - 0.08, 900, 0.2), ...click(at! + FALLS_FOR, 0.7), ...bell(at! + FALLS_FOR, 26 - i! * 3, 0.12, 0.35)]),
    ...joy(FRIENDS), ...claps(FRIENDS + 0.05, 6.8), ...speak(5.95, "They'll be fine.", VOICES.stranger, 0.28), ...purr(6, 8.4, 0.12),
  ],
  camera: (t) => {
    const wide = { centre: [4.9, 3.3, 1.15] as Scene["centre"], closer: 1 }, near = { centre: [5.3, 3.5, 1.1] as Scene["centre"], closer: 1.75 };
    return t < FRIENDS - 0.4 ? pan(t, UP - 0.1, 0.9, wide, near) : pan(t, FRIENDS - 0.2, 0.8, near, wide);
  },
  draw(s, t) {
    officeWalls(s);
    plant(s, 0.6, 0.7, 1.1);
    s.on("left", 2.75, 0, 3.05, (c) => {
      rect(c, 0, 0, 112, 17, GOSLING);
      c.fillStyle = INK; c.font = "800 9.5px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("WELCOME, GOSLINGS", 56, 12);
    });
    const tense = t > UP + 0.3 && t < FRIENDS - 0.1, party = (who: number) => cheers(t, FRIENDS, 6.6, who);
    const ours = [{ x: 2, y: 2.5, who: TEAM[0] }, { x: 3.2, y: 1.35, who: TEAM[1] }, { x: 1.3, y: 3.9, who: YOU }, { x: 2.2, y: 5.4, who: TEAM[2] }];
    const theirs = [{ x: 7.2, y: 1.3, late: 0.25 }, { x: 8.9, y: 3.9, late: 0 }, { x: 7.7, y: 5.1, late: 0.5 }];
    const people = [
      ...ours.map(({ x, y, who }, i) => ({ depth: x + y, draw: () => s.person(x, y, who, { size: 1.08, ...idle(t, i), mood: tense ? "shock" : "happy", gaze: 0.8, ...waves(t, 0.45, 2.1, i), ...party(i) }) })),
      ...theirs.map(({ x, y, late }, i) => ({ depth: x + y, draw: () => {
        const p = ease(t, 0.2 + late, 1.5), at = x + (11.4 - x) * (1 - p);
        s.fade((11.4 - at) * 1.6, () => s.person(at, y, GOSLINGS[i]!, { size: 1.08, ...idle(t, i + 5), mood: tense ? "shock" : "happy", gaze: -0.8, ...(p < 1 && { walk: t * 9 }), ...(t < FRIENDS - 0.1 && { carry: i === 1 ? "plant" as const : "box" as const }), ...party(i + 5) }));
      } })),
    ];
    // They put the boxes down to clap.
    const table_ = { depth: 8.3, draw: () => {
      const [tx, ty, tw] = [3.95, 3, 2.9], z = 0.85;
      table(s, tx, ty, tw, 1.05, 0.75);
      const glare = Math.min(1, ease(t, UP + 0.3, 0.3));
      const paw = (at: number) => during(t, at - 0.3, at + 0.05, 0.14);
      cat(s, 4.4, 3.5, TABBY, t, { size: 1.3, z, gaze: 0.35 + 0.6 * glare, reach: paw(FIRST_MUG), blink: t > FRIENDS && noise(Math.floor(t * 3)) > 0.6 });
      const trots = ease(t, TROTS, UP - TROTS), leap = ease(t, UP, 0.35);
      const cx = 11 + (7.3 - 11) * trots - 0.95 * leap, cy = 4.4 - 0.9 * leap;
      if (leap > 0) cat(s, cx, cy, SNOWY, t + 2, { size: 1.3, z: z * leap + Math.sin(leap * Math.PI) * 0.6, gaze: -0.95, lanyard: "#2f5d4b", reach: paw(SECOND_MUG), blink: t > FRIENDS && noise(Math.floor(t * 3) + 7) > 0.6 });
      mug(s, 5.05, 3.72, z, "#e0701f", t, FIRST_MUG);
      mug(s, 5.7, 3.72, z, "#5aa7e0", t, SECOND_MUG);
    } };
    const trotting = { depth: 11.5, draw: () => {
      const p = ease(t, TROTS, UP - TROTS);
      if (t > TROTS && t < UP) s.fade((t - TROTS) * 5, () => cat(s, 11 + (7.3 - 11) * p, 4.4, SNOWY, t, { size: 1.3, walk: t * 13, gaze: -1, lanyard: "#2f5d4b" }));
    } };
    const boxes = theirs.filter((_, i) => i !== 1).map(({ x, y }) => ({ depth: x + y - 0.6, draw: () => { if (t > FRIENDS - 0.1) s.box(x - 0.85, y - 0.2, 0, 0.6, 0.55, 0.42, CARD); } }));
    [...people, table_, trotting, ...boxes].sort((a, b) => a.depth - b.depth).forEach((x) => x.draw());
    s.say(1.3, 3.9, "Welcome!", spring(t, 0.4, 0.3) * (1 - ease(t, 1.7, 0.15)), 2.15, 1.1);
    s.say(8.9, 3.9, "They'll be fine.", spring(t, 5.95, 0.3), 2.15, 1.1, 26);
  },
};

/** When the cat gets up on the drawings, how long it takes to cross them, when the year goes by, and when the chip goes in. */
const ONTO = 1.35, ACROSS = 1.35, YEAR = 3.15, GOES_IN = 4.95;
/** The big table, and where the cat puts its feet on it. */
const DESK = { x: 2.6, y: 2.7, w: 3.2, d: 1.6, z: 0.85 };
const PRINTS = Array.from({ length: 9 }, (_, i) => ({ x: 5.3 - i * 0.29, y: i % 2 ? 3.36 : 3.62, at: ONTO + 0.2 + (i / 9) * ACROSS }));

/** The drawings, spread out on the table. `drawn` is how much of them there is. */
function drawings(s: Iso, t: number, drawn: number) {
  s.on("top", DESK.x + 0.2, DESK.y + 0.15, DESK.z, (c) => {
    const [w, h] = [2.8 * UNIT, 1.3 * UNIT];
    rect(c, 0, 0, w, h, "#dcebf5");
    c.save();
    c.strokeStyle = "#1f6fd6";
    c.strokeRect(4, 4, w - 8, h - 8);
    // Tracks run in from the edges, turn a corner, and stop short of the middle, which was going to be something clever.
    for (let i = 0; i < 14; i++) {
      if (i / 14 > drawn) break;
      const left = i % 2 === 0, y = 7 + (Math.floor(i / 2) / 6) * (h - 14), from = left ? 4 : w - 4, way = left ? 1 : -1, turn = 9 + noise(i) * 9, to = h / 2 + (y - h / 2) * 0.45;
      c.beginPath(); c.moveTo(from, y); c.lineTo(from + way * turn, y); c.lineTo(from + way * (turn + 5), to); c.lineTo(w / 2 - way * 11, to); c.stroke();
    }
    if (drawn > 0.9) c.strokeRect(w / 2 - 10, h / 2 - 9, 20, 18);
    c.restore();
  });
  for (const { x, y, at } of PRINTS) if (t > at) s.on("top", x, y, DESK.z, (c) => pawPrint(c, 0, 0, 3.6, INK, -Math.PI / 2));
}

export const chips: Scene = {
  length: 6.9, night: false, centre: [5.1, 2.5, 1.45], size: [335, 262],
  alt: "You and your team stand around a big table, finishing the drawings for a chip of your own. \"Nobody touch it,\" you say. The cat jumps up with inky feet and walks right across them, leaving a trail of paw prints, and everyone holds their head. A year goes by. A gold chip rises from the table with a paw print in the middle of it, and flies into one of your orange machines. All of them light up, everyone cheers, and somebody asks what the middle bit does. The cat holds up a paw.",
  sounds: [
    ...scribble(0, 1.1), ...speak(0.35, "Nobody touch it.", VOICES.you, 0.3), ...tap(ONTO, 420, 0.25), ...PRINTS.flatMap(({ at }, i) => tap(at, i % 2 ? 620 : 700, 0.16)), ...mrow(ONTO + 0.75, 1, 0.2),
    ...tap(ONTO + ACROSS + 0.6, 380, 0.22), ...crickets(YEAR, 4, 0.03), ...bell(4.15, 19, 0.16, 1.2), ...bell(4.3, 24, 0.12, 1.2), ...whoosh(GOES_IN - 0.35, 0.35, 0.16), ...click(GOES_IN, 0.7),
    ...powerUp(GOES_IN + 0.05, 0.6, 0.16), ...hum(GOES_IN + 0.3, 9, 0.045), ...joy(GOES_IN + 0.35), ...claps(GOES_IN + 0.4, 6.7), ...speak(5.75, "What does the middle bit do?", VOICES.first, 0.28, 0.1), ...meow(6.45, 1, 0.24),
  ],
  camera: (t) => pan(t, YEAR + 0.1, 0.8, { centre: [4.1, 3.2, 1.2], closer: 1.25 }, { centre: [5.1, 2.5, 1.45], closer: 1 }),
  draw(s, t) {
    officeWalls(s);
    plant(s, 0.6, 0.7, 1.1);
    const later = t > YEAR + 0.4, W = 1.2, H = 2, racks = [5.1, 6.5, 7.9];
    const on = (i: number) => ease(t, GOES_IN + 0.05 + Math.abs(i - 1) * 0.16, 0.15);
    racks.forEach((x, i) => {
      s.box(x, 0.35, 0, W, 1.05, H, OURS);
      s.on("left", x, 1.4, H, (c) => rackFront(c, W * UNIT, H * UNIT, 6, t * (1 + on(i) * 1.5) + i, (row) => Math.max(on(i), (row + i) % 3 ? 0 : 0.7)));
    });

    const oops = during(t, ONTO + 0.35, YEAR + 0.35, 0.2), glad = GOES_IN + 0.3;
    const look = (x: number, y: number) => {
      const [tx, ty] = t < ONTO ? [4.2, 3.4] : !later ? [5.5 - 2.7 * ease(t, ONTO + 0.2, ACROSS), 3.5] : t < GOES_IN - 0.3 ? [4.2, 3.4] : [7.1, 1.4];
      return clamp((tx - ty - (x - y)) * 0.4, -0.9, 0.9);
    };
    const person = (x: number, y: number, who: Look, i: number) => ({ depth: x + y, draw: () => s.person(x, y, who, {
      size: 1.1, ...idle(t, i), gaze: look(x, y), mood: oops > 0.5 ? "shock" : "happy", ...(oops > 0 && { arms: [1.25 * oops, 1.25 * oops] as [number, number] }), ...cheers(t, glad, 6.5, i),
    }) });
    const at = { you: [4.4, 1.95], asks: [2.75, 1.95] } as const;
    const table_ = { depth: 7.2, draw: () => {
      table(s, DESK.x, DESK.y, DESK.w, DESK.d, DESK.z - 0.1);
      if (!later) return drawings(s, t, ease(t, -0.6, 1.7));
      cat(s, 5.35, 3.55, TABBY, t, { size: 1.35, z: DESK.z, gaze: t < GOES_IN - 0.3 ? -0.8 : 0.5, reach: ease(t, 6.35, 0.25), blink: t > 5.4 && t < 6.2 && noise(Math.floor(t * 3)) > 0.6 });
    } };
    // It gets up, crosses, and gets down again, in its own time.
    const crossing = { depth: 7.3, draw: () => {
      const up = ease(t, ONTO - 0.3, 0.35), over = clamp((t - ONTO - 0.2) / ACROSS), down = ease(t, ONTO + ACROSS + 0.25, 0.35);
      if (later || up <= 0 || down >= 1) return;
      const x = 6.4 - 0.9 * up - 2.7 * over - 0.9 * down, y = 4.6 - 1.1 * up + 1.5 * down;
      s.fade(up * 4, () => cat(s, x, y, TABBY, t, { size: 1.35, z: DESK.z * (up - down) + (Math.sin(up * Math.PI) + Math.sin(down * Math.PI)) * 0.5, walk: t * 12, gaze: -1 }));
    } };
    const crew = [person(...at.you, YOU, 0), person(...at.asks, TEAM[0], 1), person(6.75, 3.5, TEAM[1], 2), person(1.6, 3.9, TEAM[2], 3)];
    [...crew, table_, crossing].sort((a, b) => a.depth - b.depth).forEach((x) => x.draw());

    if (later) {
      const rises = spring(t, 4.05, 0.45), flies = ease(t, GOES_IN - 0.4, 0.4), mix = (a: number, b: number) => a + (b - a) * flies;
      const [x, y, z] = [mix(3.9, racks[1]! + W / 2), mix(3.5, 1.4), mix(DESK.z + 0.35 + 1.15 * rises, 1.05)] as const;
      s.glow(x, y, z, mix(60, 48), "#ffe9a8", 0.45 * rises * (1 - 0.4 * flies));
      s.on("left", x, y, z, (c) => ownChip(c, 0, 0, mix(28, 19)));
    }
    s.dim(0.88 * during(t, YEAR, YEAR + 0.55, 0.3));
    racks.forEach((x, i) => s.glow(x + W / 2, 1.5, 1.1, 60, LIME, on(i) * (0.5 + Math.sin(t * 4 + i) * 0.06)));
    s.say(...at.you, "Nobody touch it.", spring(t, 0.35, 0.3) * (1 - ease(t, 1.45, 0.15)), 2.15, 1.05, 36);
    s.say(...at.asks, "What does the middle bit do?", spring(t, 5.7, 0.3), 2.15, 1.05, -8);
  },
};
