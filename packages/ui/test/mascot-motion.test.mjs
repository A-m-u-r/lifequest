import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Quaternion } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const durations = {
  Idle: [3, 4],
  IdleBlink: [0.2, 0.3],
  IdleFidget: [2, 3],
  TouchReaction: [1, 1.5],
  TouchReactionLeft: [1, 1.5],
  TaskSuccess: [1, 1.5],
  StreakReward: [1.5, 2],
  LevelUp: [2, 2.5],
  FocusMode: [4, 5],
  FocusComplete: [1.5, 2],
  InspectGear: [2, 3],
  BuySuccess: [1, 1.5],
  SadTired: [4, 5],
};

// Загружаем анимации настоящего GLB без декодирования текстур в Node.
async function loadClips(id) {
  const data = await readFile(
    new URL(`../src/organisms/assets/${id}.glb`, import.meta.url),
  );
  const end = 20 + data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString("utf8", 20, end));
  delete gltf.images;
  delete gltf.textures;
  delete gltf.materials;
  for (const mesh of gltf.meshes) {
    for (const primitive of mesh.primitives) delete primitive.material;
  }
  data.fill(32, 20, end);
  data.write(JSON.stringify(gltf), 20, end - 20);
  const { animations } = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
    "",
  );
  return animations;
}

for (const id of ["nuar", "owl", "zefir"]) {
  test(`${id} — тайминги, замкнутые циклы, прыжки и полные обороты`, async () => {
    const clips = await loadClips(id);
    assert.deepEqual(
      clips.map((c) => c.name.split(" ")[1]).sort(),
      Object.keys(durations).sort(),
    );
    for (const { name, duration, tracks } of clips) {
      const action = name.split(" ")[1];
      const [min, max] = durations[action];
      assert.ok(duration >= min && duration <= max, action);
      if (["Idle", "FocusMode", "SadTired"].includes(action)) {
        for (const track of tracks) {
          const size = track.getValueSize();
          const last = track.values.length - size;
          for (let i = 0; i < size; i++)
            assert.ok(
              Math.abs(track.values[i] - track.values[last + i]) < 1e-5,
              action + " " + track.name,
            );
        }
      }
      if (
        ["TaskSuccess", "BuySuccess", "StreakReward", "LevelUp"].includes(
          action,
        )
      ) {
        const jump = tracks.find((t) => t.name === "MotionRoot.position");
        assert.ok(
          Math.max(...jump.values.filter((_, i) => i % 3 === 1)) > 0.05,
          action,
        );
      }
      if (["LevelUp", "InspectGear"].includes(action)) {
        const { values } = tracks.find(
          (t) => t.name === "MotionRoot.quaternion",
        );
        let angle = 0;
        const prev = new Quaternion().fromArray(values);
        for (let i = 4; i < values.length; i += 4) {
          const next = new Quaternion().fromArray(values, i);
          angle += prev.angleTo(next);
          prev.copy(next);
        }
        assert.ok(Math.abs(angle - 2 * Math.PI) < 0.02, action);
      }
    }
  });
}
