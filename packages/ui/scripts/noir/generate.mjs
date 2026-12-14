import { Buffer } from "node:buffer";
import process from "node:process";
import { bakeWorkout } from "./workout.mjs";
import fs from "node:fs";
import { Object3D, Vector3, Quaternion, Euler, BoxGeometry } from "three";
const src = fs.readFileSync(process.argv[2]);
const end = 20 + src.readUInt32LE(12);
const d = JSON.parse(src.subarray(20, end));
// node scripts/noir/generate.mjs input.glb output.glb
// Keep offsets of the original asset so subsequent exports replace our data.
const keys = [
  "nodes",
  "meshes",
  "materials",
  "animations",
  "accessors",
  "bufferViews",
];
const baseline = d.extras?.noirBase;
if (baseline) {
  for (const k of keys) d[k].length = baseline[k];
  d.nodes[35].children = d.nodes[35].children.filter(
    (id) => id < baseline.nodes,
  );
  const scene = d.scenes[d.scene ?? 0];
  scene.nodes = scene.nodes.filter((id) => id < baseline.nodes);
  d.buffers[0].byteLength = baseline.bytes;
}
const bin = src.subarray(end + 8, end + 8 + d.buffers[0].byteLength);
d.extras = {
  ...d.extras,
  noirBase: {
    bytes: bin.length,
    ...Object.fromEntries(keys.map((k) => [k, d[k].length])),
  },
};
const idle = d.animations.find((a) => a.name === "idle.001");
function read(id) {
  const a = d.accessors[id],
    v = d.bufferViews[a.bufferView];
  return new Float32Array(
    bin.buffer,
    bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0),
    a.count * { VEC3: 3, VEC4: 4, SCALAR: 1, MAT4: 16 }[a.type],
  );
}
const vec = (...a) => new Vector3(...a);
const nodes = d.nodes.map((b) => {
  const o = new Object3D();
  if (b.rotation) o.quaternion.fromArray(b.rotation);
  if (b.translation) o.position.fromArray(b.translation);
  return o;
});
d.nodes.forEach((b, i) => b.children?.forEach((c) => nodes[i].add(nodes[c])));
const pos = (i) => nodes[i].getWorldPosition(vec());
const q = (i) => nodes[i].getWorldQuaternion(new Quaternion());
const coords = read(0);
if (
  !idle ||
  d.nodes[35]?.name !== "mixamorig:Head" ||
  d.animations.some((a) => a.name === "Idle")
)
  throw Error("Expected the original Noir GLB");
let size = bin.length;
const chunks = [bin];
function attr(data, type, range = false, target) {
  const values = Float32Array.from(data);
  const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[type];
  const view =
    d.bufferViews.push({
      buffer: 0,
      byteOffset: size,
      byteLength: values.byteLength,
      target,
    }) - 1;
  chunks.push(Buffer.from(values.buffer));
  size += values.byteLength;
  const a = {
    type,
    count: data.length / n,
    componentType: 5126,
    bufferView: view,
  };
  if (range) {
    a.min = Array(n).fill(Infinity);
    a.max = Array(n).fill(-Infinity);
    values.forEach((x, i) => {
      const j = i % n;
      a.min[j] = Math.min(x, a.min[j]);
      a.max[j] = Math.max(x, a.max[j]);
    });
  }
  return d.accessors.push(a) - 1;
}
// The Mixamo skeleton has no face controls. Work in bind coordinates.
const blink = [],
  ears = [],
  smile = [],
  tail = [];
const smooth = (x, a, b) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
for (let i = 0; i < coords.length; i += 3) {
  const [x, y, z] = coords.subarray(i, i + 3),
    u = Math.abs(x),
    dx = (u - 0.133) / 0.093,
    dy = (y - 0.638) / 0.088;
  const w =
    smooth(z, 0.085, 0.14) *
    smooth(Math.hypot(dx, dy), 1.32, 1.04) *
    smooth(u, 0.027, 0.052);
  blink.push(0, (0.637 + 0.012 * dx * dx - y) * w * 0.994, -0.017 * w);
  tail.push(
    0.08 *
      smooth(z, -0.167, -0.28) *
      smooth(y, 0.125, 0.33) *
      smooth(y, 0.44, 0.36),
    0,
    0,
  );
  const k = smooth(y, 0.717, 0.978) * smooth(u, 0.115, 0.24);
  ears.push(Math.sign(x) * 0.041 * k, -0.091 * k, -0.043 * k);
  const lip =
    smooth(Math.hypot(u / 0.073, (y - 0.529) / 0.04), 1, 0.49) *
    smooth(z, 0.22, 0.26);
  smile.push(x * 0.21 * lip, 0.014 * lip * (u / 0.04 - 0.32), 0);
}
const mesh = d.meshes[0];
mesh.extras = { targetNames: ["Blink", "Droop", "Smile", "TailSweep"] };
mesh.weights = [0, 0, 0, 0];
mesh.primitives[0].targets = [blink, ears, smile, tail].map((values) => ({
  POSITION: attr(values, "VEC3", true, 34962),
}));
// Bind the floating book outside the skeleton so it can hover independently.
const book =
  d.nodes.push({
    name: "NoirBook",
    children: [],
    translation: [0, 0.233, 0.315],
    scale: [0.0001, 0.0001, 0.0001],
  }) - 1;
d.scenes[d.scene ?? 0].nodes.push(book);
const rot = (x = 0, y = 0, z = 0) =>
  new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ"));
function page(name, color, width, height, depth, y) {
  const mat =
    d.materials.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [...color, 1],
        roughnessFactor: 0.72,
        metallicFactor: 0,
      },
    }) - 1;
  const g = new BoxGeometry(width, height, depth).toNonIndexed();
  const index =
    d.meshes.push({
      name,
      primitives: [
        {
          attributes: {
            POSITION: attr(g.attributes.position.array, "VEC3", true, 34962),
            NORMAL: attr(g.attributes.normal.array, "VEC3", false, 34962),
          },
          material: mat,
        },
      ],
    }) - 1;
  for (const s of [-1, 1])
    d.nodes[book].children.push(
      d.nodes.push({
        name: name + (s > 0 ? "L" : "R"),
        mesh: index,
        translation: [s * 0.068, y, 0.0],
        rotation: rot(0, 0, s * 0.31).toArray(),
      }) - 1,
    );
}
page("Binding", [0.013, 0.062, 0.155], 0.145, 0.011, 0.176, 0);
page("Paper", [0.94, 0.76, 0.46], 0.137, 0.021, 0.168, 0.015);
page("Foil", [0.94, 0.47, 0.05], 0.04, 0.004, 0.048, -0.006);
d.nodes[book].rotation = rot(-0.68).toArray();
const { sin, cos, PI } = Math;
const hips = 64,
  head = 35;
const armIds = [
  [32, 31, 30],
  [59, 58, 57],
];
// Eyelids sit over the recessed eyes. Their local Y scale closes the aperture.
function material(name, c) {
  return (
    d.materials.push({
      name,
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: [...c, 1],
        metallicFactor: 0,
        roughnessFactor: 1,
      },
    }) - 1
  );
}
const lidMat = material("Fur", [0.004, 0.003, 0.004]),
  lineMat = material("Lash", [0.0003, 0.0001, 0.0002]);
const lids = [];
for (const s of [-1, 1]) {
  const origin = vec(0.133 * s, 0.636, 0.218);
  const point = (u, v) => [
    s * u * 0.089,
    v * 0.085,
    0.014 - 0.036 * u - 0.019 * u * u - 0.014 * v * v - 0.007 * v,
  ];
  const primitives = [];
  for (const line of [false, true]) {
    const vertices = [],
      normals = [];
    const pt = (u, v) =>
      line
        ? [
            s * u * 0.084,
            0.009 * u * u + 0.004 * v - 0.007,
            0.017 - 0.034 * u - 0.017 * u * u,
          ]
        : point(u, v * Math.sqrt(Math.max(0, 1 - u * u)));
    const at = (i, j) => pt(i / 16 - 1, j / 8 - 1);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 16; j++) {
        for (const [x, y] of [
          [i, j],
          [i + 1, j],
          [i, j + 1],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ]) {
          vertices.push(...at(s < 0 ? 32 - x : x, y));
          normals.push(
            ...vec(0.42 * s + 0.35 * (x / 16 - 1), 0.3 * (y / 8 - 1), 1)
              .normalize()
              .toArray(),
          );
        }
      }
    primitives.push({
      attributes: {
        POSITION: attr(vertices, "VEC3", true, 34962),
        NORMAL: attr(normals, "VEC3", false, 34962),
      },
      material: line ? lineMat : lidMat,
    });
  }
  const index = d.meshes.push({ name: "Eyelid" + s, primitives }) - 1;
  const inverse = q(35).invert();
  const node =
    d.nodes.push({
      name: "Lid" + s,
      mesh: index,
      translation: origin.sub(pos(35)).applyQuaternion(inverse).toArray(),
      rotation: inverse.toArray(),
      scale: [0.001, 0.001, 0.001],
    }) - 1;
  d.nodes[35].children.push(node);
  lids.push(node);
}
const rest = nodes.map((_, i) => q(i));
const axis = (i, j) => pos(j).sub(pos(i)).normalize();
function clip(name, duration, pose) {
  const count = Math.ceil(duration * 24);
  const times = Array.from(
    { length: count + 1 },
    (_, i) => (i * duration) / count,
  );
  const data = new Map();
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      p = 2 * PI * t,
      e = sin(PI * t) ** 2;
    const track = (node, path, values) => {
      const key = node + path;
      if (!data.has(key)) data.set(key, { node, path, values: [] });
      data.get(key).values.push(...values);
    };
    const rotation = (node, quat) => track(node, "rotation", quat.toArray());
    const state = {
      nod: 0,
      turn: 0,
      tilt: 0,
      lift: 0,
      reach: 0,
      bend: 0,
      twist: 0,
      jump: 0,
      blink: 0,
      ears: 0,
      smile: 0,
    };
    pose(state, { t, p, e, track });
    const a = state;
    for (const lid of lids) {
      const k = 0.001 + 0.999 * smooth(a.blink, 0.04, 0.36);
      track(lid, "scale", [k, 0.001 + 0.999 * a.blink, k]);
    }
    track(65, "weights", [
      0.19 * a.blink,
      a.ears,
      a.smile,
      name === "Idle" ? sin(p) : 0,
    ]);
    track(
      hips,
      "translation",
      nodes[hips].position
        .clone()
        .add(vec(0, a.jump, 0))
        .toArray(),
    );
    rotation(hips, rot(0, a.twist).multiply(rest[hips]));
    const delta = rot(a.nod, a.turn, a.tilt);
    rotation(
      head,
      rest[36].clone().invert().multiply(delta).multiply(rest[head]),
    );
    for (const [arm, fore, hand] of armIds) {
      const s = arm === 32 ? 1 : -1;
      const [lift, reach, bend] =
        a.salute && s === 1 ? a.salute : [a.lift, a.reach, a.bend];
      const dir = (angle) =>
        vec(
          s * sin(angle),
          -cos(angle) * cos(reach),
          cos(angle) * sin(reach),
        ).normalize();
      const upper = new Quaternion().setFromUnitVectors(
        axis(arm, fore),
        dir(0.13 + lift),
      );
      const lower = new Quaternion().setFromUnitVectors(
        axis(fore, hand),
        dir(0.21 + lift + bend),
      );
      rotation(
        arm,
        rest[arm + 1].clone().invert().multiply(upper).multiply(rest[arm]),
      );
      rotation(
        fore,
        rest[arm]
          .clone()
          .invert()
          .multiply(upper.clone().invert())
          .multiply(lower)
          .multiply(rest[fore]),
      );
    }
    if (name === "FocusMode") {
      track(book, "scale", [1, 1, 1]);
      track(book, "translation", [0, 0.23 + 0.009 * sin(p), 0.315]);
      for (const leg of [4, 9])
        rotation(
          leg,
          rest[hips].clone().invert().multiply(rot(-1.08)).multiply(rest[leg]),
        );
    }
  }
  saveClip(name, times, data);
}
function saveClip(name, times, data) {
  const input = attr(times, "SCALAR", true);
  const channels = [],
    samplers = [];
  for (const { node, path, values } of data.values()) {
    const output = attr(
      values,
      path === "weights" ? "SCALAR" : path === "rotation" ? "VEC4" : "VEC3",
    );
    channels.push({ sampler: samplers.length, target: { node, path } });
    samplers.push({ input, output });
  }
  d.animations.push({ name, channels, samplers });
}
clip("Idle", 4, (a, { p, track }) => {
  a.nod = 0.025 * sin(p);
  a.turn = 0.055 * sin(p);
  a.tilt = 0.033 * sin(p);
  a.lift = 0.039 * sin(p);
  a.reach = 0.12 * sin(p);
  track(61, "scale", [
    1 + 0.014 * sin(p),
    1 + 0.065 * sin(p),
    1 + 0.02 * sin(p),
  ]);
});
clip("IdleBlink", 0.24, (a, { e }) => (a.blink = e));
clip("IdleFidget", 3.4, (a, { p, e }) => {
  a.turn = 0.63 * sin(p) * e;
  a.nod = -0.16 * e;
  a.blink = e ** 6;
  a.lift = 0.39 * e;
  a.reach = 0.36 * e;
});
clip("TouchReaction", 1.25, (a, { p, e }) => {
  a.tilt = 0.24 * e;
  a.nod = -0.13 * e;
  a.turn = 0.135 * sin(p);
  a.smile = e;
  a.blink = e ** 3;
  a.reach = 0.71 * e;
});
clip("TaskSuccess", 1.65, (a, { p, e }) => {
  a.lift = (1.02 + 0.25 * cos(4 * p)) * e;
  a.reach = 2.01 * e;
  a.bend = -0.37 * e;
  a.smile = e;
  a.nod = 0.09 * sin(3 * p) * e;
});
clip("StreakReward", 1.55, (a, { t, e }) => {
  a.jump = 0.14 * Math.max(0, 1 - ((t - 0.5) / 0.29) ** 2);
  a.salute = [0.73 * e, 2.03 * e, -0.92 * e];
  a.tilt = -0.1 * e;
  a.smile = e;
});
clip("LevelUp", 2, (a, { t, e }) => {
  a.twist = 2 * PI * t * t * (3 - 2 * t);
  a.lift = 1.13 * e;
  a.reach = 2.12 * e;
  a.bend = -0.48 * e;
  a.jump = 0.095 * e;
  a.smile = e;
});
clip("FocusMode", 4, (a, { p }) => {
  a.jump = 0.009;
  a.nod = 0.21 + 0.025 * sin(p);
  a.turn = 0.104 * sin(p);
  a.lift = -0.33;
  a.reach = 1.06;
});
clip("FocusComplete", 2.3, (a, { t, e }) => {
  const k = sin(PI * Math.min(1, t * 1.6)) ** 2;
  a.lift = 1.25 * k;
  a.reach = 2.13 * k;
  a.blink = k ** 4;
  a.nod = -0.14 * k + 0.22 * sin(PI * Math.max(0, (t - 0.59) / 0.41)) ** 2;
  a.smile = e;
});
clip("InspectGear", 3, (a, { t, e }) => {
  a.twist = 2 * PI * t * t * (3 - 2 * t);
  a.lift = 0.32 * e;
});
clip("BuySuccess", 1.95, (a, { p, t, e }) => {
  const k = Math.min(1, t * 5, (1 - t) * 5);
  a.reach = 1.35 * k;
  a.lift = -(0.63 + 0.31 * sin(p * 4)) * k;
  a.bend = -0.41 * k;
  a.smile = e;
  a.nod = 0.07 * sin(4 * p) * e;
});
clip("SadTired", 4, (a, { p }) => {
  a.nod = 0.225 + 0.045 * sin(p);
  a.tilt = -0.09;
  a.ears = 1;
  a.blink = 0.03 + 0.97 * Math.max(0, sin(p)) ** 8;
  a.lift = -0.06;
});
const jointView = d.bufferViews[d.accessors[3].bufferView];
bakeWorkout({
  nodes,
  coords,
  skin: d.skins[0],
  inverses: read(d.skins[0].inverseBindMatrices),
  weights: read(4),
  joints: bin.subarray(jointView.byteOffset),
  saveClip,
});
d.buffers[0].byteLength = size;
let json = JSON.stringify(d);
json += " ".repeat((4 - (Buffer.byteLength(json) % 4)) % 4);
const integer = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const text = Buffer.from(json);
fs.writeFileSync(
  process.argv[3],
  Buffer.concat([
    src.subarray(0, 8),
    integer(28 + text.length + size),
    integer(text.length),
    Buffer.from("JSON"),
    text,
    integer(size),
    Buffer.from("BIN\0"),
    ...chunks,
  ]),
);
