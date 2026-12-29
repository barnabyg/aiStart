/** Cut-scenes about building the thing: the garage, the machines and the models. */
import { TECHNIQUE_IDS, TECHNIQUES } from "../sim/config.ts";
import type { Family, TechniqueId } from "../sim/config.ts";
import { money, score as points } from "./format.ts";
import { blend, clamp, ease, INK, jolt, LIME, noise, PAPER, shade, spring, UNIT } from "./iso.ts";
import type { Iso, Look, Pose } from "./iso.ts";
import { firstPicture, firstWords } from "./milestones.ts";
import {
  bicycle, CARD, cat, catOutside, cheers, during, GINGER, idle, network, OURS, pan, PINE, plant, rackFront, rect, room, STEEL, TABBY, table, TEAM, WARM, WOOD, wrap, YOU,
} from "./props.ts";
import type { Scene } from "./props.ts";
import {
  beep, bell, birds, claps, click, crickets, gloom, hum, joy, LANDS_AFTER, meow, moo, mrow, paper, paws, powerDown, powerUp, purr, rumble, scribble, speak, steps, tap, thud, tune, typing, VOICES, whoosh,
} from "./sounds.ts";

/** When the cord is pulled. It catches at the second try. */
const PULL = 1.75, AGAIN = PULL + 0.6;

export const garage: Scene = {
  length: 6.2, night: true, centre: [4, 3.4, 1.1], size: [410, 330],
  alt: "A garage at night, lit by two laptops. Someone pulls a cord and a bare bulb swings into light over a trestle table, a bicycle and a pile of boxes. You sketch a network on the whiteboard and turn to your three employees. A cat looks in at the window.",
  sounds: [
    ...crickets(0, 5.5), ...click(PULL), ...click(AGAIN, 0.3), ...hum(PULL, 6.6, 0.025),
    ...scribble(2.7, 4.1), ...steps(2.8, 4.1, 7), ...joy(4.45, -5), ...meow(5.5, 1.1, 0.13),
  ],
  camera: (t) => pan(t, 1.7, 1.7, { centre: [4.4, 2.9, 1], closer: 1.45 }, { centre: [4, 3.4, 1.1], closer: 1 }),
  draw(s, t) {
    const { ctx } = s;
    const bulb = 0.75 * ease(t, PULL, 0.12) * (1 - 0.8 * during(t, PULL + 0.25, PULL + 0.4, 0.15)) + 0.25 * ease(t, AGAIN, 0.5);
    const swing = t < PULL ? 0 : Math.sin((t - PULL) * 3.6) * Math.exp((PULL - t) * 0.55) * 0.3;
    const drawn = ease(t, 2.7, 1.5), turned = t > 4.35;
    room(s, 8, 6.4, 3.2, "#c5ccb6", "#a9b39c");
    s.on("left", 3, 0, 2.75, (c) => {
      rect(c, 0, 0, 80, 42, PAPER);
      network(c, (l) => clamp(drawn * 4 - l));
    });
    s.on("right", 0, 5.4, 2.7, (c) => {
      rect(c, 0, 0, 40, 26, "#22384a");
      c.fillStyle = "#e8eed8";
      c.beginPath(); c.arc(28, 9, 4, 0, 7); c.fill();
      // Something has noticed the light.
      const up = 11 * (1 - ease(t, 4.7, 0.5));
      c.save();
      c.beginPath(); c.rect(0, 0, 40, 26); c.clip();
      catOutside(c, 11, 26 + up, t > 5.5 && t < 5.65);
      c.restore();
      c.beginPath(); c.moveTo(20, 0); c.lineTo(20, 26); c.moveTo(0, 13); c.lineTo(40, 13); c.stroke();
    });
    bicycle(s, 3.3);
    const walked = 4.1 + 2.7 * drawn;
    s.person(walked, 0.75, YOU, turned
      ? { ...idle(t, 0), gaze: -0.7, mood: "happy", arms: [0.55 * ease(t, 4.35, 0.35) + jolt(t, 4.6, 12) * 0.06, 0] }
      : { back: true, ...(drawn > 0 && drawn < 1 ? { walk: t * 7 } : {}), arms: [0, 0.8 * during(t, 2.45, 4.1) * (1 + Math.sin(t * 17) * 0.09)] });
    const listening = t > 2.8 ? 0.8 : 0;
    s.person(3.4, 2.4, TEAM[0], { sit: true, ...idle(t, 1), gaze: listening, droop: 0.5 * during(t, 5, 5.25, 0.2) });
    s.person(5.4, 2.4, TEAM[1], { sit: true, ...idle(t, 2), gaze: listening, ...(turned ? { mood: "happy" } : {}) });
    table(s, 2.4, 2.6, 4, 1.2, 0.8);
    for (const x of [3, 5]) s.box(x, 3, 0.9, 0.8, 0.06, 0.5, STEEL);
    s.box(4.2, 3.1, 0.9, 0.5, 0.5, 0.08, CARD);
    plant(s, 6.05, 3.2, 0.42, 0.9);
    s.box(0.5, 4.6, 0, 1, 1, 0.8, CARD);
    s.box(0.7, 4.7, 0.8, 0.7, 0.7, 0.6, "#b98d55");
    s.box(1.8, 5, 0, 0.8, 0.8, 0.6, CARD);
    // Whoever is tallest gets to do the light.
    const reach = during(t, 1, 2.2, 0.35) * (1 - 0.18 * during(t, PULL - 0.08, PULL + 0.12, 0.1));
    s.person(4.5, 4.55, TEAM[2], { ...idle(t, 3), gaze: t > 2.6 ? 0.7 : 0, arms: [0, Math.max(reach, 1.25 * ease(t, 5, 0.4))] });
    // It fades up out of the dark, so the laptops are the first thing to see.
    s.dim(0.66 - bulb * 0.56 + 0.3 * (1 - ease(t, 0, 0.8)));
    for (const x of [3.4, 5.4]) s.glow(x, 2.4, 1.3, 40, "#bfe0ff", 0.6 - bulb * 0.2);
    const [bx, by] = s.at(4.4, 3.4, 3.1);
    const [ex, ey] = [bx + Math.sin(swing) * 60, by - 60 + Math.cos(swing) * 60];
    ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(bx, by - 60); ctx.lineTo(ex, ey - 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + 3, ey + 4); ctx.lineTo(ex + 6 + swing * 14, ey + 30 + 5 * during(t, PULL - 0.08, PULL + 0.12, 0.1)); ctx.stroke();
    ctx.fillStyle = bulb > 0.5 ? "#fff6d0" : "#8b8f7c";
    ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fill(); ctx.stroke();
    s.glow(4.4 + swing * 1.4, 3.4 - swing * 1.4, 3.1, 200, "#ffdf8e", bulb * 0.5);
  },
};

/** When each tray goes in. They get the hang of it, and then the last one sticks. */
const TRAYS = [1.75, 2.2, 2.6, 2.92, 3.18, 3.4, 3.58, 3.75];
const SHOVE = 4.55, PLUGGED = 5.2;

export const rack: Scene = {
  length: 7, night: true, centre: [3.6, 3.2, 1.9], size: [400, 380],
  alt: "You wheel in an empty server rack, with the cat riding on top, while a colleague guides you. Trays slide into it, faster and faster, until the last one sticks and you shove it home. It's plugged in, the room goes dark, and so does every house outside the window, until all that's left is the cat's eyes. The rack lights up, and the cat goes to sleep on it.",
  sounds: [
    ...rumble(0.05, 1.4), ...steps(0.1, 2.1, 10), ...thud(1.38, 1, 0.25),
    ...TRAYS.flatMap((at, r) => [...whoosh(at, 0.35, 0.08, 700, 1500), ...tap(at + 0.36, 700 + r * 70, 0.4)]),
    ...steps(4.05, 4.5, 10), ...thud(SHOVE + 0.1, 1.6), ...click(PLUGGED - 0.03), ...powerDown(PLUGGED, 0.55),
    // Nothing at all, for as long as the street is dark.
    ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((r) => beep(5.65 + r * 0.09, r * 2, 0.04)), ...hum(5.7, 8.5, 0.04), ...joy(6.3), ...purr(6.6, 9),
  ],
  camera: (t) => pan(t, 0, 2.2, { centre: [4.4, 3, 1.6], closer: 1.18 }, { centre: [3.6, 3.2, 1.9], closer: 1 }),
  draw(s, t) {
    const roll = 5.5 * (1 - ease(t, 0.1, 1.3));
    const on = (r: number) => ease(t, 5.65 + r * 0.09, 0.2);
    const tray = (r: number) => (r < 7 ? ease(t, TRAYS[r]!, 0.5) : 0.72 * ease(t, TRAYS[r]!, 0.4) + 0.28 * ease(t, SHOVE, 0.12));
    const bump = jolt(t, SHOVE + 0.08) * 0.06;
    const hum = on(7) * Math.sin(t * 40) * 0.006;
    room(s, 7.4, 6.4, 5.2, "#dfe7d0");
    s.on("right", 0, 6.25, 4.3, (c) => {
      rect(c, 0, 0, 84, 46, "#16283a");
      c.save();
      c.beginPath(); c.rect(0, 0, 84, 46); c.clip();
      c.fillStyle = "#e8eed8"; c.beginPath(); c.arc(68, 11, 4, 0, 7); c.fill();
      for (let i = 0; i < 5; i++) {
        const [hx, hy] = [i * 18 - 2, 25 + noise(i + 2) * 7];
        c.fillStyle = "#2b4152";
        c.beginPath(); c.moveTo(hx, 50); c.lineTo(hx, hy); c.lineTo(hx + 8, hy - 8); c.lineTo(hx + 16, hy); c.lineTo(hx + 16, 50); c.fill();
        // Everybody else on the street is on the same fuse.
        c.fillStyle = t > PLUGGED + 0.12 + noise(i) * 0.3 ? "#1a2c3a" : "#ffd98a";
        c.fillRect(hx + 3, hy + 4, 4, 5); c.fillRect(hx + 10, hy + 4, 4, 5);
      }
      c.restore();
      c.beginPath(); c.moveTo(42, 0); c.lineTo(42, 46); c.stroke();
    });
    s.on("left", 5, 0, 1.6, (c) => {
      rect(c, 0, 0, 14, 16, PAPER);
      c.fillStyle = INK; c.fillRect(4, 5, 2, 5); c.fillRect(9, 5, 2, 5);
    });
    s.on("left", 1.2, 0, 4.7, (c) => {
      c.save();
      c.rotate(ease(t, PLUGGED + 0.1, 0.25) * 0.13 + jolt(t, PLUGGED + 0.3, 12) * 0.09);
      rect(c, 0, 0, 62, 20, "#f0d35c");
      c.fillStyle = INK; c.font = "700 9px Archivo, sans-serif"; c.fillText("DO NOT", 6, 9); c.fillText("TURN OFF", 6, 17);
      c.restore();
    });
    const amazed = t > PLUGGED + 0.1 && t < 6.1;
    s.person(6.7, 0.7, TEAM[1], {
      size: 1.75, ...idle(t, 2), gaze: -0.8, ...(amazed ? { mood: "shock" } : {}),
      arms: t < 1.5 ? [0.62 + Math.sin(t * 9) * 0.12 * (1 - ease(t, 1.1, 0.3)), 0] : [0.42 * during(t, 4.75, 5.5, 0.25), 0],
      ...cheers(t, 6.15, Infinity, 2),
    });
    const x = 1 + roll + bump, y = 1.5, w = 2, d = 2.2, h = 4.4, z = 0.12 + hum + Math.abs(jolt(t, 1.35, 18)) * 0.08;
    const RIDER = 1.75, rider = { x: x + 0.9, y: y + 1.2, z: z + h + Math.abs(jolt(t, SHOVE + 0.08, 14)) * 0.3 };
    s.fade((5.5 - roll) * 6, () => {
      s.box(x, y, z, w, d, h, "#2b3a35");
      s.on("right", x + w, y + d, z + h, (c) => rackFront(c, d * UNIT, h * UNIT, 8, t, on, (r) => tray(r) >= 1));
      const th = (h * UNIT - 8) / 8 / UNIT;
      for (let r = 0; r < 8; r++) {
        const p = tray(r);
        if (p <= 0 || p >= 1) continue;
        const out = (1 - p) * 3.4;
        const from = Math.max(0, out - 1.7);
        s.fade(p * 5, () => s.box(x + w + from, y + 0.15, z + 0.15 + r * th, out - from, d - 0.3, th * 0.8, "#6d8078"));
      }
      // It came with the rack, as far as it's concerned. Once that's running, it's also warm.
      cat(s, rider.x, rider.y, TABBY, t, { size: RIDER, z: rider.z, ...(t > 6.3 ? { asleep: true } : { gaze: t < 1.5 ? -0.8 : t < SHOVE ? 0.8 : 0, blink: t > 3 && t < 3.15 }) });
    });
    const cable: [number, number, number][] = [[3, 1.7, 0.2], [3.5, 1.5, 0], [4.1, 1.7, 0], [4.8, 0.9, 0], [5.25, 0.05, 0.3], [5.25, 0.05, 1.3]];
    const reach = ease(t, 4.7, 0.5) * (cable.length - 1);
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
    // The pusher lets go and steps back to look, then has to come back for the last tray.
    const aside = ease(t, 1.45, 0.8), back = ease(t, 4.05, 0.4) * (1 - ease(t, 4.8, 0.5));
    const px = x + w + 0.6 + (3.9 - (x + w + 0.6)) * aside - 0.25 * back, py = 2.7 + 2.9 * aside - 0.75 * back;
    const shove = during(t, SHOVE - 0.05, SHOVE + 0.2, 0.1);
    s.person(px, py, YOU, {
      size: 1.75, ...idle(t, 0), back: t < 1.5 || back > 0.5, gaze: t > PLUGGED ? 0 : 0.5, lean: shove * 0.16,
      ...(t < 2.1 || (back > 0.02 && back < 0.98) ? { walk: t * 10 } : {}), arms: t < 1.5 ? [0.35, 0.35] : [0, back * 0.6],
      ...(amazed ? { mood: "shock" } : t > 6 ? { mood: "happy", arms: [0.3 * ease(t, 6, 0.4), 0.3 * ease(t, 6, 0.4)] } : {}),
    });
    // One long sag, then most of the light comes back.
    s.dim(0.68 * ease(t, PLUGGED, 0.14) - 0.42 * ease(t, 5.75, 0.8));
    // For a moment, these are the only lights on in the street.
    s.fade(during(t, PLUGGED + 0.05, 5.9, 0.15), () => {
      const [ex, ey] = s.at(rider.x, rider.y, rider.z);
      s.ctx.fillStyle = LIME;
      for (const e of [-2.1, 2.1]) { s.ctx.beginPath(); s.ctx.arc(ex + e * RIDER, ey - 14.7 * RIDER, 1.3 * RIDER, 0, 7); s.ctx.fill(); }
    });
    s.glow(3.2, 2.6, 2.3, 170, LIME, on(7) * (0.42 + Math.sin(t * 3) * 0.03));
    s.glow(4, 5, 1.4, 90, LIME, on(7) * 0.22);
  },
};

/** Two rows of machines, along the back wall and the left one, in the order they're lowered in. The cat rides down on the last. */
const ROW: { x: number; y: number; back: boolean }[] = [
  { x: 5.45, y: 0.3, back: true }, { x: 0.3, y: 4.2, back: false }, { x: 4.2, y: 0.3, back: true }, { x: 0.3, y: 2.95, back: false },
  { x: 1.7, y: 0.3, back: true }, { x: 0.3, y: 1.7, back: false }, { x: 2.95, y: 0.3, back: true },
];
const LANDS = [0.5, 0.8, 1.05, 1.26, 1.44, 1.6, 1.95];
const THROW = 2.65, SHUSH = 6.05;

/** Everyone else's cat: which machine it's heading for, when it turns up, and whether it comes by the window or the door. */
const VISITORS: { coat: string; rack: number; at: number; window?: boolean; size: number; girth?: number }[] = [
  { coat: GINGER, rack: 2, at: 3.75, size: 1.3, girth: 1.35 }, { coat: "#4a4650", rack: 3, at: 4.15, window: true, size: 1.2 },
  { coat: "#efe9dc", rack: 5, at: 4.3, size: 1.2 }, { coat: "#a8643a", rack: 0, at: 4.65, window: true, size: 1.25 },
  { coat: "#d9bd8c", rack: 1, at: 4.6, size: 1.2 }, { coat: "#6a4a3a", rack: 4, at: 4.8, size: 0.8 },
];

export const machines: Scene = {
  length: 6.8, night: true, centre: [3.6, 3.1, 1.55], size: [400, 345],
  alt: "Seven orange machines are lowered into a room on cables, under a banner reading \"All ours\". The cat rides in on the last. You throw a big switch while your team braces for the worst. Nothing goes wrong, everyone cheers, and the cat falls asleep on its warm machine. Then other people's cats come in at the door and the windows, one after another, until there's one asleep on every machine. You go to cheer again and are told: \"Shh!\"",
  sounds: [
    ...LANDS.flatMap((at, i) => [...whoosh(at - 0.35, 0.35, 0.07, 1600, 500), ...thud(at, 1.7, 0.4 + i * 0.02)]),
    ...click(THROW, 0.6), ...powerUp(THROW + 0.05, 0.7), ...hum(THROW + 0.4, 9, 0.035), ...ROW.flatMap((_, i) => beep(THROW + 0.38 + i * 0.07, i * 2, 0.035)),
    ...joy(THROW + 0.78), ...claps(THROW + 0.8, 4.1),
    ...VISITORS.flatMap((v, i) => [...(i % 2 ? mrow : meow)(v.at + 0.05, 1.5 - (1.3 - v.size) * 1.4, 0.15), ...tap(v.at + 0.95, 380, 0.16)]), ...purr(4.6, 9, 0.1), ...purr(5, 9, 0.1),
    // The tune starts again, and is told to stop.
    ...tune(5.8, [0, 4], 0.12), ...whoosh(SHUSH, 0.5, 0.3, 4200, 3300),
  ],
  camera: (t) => pan(t, 2.9, 1.2, { centre: [3.1, 2.7, 1.6], closer: 1.22 }, { centre: [3.6, 3.1, 1.55], closer: 1 }),
  draw(s, t) {
    const { ctx } = s;
    const W = 1.15, D = 1.1, H = 2.3;
    const on = (i: number, row = 0) => ease(t, THROW + 0.35 + i * 0.07 + row * 0.03, 0.15);
    const thud = LANDS.reduce((sum, at) => sum + jolt(t, at, 24), 0);
    room(s, 8, 6.6, 4.5, "#9fb4ba", "#7d9298");
    const pane = (c: CanvasRenderingContext2D) => {
      rect(c, 0, 0, 40, 30, "#16283a");
      c.fillStyle = "#2b4152";
      for (let i = 0; i < 4; i++) { const h = 7 + noise(i + 6) * 9; c.fillRect(i * 10, 30 - h, 10, h); }
      c.strokeRect(0, 0, 40, 30);
    };
    s.on("right", 0, 4.4, 4.05, pane);
    s.on("left", 5.35, 0, 4.05, pane);
    // It was hung with some pride.
    s.on("left", 1.5, 0, 4.15, (c) => {
      c.save();
      c.rotate(thud * 0.02);
      rect(c, 0, 0, 84, 22, OURS);
      c.fillStyle = PAPER; c.font = "800 14px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("ALL OURS", 42, 16);
      c.restore();
    });
    ROW.map((r, i) => ({ ...r, i })).sort((a, b) => a.x + a.y - b.x - b.y).forEach(({ x, y, back, i }) => {
      const fall = clamp((t - LANDS[i]! + 0.7) / 0.7), z = 6 * (1 - fall ** 1.6) + Math.abs(jolt(t, LANDS[i]!, 18)) * 0.12;
      if (fall <= 0) return;
      const [w, d] = back ? [W, D] : [D, W];
      const loose = ease(t, LANDS[i]! + 0.1, 0.4);
      s.box(x, y, z, w, d, H, OURS);
      const front = (c: CanvasRenderingContext2D) => rackFront(c, W * UNIT, H * UNIT, 7, t + i, (row) => on(i, row));
      if (back) s.on("left", x, y + d, z + H, front);
      else s.on("right", x + w, y + d, z + H, front);
      // The cable that let it down goes back up for the next.
      if (loose < 1) for (const [cx, cy] of [[x + 0.15, y + 0.15], [x + w - 0.15, y + d - 0.15]] as const) {
        s.poly([[cx, cy, z + H + loose * 6], [x + w / 2, y + d / 2, z + H + 1.2 + loose * 6]], null, INK, false);
        s.poly([[x + w / 2, y + d / 2, z + H + 1.2 + loose * 6], [x + w / 2, y + d / 2, 16]], null, INK, false);
      }
      if (i === ROW.length - 1) cat(s, x + w / 2, y + d / 2 + 0.1, TABBY, t, {
        size: 1.35, z: z + H, ...(t > 3.55 ? { asleep: true } : { gaze: t < LANDS[i]! ? 0 : t < THROW ? 0.6 : -0.3, blink: t > 3.3 }),
      });
    });

    // Everything on the floor, or on its way up from it, from the back to the front.
    const scene: { depth: number; draw: () => void }[] = [];
    const add = (x: number, y: number, draw: () => void) => scene.push({ depth: x + y, draw });
    VISITORS.forEach((v, i) => {
      if (t < v.at) return;
      const { x, y, back } = ROW[v.rack]!;
      const bed = [x + (back ? W : D) / 2, y + (back ? D : W) / 2 + 0.1] as const;
      // The little one doesn't make it the first time.
      const small = v.size < 1;
      const walked = v.window ? 1 : ease(t, v.at, small ? 0.65 : 0.8), leaps = v.at + (v.window ? 0.4 : small ? 0.6 : 0.75);
      const foot = v.window ? (back ? [bed[0], 0.1] : [0.1, bed[1]]) : back ? [bed[0] + 0.1, 2.1] : [2.1, bed[1] + 0.1];
      const tries = small ? Math.sin(clamp((t - leaps) / 0.35) * Math.PI) * 1.5 : 0;
      const up = ease(t, leaps + (small ? 0.4 : 0), 0.35);
      const sill = v.window ? 2.95 : 0;
      const cx = 8.4 + (foot[0]! - 8.4) * walked, cy = 5.2 + (foot[1]! - 5.2) * walked;
      const px = cx + (bed[0] - cx) * up, py = cy + (bed[1] - cy) * up;
      const settled = t > leaps + (small ? 1 : 0.75);
      add(up > 0.5 ? 0 : px, up > 0.5 ? 0 : py, () => s.fade((t - v.at) * 6, () => cat(s, px, py, v.coat, t + i * 1.3, {
        size: v.size, girth: v.girth ?? 1, z: sill + (H - sill) * up + tries + Math.sin(up * Math.PI) * 0.6,
        ...(settled ? { asleep: true } : (walked < 1 || (up > 0 && up < 1)) ? { walk: t * 13 + i, gaze: v.window ? 0.8 : -0.8 } : { gaze: back ? -0.5 : 0.5 }),
      })));
    });

    const braced = during(t, 2.15, THROW + 0.65, 0.25), relief = THROW + 0.75, crowd = 4.2, silent = t > SHUSH;
    /** Whoever came in last is the one to stare at. */
    const newest = VISITORS.filter((v) => t > v.at + 0.2).at(-1);
    const watching = (x: number, y: number) => {
      const to = newest ? ROW[newest.rack]! : ROW[6]!;
      return clamp((to.x - to.y - (x - y)) * 0.3, -1, 1);
    };
    const mood = (who: number): Pose => ({
      ...idle(t, who), hop: Math.abs(thud) * 0.04,
      ...(t < 2.15 ? { mood: "happy" } : braced > 0.5 ? { blink: true } : t > crowd && !silent ? { mood: "shock" } : {}),
      ...cheers(t, relief, crowd - 0.25, who),
    });
    const at = { you: [4.85, 4.75], a: [6.95, 2.6], b: [6.5, 4.9], c: [2.9, 5.6] } as const;
    add(...at.a, () => s.person(...at.a, TEAM[0], { size: 1.25, gaze: t < 2 ? -0.7 : watching(...at.a), arms: [1.25 * braced, 1.25 * braced], lean: braced * 0.12, ...mood(1) }));
    add(...at.b, () => s.person(...at.b, TEAM[1], { size: 1.25, gaze: silent ? -0.9 : t < 2 ? -0.7 : watching(...at.b), carry: "extinguisher", lean: braced * 0.1, ...mood(2) }));
    add(...at.c, () => s.person(...at.c, TEAM[2], { size: 1.25, gaze: silent ? 0.8 : t < 2 ? 0.2 : watching(...at.c), arms: [0.7 * braced, 0.7 * braced], lean: braced * -0.12, ...mood(3) }));
    // A big switch, for the sense of occasion.
    const thrown = ease(t, THROW - 0.12, 0.16), hush = ease(t, SHUSH + 0.1, 0.35);
    add(4.1, 4.55, () => {
      s.box(3.85, 4.35, 0, 0.5, 0.5, 1, STEEL);
      const [hx, hy] = s.at(4.1, 4.6, 1), angle = -0.5 + 2 * thrown;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(angle);
      rect(ctx, -1.8, -22, 3.6, 22, "#c9d6d0");
      ctx.beginPath(); ctx.arc(0, -24, 4.4, 0, 7); ctx.fillStyle = "#b3261e"; ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    const again = during(t, 5.75, SHUSH + 0.05, 0.2);
    add(...at.you, () => s.person(...at.you, YOU, {
      size: 1.25, gaze: silent ? 0.7 : t < 2 ? -0.4 : watching(...at.you), ...mood(0),
      ...(t < THROW + 0.2 && t > 2 ? { arms: [0.62 * ease(t, 2.05, 0.3) * (1 - 0.7 * thrown), 0], lean: -0.14 * thrown } : {}),
      ...(t > 5.7 ? { arms: [0.8 * again + 0.12 * hush, 0.8 * again + 0.12 * hush], mood: silent ? undefined : "happy", droop: 0.35 * hush } : {}),
    }));
    for (const { draw } of scene.sort((a, b) => a.depth - b.depth)) draw();

    // The lights think about it, and stay on.
    s.dim(0.22 + 0.4 * during(t, THROW, THROW + 0.3, 0.1) - 0.06 * on(6));
    ROW.forEach(({ x, y, back }, i) => s.glow(back ? x + 0.6 : x + 1.4, back ? y + 1.4 : y + 0.6, 1.3, 62, LIME, on(i) * (0.24 + Math.sin(t * 3 + i) * 0.03)));
    s.glow(3.4, 3.2, 1, 190, WARM, on(6) * 0.22);
    s.say(...at.b, "Shh!", spring(t, SHUSH, 0.25), 2.3, 1.15, 8);
  },
};

/** When the building starts and is finished, a year apart, when it's switched on, and when the cat gets up on the racks and picks one. */
const DIGS = 1.45, DONE = 3.6, LIVE = 3.95, CLIMBS = 4.65, PICKS = 5.75;

/** The racks in the data centre, along the back wall and the left one, in the order they arrive. The cat goes along the back ones. */
const AISLE: { x: number; y: number; back: boolean }[] = [
  { x: 1.7, y: 0.3, back: true }, { x: 0.3, y: 1.7, back: false }, { x: 2.95, y: 0.3, back: true }, { x: 0.3, y: 2.95, back: false },
  { x: 4.2, y: 0.3, back: true }, { x: 0.3, y: 4.2, back: false }, { x: 5.45, y: 0.3, back: true },
];
const LANDED = AISLE.map((_, i) => DIGS + 0.95 + i * 0.14);
/** The one the cat settles on. */
const WARMEST = 4;

/** What the grass and the tree look like as the year goes round, starting and ending in the same season. */
const GRASS = ["#9cc07a", "#c4b76c", "#e9efec", "#9cc07a"], LEAVES = ["#4f8f4c", "#d08a3c", "#cfd8d6", "#4f8f4c"];
/** One of those, part of the way through the year. In steps, as every new colour is kept. */
const inSeason = (colours: string[], year: number) => {
  const at = Math.round(clamp(year) * 36) / 12, i = Math.min(2, Math.floor(at));
  return blend(colours[i]!, colours[i + 1]!, at - i);
};

/** A hard hat, for whoever is standing here. `size` is theirs. */
function hardHat(s: Iso, x: number, y: number, size: number) {
  const { ctx } = s;
  ctx.save();
  ctx.translate(...s.at(x, y));
  ctx.scale(size, size);
  ctx.lineWidth /= size;
  helmet(ctx, 0, -40.5);
  ctx.restore();
}
function helmet(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = "#f2c84b"; c.strokeStyle = INK;
  c.beginPath(); c.arc(x, y, 7.6, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.roundRect(x - 9.5, y - 1, 19, 2.6, 1.3); c.fill(); c.stroke();
}

/** It was here first. `snow` is how deep that lies on its back, 0 to 1, and `hat` whether it has been issued with one. */
function cow(s: Iso, x: number, y: number, t: number, snow: number, hat: boolean) {
  const { ctx } = s;
  const HIDE = "#f4f1e8", PATCH = "#4a3b35", size = 1.3;
  const shape = (fill: string, draw: () => void) => { ctx.beginPath(); draw(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
  ctx.save();
  ctx.translate(...s.at(x, y));
  ctx.scale(size, size);
  ctx.lineWidth /= size;
  ctx.strokeStyle = INK;
  ctx.fillStyle = "rgb(19 35 29 / 0.18)";
  ctx.beginPath(); ctx.ellipse(-2, 0, 27, 8, 0, 0, 7); ctx.fill();
  for (const [lx, ly] of [[-11, -2], [14, -2]] as const) shape(shade(HIDE, -0.25), () => ctx.roundRect(lx, ly - 16, 5, 16, 1.5));
  const swish = Math.sin(t * 2.3) * 4;
  ctx.beginPath(); ctx.moveTo(20, -33); ctx.quadraticCurveTo(28, -28, 25 + swish, -15); ctx.stroke();
  shape(PATCH, () => ctx.ellipse(25 + swish, -13, 2, 3.4, 0, 0, 7));
  shape("#e8b3a8", () => ctx.ellipse(9, -14, 5, 3.6, 0, 0, 7));
  const body = () => ctx.roundRect(-21, -38, 43, 24, 9);
  shape(HIDE, body);
  ctx.save();
  ctx.beginPath(); body(); ctx.clip();
  ctx.fillStyle = PATCH;
  for (const [px, py, rx, ry] of [[-5, -36, 9, 8], [15, -24, 8, 7], [-12, -17, 6, 5]] as const) { ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0.3, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#ffffff"; ctx.fillRect(-22, -39, 46, 6 * snow);
  ctx.restore();
  ctx.beginPath(); body(); ctx.stroke();
  for (const lx of [-17, 9]) shape(HIDE, () => ctx.roundRect(lx, -15, 5.5, 16, 1.5));
  ctx.translate(-23, -38);
  for (const side of [-1, 1]) {
    shape("#e6dcc0", () => { ctx.moveTo(side * 4, -7); ctx.quadraticCurveTo(side * 9, -9, side * 7.5, -14); ctx.quadraticCurveTo(side * 4.5, -10, side * 1.5, -8); ctx.closePath(); });
    shape(side < 0 ? PATCH : HIDE, () => ctx.ellipse(side * 10.5, -3, 4.6, 2.5, side * 0.35, 0, 7));
  }
  shape(HIDE, () => ctx.roundRect(-7.5, -9, 15, 19, 5));
  ctx.fillStyle = PATCH; ctx.beginPath(); ctx.roundRect(-7, -8.5, 6, 10, 3); ctx.fill();
  // It never stops chewing.
  const chew = Math.sin(t * 5.5);
  shape("#e8b3a8", () => ctx.ellipse(chew * 1.1, 9 + Math.abs(chew) * 0.5, 7.6, 5, 0, 0, 7));
  ctx.fillStyle = INK;
  for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(chew * 1.1 + e * 2.6, 8, 0.9, 0, 7); ctx.fill(); }
  for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(e * 3.8, -1.5, 1.7, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.beginPath(); ctx.arc(e * 3.8 + 0.4, -1.3, 1, 0, 7); ctx.fillStyle = INK; ctx.fill(); }
  if (snow > 0) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, -9, 6, 2.4 * snow, 0, 0, 7); ctx.fill(); }
  if (hat) helmet(ctx, 0, -8);
  ctx.restore();
}

export const centre: Scene = {
  length: 6.9, night: false, sky: "#cfe3e6", centre: [3.35, 2.9, 1.05], size: [405, 335],
  alt: "A field with a tree, a cow and a sign that says \"Field\". You point at the ground in front of the cow, and it goes on chewing. A year goes by: the leaves turn, it snows, and a data centre goes up around the cow, which hasn't moved and is given a hard hat. The racks light up and everyone cheers. The cat gets up on the racks, tries one after another and falls asleep on the warmest. The sign now says \"Data centre\", with \"Field\" crossed out. A colleague explains that the cow came with it.",
  sounds: [
    ...birds(0, DIGS), ...speak(0.4, "Here.", VOICES.you, 0.3), ...moo(0.85),
    ...rumble(DIGS, DIGS + 0.8, 0.12), ...whoosh(DIGS + 0.7, 0.9, 0.12, 700, 1500), ...LANDED.flatMap((at, i) => thud(at + LANDS_AFTER, 1.7, 0.3 + i * 0.02)),
    ...click(LIVE, 0.6), ...powerUp(LIVE + 0.05, 0.6), ...hum(LIVE + 0.3, 9.5, 0.035), ...joy(LIVE + 0.35), ...claps(LIVE + 0.4, 5.2),
    ...paws(4.05, CLIMBS), ...tap(CLIMBS + 0.35, 380, 0.2), ...paws(CLIMBS + 0.4, PICKS), ...speak(6, "It came with the field.", VOICES.first, 0.28), ...purr(PICKS + 0.3, 9.6, 0.13), ...moo(6.35, 0.16),
  ],
  camera: (t) => pan(t, DIGS - 0.1, 1.3, { centre: [4.2, 3.8, 0.85], closer: 1.7 }, { centre: [3.35, 2.9, 1.05], closer: 1 }),
  draw(s, t) {
    const { ctx } = s;
    const W = 1.15, D = 1.1, H = 2.1, year = clamp((t - DIGS) / (DONE - DIGS));
    // It snows while the grass is at its palest.
    const snow = during(t, DIGS + 0.95, DIGS + 1.55, 0.3);
    s.box(-2, -2, -0.4, 11, 10, 0.4, inSeason(GRASS, year));
    // What's growing, the fence and the tree.
    for (let i = 0; i < 46; i++) {
      const [gx, gy] = s.at(-1.7 + noise(i) * 10.4, -1.4 + noise(i + 70) * 9);
      s.fade(1 - snow, () => {
        ctx.strokeStyle = shade("#9cc07a", -0.35);
        ctx.beginPath(); ctx.moveTo(gx - 2, gy - 4); ctx.lineTo(gx, gy); ctx.lineTo(gx + 2.5, gy - 4.5); ctx.stroke();
        if (i % 4 === 0) { ctx.beginPath(); ctx.arc(gx, gy - 6, 1.8, 0, 7); ctx.fillStyle = i % 8 ? "#f2c84b" : PAPER; ctx.fill(); }
      });
    }
    for (const x of [-1.8, 0.3, 2.4, 4.5, 6.6, 8.7]) s.box(x, -1.8, 0, 0.12, 0.12, 0.75, WOOD);
    for (const z of [0.3, 0.6]) s.box(-1.8, -1.72, z, 10.6, 0.05, 0.08, WOOD);
    s.box(-1.3, 5.3, 0, 0.3, 0.3, 1.5, "#7a5a3c");
    const [tx, ty] = s.at(-1.15, 5.45, 1.95), sway = Math.sin(t * 1.3) * 0.8;
    for (const outlined of [true, false]) for (const [dx, dy, r] of [[-13, 3, 12], [12, 4, 12], [-6, -10, 13], [8, -9, 12], [0, 2, 14]] as const) {
      ctx.beginPath(); ctx.arc(tx + dx + sway, ty + dy, r, 0, 7);
      if (outlined) { ctx.strokeStyle = INK; ctx.stroke(); } else { ctx.fillStyle = inSeason(LEAVES, year); ctx.fill(); }
    }

    // It goes up around whoever was already there.
    const walls = ease(t, DIGS + 0.4, 1.1), wall = 3.2 * walls;
    s.fade(ease(t, DIGS + 0.1, 0.3), () => room(s, 7.2, 5.6, wall, "#dfe6e4", "#b4c0bd"));
    if (walls >= 1) s.on("left", 4.85, 0, 3.05, (c) => {
      rect(c, 0, 0, 44, 20, PINE);
      c.fillStyle = LIME; c.font = "800 8.5px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("NO COWS", 22, 13);
    });
    const on = (i: number, row = 0) => ease(t, LIVE + 0.1 + i * 0.05 + row * 0.03, 0.15);
    AISLE.map((r, i) => ({ ...r, i })).sort((a, b) => a.x + a.y - b.x - b.y).forEach(({ x, y, back, i }) => s.drop(t, LANDED[i]!, (z) => {
      const [w, d] = back ? [W, D] : [D, W];
      s.box(x, y, z, w, d, H, OURS);
      const front = (c: CanvasRenderingContext2D) => rackFront(c, W * UNIT, H * UNIT, 7, t + i, (row) => on(i, row), undefined, i === WARMEST ? WARM : LIME);
      if (back) s.on("left", x, y + d, z + H, front);
      else s.on("right", x + w, y + d, z + H, front);
    }));
    AISLE.forEach(({ x, y, back }, i) => s.glow(back ? x + 0.6 : x + 1.4, back ? y + 1.4 : y + 0.6, 1.2, i === WARMEST ? 60 : 45, i === WARMEST ? WARM : LIME, on(i) * 0.2));

    // Up at the near end, along to the far one, and back to the one worth having.
    const top = (i: number) => AISLE[i]!.x + W / 2, bed = 0.95;
    const comes = ease(t, 4, CLIMBS - 4), up = ease(t, CLIMBS, 0.35), out = ease(t, CLIMBS + 0.4, 0.4), home = ease(t, CLIMBS + 0.85, 0.3);
    const px = up < 1 ? 8.8 + (6.5 - 8.8) * comes + (top(6) - 6.5) * up : top(6) + (top(2) - top(6)) * out + (top(WARMEST) - top(2)) * home;
    const py = 3.9 + (2 - 3.9) * comes + (bed - 2) * up;
    const [hx, hy] = s.at(top(WARMEST), bed, H);
    // Warm air, on its way up.
    s.fade(on(WARMEST) * 0.75, () => {
      ctx.strokeStyle = "#e9853a";
      for (const dx of [-13, 13]) {
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) ctx.lineTo(hx + dx + Math.sin(k * 1.1 - t * 5) * 2, hy - 13 - k * 2.2);
        ctx.stroke();
      }
    });
    if (t > 4) s.fade((t - 4) * 6, () => cat(s, px, py, TABBY, t, {
      size: 1.3, z: H * up + Math.sin(up * Math.PI) * 0.6,
      ...(t > PICKS + 0.1 ? { asleep: true } : t > PICKS - 0.15 ? { gaze: 0.2, blink: true } : { walk: t * 13, gaze: up >= 1 && home > 0 ? 1 : -1 }),
    }));

    // Nobody but the cow stays out here for all of it.
    const here = 1 - during(t, DIGS, DONE - 0.35, 0.3), happy = LIVE + 0.35, spotted = t > 5.9;
    const crew = [
      { x: 1.75, y: 4.55, who: TEAM[0], pose: { gaze: spotted ? 0.7 : t < DIGS ? 0.9 : 0.4 } },
      { x: 6.35, y: 3.5, who: YOU, pose: { gaze: t < DIGS ? -0.9 : spotted ? -0.8 : -0.5, ...(t < DIGS ? { arms: [0.36 * during(t, 0.3, 1.25, 0.2), 0] as [number, number] } : {}) } },
    ];
    cow(s, 4.25, 3.3, t, snow, t > DONE - 0.6);
    crew.forEach(({ x, y, who, pose }, i) => s.fade(here, () => {
      const cheering = cheers(t, happy, 5.2, i);
      s.person(x, y, who, { size: 1.15, ...idle(t, i), mood: "happy", ...pose, ...cheering });
      s.raised((cheering.hop ?? 0) * 1.15, () => hardHat(s, x, y, 1.15));
    }));

    // The sign keeps up.
    const renamed = spring(t, DONE - 0.1, 0.35);
    s.box(3.6, 6.35, 0, 0.12, 0.12, 0.75 + 0.55 * clamp(renamed), "#7a5a3c");
    s.on("left", 2.85, 6.5, 1.1, (c) => {
      rect(c, 0, 0, 46, 14, PAPER);
      c.fillStyle = INK; c.font = "800 9px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("FIELD", 23, 10.2);
      if (renamed > 0) { c.save(); c.strokeStyle = "#b3261e"; c.lineWidth *= 1.8; c.beginPath(); c.moveTo(6, 9); c.lineTo(40, 5); c.stroke(); c.restore(); }
    });
    if (renamed > 0) s.on("left", 2.5, 6.5, 1.1 + 0.68 * renamed, (c) => {
      rect(c, 0, 0, 66, 15, OURS);
      c.fillStyle = PAPER; c.font = "800 8.6px Archivo, sans-serif"; c.textAlign = "center"; c.fillText("DATA CENTRE", 33, 10.8);
    });

    // The days go by, and some of them are snowy.
    if (snow > 0) s.fade(snow, () => {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 70; i++) { ctx.beginPath(); ctx.arc(-240 + noise(i) * 500 + Math.sin(t * 3 + i) * 5, -130 + ((noise(i + 90) * 380 + t * 130) % 380), 1.3 + noise(i + 40), 0, 7); ctx.fill(); }
    });
    s.dim(during(t, DIGS + 0.1, DONE - 0.3, 0.2) * (0.14 - 0.14 * Math.cos(year * Math.PI * 8)));
    s.say(6.35, 3.5, "Here.", spring(t, 0.4, 0.25) * (1 - ease(t, DIGS - 0.15, 0.15)), 2.25, 1.1);
    s.say(1.75, 4.55, "It came with the field.", spring(t, 6, 0.3), 2.35, 1.1, 24);
  },
};

/** What it thinks the cat sat on, and when. The last takes some thought. */
const GUESSES: [from: number, word: string][] = [[2, "the"], [2.45, "Tuesday"], [2.9, "spoon"], [3.35, "the the"], [4, "moon"], [5.1, "hat"]];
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

export function training(family: Family, size: number): Scene {
  const racks = clamp(Math.floor(Math.log2(size / 100)), 1, 5);
  const w = Math.max(5, racks * 1.9 + 0.8), first = (w - racks * 1.9 + 0.4) / 2;
  const colour = NEON[family];
  const centre: Scene["centre"] = [w / 2 + 0.7, 2.3, 3.5 + racks * 0.25];
  return {
    length: 7, night: true, centre, size: [Math.max(400, w * 24 + 200), 405 + racks * 24],
    alt: `Pages of text stream into ${racks === 1 ? "a rack" : `${racks} racks`} of machines. Above, a diagram shows how a ${family} model reads, while it guesses the missing word in "The cat sat on the…". It gets as far as "hat". Beside you, a cat is sitting on a mat.`,
    sounds: [
      ...Array.from({ length: racks }, (_, r) => thud(r * 0.12 - 0.15 + LANDS_AFTER, 1.7, 0.35)).flat(), ...powerUp(0.4, 0.8, 0.09), ...hum(0.6, 8.5, 0.02 + racks * 0.004),
      ...Array.from({ length: 13 }, (_, i) => paper(0.6 + i * 0.5, 0.045)).flat(),
      ...GUESSES.slice(0, -1).flatMap(([at], i) => bell(at, [7, 2, 10, 5, 9][i]!, 0.13, 0.4)),
      // It thinks about the last one, and is very sure of it.
      ...[4.5, 4.65, 4.8, 4.95].flatMap((at) => tap(at, 900, 0.18)), ...tune(5.1, [7, 12], 0.09), ...tune(5.8, [1, 0], 0.22, 0.1), ...mrow(6.35),
    ],
    camera: (t) => pan(t, 0.5, 1.7, { centre: [w / 2 + 0.4, 3, 1.1], closer: 1.7 }, { centre, closer: 1 }),
    draw(s, t) {
      const { ctx } = s;
      s.box(-0.2, -0.2, -0.3, w + 0.2, 6.7, 0.3, "#31473e");
      for (let r = 0; r < racks; r++) {
        const x = first + r * 1.9;
        s.drop(t, r * 0.12 - 0.15, (z) => {
          s.box(x, 0.4, z, 1.5, 1.3, 3, "#2b3a35");
          s.on("left", x, 1.7, z + 3, (c) => rackFront(c, 1.5 * UNIT, 3 * UNIT, 8, t, (row) => ease(t, 0.4 + r * 0.12 + row * 0.04, 0.2)));
        });
        s.glow(x + 0.75, 1.8, 1.5, 70, LIME, ease(t, 0.6, 0.5) * (0.28 + Math.sin(t * 5 + r) * 0.05));
      }
      // Pages, nearest the racks first so nearer ones overlap them. They speed up as they're pulled in.
      const pages = Array.from({ length: racks * 6 }, (_, i) => ({ i, p: ((t * 0.3 + i / 6 + noise(i) * 0.1) % 1) ** 1.35 }));
      for (const { i, p } of pages.sort((a, b) => b.p - a.p)) {
        const x = first + (i % racks) * 1.9 + 0.55 + (noise(i + 9) - 0.5) * 1.6 * (1 - p);
        const y = 6.3 - p * 4.5, z = 0.7 + Math.sin(p * Math.PI) * 1.1 + p * 0.9;
        s.fade(Math.min(p * 6, (1 - p) * 8) * ease(t, 0.3, 0.6), () => s.on("left", x, y, z, (c) => {
          const k = 1 - p * 0.35;
          c.scale(k, k);
          c.rotate(Math.sin(t * 3 + i * 2) * 0.16 * (1 - p));
          c.strokeStyle = INK;
          rect(c, 0, 0, 15, 19, PAPER);
          c.fillStyle = "#8fa396";
          for (let l = 0; l < 5; l++) c.fillRect(2.5, 3 + l * 3, l === 4 ? 6 : 10, 1.2);
        }));
      }
      // The answer is in the room.
      const hint = t > 5.75;
      s.on("top", w - 1.05, 5.15, 0.02, (c) => rect(c, 0, 0, 24, 24, "#a9626a"));
      s.on("top", w - 0.95, 5.25, 0.02, (c) => { c.save(); c.strokeStyle = "#e6c3a5"; c.strokeRect(0, 0, 18.8, 18.8); c.restore(); });
      s.person(w - 1.75, 5.7, YOU, hint
        ? { ...idle(t, 0), gaze: 1, droop: 0.35 * ease(t, 5.75, 0.3), arms: [0, 0] }
        : { back: true, ...idle(t, 0), arms: [0, 1.25 * during(t, 4.4, 5.3)] });
      cat(s, w - 0.55, 5.62, TABBY, t, { size: 1.05, gaze: hint ? -1 : 0, blink: (t > 3.2 && t < 3.35) || (t > 6.3 && t < 6.65) });

      const seen = ease(t, 1.2, 0.7);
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
        const guess = GUESSES.filter(([from]) => t >= from).at(-1);
        ctx.fillStyle = colour;
        if (guess) {
          const pop = 1.35 - 0.35 * ease(t, guess[0], 0.25);
          ctx.save();
          ctx.translate(left + width, 48);
          ctx.scale(pop, pop);
          ctx.fillText(guess[1], 0, 0);
          ctx.restore();
        }
        // The line pulses while it makes up its mind.
        ctx.globalAlpha *= t > 4.5 && t < 5.1 ? 0.55 + 0.45 * Math.cos((t - 4.5) * 10.5) : 1;
        ctx.fillRect(left + width, 53, 66, 2);
        ctx.restore();
      });
    },
  };
}

export function words(score: number): Scene {
  const reply = firstWords(score);
  const START = 2.7, DONE = 4.3;
  /** When the word "cat" comes up on the screen, if it does. */
  const named = reply.includes("cat") ? START + ((DONE - START) * (reply.indexOf("cat") + 3)) / reply.length : DONE + 0.5;
  const wide = { centre: [5, 2.6, 2.2] as Scene["centre"], closer: 1 }, near = { centre: [5, 1.8, 2.7] as Scene["centre"], closer: 1.22 };
  return {
    length: 6.6, night: true, centre: wide.centre, size: [430, 400],
    alt: `The team and a cat watch a big screen. Someone types "say hello" and they all lean in. The model answers: "${reply}" The cat turns round, and one after another they throw their arms in the air.`,
    sounds: [
      ...hum(0, 8, 0.03), ...typing(0.5, 1.4),
      // One blip for each letter it says.
      ...[...reply].flatMap((letter, i) => (letter === " " ? [] : beep(START + ((DONE - START) * i) / reply.length, 7 + (letter.charCodeAt(0) % 6) * 2, 0.035, 0.05))),
      ...(reply.includes("cat") ? mrow(named + 0.12) : []), ...joy(4.5), ...claps(4.6, 6.4),
    ],
    camera: (t) => (t < 4.4 ? pan(t, 1.5, 1.6, wide, near) : pan(t, 4.4, 0.8, near, wide)),
    draw(s, t) {
      room(s, 10, 5.2, 5.2, "#8fa294", "#7d8f80");
      const typed = Math.floor(clamp((t - 0.5) / 0.9) * 11);
      const said = Math.floor(clamp((t - START) / (DONE - START)) * reply.length);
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
        if (t < 1.6 || (t > START && t < DONE) || Math.sin(t * 7) > -0.2) c.fillRect(end[0] + 3, end[1] - 11, 7, 13);
      });
      const lean = 0.5 * ease(t, 1.7, 0.7) * (1 - ease(t, DONE, 0.4));
      const glance = t > 1.7 && t < 2.55;
      /** Where each stands and when it dawns on them. */
      const crowd: [number, number, Look, number][] = [[1.6, 2.9, TEAM[0], 4.75], [3.9, 3.3, YOU, 4.6], [6, 2.9, TEAM[1], 4.45], [8.2, 3.3, TEAM[2], 5.5]];
      crowd.forEach(([x, y, who, at], i) => {
        // The oldest hand can't believe it, then joins in.
        const stunned = i === 3 && t > 4.6 && t < at;
        s.person(x, y - lean, who, {
          size: 1.15, ...idle(t, i), back: t < at && !stunned && !(glance && i === 2),
          ...(glance && i === 2 ? { gaze: -1 } : {}), ...(stunned ? { mood: "shock", arms: [1.25, 1.25] } : {}), ...cheers(t, at, Infinity, i),
        });
      });
      cat(s, 5.1, 4.45, TABBY, t, { size: 1.25, back: t < named, blink: t > named + 1.1 && t < named + 1.3 });
      s.glow(4.8, 0.6, 3, 190, LIME, 0.22 + 0.16 * ease(t, DONE, 0.5));
      s.glow(5, 3.4, 1, 150, LIME, 0.2 * ease(t, DONE, 0.5));
    },
  };
}

/** The portrait, in cells. */
const ACROSS = 32, DOWN = 22;

/** The colour of one cell of a cat standing side on. `smeared` pulls it out of shape. */
function portrait(i: number, j: number, legs: number, smeared: boolean): string {
  const x = i + (smeared ? Math.sin(j * 0.85) * 2.6 : 0), y = j + (smeared ? Math.cos(i * 0.6) * 2 : 0);
  const coat = shade(TABBY, -0.05), dark = shade(TABBY, -0.35);
  const inHead = Math.hypot(x - 24, y - 7.5) < 4.3;
  if (inHead && Math.abs(y - 7) < 0.8 && (Math.abs(x - 22.4) < 0.7 || Math.abs(x - 25.8) < 0.7)) return INK;
  if (inHead && Math.abs(x - 24.1) < 0.8 && Math.abs(y - 9) < 0.6) return "#d98fb0";
  if (inHead) return coat;
  for (const ear of [21.4, 26.6]) if (y > 1.4 && y < 5.5 && Math.abs(x - ear) < (y - 1.2) * 0.5) return dark;
  if (((x - 14) / 8.6) ** 2 + ((y - 11) / 3.9) ** 2 < 1) return Math.floor(x) % 4 === 0 && y < 11 ? dark : coat;
  if (Math.abs(x - 4.6 - Math.sin(y * 0.7) * 0.7) < 1 && y > 2 && y < 11) return dark;
  for (let leg = 0; leg < legs; leg++) {
    if (y > 12 && y < 18.6 && Math.abs(x - 7.4 - (leg * 13) / (legs - 1)) < 0.8) return leg % 2 ? dark : coat;
  }
  return j > 16 ? "#b9785a" : "#f0dca8";
}

export function picture(score: number): Scene {
  const kind = firstPicture(score);
  const START = 1.5, DONE = 4.4, W = 156, H = (W * DOWN) / ACROSS;
  const legs = { smear: 7, legs: 6, likeness: 4 }[kind];
  const verdict = { smear: "Is it a sofa?", legs: "…five, six.", likeness: "Spitting image." }[kind];
  const looks = { smear: "a grey smear with two eyes", legs: "a cat with six legs", likeness: "a perfect likeness" }[kind];
  /** How many cells share one colour: the picture sharpens in steps. */
  const block = (t: number) => (t < START + 0.7 ? 8 : t < START + 1.4 ? 4 : t < START + 2.1 ? 2 : 1);
  const wide = { centre: [4.9, 2.7, 2.1] as Scene["centre"], closer: 1 }, near = { centre: [4.2, 1.4, 2.9] as Scene["centre"], closer: 1.3 };
  return {
    length: 6.6, night: true, centre: wide.centre, size: [430, 400],
    alt: `A cat poses on a stool under a lamp while the team watches a big screen. Coloured noise on the screen settles, step by step, into a picture of the cat: ${looks}. The cat turns to look at it. Someone says: "${verdict}"`,
    sounds: [
      ...hum(0, 8, 0.025), ...whoosh(0.5, 2.4, 0.07, 5200, 2400), ...whoosh(2.4, 2, 0.05, 2600, 900),
      ...[0.7, 1.4, 2.1].flatMap((after, i) => bell(START + after, [0, 4, 7][i]!, 0.13, 0.6)), ...bell(DONE, 12, 0.16),
      ...(kind === "smear" ? tune(4.75, [1, -4], 0.25) : [...joy(4.7), ...claps(4.75, 6.3, 3)]), ...speak(5.25, verdict, VOICES.eldest),
    ],
    camera: (t) => (t < 4.5 ? pan(t, 1, 1.6, wide, near) : pan(t, 4.5, 0.8, near, wide)),
    draw(s, t) {
      const { ctx } = s;
      room(s, 9.8, 5.6, 5.2, "#8fa294", "#7d8f80");
      s.dim(0.46);
      s.on("left", 0.7, 0, 4.85, (c) => {
        rect(c, -6, -6, W + 12, H + 12, "#c9a36b");
        rect(c, 0, 0, W, H, "#0c1a15");
        const size = block(t), cell = W / ACROSS;
        // Noise gives way to the picture, but never quite evenly.
        const clear = ease(t, START, DONE - START), flicker = Math.floor(t * 12);
        c.save();
        c.beginPath(); c.rect(0, 0, W, H); c.clip();
        c.globalAlpha *= ease(t, 0.5, 0.5);
        for (let i = 0; i < ACROSS; i += size) for (let j = 0; j < DOWN; j += size) {
          const n = noise(i * 13 + j * 71 + flicker * 7);
          const seen = clear >= 1 || noise(i * 5 + j * 37 + 11) < clear;
          c.fillStyle = seen ? portrait(i + size / 2, j + size / 2, legs, kind === "smear") : ["#5a78b8", "#d9903f", "#a9626a", "#4f9a8a", "#e9efdc", "#3a2a4a"][Math.floor(n * 6) % 6]!;
          // A hair over, so that no line shows between cells.
          c.fillRect(i * cell, j * cell, size * cell + 0.4, size * cell + 0.4);
        }
        c.restore();
        c.strokeRect(0, 0, W, H);
      });
      // The sitter, on a stool under a lamp.
      const [sx, sy] = [8.2, 1.5];
      s.box(sx - 0.4, sy - 0.4, 0, 0.8, 0.8, 0.95, WOOD);
      const [lx, ly] = s.at(sx, sy, 4.6);
      const [, foot] = s.at(sx, sy, 0.7);
      s.fade(0.2, () => {
        ctx.fillStyle = "#ffe2a0";
        ctx.beginPath(); ctx.moveTo(lx - 6, ly); ctx.lineTo(lx + 6, ly); ctx.lineTo(lx + 34, foot); ctx.lineTo(lx - 34, foot); ctx.fill();
      });
      ctx.save();
      ctx.strokeStyle = INK; ctx.fillStyle = STEEL;
      ctx.beginPath(); ctx.moveTo(lx, ly - 60); ctx.lineTo(lx, ly - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx - 5, ly - 9); ctx.lineTo(lx + 5, ly - 9); ctx.lineTo(lx + 11, ly); ctx.lineTo(lx - 11, ly); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      const turned = t > DONE + 0.35;
      s.raised(0.95, () => cat(s, sx, sy, TABBY, t, { size: 1.35, gaze: turned ? -1 : 0, blink: (t > 2.6 && t < 2.75) || (t > 5.5 && t < 5.75) }));
      s.glow(sx, sy, 1.6, 90, "#ffe2a0", 0.3);
      s.glow(3.7, 0.6, 3, 170, "#ffe2a0", 0.12 + 0.16 * ease(t, START, DONE - START));

      const lean = 0.45 * ease(t, START, 0.8) * (1 - ease(t, DONE, 0.4));
      const crowd: [number, number, Look, number][] = [[1.4, 3.1, TEAM[0], 4.75], [3.4, 3.6, YOU, 4.6], [5, 3.1, TEAM[1], 4.9]];
      crowd.forEach(([x, y, who, at], i) => {
        const faces = t > at;
        // Only a picture worth cheering gets a cheer from everyone.
        s.person(x, y - lean, who, { size: 1.15, ...idle(t, i), back: !faces, ...(kind === "smear" ? (faces ? { mood: "shock", arms: i === 1 ? [1.25, 1.25] : [0, 0] } : {}) : cheers(t, at, Infinity, i)) });
      });
      // The oldest hand goes on looking.
      s.person(8.1, 4.8, TEAM[2], { size: 1.15, ...idle(t, 3), back: t < 5, gaze: t > 5 ? -0.8 : 0, arms: [0, 0.75 * during(t, 5, 6.4)] });
      s.say(8.1, 4.8, verdict, spring(t, 5.2, 0.35), 2.05);
    },
  };
}

const STEPS = ["Try it", "Try it again", "Write it down"];

/** The same for every technique but for its name, so it can't say how strong one is. */
export function technique(id: TechniqueId): Scene {
  const { name } = TECHNIQUES[id];
  const BINDER = "#c8475a", SHELF = { x: 7.3, z: 2.2 };
  const SHUT = 3.45, FALLS = 5.75;
  /** When each page is thrown. The two of them take turns. */
  const thrown = (page: number) => 0.15 + page * 0.32;
  return {
    length: 6.8, night: false, centre: [4.9, 2.6, 1.5], size: [440, 380],
    alt: `Your team ticks off the last of three steps on a whiteboard headed "${name}" and throws its pages into a binder. You carry the binder to a shelf with nothing on it but a sleeping cat, and stand it up. Everyone cheers. The cat wakes, puts out a paw and pulls it over.`,
    sounds: [
      ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((page) => [...paper(thrown(page)), ...tap(thrown(page) + 0.5, 1100, 0.12)]), ...scribble(3, 3.3, 0.14), ...thud(SHUT + LANDS_AFTER, 0.8),
      ...steps(3.95, 4.9), ...tap(5.3, 700, 0.35), ...joy(5.25), ...claps(5.3, 6.05),
      ...scribble(5.6, 5.85, 0.05), ...thud(FALLS + 0.4, 1.2, 0.6), ...tune(6.4, [1, -4], 0.22), ...mrow(6.95, 1, 0.12),
    ],
    camera: (t) => pan(t, 3.5, 1.4, { centre: [4.2, 2.5, 1.5], closer: 1.14 }, { centre: [4.9, 2.6, 1.5], closer: 1 }),
    draw(s, t) {
      room(s, 10, 5.4, 4, "#eef3e2", "#c3d2b0");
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
          const p = i < 2 ? 1 : ease(t, 3, 0.3);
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
      const slot = 0.4, width = TECHNIQUE_IDS.length * slot + 0.1;
      s.box(SHELF.x, 0, SHELF.z - 0.1, width, 0.55, 0.1, WOOD);
      const [bw, bd, bh] = [0.32, 0.45, 0.72];
      /** A binder on its end, tipping over to the right as `fallen` goes from 0 to 1. */
      const binder = (x: number, y: number, z: number, fallen = 0) => {
        const a = (fallen * Math.PI) / 2;
        const at = (u: number, v: number, w: number): [number, number, number] =>
          [x + bw - (bw - u) * Math.cos(a) + v * Math.sin(a), y + w, z + (bw - u) * Math.sin(a) + v * Math.cos(a)];
        const side = (u: number, light: number) => s.poly([at(u, 0, 0), at(u, bh, 0), at(u, bh, bd), at(u, 0, bd)], shade(BINDER, light));
        if (fallen > 0) side(0, 0.12); else side(bw, -0.32);
        s.poly([at(0, bh, 0), at(bw, bh, 0), at(bw, bh, bd), at(0, bh, bd)], shade(BINDER, 0.12 - 0.44 * fallen));
        s.poly([at(0, 0, bd), at(bw, 0, bd), at(bw, bh, bd), at(0, bh, bd)], shade(BINDER, -0.14));
        s.poly([at(0.08, bh * 0.5, bd), at(bw - 0.08, bh * 0.5, bd), at(bw - 0.08, bh * 0.85, bd), at(0.08, bh * 0.85, bd)], PAPER, null);
      };
      const picked = t > 3.8, walked = ease(t, 3.9, 1.05), put = ease(t, 4.9, 0.4);
      const fallen = t < FALLS ? 0.03 * jolt(t, 5.3, 16) : clamp(((t - FALLS) / 0.4) ** 2) + jolt(t, FALLS + 0.4) * -0.06;
      if (put >= 1) binder(SHELF.x + 0.1, 0.06, SHELF.z, Math.max(0, fallen));
      // It had the shelf to itself until now.
      cat(s, SHELF.x + 1.5, 0.3, TABBY, t, { size: 1.15, z: SHELF.z, ...(t < 4.6 ? { asleep: true } : { gaze: t < 6.2 ? -1 : 0, reach: during(t, 5.5, FALLS + 0.15, 0.22), blink: t > 6.45 && t < 6.6 }) });

      const oops = t > FALLS + 0.4;
      const joy = (i: number): Pose => (oops ? { mood: i % 2 ? "shock" : "happy", gaze: i === 1 ? 0 : 0.8 } : cheers(t, 5.15 + i * 0.07, FALLS + 0.35, i));
      const cheering = t > 5.15;
      s.person(1.5, 1.2, TEAM[0], { ...idle(t, 1), back: !cheering, arms: [0, 0.75 * during(t, 2.6, 3.35)], ...joy(0) });
      const at = { x: 4.4 + 3.1 * walked, y: 2.1 - 0.8 * walked };
      const walking = walked > 0 && walked < 1;
      const press = during(t, 3.2, 3.6, 0.15);
      const you = () => s.person(at.x, at.y, YOU, {
        ...idle(t, 0), back: walked >= 1 && !cheering, gaze: picked ? 0.8 : t < 3 ? Math.sin(t * 3.3) : 0, droop: press * 0.6,
        ...(walking ? { walk: t * 9 } : {}), arms: picked && put < 1 ? [0.3, 0.3] : [press * 0.25, press * 0.25], ...joy(1),
        ...(oops ? { arms: [0.28 * ease(t, 6.25, 0.3), 0.28 * ease(t, 6.25, 0.3)] } : {}),
      });
      const held = () => {
        if (!picked || put >= 1) return;
        const from = { x: at.x + 0.1, y: at.y + 0.2, z: 0.75 };
        s.fade(ease(t, 3.8, 0.2) * 3, () => binder(from.x + (SHELF.x + 0.1 - from.x) * put, from.y + (0.06 - from.y) * put, from.z + (SHELF.z - from.z) * put));
      };
      // Facing the shelf, you're between us and the binder.
      for (const draw of walked < 1 ? [you, held] : [held, you]) draw();

      const throwing = (side: number) => Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].filter((p) => p % 2 === side).map((p) => during(t, thrown(p) - 0.1, thrown(p) + 0.15, 0.14)));
      s.person(2.7, 2.9, TEAM[1], { sit: true, ...idle(t, 2), gaze: t < 3 ? 0.8 : 0.6, arms: [0, 0.55 * throwing(0)], ...joy(2), hop: 0 });
      s.person(6.4, 2.9, TEAM[2], { sit: true, ...idle(t, 3), gaze: t < 3 ? -0.8 : 0.6, arms: [0.55 * throwing(1), 0], ...joy(3), hop: 0 });
      table(s, 2.2, 3, 4.7, 1.3, 0.8, PINE);
      if (!picked) {
        const thump = Math.abs(jolt(t, SHUT + 0.35)) * 0.08;
        s.box(4.1, 3.3, 0.9 + thump, 0.72, 0.6, 0.08, BINDER);
        const page = (x: number, y: number, z: number, spin = 0) => s.on("top", x, y, z, (c) => {
          c.translate(7.8, 6.5); c.rotate(spin); c.translate(-7.8, -6.5);
          rect(c, 0, 0, 0.6 * UNIT, 0.5 * UNIT, PAPER);
          c.fillStyle = "#8fa396";
          for (let l = 0; l < 4; l++) c.fillRect(2.5, 2.5 + l * 2.6, l === 3 ? 6 : 10, 1);
        });
        // The pile is one block, or the outlines of its pages would turn it black.
        const all = [0, 1, 2, 3, 4, 5, 6, 7], flight = 0.5;
        const pile = all.filter((i) => t >= thrown(i) + flight).length;
        s.box(4.16, 3.35, 0.98 + thump, 0.6, 0.5, pile * 0.035, PAPER);
        if (pile) page(4.16, 3.35, 0.98 + thump + pile * 0.035);
        for (const i of all) {
          const p = (t - thrown(i)) / flight;
          if (p <= 0 || p >= 1) continue;
          const from = i % 2 ? 5.7 : 2.9;
          page(from + (4.16 - from) * p, 3.1 + 0.25 * p, 1.1 + Math.sin(p * Math.PI) * 1.2, (1 - p) * (i % 2 ? 2 : -2));
        }
        s.drop(t, SHUT, (z) => s.box(4.1, 3.3, 1.27 + thump + z * 0.4, 0.72, 0.6, 0.06, BINDER));
      }
      plant(s, 9.3, 4.6, 1, 0, jolt(t, SHUT + 0.35, 14) * 0.12 + jolt(t, FALLS + 0.4, 14) * 0.12);
    },
  };
}

/** Who else is on the public benchmark, going by the headlines. */
const OTHERS = ["Kestrel Labs", "Mirrorlake", "Tessellate"];

export function ahead(score: number, rival: number): Scene {
  // You start at the bottom and pass them one by one. The last takes longer.
  const passes = [1.1, 1.65, 2.1, 3.35];
  const TOP = passes.at(-1)!, HUNG = 4.9, SLIPS = 5.7;
  const last = passes.length;
  return {
    length: 6.6, night: true, centre: [5, 2.6, 2.1], size: [440, 400],
    alt: `A big screen lists the public benchmark. Your name climbs from the bottom, pauses, then passes the best rival: ${points(score)} to ${points(rival)}. The team cheers. You hang a gold "No. 1" sign on the wall and it slips sideways. The cat isn't looking.`,
    sounds: [
      ...hum(0, 8, 0.025), ...passes.slice(0, -1).flatMap((at, i) => bell(at + 0.18, [0, 2, 4][i]!, 0.16, 0.6)),
      // Held up behind the last of them.
      ...Array.from({ length: 9 }, (_, i) => tap(2.5 + i * 0.09, 420, 0.1 + i * 0.02)).flat(), ...tune(TOP + 0.15, [7, 11, 14, 19]), ...claps(TOP + 0.3, 5.2),
      ...steps(TOP + 0.45, TOP + 1.3), ...tap(HUNG, 900, 0.35), ...whoosh(SLIPS, 0.2, 0.1, 1400, 700), ...tap(SLIPS + 0.2, 600, 0.35), ...purr(5.9, 8.4, 0.09),
    ],
    camera: (t) => pan(t, 3.5, 1.2, { centre: [4.3, 1.4, 2.9], closer: 1.3 }, { centre: [5, 2.6, 2.1], closer: 1 }),
    draw(s, t) {
      room(s, 10, 5.4, 5.2, "#8d9fa0", "#7f8c80");
      s.dim(0.4);
      // Below 0 is above the top row, where there's nobody.
      const yours = last - passes.reduce((sum, at) => sum + ease(t, at, 0.35), 0) + jolt(t, TOP - 0.75, 16) * 0.12;
      const led = t > TOP + 0.3;
      s.on("left", 0.5, 0, 4.75, (c) => {
        rect(c, 0, 0, 190, 98, "#0c1a15");
        c.font = "700 10px Archivo, sans-serif";
        c.fillStyle = "#8fb39c";
        c.fillText("PUBLIC BENCHMARK", 9, 14);
        const row = (at: number, name: string, value: number | null, length: number, you: boolean) => {
          const y = 20 + at * 15;
          if (you) { c.save(); c.globalAlpha *= led ? 0.32 + 0.1 * Math.sin(t * 4) : 0.2; c.fillStyle = "#e0701f"; c.fillRect(4, y, 182, 14); c.restore(); }
          c.fillStyle = you ? "#ffa566" : "#40564c";
          c.fillRect(92, y + 4, length, 6);
          c.fillStyle = you ? PAPER : "#b9cbbf";
          c.font = `${you ? 800 : 600} 9.5px Archivo, sans-serif`;
          c.fillText(name, 9, y + 10.5);
          if (value !== null) c.fillText(points(value), 160, y + 10.5);
        };
        ["Best rival", ...OTHERS].forEach((name, i) => {
          const passed = ease(t, passes[last - 1 - i]!, 0.35);
          row(i + passed, name, i ? null : rival, 62 - i * 9, false);
        });
        row(yours, "You", led ? score : null, 24 + 42 * ease(t, 0.7, TOP - 0.4), true);
      });
      s.glow(3.9, 0.4, 3, 180, LIME, 0.2 + 0.14 * ease(t, TOP + 0.2, 0.4));

      // The sign goes up the way the office will keep it.
      const slip = ease(t, SLIPS, 0.25) * 0.24 + jolt(t, SLIPS + 0.2, 11) * 0.12;
      const lifted = ease(t, HUNG - 0.5, 0.5);
      const sign = (c: CanvasRenderingContext2D) => {
        c.save();
        c.rotate(slip);
        rect(c, 0, 0, 30, 29, "#f0d35c");
        c.fillStyle = INK; c.font = "800 11px Archivo, sans-serif"; c.textAlign = "center";
        c.fillText("No.", 15, 12); c.fillText("1", 15, 24);
        c.restore();
      };
      const arrive = ease(t, TOP + 0.35, 1);
      const you = { x: 4.2 + 4.45 * arrive, y: 3.2 - 2.1 * arrive };
      if (t > TOP + 0.35) {
        if (lifted >= 1) s.on("left", 8.15, 0.03, 3.35, sign);
        else s.on("left", you.x - 0.5, you.y - 0.35, 1.1 + 2.25 * lifted, sign);
        s.glow(8.7, 0.1, 2.9, 60, "#ffdf8e", 0.35 * lifted);
      }
      const hanging = t > TOP + 0.35;
      s.person(you.x, you.y, YOU, {
        size: 1.15, ...idle(t, 0), back: t < TOP + 0.2 || (hanging && t < SLIPS + 0.35), ...(arrive > 0 && arrive < 1 ? { walk: t * 9 } : {}),
        arms: hanging && t < SLIPS ? [0.35 + 0.6 * lifted * (1 - ease(t, 5.2, 0.3)), 0.35 + 0.6 * lifted * (1 - ease(t, 5.2, 0.3))] : t > 6 ? [0.5 * ease(t, 6, 0.3), 0] : [0, 0],
        ...(t > SLIPS + 0.35 ? { mood: "happy", gaze: -0.6 } : {}),
      });
      const crowd: [number, number, Look][] = [[2.2, 2.3, TEAM[0]], [2, 4.2, TEAM[1]], [6.2, 3.3, TEAM[2]]];
      crowd.forEach(([x, y, who], i) => {
        const hold = during(t, 2.5, TOP + 0.2);
        s.person(x, y, who, { size: 1.15, ...idle(t, i + 1), back: t < TOP + 0.3 + i * 0.1, arms: [1.25 * hold * (i === 1 ? 1 : 0), 1.25 * hold * (i === 1 ? 1 : 0)], ...cheers(t, TOP + 0.3 + i * 0.1, Infinity, i) });
      });
      cat(s, 6.6, 4.8, TABBY, t, { size: 1.2, asleep: true });
    },
  };
}

/** `deal` says that the cloud deal did some of the run, so there may be no machines to speak of. */
export function lost(rent: number, deal = false): Scene {
  const UP = 1.5, DEAD = 2.5, SPRAY = 4.6;
  const RACKS = [0.4, 1.95, 3.5];
  /** The loss, in pixels across and down from the screen's top left. It doesn't stop at the edge. */
  const curve: [number, number][] = [[4, 12], [14, 32], [26, 42], [40, 47], [50, 44], [58, 28], [63, 6], [66, -14], [68, -32]];
  return {
    length: 6.8, night: true, centre: [4.8, 2.8, 1.8], size: [430, 380],
    alt: `The team watches a red line on a screen, and a run that cost ${rent ? money(rent) : `no rent, only ${deal ? "the compute that went into it" : "its machines' time"}`}, while the cat sleeps on top of the racks. The line falls, then climbs off the top of the screen and up the wall. Tray by tray the racks go dark, a wisp of smoke rises and the cat wakes up. A colleague runs in with a fire extinguisher, too late, and covers you in foam.`,
    sounds: [
      ...hum(0, DEAD + 0.2, 0.045),
      { kind: "tone", wave: "sine", at: 0.05, lasts: 1.4, loud: 0.07, held: true, pitch: 620, to: 330 }, { kind: "tone", wave: "sine", at: UP, lasts: 1.05, loud: 0.13, held: true, pitch: 330, to: 1700 },
      ...[1.75, 2, 2.2, 2.35].flatMap((at) => beep(at, 14, 0.08, 0.12)),
      ...RACKS.flatMap((_, r) => [...powerDown(DEAD + (2 - r) * 0.28, 0.7), ...tap(DEAD + (2 - r) * 0.28, 500, 0.4)]),
      ...mrow(3.45, 1, 0.13), ...gloom(3.3, 0.36), ...steps(3.7, 4.55, 13, 0.16),
      ...whoosh(SPRAY, 0.95, 0.4, 2600, 4200), ...tap(SPRAY + 1.15, 700, 0.12), ...speak(6.05, "Sorry.", VOICES.second),
    ],
    camera: (t) => (t < 3 ? pan(t, 0.3, 1.5, { centre: [4.8, 2.8, 1.8], closer: 1 }, { centre: [5.6, 1.6, 2.3], closer: 1.25 }) : pan(t, 3, 1.3, { centre: [5.6, 1.6, 2.3], closer: 1.25 }, { centre: [4.8, 2.8, 1.8], closer: 1 })),
    draw(s, t) {
      const { ctx } = s;
      room(s, 9.4, 5.6, 4.8, "#9aa79f", "#7f8c80");
      const alive = (rack: number, tray: number) => 1 - ease(t, DEAD + (2 - rack) * 0.28 + (7 - tray) * 0.045, 0.12);
      const rattle = during(t, UP, DEAD, 0.4) * Math.sin(t * 34) * 0.02;
      s.dim(0.42);
      s.on("left", 5.55, 0, 3.9, (c) => {
        rect(c, 0, 0, 86, 58, "#0c1a15");
        c.strokeStyle = "#2f4a3e";
        for (const y of [15, 29, 43]) { c.beginPath(); c.moveTo(4, y); c.lineTo(82, y); c.stroke(); }
        const p = (0.45 * ease(t, 0, 1.4) + 0.55 * ease(t, UP, 1)) * (curve.length - 1);
        c.save();
        c.strokeStyle = t > UP + 0.2 ? "#ff7a66" : LIME;
        c.lineWidth *= 2;
        c.beginPath();
        curve.forEach(([x, y], i) => {
          if (i <= p) return c.lineTo(x, y);
          if (i - 1 < p) { const [a, b] = curve[i - 1]!; c.lineTo(a + (x - a) * (p % 1), b + (y - b) * (p % 1)); }
        });
        c.stroke();
        c.restore();
        c.fillStyle = "#ff7a66"; c.font = "700 12px ui-monospace, monospace";
        if (t > DEAD + 0.1) c.fillText("NaN", 8, 16);
      });
      RACKS.forEach((x, r) => {
        const z = Math.abs(rattle) * (r + 1) * 0.6;
        s.box(x, 0.3, z, 1.4, 1.2, 3, "#2b3a35");
        s.on("left", x, 1.5, z + 3, (c) => rackFront(c, 1.4 * UNIT, 3 * UNIT, 8, t, (tray) => alive(r, tray), undefined, t > UP + 0.4 ? "#ffb08a" : LIME));
        s.glow(x + 0.7, 1.7, 1.6, 70, t > UP + 0.4 ? "#ff8a66" : LIME, 0.3 * alive(r, 4));
      });
      // It was warm up there.
      s.raised(3, () => cat(s, 2.65, 1.1, TABBY, t, t < 3.35 ? { size: 1.1, asleep: true } : { size: 1.1, gaze: t < SPRAY ? 0 : 0.9, blink: t > 3.6 && t < 3.75 }));
      // One wisp of smoke, for form's sake.
      const smoke = ease(t, 3, 0.6) * (1 - 0.35 * ease(t, 6, 1));
      for (let i = 0; i < 7; i++) {
        const p = (t * 0.28 + i / 7) % 1;
        const [sx, sy] = s.at(4.2, 0.9, 3.05 + p * 1.9);
        ctx.fillStyle = `rgb(214 224 218 / ${0.3 * smoke * Math.sin(p * Math.PI)})`;
        ctx.beginPath(); ctx.arc(sx + Math.sin(p * 6 + t) * 5, sy, 3 + p * 8, 0, 7); ctx.fill();
      }
      const over = t > DEAD + 0.9;
      const glum: Pose = { mood: "sad", droop: 0.6 * ease(t, DEAD + 0.9, 0.5) };
      const brace = during(t, UP + 0.2, DEAD + 0.7);
      s.person(3.6, 3.2, TEAM[0], { size: 1.15, ...idle(t, 1), back: !over, arms: [0, 0], ...(over ? { ...glum, gaze: t > SPRAY ? 0.9 : 0 } : {}), ...(t > SPRAY ? { mood: "shock", droop: 0 } : {}) });
      s.person(8.4, 1.8, TEAM[2], { size: 1.15, ...idle(t, 3), back: !over, arms: [1.25 * brace, 1.25 * brace], ...(over ? { ...glum, gaze: t > SPRAY ? -0.9 : 0 } : {}), ...(t > SPRAY ? { mood: "shock", droop: 0 } : {}) });

      const ran = ease(t, 3.7, 0.85), foam = ease(t, SPRAY + 0.1, 0.8);
      const [yx, yy] = [5.5, 3.7];
      s.person(yx, yy, foam > 0.5 ? { ...YOU, hair: "#f4f8f6" } : YOU, {
        size: 1.15, ...idle(t, 0), back: !over, ...(over ? glum : {}), ...(t > SPRAY ? { mood: foam < 1 ? "shock" : "sad", droop: 0 } : {}), blink: t > 5.75 && t < 5.95,
      });
      const [hx, hy] = s.at(yx, yy, 0);
      ctx.save();
      ctx.fillStyle = "#f4f8f6"; ctx.strokeStyle = "#a9b8b0";
      // What has stuck: on the head, the shoulders and the floor.
      for (const [bx, by, r] of [[-5, -52, 5], [1, -55, 6], [6, -51, 4.5], [-9, -36, 4.5], [9, -35, 5], [-3, -29, 4], [4, -24, 3.5], [-12, -1, 6], [11, 1, 7], [0, 4, 6]] as const) {
        const grown = foam * spring(t, SPRAY + 0.2 + noise(bx * 3 + by) * 0.6, 0.3);
        if (grown <= 0) continue;
        ctx.beginPath(); ctx.arc(hx + bx, hy + by, r * grown, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      if (t > 3.7) {
        const x = 10.2 - 2.3 * ran;
        const spraying = during(t, SPRAY, SPRAY + 0.75, 0.15);
        s.fade(ran * 5, () => s.person(x, 4.1, TEAM[1], {
          size: 1.15, ...idle(t, 2), gaze: -0.9, carry: "extinguisher", ...(ran < 1 ? { walk: t * 13 } : {}), arms: [0.45 * Math.max(spraying, 0), 0],
          ...(spraying > 0 ? { lean: 0.08 + Math.sin(t * 40) * 0.01 } : {}), mood: t < SPRAY + 0.8 ? "shock" : "sad", droop: 0.4 * ease(t, 5.8, 0.4),
        }));
        const [nx, ny] = s.at(x, 4.1, 1.15);
        for (let i = 0; i < 26; i++) {
          const born = SPRAY + (i / 26) * 0.8, p = (t - born) / 0.95;
          if (p <= 0 || p >= 1) continue;
          const reach = 1 - (1 - p) ** 2.4;
          ctx.fillStyle = `rgb(244 248 246 / ${0.85 * (1 - p)})`;
          ctx.beginPath();
          ctx.arc(nx - 14 + (hx - nx + 14) * reach + (noise(i) - 0.5) * 30 * p, ny + (hy - 38 - ny) * reach + (noise(i + 60) - 0.5) * 40 * p - p * 5, 3 + p * 13, 0, 7);
          ctx.fill();
        }
        s.say(x, 4.1, "Sorry.", spring(t, 6, 0.3), 2.05);
      }
    },
  };
}
