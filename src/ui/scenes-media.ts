/** Cut-scenes about models that make something other than text and pictures. The cat is in both, though not by choice. */
import { clamp, ease, INK, LIME, noise, PAPER, shade, spring, UNIT } from "./iso.ts";
import type { Iso, Look } from "./iso.ts";
import { firstFilm, firstVoice } from "./milestones.ts";
import { bicycle, cat, cheers, during, idle, pan, plant, rect, room, TABBY, table, TEAM, WARM, YOU } from "./props.ts";
import type { CatPose, Scene } from "./props.ts";
import { beep, bell, claps, click, joy, meow, mrow, paws, purr, speak, tap, tune, VOICES, whoosh } from "./sounds.ts";
import type { Sound } from "./sounds.ts";

const oval = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) => {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); c.stroke();
};

/** The cat's bowl, seen from above and as empty as ever. */
function bowl(s: Iso, x: number, y: number) {
  const [bx, by] = s.at(x, y);
  oval(s.ctx, bx, by, 8.5, 4, "#41688f");
  oval(s.ctx, bx, by - 3, 9.5, 4.3, "#5a86b8");
  oval(s.ctx, bx, by - 3, 6.8, 2.7, "#33485c");
}

// --- The first voice --------------------------------------------------------------------

const SAYS = { cat: "Mrrrow.", muddle: "Hel lo. I am lunch.", you: "Dinner time, puss!" };

/** The machine's own voice has something of the machine about it, even when it's borrowed. */
const buzzing = (sounds: Sound[]): Sound[] => sounds.map((s) => ({ ...s, flutter: 45 }));

export function voice(score: number): Scene {
  const kind = firstVoice(score);
  const says = SAYS[kind];
  const PRESS = 1.15, SPEAKS = 2.2, SPOKEN = 3.3;
  const ending = {
    cat: "The cat sits up and answers it, and the two of them carry on without anybody else.",
    muddle: "The cat opens one eye and goes back to sleep. Someone looks at their sandwich.",
    you: "You clap a hand to your head, because that was your voice. The cat runs to its bowl, finds it empty and looks at you.",
  }[kind];
  const wide = { centre: [4.9, 2.7, 1.6] as Scene["centre"], closer: 1 }, near = { centre: [4.9, 2, 1.5] as Scene["centre"], closer: 1.45 };
  return {
    length: 6.6, night: true, centre: wide.centre, size: [440, 350],
    alt: `The team stands round a loudspeaker on a table while a cat sleeps on a cushion. You press a button. A trace on the wall starts to jump and the loudspeaker says: "${says}" ${ending}`,
    sounds: [
      ...purr(0, SPEAKS), ...click(PRESS), ...beep(PRESS + 0.1, 19, 0.05),
      ...{
        cat: [...buzzing(meow(SPEAKS, 1.2, 0.5, SPOKEN - SPEAKS)), ...meow(4.3, 1), ...buzzing(meow(5.4, 1.2, 0.45, 0.55))],
        muddle: [...buzzing(speak(SPEAKS, says, VOICES.machine, 0.5, 0.2)), ...claps(3.75, 5.1, 3), ...joy(3.75), ...mrow(4.2, 1, 0.12), ...speak(5.25, "You're what?", VOICES.first)],
        you: [...buzzing(speak(SPEAKS, says, VOICES.you, 0.5, 0.19)), ...joy(3.8), ...claps(3.85, 5.2, 3), ...paws(3.8, 4.7, 22), ...tap(4.85, 1700, 0.18), ...tap(5.05, 1700, 0.18), ...meow(5.55, 0.9, 0.24, 0.7)],
      }[kind],
    ],
    camera: (t) => (t < 3.5 ? pan(t, 0.7, 1.5, wide, near) : pan(t, 3.5, 0.8, near, wide)),
    draw(s, t) {
      const { ctx } = s;
      room(s, 9.8, 5.6, 4.2, "#8fa294", "#7d8f80");
      s.dim(0.42);
      /** How loud it is, 0 to 1. The cat's half of a conversation is quieter. */
      const loud = Math.max(during(t, SPEAKS, SPOKEN, 0.15), kind === "cat" ? during(t, 5.35, 6, 0.12) : 0);
      s.on("left", 2.2, 0, 3.8, (c) => {
        rect(c, 0, 0, 140, 46, "#0c1a15");
        c.fillStyle = LIME;
        for (let i = 0; i < 34; i++) {
          // The trace scrolls, so what was said a moment ago is still on show to the left.
          const then = t - (33 - i) * 0.035;
          const was = Math.max(during(then, SPEAKS, SPOKEN, 0.15), kind === "cat" ? Math.max(during(then, 4.25, 4.8, 0.12) * 0.6, during(then, 5.35, 6, 0.12)) : 0);
          const h = 1.5 + was * (6 + noise(Math.floor(then * 28.6) * 7) * 30);
          c.fillRect(5 + i * 3.9, 23 - h / 2, 2.6, h);
        }
      });
      plant(s, 9.1, 0.7);

      const heard = t > SPOKEN;
      /** Where each stands, behind the table so that we can see their faces. */
      const crowd: [number, number, Look][] = [[1.5, 1.7, TEAM[0]], [3, 1.25, YOU], [6.5, 1.1, TEAM[1]], [7.9, 1.7, TEAM[2]]];
      crowd.forEach(([x, y, who], i) => {
        const toward = x < 5 ? 0.8 : -0.8;
        const listening = { ...idle(t, i), gaze: toward, lean: 0.07 * Math.sign(toward) * during(t, SPEAKS - 0.6, SPOKEN + 0.2) };
        const pressing = i === 1 ? { arms: [0, 0.42 * during(t, PRESS - 0.4, PRESS + 0.25)] as [number, number] } : {};
        const after = !heard ? {}
          : kind === "cat" ? { gaze: t < 4.3 ? toward : t < 5.3 ? 0 : toward, mood: "shock" as const, ...(i === 3 ? { arms: [0, 1.25 * ease(t, 4.7, 0.3)] as [number, number] } : {}) }
          : kind === "muddle" ? (i === 2 ? { gaze: 0.6, droop: 0.7 * ease(t, 4.6, 0.3), mood: "shock" as const } : cheers(t, 3.7 + i * 0.12, 5.2, i))
          : i === 1 ? { gaze: t < 5 ? 0.8 : 0.4, mood: "shock" as const, arms: [0, 1.25 * ease(t, 3.6, 0.25)] as [number, number] }
          : { ...cheers(t, 3.75 + i * 0.12, 5.3, i), ...(t > 5.3 ? { gaze: toward, mood: "happy" as const } : {}) };
        s.person(x, y, who, { size: 1.15, ...listening, ...pressing, ...after });
      });
      // Lunch, for the one who has just been told about it.
      table(s, 3.5, 1.75, 3.5, 1.05, 0.8);
      s.box(6.15, 2.05, 0.9, 0.42, 0.36, 0.05, PAPER);
      s.box(6.2, 2.1, 0.95, 0.32, 0.26, 0.13, "#d9b27a");
      // The machine, with one big cone that moves when it talks.
      const throb = loud * (0.5 + 0.5 * Math.sin(t * 46));
      s.box(4.75, 1.95, 0.9, 0.85, 0.6, 1.05, "#2b3a35");
      s.on("left", 4.75, 2.55, 1.95, (c) => {
        oval(c, 11, 7, 3.6, 3.6, "#40504a");
        oval(c, 11, 18, 7.4 + throb * 0.8, 7.4 + throb * 0.8, "#40504a");
        oval(c, 11, 18, 3 + throb * 1.2, 3 + throb * 1.2, "#13211c");
        c.fillStyle = t > PRESS ? LIME : "#5c6f67";
        c.fillRect(17.4, 3, 2.4, 2.4);
      });
      s.glow(5, 2.5, 1.4, 60 + throb * 18, LIME, 0.18 * ease(t, PRESS, 0.2) + 0.4 * loud);
      for (let i = 0; i < 3; i++) {
        const r = ((t * 1.5 + i / 3) % 1);
        const [x, y] = s.at(5.05, 2.6, 1.35);
        s.fade(loud * (1 - r) * 0.8, () => { ctx.beginPath(); ctx.arc(x, y, 16 + r * 34, -0.55, 0.85); ctx.arc(x, y, 16 + r * 34, Math.PI - 0.85, Math.PI + 0.55); ctx.strokeStyle = LIME; ctx.stroke(); });
      }

      // The cat, who had been left out of the arrangements.
      s.on("top", 1.7, 3.75, 0.02, (c) => rect(c, 0, 0, 34, 30, "#a9626a"));
      s.on("top", 1.85, 3.9, 0.02, (c) => { c.save(); c.strokeStyle = "#e6c3a5"; c.strokeRect(0, 0, 26, 22); c.restore(); });
      bowl(s, 7.7, 4.5);
      const HOME = [2.35, 4.35] as const;
      const run = kind === "you" ? ease(t, 3.75, 0.95) : 0;
      const pose: CatPose = !heard || kind === "muddle" && !(t > 4.1 && t < 5.1) ? { asleep: true }
        : kind === "muddle" ? { gaze: 0.8, blink: t > 4.7 }
        : kind === "cat" ? { gaze: 1, blink: t > 5.9 && t < 6.05 }
        : run > 0 && run < 1 ? { walk: t * 22, gaze: 1 }
        : run < 1 ? { gaze: 1 } : { gaze: t < 5.35 ? 0.9 : -0.9, eating: 0.75 * during(t, 4.75, 5.2, 0.15), blink: t > 6 && t < 6.15 };
      cat(s, HOME[0] + (6.9 - HOME[0]) * run, HOME[1] + 0.15 * run, TABBY, t, { size: 1.3, ...pose });

      s.say(5.2, 2.2, says, spring(t, SPEAKS, 0.35) * (1 - ease(t, kind === "cat" ? 4 : 4.9, 0.2)), 2.3, 1.1, kind === "cat" ? 20 : 50);
      if (kind === "cat") {
        s.say(HOME[0], HOME[1], "Mrow?", spring(t, 4.25, 0.3), 1.1, 1.1);
        s.say(5.2, 2.2, "Mrow.", spring(t, 5.35, 0.3), 2.3, 1.1);
      } else if (kind === "muddle") s.say(6.5, 1.1, "You're what?", spring(t, 5.2, 0.35), 2.05, 1.1, 14);
      else s.say(6.9, 4.5, "…", spring(t, 5.5, 0.3), 1.1, 1.3);
    },
  };
}

// --- The first film ---------------------------------------------------------------------

const [FILM_W, FILM_H] = [196, 110];
const ROLL = 1.75;

/** Counts the audience in, as films used to. */
function leader(c: CanvasRenderingContext2D, t: number) {
  const left = Math.max(0, ROLL - t) / 0.45;
  rect(c, 0, 0, FILM_W, FILM_H, "#d8d2bd", false);
  c.save();
  c.translate(FILM_W / 2, FILM_H / 2);
  c.fillStyle = "#bdb69d";
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 120, -Math.PI / 2, -Math.PI / 2 + (1 - (left % 1)) * Math.PI * 2); c.fill();
  c.beginPath(); c.arc(0, 0, 36, 0, 7); c.moveTo(42, 0); c.arc(0, 0, 42, 0, 7); c.stroke();
  c.fillStyle = INK;
  c.font = "800 46px Archivo, sans-serif";
  c.textAlign = "center";
  c.fillText(String(Math.min(3, Math.max(1, Math.ceil(left)))), 0, 16);
  c.restore();
}

/** Draws the cat flat on the screen, standing at a point. */
const star = (s: Iso, c: CanvasRenderingContext2D, x: number, y: number, t: number, pose: CatPose, [wide, high] = [1, 1], turn = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(wide, high);
  cat(s, 0, 0, TABBY, t, pose);
  c.restore();
};

/** The living room that the first two films are set in. */
function set(c: CanvasRenderingContext2D) {
  rect(c, 0, 0, FILM_W, FILM_H, "#f0dca8", false);
  rect(c, 0, 78, FILM_W, 32, "#b9785a", false);
  rect(c, 14, 14, 34, 28, "#bcd6dc");
  rect(c, 146, 22, 28, 56, "#8a5a2c");
  oval(c, 151, 52, 1.6, 1.6, "#f0d35c");
}

type Film = (s: Iso, c: CanvasRenderingContext2D, t: number) => void;
const FILMS: Record<ReturnType<typeof firstFilm>, Film> = {
  // It walks in, loses its shape, and two of it leave.
  rug(s, c, t) {
    set(c);
    const melt = ease(t, 2.95, 0.65) * (1 - ease(t, 3.95, 0.45)), apart = ease(t, 4.05, 1.5);
    if (apart <= 0) star(s, c, -20 + 118 * clamp((t - ROLL) / 1.2), 94, t, melt ? { size: 2.4 } : { size: 2.4, walk: t * 10, gaze: 1 }, [1 + melt * 1.5, 1 - melt * 0.84]);
    else for (const way of [-1, 1]) star(s, c, 98 + way * (10 + apart * 58), 94, t, apart < 1 ? { size: 1.9, walk: t * 10 + way, gaze: way } : { size: 1.9, gaze: -way }, [1, 0.4 + 0.6 * ease(t, 4.05, 0.3)]);
  },
  // Everything about it is right except how it gets about.
  glide(s, c, t) {
    set(c);
    const across = ease(t, ROLL + 0.15, 2.2), up = ease(t, 4.1, 1.7);
    star(s, c, -18 + 116 * across, 96 - up * 74, t, { size: 2.4, gaze: 0.6 * (1 - up), blink: t > 3.9 && t < 4.1 }, [1, 1], up * 0.5);
  },
  // The office bicycle, a full moon and no witnesses.
  ride(s, c, t) {
    const along = t - ROLL;
    rect(c, 0, 0, FILM_W, FILM_H, "#1d2f4a", false);
    c.fillStyle = PAPER;
    for (let i = 0; i < 26; i++) c.fillRect((noise(i) * 230 - along * 2 + 230) % 230 - 10, noise(i + 40) * 66, 1.3, 1.3);
    c.fillStyle = "#f3ecc8";
    c.beginPath(); c.arc(126, 40, 27, 0, 7); c.fill();
    c.fillStyle = "#ddd3a4";
    for (const [x, y, r] of [[118, 32, 5], [134, 46, 7], [129, 27, 3]] as const) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (const [colour, base, tall, speed] of [["#22405a", 82, 9, 9], ["#16302e", 95, 6, 26]] as const) {
      c.fillStyle = colour;
      c.beginPath(); c.moveTo(0, FILM_H);
      for (let x = 0; x <= FILM_W; x += 4) c.lineTo(x, base - Math.sin((x + along * speed) / 23) * tall * 0.5 - Math.sin((x + along * speed) / 51) * tall);
      c.lineTo(FILM_W, FILM_H); c.fill();
    }
    // Up over the hill and off across the moon.
    const p = clamp(along / 3.6), x = -26 + 148 * p, y = 80 - 34 * ease(t, ROLL + 1.3, 2.2) + Math.sin(t * 5) * 1.2;
    c.save();
    c.translate(x, y);
    c.rotate(-0.24 * during(t, ROLL + 1.3, ROLL + 3.2, 0.5));
    star(s, c, -5, -15, t, { size: 1.45, gaze: 1 });
    c.lineWidth *= 1.5;
    for (const wx of [-17, 17]) {
      c.strokeStyle = PAPER;
      c.beginPath(); c.arc(wx, 0, 10, 0, 7);
      for (let k = 0; k < 3; k++) { const a = t * 8 + k * 1.05; c.moveTo(wx - Math.cos(a) * 10, -Math.sin(a) * 10); c.lineTo(wx + Math.cos(a) * 10, Math.sin(a) * 10); }
      c.stroke();
    }
    c.strokeStyle = "#e0604c";
    c.beginPath();
    c.moveTo(-17, 0); c.lineTo(-7, -14); c.lineTo(11, -14); c.lineTo(-1, 0); c.lineTo(-17, 0); c.moveTo(-1, 0); c.lineTo(-8, -17); c.moveTo(17, 0); c.lineTo(10, -19); c.lineTo(4, -21);
    c.stroke();
    c.restore();
  },
};

/** What the pianist plays along with each. */
const SCORES: Record<ReturnType<typeof firstFilm>, Sound[]> = {
  // A stroll, which comes apart when the cat does.
  rug: [
    ...tune(ROLL + 0.05, [0, 7, 4, 7, 2, 7], 0.2, 0.12), { kind: "tone", wave: "triangle", at: 2.95, lasts: 0.95, loud: 0.13, held: true, flutter: 6, pitch: 500, to: 90 },
    ...meow(4.05, 0.9, 0.16, 0.35), ...meow(4.17, 1.05, 0.16, 0.35),
  ],
  // Something that slides about without ever landing on a note.
  glide: [
    { kind: "tone", wave: "sine", at: ROLL + 0.1, lasts: 2.4, loud: 0.13, held: true, flutter: 6, pitch: 392, to: 466 },
    { kind: "tone", wave: "sine", at: 4.05, lasts: 1.9, loud: 0.13, held: true, flutter: 6, pitch: 466, to: 1500 },
  ],
  ride: [...bell(ROLL + 0.1, 28, 0.16), ...bell(ROLL + 0.25, 28, 0.16), ...tune(ROLL + 0.4, [0, 4, 7, 12, 7, 4, 5, 9, 12, 17, 12, 9, 7, 11, 14, 19], 0.17, 0.12)],
};

const SEAT = "#a9423c";

export function film(score: number): Scene {
  const kind = firstFilm(score);
  const TWIST = { rug: 4.6, glide: 4.9, ride: 4.7 }[kind];
  const verdict = { rug: "Which one's ours?", glide: "Is it coming back?", ride: "I knew it." }[kind];
  const plot = {
    rug: "a cat walks into a living room, melts into a rug and gets up again as two cats",
    glide: "a cat slides across a living room without moving its legs, then floats out through the ceiling",
    ride: "a cat rides a red bicycle over the hills and across a full moon",
  }[kind];
  const leaves = kind === "ride";
  const wide = { centre: [5, 2.5, 2.2] as Scene["centre"], closer: 1 }, near = { centre: [4.9, 1, 2.9] as Scene["centre"], closer: 1.4 };
  return {
    length: 7, night: true, centre: wide.centre, size: [470, 400],
    alt: `The team sits in a row of red cinema seats, with the cat in the middle. The screen counts down from three. In the film, ${plot}. ${leaves ? "A red bicycle leans on the wall. Everyone turns to look at the cat, which gets down and leaves." : "Popcorn goes everywhere."} Someone says: "${verdict}"`,
    sounds: [
      { kind: "hiss", at: 0.1, lasts: 8.4, loud: 0.07, held: true, flutter: 14, pitch: 1500, narrow: 1.2 }, ...[0.4, 0.85, 1.3].flatMap((at) => beep(at, 12, 0.07, 0.14)),
      ...SCORES[kind],
      ...whoosh(TWIST, 0.3, 0.16, 700, 1700), ...Array.from({ length: 16 }, (_, k) => tap(TWIST + 0.8 + noise(k) * 0.12 + noise(k + 5) * 0.3, 2300 + noise(k + 9) * 1200, 0.12)).flat(),
      ...speak(TWIST + 0.6, verdict, leaves ? VOICES.you : VOICES.eldest), ...(leaves ? paws(5.6, 6.8) : []),
    ],
    camera: (t) => (t < 4.4 ? pan(t, 0.9, 1.3, wide, near) : pan(t, 4.4, 0.8, near, wide)),
    draw(s, t) {
      const { ctx } = s;
      room(s, 10, 5.8, 5.4, "#5b4a52", "#6e4a48");
      s.dim(0.4);
      s.on("left", 1.1, 0, 4.95, (c) => {
        rect(c, -5, -5, FILM_W + 10, FILM_H + 10, "#1b1416");
        c.save();
        c.beginPath(); c.rect(0, 0, FILM_W, FILM_H); c.clip();
        if (t < ROLL) c.globalAlpha *= ease(t, 0.25, 0.2);
        if (t < ROLL) leader(c, t);
        else FILMS[kind](s, c, t);
        c.restore();
        c.strokeRect(0, 0, FILM_W, FILM_H);
      });
      for (const x of [0.15, 9.15]) s.on("left", x, 0, 5.3, (c) => {
        // Curtains, drawn back.
        for (let i = 0; i < 4; i++) rect(c, i * 5, 0, 5, 128, i % 2 ? "#8a2f30" : SEAT, false);
        c.strokeRect(0, 0, 20, 128);
      });
      if (leaves) bicycle(s, 5.2);
      const flicker = 0.24 + noise(Math.floor(t * 14)) * 0.05;
      s.glow(5, 0.5, 3, 210, kind === "ride" && t > ROLL ? "#9db8e8" : WARM, flicker * ease(t, 0.3, 0.3));

      const seats: [number, Look | null][] = [[1.6, TEAM[0]], [3.3, YOU], [5, null], [6.7, TEAM[1]], [8.4, TEAM[2]]];
      const y = 3.6;
      const go = leaves ? ease(t, 5.35, 1.5) : 0;
      seats.forEach(([x, who], i) => {
        s.box(x - 0.6, y - 0.35, 0, 1.2, 0.75, 0.5, shade(SEAT, -0.25));
        if (who) {
          const turned = t > TWIST + i * 0.09;
          const looks = x < 5 ? 0.9 : -0.9;
          const gasp = kind === "rug" ? { mood: "shock" as const, ...(i === 1 ? { arms: [1.25, 1.25] as [number, number] } : {}) }
            : kind === "glide" ? { mood: "shock" as const } : { mood: "happy" as const };
          s.raised(0.12, () => s.person(x, y, who, { size: 1.15, sit: true, ...idle(t, i), back: !turned, ...(turned ? { gaze: looks, ...gasp } : { hop: 0.03 * during(t, 2.8, TWIST) }) }));
        } else if (go <= 0) {
          // It has the best seat, and would rather not be asked about any of this.
          s.raised(0.75, () => cat(s, x, y, TABBY, t, { size: 1.35, back: t < TWIST - 0.1, gaze: t < TWIST + 0.4 ? -1 : 1, blink: t > TWIST + 0.8 && t < TWIST + 1 }));
        }
        s.box(x - 0.6, y + 0.4, 0, 1.2, 0.18, 0.92, SEAT);
        if (who === TEAM[1]) {
          // Popcorn, most of it still in the tub.
          const [tx, ty] = s.at(x + 0.55, y + 0.5, 0.95);
          ctx.save();
          ctx.strokeStyle = INK;
          rect(ctx, tx - 6, ty - 12, 12, 12, PAPER);
          for (const k of [-4, 1]) rect(ctx, tx + k, ty - 12, 2.6, 12, "#e0604c", false);
          for (let k = 0; k < 5; k++) oval(ctx, tx - 5 + k * 2.5, ty - 12.5 - (k % 2) * 1.6, 1.9, 1.9, "#f6e7a8");
          ctx.restore();
        }
      });
      // Whatever it was, it was worth spilling some for.
      for (let k = 0; k < 16; k++) {
        const p = (t - TWIST - 0.1 - noise(k) * 0.12) / (0.8 + noise(k + 5) * 0.3);
        if (p <= 0) continue;
        const [px, py] = s.at(7.25, y + 0.5, 1.4), fall = Math.min(1, p);
        const x = px + (noise(k + 9) - 0.5) * 110 * fall, floor = py + 34 + noise(k + 20) * 22;
        const drop = py + (floor - py) * fall ** 2 - Math.sin(fall * Math.PI) * (22 + noise(k + 30) * 26);
        ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth *= 0.7; oval(ctx, x, drop, 1.9, 1.9, "#f6e7a8"); ctx.restore();
      }
      // Leaving quietly, by the side with no bicycle in it.
      if (go > 0) cat(s, 5 + 3.6 * go, 5 - 0.1 * go, TABBY, t, go < 1 ? { size: 1.35, walk: t * 11, gaze: 1, z: 0.6 * (1 - ease(t, 5.35, 0.25)) } : { size: 1.35, gaze: -1 });
      // The beam, over everybody's heads.
      const [lx, ly] = s.at(6.4, 5.6, 5);
      s.fade((0.05 + flicker * 0.12) * ease(t, 0.25, 0.2), () => {
        ctx.fillStyle = "#fff6d8";
        ctx.beginPath(); ctx.moveTo(lx, ly);
        const [left, right] = [s.at(1.1, 0, 4.95), s.at(1.1 + FILM_W / UNIT, 0, 0.75)];
        ctx.lineTo(...left); ctx.lineTo(...s.at(1.1, 0, 0.75)); ctx.lineTo(...right); ctx.lineTo(...s.at(1.1 + FILM_W / UNIT, 0, 4.95)); ctx.fill();
      });
      const speaker = leaves ? 3.3 : 8.4;
      s.say(speaker, y, verdict, spring(t, TWIST + 0.55, 0.35), 2.05, 1.15, leaves ? 0 : 34);
    },
  };
}
