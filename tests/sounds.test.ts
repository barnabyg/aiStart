import assert from "node:assert/strict";
import { test } from "node:test";
import { TECHNIQUE_IDS } from "../src/sim/config.ts";
import { GALLERY } from "../src/ui/milestones.ts";
import { sceneFor } from "../src/ui/scenes.ts";
import { speak, steps } from "../src/ui/sounds.ts";

test("every cut-scene can be heard from its first second to its last, and then falls quiet", () => {
  for (const cue of GALLERY) {
    const { length, sounds = [] } = sceneFor(cue), name = JSON.stringify(cue);
    assert.ok(sounds.some((s) => s.at < 1), `${name} opens with something`);
    assert.ok(sounds.some((s) => s.at + s.lasts > length - 1), `${name} ends with something`);
    for (const s of sounds) {
      assert.ok(s.at >= 0, `${name} starts a ${s.kind} at ${s.at}`);
      assert.ok(s.at + s.lasts < length + 4, `${name} leaves a ${s.kind} going until ${s.at + s.lasts}`);
    }
  }
});

test("every sound is one a browser will play", () => {
  // A pitch that slides to nothing, or anything that isn't a number, throws in the middle of a scene.
  for (const cue of GALLERY) for (const s of sceneFor(cue).sounds!) {
    const name = `${cue.id}: ${JSON.stringify(s)}`;
    assert.ok(s.lasts > 0.01 && s.loud > 0 && s.loud <= 1, name);
    const pitches = s.kind === "voice" ? s.pitches : [s.pitch, s.to ?? s.pitch];
    assert.ok(pitches.every((p) => p >= 40 && p <= 8000), name);
    if (s.kind === "voice") assert.ok(s.pitches.length > 1 && s.mouth.length > 1 && s.mouth.every((o) => o >= 0 && o <= 1), name);
  }
});

test("every technique's scene sounds the same, so it can't say how strong one is", () => {
  const [first, ...others] = TECHNIQUE_IDS.map((technique) => sceneFor({ id: "technique", technique }).sounds);
  for (const other of others) assert.deepEqual(other, first);
});

test("people make as many noises as their words have syllables, and go up at the end of a question", () => {
  const said = speak(1, "Who approved this?", 200), told = speak(1, "Love it.", 200);
  assert.equal(said.length, 5);
  assert.equal(told.length, 3);
  const rises = (sounds: typeof said) => { const s = sounds.at(-1)!; return s.kind === "voice" && s.pitches.at(-1)! > s.pitches[0]!; };
  assert.ok(rises(said));
  assert.ok(!rises(told));
});

test("someone walking is heard until they stop", () => {
  const pace = 9, stride = Math.PI / pace;
  const heard = steps(1, 2, pace).map((s) => s.at);
  assert.equal(heard[0], 1);
  assert.ok(heard.at(-1)! < 2 && heard.at(-1)! + stride >= 2);
});
