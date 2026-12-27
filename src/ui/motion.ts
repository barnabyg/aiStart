/** Movement on the desk and in the training overlay. All of it is skipped for people who prefer less. */
import { drawScene, fit } from "./cinema.ts";
import { ease } from "./iso.ts";
import type { Scene } from "./scenes.ts";

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A canvas that keeps a scene moving for as long as it is on the page. */
export class Live {
  readonly canvas = document.createElement("canvas");
  time = 0;
  private last = 0;
  private frame = 0;
  private readonly scene: () => Scene;
  private readonly watcher = new ResizeObserver(() => this.paint());

  constructor(scene: () => Scene) {
    this.scene = scene;
    this.canvas.setAttribute("role", "img");
    this.watcher.observe(this.canvas);
    if (!still()) this.frame = requestAnimationFrame(this.tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
  }

  paint() {
    const sharp = fit(this.canvas);
    if (sharp) drawScene(this.canvas, this.scene(), this.time, this.canvas.height, sharp);
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    // Half the usual frame rate is plenty for small movements, and nothing moves behind an overlay.
    if (now - this.last < 30) return;
    const covered = document.querySelector("dialog[open]");
    if (!covered || covered.contains(this.canvas)) {
      this.time += Math.min(0.1, (now - this.last) / 1000);
      this.paint();
    }
    this.last = now;
  };
}

/** Counts an element's number through each stop in turn. */
export function count(el: Element | null, stops: number[], format: (n: number) => string, each = 550) {
  if (!el || still()) return;
  const began = performance.now();
  const step = (now: number) => {
    if (!el.isConnected) return;
    const p = Math.max(0, (now - began) / each), i = Math.floor(p);
    if (i >= stops.length - 1) {
      el.textContent = format(stops.at(-1)!);
      return;
    }
    el.textContent = format(stops[i]! + (stops[i + 1]! - stops[i]!) * ease(p - i, 0, 1));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
