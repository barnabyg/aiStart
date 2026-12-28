/** The three ways a company can end. */
import { CONFIG as C } from "../sim/config.ts";
import { clamp, ease, INK, jolt, LIME, noise, PAPER, spring, UNIT } from "./iso.ts";
import type { Look } from "./iso.ts";
import { bicycle, BOARD, cat, desk, during, idle, officeWalls, pan, plant, rackFront, rect, TABBY, TEAM, tower, WARM, YOU } from "./props.ts";
import type { Scene } from "./props.ts";
import { bell, claps, click, crickets, gloom, LANDS_AFTER, meow, paws, powerDown, rain, rocket, rumble, steps, tap, thud, tune, whoosh } from "./sounds.ts";

/** When you pick up the plant, and when each half of the lights goes off. */
const LIFTED = 5.2, OFF = [5.45, 5.95] as const;
/** The door, the padlock and the blind. */
const SHUT = 2.75, LOCKED = 3.2, BLIND = 5.1;

const DESKS = [[1, 1.5], [3.9, 1.5], [6.8, 1.5], [1, 4.6]] as const;
/** Come for the rack, and in no hurry about it. */
const PORTER: Look = { shirt: "#66757c", hair: "#c9b478", skin: "#d9a27a" };

export const bankrupt: Scene = {
  length: 7, night: true, centre: [4.7, 3.4, 0.9], size: [440, 345],
  alt: "A porter wheels away the server rack, your team leave with their boxes, and the desks follow. The last one out waves. You pick up the plant as the lights go off, one half of the room at a time. The cat comes and sits beside you in the last of the light.",
  sounds: [
    ...powerDown(0.3, 0.9, 0.18), ...rumble(0.45, 2), ...steps(0.5, 2, 8), ...steps(1.2, 2.7), ...steps(1.75, 3.2), ...steps(2.2, 3.7),
    ...gloom(1.4, 0.55), ...rumble(2.6, 4.3, 0.1), ...whoosh(4, 0.22, 0.1, 1300, 600), ...tap(4.22, 700, 0.3), ...steps(4.3, 5.1, 8), ...tap(LIFTED, 600, 0.2),
    ...OFF.flatMap((at) => [...click(at, 0.6), ...thud(at + 0.03, 1.5, 0.3)]), ...paws(6.05, 6.8), ...meow(6.95, 1, 0.16, 0.6),
  ],
  camera: (t) => pan(t, 5.2, 2, { centre: [4.7, 3.4, 0.9], closer: 1 }, { centre: [4.7, 4, 1], closer: 1.3 }),
  draw(s, t) {
    const slip = t < 4 ? 0 : 0.42 * ease(t, 4, 0.22) + jolt(t, 4.2, 10) * 0.2;
    officeWalls(s, slip);
    const rolled = ease(t, 0.45, 1.6) * 3.4;
    s.fade(1 - (rolled - 1.8), () => {
      s.box(8.3 + rolled, 0.15, 0.06, 1, 1, 2.3, "#2b3a35");
      s.on("left", 8.3 + rolled, 1.15, 2.36, (c) => rackFront(c, UNIT, 2.3 * UNIT, 6, t, () => (t < 0.35 ? 1 : 0)));
      s.person(9.65 + rolled, 0.8, PORTER, { gaze: -0.9, arms: [0.42, 0], ...(rolled > 0 ? { walk: t * 8 } : {}) });
    });
    const up = t > 3.35, there = ease(t, 4.25, 0.9), held = t > LIFTED;
    const you = () => s.person(2 + 2.4 * there, 1.35 + 3.5 * there, YOU, {
      ...idle(t, 0), sit: !up, gaze: t < 2 ? 0.7 : up ? (there > 0 && there < 1 ? 0.6 : 0) : 0.9, ...(there > 0 && there < 1 ? { walk: t * 8 } : {}),
      ...(held ? { carry: "plant" } : {}), droop: held ? 0.5 * ease(t, 5.9, 0.4) * (1 - ease(t, 6.7, 0.3)) : t > 2.7 ? 0.35 : 0, mood: t < 0.5 ? undefined : "sad", ...waves(t),
    });
    if (there === 0) you();
    DESKS.forEach(([x, y], i) => {
      const start = [0, 1.6, 1.05, 2.05][i]!, leave = i ? ease(t, start, 1.9) : 0;
      // The last to go stops for a moment in the doorway.
      const wx = x + 1 + (10.8 - x) * leave, last = i === 3;
      const went = ease(t, [3.4, 2.75, 2.5, 3][i]!, 1);
      if (i) s.fade((10.6 - wx) * 2, () => s.person(wx, y - 0.15, TEAM[i - 1]!, leave > 0
        ? { walk: t * 9 + i, carry: "box", gaze: 0.8 } : { sit: true, ...idle(t, i), gaze: 0.8, ...(t > 0.6 ? { mood: "sad" } : {}), ...(last ? { arms: [0, 0] } : {}) }));
      s.fade(1 - (went * 11 - (9.4 - x)), () => desk(s, x + went * 11, y, null, {}, 1));
    });
    const off = 0.34 * ease(t, OFF[0], 0.18) + 0.33 * ease(t, OFF[1], 0.18);
    if (!held) plant(s, 4.8, 5.2);
    s.dim(off);
    // Drawn after the dark, so you stay in the last of the light.
    s.glow(4.6, 4.9, 0.6, 95, "#ffdf8e", ease(t, 5.6, 0.7) * 0.5);
    if (there > 0) you();
    const came = ease(t, 6, 0.9);
    if (t > 6) s.fade(came * 4, () => cat(s, 7.4 - 2 * came, 5.4 - 0.1 * came, TABBY, t, came < 1 ? { size: 1, walk: t * 11, gaze: -0.8 } : { size: 1, gaze: -0.9 }));
    if (held && t < 6) s.glow(4.5, 4.9, 1, 40, "#ffdf8e", 0.2);

    /** A small wave back to whoever is leaving. */
    function waves(now: number) {
      const k = during(now, 2.6, 3.3);
      return k ? { arms: [0, k * (0.6 + Math.sin(now * 9) * 0.07)] as [number, number] } : {};
    }
  },
};

export const ousted: Scene = {
  length: 6.8, night: true, centre: [2.9, 4, 2.2], size: [380, 400],
  alt: "Rain at night. You walk out of the office building carrying a box, the cat slips out after you, and the door is padlocked behind you both. You turn to look up at a lit window, where three figures are watching. One of them waves, then pulls down the blind. The cat sits down beside you. Your bicycle is waiting under the street lamp.",
  sounds: [
    ...rain(0, 10), ...whoosh(0.25, 0.3, 0.08, 400, 700), ...steps(0.75, 3.2, 8), ...paws(1.8, 3.8), ...thud(SHUT + 0.18, 1.8), ...click(LOCKED + 0.08, 0.6), ...tap(LOCKED + 0.35, 2400, 0.3),
    ...gloom(3.7, 0.36), { kind: "hiss", at: BLIND, lasts: 0.5, loud: 0.2, held: true, flutter: 26, pitch: 1500, to: 2600, narrow: 1.5 }, ...tap(BLIND + 0.52, 900, 0.4), ...meow(6.15, 1, 0.2, 0.6),
  ],
  camera: (t) => pan(t, 0, 2.6, { centre: [2.7, 4.4, 1.4], closer: 1.3 }, { centre: [2.9, 4, 2.2], closer: 1 }),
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
    const open = ease(t, 0.25, 0.3) * (1 - ease(t, SHUT, 0.2));
    s.on("left", 1.7, 3.6, 1.75, (c) => {
      rect(c, 0, 0, 36, 45, open > 0.02 ? WARM : "#3c5148");
      // Two doors, folding back out of the way.
      if (open > 0.02) for (const side of [0, 1]) { const w = 18 * (1 - open * 0.8); rect(c, side ? 36 - w : 0, 0, w, 45, "#3c5148"); }
      else { c.beginPath(); c.moveTo(18, 0); c.lineTo(18, 45); c.stroke(); }
    });
    s.dim(0.5);
    // Drawn after the dark so it stays lit.
    const blind = ease(t, BLIND, 0.55);
    s.on("left", 0.5, 3.66, 6, (c) => {
      rect(c, 0, 0, 104, 36, WARM);
      c.save();
      c.beginPath(); c.rect(0, 0, 104, 36); c.clip();
      c.fillStyle = "#2a2f2b";
      for (let i = 0; i < BOARD.length; i++) {
        const x = 24 + i * 28 - 34 * (1 - ease(t, 0.9 + (2 - i) * 0.3, 0.9)) * (i + 1);
        c.beginPath(); c.arc(x, 14, 5.5, 0, 7); c.fill();
        c.beginPath(); c.roundRect(x - 8, 20, 16, 20, 5); c.fill();
      }
      const wave = during(t, 4, 4.8);
      if (wave > 0) {
        c.save();
        c.translate(88, 26); c.rotate(-0.5 + Math.sin(t * 9) * 0.35); c.fillRect(-1.5, -15 * wave, 3.5, 15 * wave);
        c.restore();
      }
      rect(c, 0, 0, 104, 36 * blind, "#c9b27c");
      for (let y = 4; y < 36 * blind; y += 4) { c.fillStyle = "#ab935f"; c.fillRect(0, y, 104, 0.8); }
      c.restore();
    });
    s.glow(2.5, 3.7, 5.2, 110, WARM, 0.3 - 0.16 * blind);
    s.glow(2.4, 3.8, 1, 70, WARM, 0.5 * open);
    s.glow(2.4, 5, 0.1, 80, WARM, 0.35 * open);
    const pop = spring(t, LOCKED, 0.35);
    if (pop > 0) s.on("left", 2.39, 3.62, 0.95, (c) => {
      c.rotate(jolt(t, LOCKED + 0.3, 14) * 0.3);
      c.scale(pop, pop);
      c.beginPath(); c.arc(0, -4, 4, Math.PI, 0); c.lineWidth *= 1.8; c.strokeStyle = PAPER; c.stroke();
      rect(c, -6, -4, 12, 10, "#f0d35c", false);
    });

    // The way home.
    s.box(6.72, 6.05, 0, 0.12, 0.12, 3, "#22302b");
    s.box(6.3, 6.03, 3, 0.6, 0.16, 0.12, "#22302b");
    s.glow(6.4, 6.2, 2.95, 34, "#ffe9b0", 0.8);
    s.glow(6.1, 6.6, 0.3, 120, "#ffe2a0", 0.42);
    ctx.save();
    ctx.strokeStyle = "#0c1512";
    bicycle(s, 7.4, 6.6);
    ctx.restore();

    const p = ease(t, 0.7, 2.6), looks = t > 3.75 && t < BLIND + 0.75;
    s.fade(ease(t, 0.55, 0.3), () => s.person(2.4 + p * 0.3, 3.9 + p * 3.4, YOU, {
      ...idle(t, 0), carry: "box", size: 1.15, back: looks, gaze: t > BLIND + 0.75 ? 0.9 : 0, droop: 0.55 * ease(t, BLIND + 0.75, 0.4) + (t < 3 ? 0.3 : 0), mood: "sad", ...(p < 1 ? { walk: t * 8 } : {}),
    }));
    // Nobody asked for its keycard. It's coming anyway.
    const follows = ease(t, 1.75, 2.1);
    s.fade(ease(t, 1.7, 0.3), () => cat(s, 2.6 + follows * 1.35, 3.9 + follows * 3.35, TABBY, t, {
      size: 1.3, ...(follows < 1 ? { walk: t * 11, gaze: 0.6 } : { back: looks, gaze: -0.9, blink: t > 6.2 && t < 6.35 }),
    }));
    s.glow(3.1, 7.3, 0.9, 80, "#cfe0ff", p * 0.25);
    const [cx, cy] = s.at(3, 4, 2);
    ctx.save();
    ctx.strokeStyle = "rgb(200 220 230 / 0.35)";
    ctx.beginPath();
    for (let i = 0; i < 170; i++) {
      const x = cx - 560 + noise(i) * 1120, y = cy - 330 + ((noise(i + 400) + t * (0.9 + noise(i + 50) * 0.4)) % 1) * 660;
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13);
    }
    ctx.stroke();
    // Where it lands.
    for (let i = 0; i < 26; i++) {
      const beat = t * 1.6 + noise(i + 7), round = Math.floor(beat), age = beat - round;
      const [gx, gy] = [-1.2 + noise(i + round * 31) * 8.4, 3.9 + noise(i * 3 + round * 17) * 4.8];
      const [u, v] = s.at(gx, gy, 0.02);
      ctx.strokeStyle = `rgb(210 228 236 / ${0.45 * (1 - age)})`;
      ctx.beginPath(); ctx.ellipse(u, v, 1 + age * 5, 0.5 + age * 2.5, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
  },
};

/** Five notes that can't sound wrong together, for as many floors as there are. */
const SCALE = [0, 2, 4, 7, 9];

export function finished(worth: number): Scene {
  // One extra floor for roughly every 45% on the final score, so a great result looks like one. A longer game
  // has time for bigger scores, so it can build higher. Past 20 floors the notes would be too high to play.
  const tallest = Math.min(20, Math.round(C.quarters / 2));
  const floors = clamp(Math.round(2 + Math.log2(worth / 1000 + 1) * 1.9), 2, tallest);
  const FLOOR = 0.75, W = 2.6, x = 5, y = 5;
  const top = floors * FLOOR, sky = Math.max(top, 5.5);
  const BUILT = 3, MIDNIGHT = 3.6;
  const floorAt = (f: number) => 0.3 + f * ((BUILT - 0.85) / floors);
  /** When each rocket goes up, how long until it bursts and how long until the next from the same place. */
  const launched = (i: number) => MIDNIGHT - 0.45 + i * 0.3, RISE = 0.55, CYCLE = 2.7;
  const wide = { centre: [x + 1.3, y + 1.3, sky / 2 + 1.1] as Scene["centre"], closer: 1 };
  // The camera climbs with the building, then steps back to take it all in.
  const low = { centre: [x + 1.3, y + 1.3, 1.6] as Scene["centre"], closer: (sky * UNIT + 300) / 420 };
  const high = { centre: [x + 1.3, y + 1.3, top + 0.4] as Scene["centre"], closer: low.closer };
  return {
    length: 6.8, night: true, centre: wide.centre, size: [430, sky * UNIT + 300],
    alt: `New Year's Eve over the city. Your headquarters rises to ${floors} floors. On the roof you, your first team, a plant and a cat wave the year out as rockets go up and fireworks burst.`,
    sounds: [
      ...crickets(0, 1, 0.01), ...Array.from({ length: floors }, (_, f) => [...thud(floorAt(f) + LANDS_AFTER, 1.1, 0.35), ...bell(floorAt(f) + LANDS_AFTER, SCALE[f % 5]! + 12 * Math.floor(f / 5) - 5, 0.1, 0.5)]).flat(),
      ...thud(BUILT + LANDS_AFTER, 0.9, 0.3), ...bell(MIDNIGHT, -12, 0.3, 2.5), ...bell(MIDNIGHT + 1.3, -12, 0.22, 2.5),
      ...Array.from({ length: 9 }, (_, i) => [0, 1].flatMap((round) => { const up = launched(i) + round * CYCLE; return up < 6.8 ? rocket(up, up + RISE, 0.3) : []; })).flat(),
      ...tune(MIDNIGHT + 0.3, [0, 4, 7, 12, 7, 12, 16, 19], 0.14), ...claps(MIDNIGHT + 0.5, 6.4), ...tune(5.6, [5, 9, 12, 17], 0.12), ...tune(6.2, [7, 11, 14, 19, 24], 0.12),
    ],
    camera: (t) => (t < 3.2 ? pan(t, 0.5, 2.7, low, high) : pan(t, 3.4, 1.7, high, wide)),
    draw(s, t) {
      const { ctx } = s;
      const [cx, cy] = s.at(x + 1.3, y + 1.3, sky + 2);
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = `rgb(220 232 224 / ${0.25 + 0.35 * noise(i + 90) * (0.7 + 0.3 * Math.sin(t * 2 + i))})`;
        ctx.fillRect(cx - 620 + noise(i) * 1240, cy - 150 + noise(i + 40) * (sky * UNIT + 100), 1.6, 1.6);
      }
      let flash = 0, tint = LIME;
      for (let i = 0; i < 9; i++) {
        const begin = launched(i);
        if (t < begin) continue;
        const round = Math.floor((t - begin) / CYCLE), age = (t - begin) % CYCLE, key = i * 11 + round * 5;
        // Either side of the roof, so that nobody up there is lost behind one.
        const side = i % 2 ? 1 : -1, fx = cx + side * (45 + noise(key) * 125), fy = cy + 18 - noise(key + 1) * 74;
        const colour = [LIME, "#ffa566", "#7db4ff", "#ffe2a0", "#ff9a8a"][Math.floor(noise(key + 3) * 5)]!;
        if (age < RISE) {
          const p = 1 - (1 - age / RISE) ** 2;
          const ry = fy + (1 - p) * 190;
          ctx.save();
          ctx.strokeStyle = "#ffe2a0"; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(fx - side * (1 - p) * 26, ry + 16 * (1 - p) + 3); ctx.lineTo(fx - side * (1 - p) * 22, ry); ctx.stroke();
          ctx.restore();
          continue;
        }
        const p = (age - RISE) / 1.6;
        if (p > 1) continue;
        const r = (36 + noise(key + 2) * 26) * (1 - (1 - p) ** 3);
        if ((1 - p) ** 3 > flash) { flash = (1 - p) ** 3; tint = colour; }
        ctx.save();
        ctx.globalAlpha = 1 - p ** 2;
        ctx.fillStyle = ctx.strokeStyle = colour;
        ctx.lineWidth = 1.2;
        for (let a = 0; a < 18; a++) for (const k of [1, 0.6]) {
          const dx = Math.cos(a * 0.349 + k), dy = Math.sin(a * 0.349 + k), droop = p * p * 20;
          const [ex, ey] = [fx + dx * r * k, fy + dy * r * k + droop];
          ctx.beginPath(); ctx.arc(ex, ey, 2 * (1.15 - p * 0.7), 0, 7); ctx.fill();
          if (k === 1 && p < 0.7) { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - dx * r * 0.22, ey - dy * r * 0.22 - droop * 0.3); ctx.stroke(); }
        }
        ctx.restore();
      }
      s.box(-0.6, -0.6, -0.3, 14, 14, 0.3, "#2c4038");
      const party = ease(t, MIDNIGHT, 1.2);
      const lots = Array.from({ length: 25 }, (_, n) => [n % 5, Math.floor(n / 5)] as const).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
      for (const [i, j] of lots) {
        if (i === 2 && j === 2) {
          for (let f = 0; f < floors; f++) s.drop(t, floorAt(f), (z) =>
            tower(s, x, y, W, W, FLOOR, "#7d9a8c", f + 3, (n) => (n < 0.8 ? WARM : "#33473e"), f * FLOOR + z));
          s.drop(t, BUILT, (z) => s.raised(top + z * 0.4, () => {
            plant(s, x + 0.35, y + 0.45, 0.65, 0, Math.sin(t * 1.6) * 0.05);
            const roof: [number, number, Look][] = [[x + 1.45, y + 0.45, TEAM[0]], [x + 2.15, y + 0.75, TEAM[1]], [x + 0.6, y + 1.75, TEAM[2]], [x + 1.75, y + 1.85, YOU]];
            roof.forEach(([px, py, who], k) => {
              // Watching the sky until the first one goes off.
              const late = MIDNIGHT + 0.25 + k * 0.12, up = ease(t, late, 0.3);
              const jump = k % 2 === 0 ? Math.abs(Math.sin((t - late) * 5.4 + k)) * 0.25 * up : 0;
              s.person(px, py, who, { size: 0.8, ...idle(t, k), mood: up ? "happy" : "shock", hop: jump, arms: [up * (k === 1 ? 0.2 : 0.85 + Math.sin(t * 8 + k) * 0.08), up * (0.85 + Math.cos(t * 8 + k) * 0.08)] });
            });
            cat(s, x + 2.3, y + 2.25, TABBY, t, { size: 0.72, blink: noise(Math.floor(t * 3)) > 0.85 });
          }));
          s.glow(x + 1.3, y + 1.3, top + 0.6, 110, tint, flash * 0.3);
          continue;
        }
        const seed = noise(i * 13 + j * 29 + 8);
        tower(s, i * 2.75 + 0.1, j * 2.75 + 0.1, 1.7, 1.7, i + j > 4 ? 0.6 + seed * 0.7 : 1 + seed * 2.4, "#435850", i * 5 + j, (n) => (n > 0.6 - party * 0.3 ? "#c9b478" : "#22352e"));
      }
      ctx.strokeStyle = INK;
    },
  };
}
