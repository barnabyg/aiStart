/** Plays one cut-scene on a canvas, fitted into the space above its caption, with its sound. */
import { Iso } from "./iso.ts";
import type { Scene } from "./props.ts";
import { Speaker } from "./speaker.ts";

export class Cinema {
  private time = 0;
  private last = 0;
  private frame = 0;
  private done = false;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly watcher: ResizeObserver;
  private readonly canvas: HTMLCanvasElement;
  private readonly caption: HTMLElement;
  private readonly scene: Scene;
  private readonly onDone: () => void;
  private readonly speaker: Speaker;

  constructor(canvas: HTMLCanvasElement, caption: HTMLElement, scene: Scene, sound: boolean, onDone: () => void) {
    this.canvas = canvas;
    this.caption = caption;
    this.scene = scene;
    this.onDone = onDone;
    // A still picture has no moments for the sounds to go with.
    this.speaker = new Speaker(this.still ? [] : scene.sounds ?? [], sound);
    if (this.still) {
      this.time = scene.length;
      this.finish();
    } else this.frame = requestAnimationFrame(this.tick);
    this.watcher = new ResizeObserver(() => this.paint());
    this.watcher.observe(canvas);
  }

  /** Turns the sound on or off without disturbing the picture. */
  sound(on: boolean) {
    this.speaker.turn(on);
  }

  stop() {
    this.speaker.stop();
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
  }

  private finish() {
    this.done = true;
    this.onDone();
  }

  private tick = (now: number) => {
    // Capped, so that switching tabs pauses the scene instead of jumping ahead.
    this.time += Math.min(0.1, this.last ? (now - this.last) / 1000 : 0);
    this.last = now;
    this.speaker.reach(this.time);
    this.paint();
    if (!this.done && this.time >= this.scene.length) this.finish();
    this.frame = requestAnimationFrame(this.tick);
  };

  private paint() {
    const sharp = fit(this.canvas);
    if (sharp) drawScene(this.canvas, this.scene, this.time, this.canvas.height - this.caption.offsetHeight * sharp, sharp);
  }
}

/** Matches a canvas's pixels to its size on screen. Returns pixels per CSS pixel, or 0 if it isn't showing. */
export function fit(canvas: HTMLCanvasElement): number {
  const sharp = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp)];
  if (!w || !h) return 0;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return sharp;
}

/** Draws one moment of a scene, centred in the top `height` pixels of the canvas. */
export function drawScene(canvas: HTMLCanvasElement, scene: Scene, time: number, height = canvas.height, sharp = 1) {
  const ctx = canvas.getContext("2d")!;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { centre, closer } = scene.camera?.(time) ?? { centre: scene.centre, closer: 1 };
  ctx.fillStyle = scene.sky ?? (scene.night ? "#10211b" : "#dbe5cd");
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const zoom = closer * Math.min(canvas.width / scene.size[0], height / scene.size[1]);
  const s = new Iso(ctx, zoom / sharp);
  const [cx, cy] = s.at(...centre);
  ctx.save();
  ctx.translate(canvas.width / 2, height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);
  scene.draw(s, time);
  ctx.restore();
}
