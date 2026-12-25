import assert from "node:assert/strict";
import test from "node:test";
import { getCachedSprite, getOutlineSprite } from "../../shared/engine/spriteCache";
import { SoundSystem } from "../../shared/engine/soundSystem";
import type { SpriteData } from "../../shared/types";

let canvasesCreated = 0;
(globalThis as Record<string, unknown>).document = {
  createElement: () => {
    canvasesCreated++;
    return { width: 0, height: 0, getContext: () => ({ fillRect() {}, imageSmoothingEnabled: true }) };
  },
};

const sprite: SpriteData = [["#fff", ""], ["", "#000"]];

test("sprite cache reuses canvases at one zoom and drops old zooms", () => {
  const a = getCachedSprite(sprite, 2);
  assert.equal(getCachedSprite(sprite, 2), a);
  getCachedSprite(sprite, 1.7316);
  const before = canvasesCreated;
  assert.notEqual(getCachedSprite(sprite, 2), a, "zoom 2 cache should have been released");
  assert.equal(canvasesCreated, before + 1);
});

test("outline sprite is memoised so it is rasterised once", () => {
  const outline = getOutlineSprite(sprite);
  assert.equal(getOutlineSprite(sprite), outline);
  const canvas = getCachedSprite(outline, 2);
  assert.equal(getCachedSprite(getOutlineSprite(sprite), 2), canvas);
});

test("unlock resumes an audio context created suspended before a gesture", () => {
  let resumed = 0;
  class FakeAudioContext {
    state = "suspended";
    resume() { resumed++; this.state = "running"; return Promise.resolve(); }
  }
  (globalThis as Record<string, unknown>).window = { AudioContext: FakeAudioContext };
  (globalThis as Record<string, unknown>).AudioContext = FakeAudioContext;
  try {
    const sound = new SoundSystem();
    sound.play(); // first state change before any click: context created suspended, no sound
    sound.unlock();
    assert.equal(resumed, 1);
  } finally {
    delete (globalThis as Record<string, unknown>).window;
    delete (globalThis as Record<string, unknown>).AudioContext;
  }
});
