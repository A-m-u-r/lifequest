// Node 22.12+ · node --experimental-strip-types --test test/clip-player.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { AnimationClip, NumberKeyframeTrack, Object3D } from "three";
import { ClipPlayer } from "../src/organisms/scene/clip-player.ts";

function clip(name, x) {
  return new AnimationClip(name, 2, [
    new NumberKeyframeTrack(".position[x]", [0, 2], [x, x]),
  ]);
}

test("переход начинается до конца клипа и не сбрасывает позу", () => {
  const model = new Object3D();
  const player = new ClipPlayer(model);
  player.play(clip("idle", 2), false, 0.3);
  assert.equal(player.advance(1.69), false);
  assert.equal(player.advance(0.02), true);
  player.play(clip("blink", 10), false, 0.3);
  assert.equal(model.position.x, 2);
  player.advance(0.15);
  assert.equal(model.position.x, 6);
  player.advance(0);
  assert.equal(model.position.x, 6);
  assert.equal(player.advance(0.15), false);
  assert.equal(model.position.x, 10);
  assert.equal(player.advance(1.5), true);
  assert.equal(player.advance(0.3), false);
  assert.equal(model.position.x, 10);
  player.stop();
  assert.equal(model.position.x, 0);
});

test("касание прерывает смешивание с текущей позы, старые клипы не дают событий", () => {
  const model = new Object3D();
  const player = new ClipPlayer(model);
  player.play(clip("idle", 2), false, 0.3);
  player.advance(1.7);
  player.play(clip("blink", 10), false, 0.3);
  player.advance(0.15);
  player.play(clip("touch", 14), false, 0.3);
  assert.equal(model.position.x, 6);
  assert.equal(player.advance(0.15), false);
  assert.equal(model.position.x, 10);
  assert.equal(player.advance(0.15), false);
  assert.equal(model.position.x, 14);
  assert.equal(player.advance(1.5), true);
  assert.equal(player.advance(1), false);
});

test("без смешивания клип меняется сразу, цикл не вызывает завершение", () => {
  const model = new Object3D();
  const player = new ClipPlayer(model);
  player.play(clip("rest", 2), true, 0);
  assert.equal(player.advance(6), false);
  player.play(clip("finish", 5), false, 0);
  assert.equal(model.position.x, 5);
  assert.equal(player.advance(1.99), false);
  assert.equal(player.advance(0.02), true);
});

test("в покое остаётся первый кадр, а после реакции плавно возвращается та же поза", () => {
  const model = new Object3D();
  const player = new ClipPlayer(model);
  const rest = new AnimationClip("idle", 2, [
    new NumberKeyframeTrack(".position[x]", [0, 2], [2, 50]),
  ]);
  player.play(rest, false, 0.3, true);
  assert.equal(player.advance(10), false);
  assert.equal(model.position.x, 2);
  player.play(clip("task", 10), false, 0.3);
  assert.equal(player.advance(1.8), true);
  player.play(rest, false, 0.3, true);
  player.advance(0.15);
  assert.equal(model.position.x, 6);
  assert.equal(player.blending, true);
  player.advance(0.15);
  assert.equal(player.blending, false);
  assert.equal(player.advance(8), false);
  assert.equal(model.position.x, 2);
});
