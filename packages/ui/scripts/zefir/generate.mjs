import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
const { sin, cos, PI: P } = Math,
  V = (...v) => new T.Vector3(...v);
const scene = new T.Scene(),
  bones = [],
  joints = {},
  batches = new Map();
function bone(name, parent, x, y, z) {
  const b = new T.Bone();
  b.name = name;
  b.position.set(x, y, z);
  if (parent) b.position.sub(joints[parent].getWorldPosition(V()));
  (joints[parent] || scene).add(b);
  joints[name] = b;
  bones.push(b);
}
bone("Root", null, 0, 0, 0);
bone("Hips", "Root", 0, 0.36, 0);
bone("Chest", "Hips", 0, 0.56, 0);
bone("Head", "Chest", 0, 0.94, 0);
bone("Jaw", "Head", 0, 1.066, 0.494);
bone("Book", "Root", 0, 0.65, 0.59);
const mat = (name, color, roughness = 0.55, map = null) =>
  new T.MeshStandardMaterial({
    name,
    color,
    roughness,
    map,
    side: T.DoubleSide,
  });
function texture(draw) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  draw(c.getContext("2d"));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const skin = mat(
  "Opal scales",
  0xffffff,
  0.47,
  texture((c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [u, col] of [
      [0, "#c4b5ea"],
      [0.32, "#e6defb"],
      [0.64, "#fbf2ff"],
      [1, "#c0b1e0"],
    ])
      g.addColorStop(u, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 22; j++)
      for (let i = -1; i <= 32; i++) {
        const x = 16 * i + 8 * (j % 2),
          y = 24 * j;
        c.beginPath();
        c.moveTo(x - 8, y);
        c.quadraticCurveTo(x, y + 24, x + 8, y);
        c.strokeStyle = "#8e71bf27";
        c.lineWidth = 2;
        c.stroke();
        c.translate(0, -2);
        c.strokeStyle = "#ffffff85";
        c.stroke();
        c.translate(0, 2);
      }
  }),
);
const iris = mat(
  "Lagoon iris",
  0xffffff,
  0.18,
  texture((c) => {
    let g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    for (const [n, col] of [
      [0, "#070c22"],
      [0.53, "#070c22"],
      [0.55, "#155f78"],
      [0.72, "#4ce3e7"],
      [0.88, "#1590a8"],
      [1, "#12213c"],
    ])
      g.addColorStop(n, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 390; i++) {
      c.save();
      c.translate(256, 256);
      c.rotate(i * 2.4);
      c.fillStyle = "#ffffff30";
      c.fillRect(144 + sin(i) * 12, 0, 35 + cos(i * 32) * 32, 2);
      c.restore();
    }
    g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#040425dd");
    g.addColorStop(0.8, "#04042500");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
  }),
);
const ivory = mat("Ivory", 0xffe5c1),
  pearl = mat("Pearl", 0xfffbf7),
  lav = mat("Lilac", 0xbda5eb),
  pink = mat("Rose", 0xffbdcf),
  dark = mat("Lashes", 0x241b39),
  mouth = mat("Plum", 0x692945),
  gem = mat("Moonstone", 0x71e9fc, 0.24),
  gold = mat("Gold", 0xffce74),
  cover = mat("Teal", 0x147382);
gem.emissive.set(0x245585);
const shine = mat("Catchlight", 0xffffff);
shine.emissive.set(0xffffff);
function put(g, m, b) {
  const a = [],
    w = [],
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v = u, k = 0] =
      typeof b === "function" ? b(V().fromBufferAttribute(p, i)) : [b];
    a.push(
      k === 1 ? 0 : bones.indexOf(joints[u]),
      k === 0 ? 0 : bones.indexOf(joints[v]),
      0,
      0,
    );
    w.push(1 - k, k, 0, 0);
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(a, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(w, 4));
  if (!batches.has(m)) batches.set(m, []);
  batches.get(m).push(g);
}
function ball(b, m, pos, size, rot = [0, 0, 0], n = 20) {
  const g = new T.SphereGeometry(1, n, Math.ceil(n * 0.7));
  g.scale(...size)
    .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
    .translate(...pos);
  put(g, m, b);
}
function grid(n, h, fn) {
  const a = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= h; i++)
    for (let j = 0; j <= n; j++) {
      const k = a.length / 3;
      a.push(...fn(j / n, i / h));
      uv.push(j / n, 1 - i / h);
      if (i * j) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  const g = new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
function tube(b, m, pts, r, n = 12, steps = 16, ridge = 0) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => V(...p))),
    f = curve.computeFrenetFrames(steps, false);
  const g = grid(n, steps, (u, v) => {
    const i = Math.round(v * steps),
      t = v * (r.length - 1),
      j = Math.min(Math.floor(t), r.length - 2);
    const radius =
      T.MathUtils.lerp(r[j], r[j + 1], t - j) * (1 + ridge * sin(v * P * 12));
    return curve
      .getPointAt(v)
      .addScaledVector(f.normals[i], radius * cos(u * 2 * P))
      .addScaledVector(f.binormals[i], radius * sin(u * 2 * P))
      .toArray();
  });
  put(g, m, b);
}
const blend = (a, b, y1, y2) => (p) => [
  a,
  b,
  T.MathUtils.clamp((p.y - y1) / (y2 - y1), 0, 1),
];
const body = blend("Hips", "Chest", 0.36, 0.68);
ball(body, skin, [0, 0.525, 0], [0.286, 0.417, 0.275], [], 40);
ball("Chest", skin, [0, 0.89, 0], [0.16, 0.21, 0.17]);
put(
  grid(32, 70, (u, v) => {
    const y = 0.944 - v * 0.759;
    const r = 0.282 * Math.sqrt(Math.max(0.31, 1 - ((y - 0.53) / 0.419) ** 2));
    const angle = (u - 0.5) * (1.42 + 0.25 * sin(v * P));
    return [
      (r + 0.006) * sin(angle),
      y - 0.025 * cos(angle * 1.93),
      (0.012 + r + 0.005 * sin(v * 14 * P)) * cos(angle),
    ];
  }),
  pearl,
  body,
);
const H = "Head";
ball(H, skin, [0, 1.31, 0], [0.524, 0.426, 0.44], [], 64);
ball(H, skin, [0, 1.134, 0.293], [0.336, 0.168, 0.218], [], 44);
ball(H, pearl, [0, 1.028, 0.345], [0.214, 0.084, 0.119]);
tube(
  H,
  mouth,
  [
    [-0.173, 1.097, 0.478],
    [-0.115, 1.081, 0.492],
    [0, 1.065, 0.497],
    [0.115, 1.081, 0.492],
    [0.173, 1.097, 0.478],
  ],
  [0, 0.006, 0.007, 0.006, 0],
);
ball("Jaw", mouth, [0, 1.066, 0.499], [0.095, 0.008, 0.013]);
ball("Jaw", pink, [0, 1.062, 0.505], [0.06, 0.003, 0.004]);
for (const s of [-1, 1]) {
  const side = s < 0 ? "R" : "L",
    A = "Arm" + side,
    F = "Forearm" + side,
    O = "Eye" + side,
    W = "Wing" + side,
    E = "Ear" + side,
    L = "Leg" + side;
  bone(A, "Chest", s * 0.193, 0.78, 0);
  bone(F, A, s * 0.324, 0.629, 0.056);
  bone(W, "Chest", s * 0.16, 0.76, -0.14);
  bone(E, H, s * 0.42, 1.39, 0);
  bone(L, "Hips", s * 0.158, 0.331, 0);
  bone("Foot" + side, L, s * 0.183, 0.11, 0);
  bone(O, H, s * 0.222, 1.309, 0.375);
  ball(
    L,
    skin,
    [s * 0.184, 0.223, 0],
    [0.138, 0.206, 0.16],
    [0, 0, s * 0.12],
    28,
  );
  ball("Foot" + side, skin, [s * 0.193, 0.085, 0.057], [0.132, 0.085, 0.176]);
  for (let i = -1; i <= 1; i++)
    ball(
      "Foot" + side,
      ivory,
      [s * 0.193 + i * 0.067, 0.038, 0.213 - Math.abs(i) * 0.022],
      [0.036, 0.037, 0.067],
      [0.14, 0, 0],
      12,
    );
  tube(
    blend(A, F, 0.72, 0.56),
    skin,
    [
      [s * 0.153, 0.79, 0],
      [s * 0.265, 0.727, 0.022],
      [s * 0.343, 0.61, 0.077],
      [s * 0.406, 0.497, 0.117],
    ],
    [0.063, 0.098, 0.085, 0.076, 0.04, 0],
    20,
    24,
  );
  for (let i = -1; i <= 1; i++)
    ball(
      F,
      ivory,
      [s * (0.399 + i * 0.031), 0.49, 0.117 - i * 0.014],
      [0.016, 0.035, 0.021],
      [0, 0, 0.29 * s],
      12,
    );
  tube(
    H,
    ivory,
    [
      [s * 0.295, 1.594, -0.008],
      [s * 0.35, 1.722, -0.035],
      [s * 0.335, 1.893, -0.084],
      [s * 0.308, 1.964, -0.103],
    ],
    [0.114, 0.097, 0.072, 0.052, 0.031, 0],
    28,
    54,
    0.045,
  );
  tube(
    E,
    lav,
    [
      [s * 0.394, 1.328, -0.018],
      [s * 0.517, 1.368, -0.08],
      [s * 0.604, 1.451, -0.166],
    ],
    [0.096, 0.094, 0.052, 0],
    18,
  );
  tube(
    E,
    pink,
    [
      [s * 0.44, 1.334, 0.055],
      [s * 0.509, 1.37, 0.008],
      [s * 0.582, 1.43, -0.116],
    ],
    [0.04, 0.048, 0],
  );
  for (let i = 0; i < 3; i++)
    tube(
      H,
      skin,
      [
        [s * 0.41, 1.255 - i * 0.087, 0],
        [s * (0.51 - i * 0.022), 1.23 - i * 0.086, -0.05],
        [s * (0.593 - i * 0.035), 1.26 - i * 0.106, -0.144],
      ],
      [0.089, 0.076, 0.04, 0],
    );
  ball(
    H,
    pink,
    [s * 0.08, 1.16, 0.507],
    [0.019, 0.009, 0.007],
    [0, 0, s * 0.52],
  );
  ball(
    H,
    mouth,
    [s * 0.08, 1.16, 0.512],
    [0.012, 0.006, 0.004],
    [0, 0, s * 0.52],
  );
  ball(
    H,
    pink,
    [s * 0.295, 1.154, 0.367],
    [0.045, 0.019, 0.017],
    [0, s * 0.66, 0],
  );
  ball(
    H,
    lav,
    [s * 0.221, 1.49, 0.352],
    [0.061, 0.015, 0.017],
    [0, s * 0.5, s * 0.04],
  );
  const eye = (x, y, z) => [
    s * 0.222 + x * cos(0.43) + s * z * sin(0.43),
    1.309 + y,
    0.375 + z * cos(0.43) - s * x * sin(0.43),
  ];
  bone("Lid" + side, H, s * 0.222, 1.309, 0.375);
  tube(
    "Lid" + side,
    dark,
    [
      eye(-0.12, 0.008, 0.002),
      eye(-0.068, -0.022, 0.018),
      eye(0, -0.032, 0.024),
      eye(0.068, -0.022, 0.018),
      eye(0.12, 0.008, 0.002),
    ],
    [0, 0.007, 0.009, 0.007, 0],
  );
  tube(
    O,
    dark,
    Array.from({ length: 11 }, (_, i) => {
      const angle = P * (0.05 + i * 0.089);
      return eye(0.135 * cos(angle), 0.15 * sin(angle), 0.018);
    }),
    [0, 0.008, 0.012, 0.011, 0.009, 0.006, 0],
    10,
    32,
  );
  ball(O, pearl, eye(0, 0, 0), [0.138, 0.153, 0.069], [0, s * 0.43, 0], 32);
  const g = grid(48, 12, (u, v) =>
    eye(
      0.105 * v * cos(2 * P * u - s * 0.0) - s * 0.023,
      0.127 * v * sin(2 * P * u),
      0.076 - 0.027 * v * v + s * 0.009 * v * cos(2 * P * u),
    ),
  );
  for (let i = 0; i < g.attributes.uv.count; i++) {
    const u = (i % 49) / 48,
      v = Math.floor(i / 49) / 12;
    g.attributes.uv.setXY(
      i,
      0.5 + 0.5 * v * cos(2 * P * u),
      0.5 + 0.5 * v * sin(2 * P * u),
    );
  }
  put(g, iris, O);
  ball(
    O,
    shine,
    eye(-0.041 - s * 0.018, 0.058, 0.076),
    [0.024, 0.026, 0.011],
    [0, 0.43 * s, 0],
    16,
  );
  ball(
    O,
    shine,
    eye(0.032 - s * 0.016, -0.057, 0.075),
    [0.009, 0.009, 0.005],
    [],
    12,
  );
  tube(
    O,
    dark,
    [
      eye(0.084 * s, 0.117, 0.018),
      eye(0.135 * s, 0.091, 0.015),
      eye(0.16 * s, 0.116, 0.01),
    ],
    [0.01, 0.012, 0],
  );
  // Fan panels share the same ribs.
  const wing = (x, y, z) => V(s * x, y, z);
  const peak = wing(0.401, 0.88, -0.246);
  const tip = [
    wing(0.194, 0.48, -0.19),
    wing(0.446, 0.498, -0.237),
    wing(0.63, 0.504, -0.243),
    wing(0.712, 0.458, -0.246),
  ];
  const rib = (j, t) =>
    peak
      .clone()
      .lerp(tip[j], t)
      .add(wing(0.039 * sin(P * t), 0.066 * sin(P * t), -0.023 * sin(P * t)));
  for (let j = 0; j < 3; j++) {
    put(
      grid(14, 18, (u, v) =>
        rib(j, v)
          .lerp(rib(j + 1, v), u)
          .add(
            wing(0, 0.102 * sin(P * u) * v, -0.039 * sin(P * u) * sin(P * v)),
          )
          .toArray(),
      ),
      pink,
      W,
    );
  }
  for (let j = 0; j < 4; j++)
    tube(
      W,
      lav,
      [peak.toArray(), rib(j, 0.5).toArray(), tip[j].toArray()],
      [0.025, 0.014, 0.004],
    );
  tube(
    W,
    skin,
    [[s * 0.129, 0.676, -0.105], [s * 0.265, 0.711, -0.193], peak.toArray()],
    [0.051, 0.039, 0.028],
  );
}
const jewel = new T.OctahedronGeometry(1);
jewel.scale(0.067, 0.124, 0.091).rotateX(-0.69).translate(0, 1.594, 0.316);
jewel.setIndex([...Array(24).keys()]);
put(jewel, gem, H);
for (let i = 0; i < 7; i++) {
  const t = 0.4 + i * 0.41;
  tube(
    H,
    lav,
    [
      [0, 1.31 + 0.37 * cos(t), 0.39 * sin(-t)],
      [0, 1.31 + 0.47 * cos(t), -0.493 * sin(t)],
      [0, 1.31 + 0.51 * cos(t + 0.11), -0.52 * sin(t + 0.11)],
    ],
    [0.072, 0.049, 0],
  );
}
const tail = [
  [0, 0.354, -0.113],
  [0.066, 0.242, -0.385],
  [0.215, 0.16, -0.683],
  [0.441, 0.186, -0.91],
  [0.559, 0.356, -1.021],
];
tail.forEach((p, i) => bone("Tail" + i, i ? "Tail" + (i - 1) : "Hips", ...p));
const tailBind = (p) => {
  const u = T.MathUtils.clamp((-p.z - 0.15) * 4.3, 0, 3.999),
    j = Math.floor(u);
  return ["Tail" + j, "Tail" + (j + 1), u - j];
};
tube(tailBind, skin, tail, [0.149, 0.128, 0.095, 0.072, 0.041, 0], 24, 40);
for (let i = 1; i <= 3; i++) {
  const [x, y, z] = tail[i];
  tube(
    tailBind,
    lav,
    [
      [x, y + 0.048, z],
      [x, y + 0.118, z - 0.018],
      [x, y + 0.166, z - 0.057],
    ],
    [0.052, 0.036, 0],
  );
}
for (const s of [-1, 1]) {
  const page = (m, y, w, h, d) =>
    put(
      new T.BoxGeometry(w, h, d)
        .rotateZ(0.3 * s)
        .rotateX(-0.55)
        .translate(0.118 * s, y, 0.59),
      m,
      "Book",
    );
  page(cover, 0.65, 0.26, 0.018, 0.32);
  page(ivory, 0.673, 0.246, 0.032, 0.305);
  page(gold, 0.638, 0.087, 0.006, 0.094);
}
ball("Book", gold, [0, 0.651, 0.59], [0.017, 0.022, 0.18], [-0.55, 0, 0]);
scene.updateMatrixWorld(true);
const skeleton = new T.Skeleton(bones);
for (const [material, parts] of batches) {
  const geo = mergeGeometries(parts);
  if (!material.map) geo.deleteAttribute("uv");
  const mesh = new T.SkinnedMesh(geo, material);
  mesh.name = material.name.replaceAll(" ", "_");
  mesh.bind(skeleton);
  scene.add(mesh);
}
joints.Book.scale.setScalar(0.0001);
for (const s of ["L", "R"]) joints["Lid" + s].scale.setScalar(0.001);
const clips = [];
// CLIPS
// Sample local transforms; each clip can be played on its own.
function animate(name, duration, pose) {
  const n = Math.ceil(duration * 24),
    times = Array.from({ length: n + 1 }, (_, i) => (duration * i) / n);
  const tracks = new Map();
  for (let i = 0; i <= n; i++) {
    const key = (b, channel, values) => {
      const id = b + "." + channel;
      if (!tracks.has(id)) tracks.set(id, []);
      tracks.get(id).push(...values);
    };
    const rot = (b, x = 0, y = 0, z = 0) =>
      key(
        b,
        "quaternion",
        new T.Quaternion().setFromEuler(new T.Euler(x, y, z, "YXZ")).toArray(),
      );
    const scale = (b, x, y, z) => key(b, "scale", [x, y, z]);
    const move = (b, x, y, z) =>
      key(
        b,
        "position",
        joints[b].position
          .clone()
          .add(V(x, y, z))
          .toArray(),
      );
    const t = i / n,
      phase = 2 * P * t,
      e = sin(P * t) ** 2;
    const wave = sin(phase);
    const blink = (k) => {
      for (const s of ["L", "R"]) {
        scale("Eye" + s, 1, 1 - 0.993 * k, 1 - 0.999 * k ** 5);
        scale(
          "Lid" + s,
          0.001 + 0.999 * k ** 4,
          0.001 + 0.999 * k ** 4,
          0.001 + 0.999 * k ** 4,
        );
      }
    };
    const paws = (lift, pitch = 0, bend = 0) => {
      for (const s of [-1, 1]) {
        const side = s === 1 ? "L" : "R";
        rot("Arm" + side, pitch, -s * 0.64 * lift, s * lift);
        rot("Forearm" + side, 0, 0, s * bend);
      }
    };
    const smile = (k) => scale("Jaw", 1, 1 + 5 * k, 1);
    const wings = (k) => {
      rot("WingL", 0, k, k * 0.45);
      rot("WingR", 0, -k, -k * 0.45);
    };
    for (let j = 0; j < 5; j++)
      rot(
        "Tail" + j,
        0,
        (0.045 + 0.021 * j) * sin(phase - j * 0.59) * (name === "Idle" ? 1 : e),
      );
    pose({ t, phase, e, wave, rot, move, scale, paws, blink, smile, wings });
  }
  clips.push(
    new T.AnimationClip(
      name,
      duration,
      [...tracks].map(([id, values]) => {
        const Type = id.endsWith("quaternion")
          ? T.QuaternionKeyframeTrack
          : T.VectorKeyframeTrack;
        return new Type(id, times, values);
      }),
    ),
  );
}
animate("Idle", 4, ({ wave, phase, rot, scale, wings }) => {
  scale("Chest", 1 + 0.014 * wave, 1 + 0.037 * wave, 1 + 0.035 * wave);
  rot("Head", 0.023 * wave, 0.048 * sin(phase), 0.034 * sin(phase));
  wings(0.085 * wave);
});
animate("IdleBlink", 0.23, ({ e, blink }) => blink(e));
animate("IdleFidget", 3.4, ({ rot, wave, e, blink, smile, paws }) => {
  rot("Head", -0.23 * e, 0.69 * wave * e, 0.09 * wave);
  blink(e ** 6);
  smile(e ** 3);
  paws(0.34 * e, -0.39 * e);
});
animate("TouchReaction", 1.25, ({ e, rot, blink, smile, wings, wave }) => {
  rot("Head", -0.14 * e, 0.13 * wave, 0.27 * e);
  blink(e ** 3);
  smile(e);
  wings(0.42 * wave);
});
animate("TaskSuccess", 1.65, ({ e, phase, paws, smile, wings, rot }) => {
  paws(e * (1.04 + 0.23 * cos(phase * 4)), -0.36 * e);
  smile(e);
  wings(0.39 * sin(phase * 3));
  rot("Head", 0.12 * e * sin(phase * 3));
});
animate("StreakReward", 1.55, ({ t, e, rot, move, wings, smile }) => {
  const leap = Math.max(0, 1 - ((t - 0.5) / 0.29) ** 2);
  move("Root", 0, 0.24 * leap, 0);
  rot("ArmL", -0.25 * e, -0.89 * e, 1.14 * e);
  rot("ForearmL", 0, 0, 0.61 * e);
  rot("Head", 0, 0, -0.12 * e);
  smile(e);
  wings(0.65 * e);
});
animate("LevelUp", 2, ({ e, t, rot, move, paws, wings, smile }) => {
  rot("Root", 0, 2 * P * t * t * (3 - 2 * t));
  move("Root", 0, 0.18 * e, 0);
  paws(1.22 * e, -0.48 * e);
  wings(0.58 * e);
  smile(e);
});
animate("FocusMode", 4, ({ move, rot, scale, paws, wave }) => {
  scale("Book", 1, 1, 1);
  move("Book", 0, -0.153 + 0.017 * wave, 0);
  move("Hips", 0, -0.081, 0);
  for (const s of ["L", "R"]) {
    rot("Leg" + s, -1.19);
    rot("Foot" + s, 0.56);
  }
  rot("Head", 0.286 + 0.018 * wave, 0.119 * wave);
  paws(-0.31, -1.14);
});
animate("FocusComplete", 2.3, ({ t, e, paws, rot, blink, smile }) => {
  const k = sin(P * Math.min(1, t * 1.6)) ** 2;
  paws(1.12 * k, -0.38 * k);
  rot("Head", -0.15 * k + 0.26 * sin(P * Math.max(0, (t - 0.59) / 0.41)) ** 2);
  blink(k ** 4);
  smile(e);
});
animate("InspectGear", 3, ({ t, rot, paws, e }) => {
  rot("Root", 0, 2 * P * t * t * (3 - 2 * t));
  paws(0.22 * e);
});
animate("BuySuccess", 1.95, ({ t, rot, smile, phase, e }) => {
  const k = Math.min(1, t * 5, (1 - t) * 5);
  for (const s of [-1, 1]) {
    const side = s > 0 ? "L" : "R";
    rot("Arm" + side, -1.45 * k, 0, -s * (0.56 + 0.37 * sin(phase * 4)) * k);
    rot("Forearm" + side, 0, 0, -s * 0.29 * k);
  }
  smile(e);
  rot("Head", 0.085 * sin(phase * 4) * e);
});
animate("SadTired", 4, ({ wave, rot, scale, blink, wings }) => {
  rot("Head", 0.26 + 0.048 * wave, 0, -0.105);
  rot("EarL", 0, 0, -0.76);
  rot("EarR", 0, 0, 0.76);
  scale("Chest", 1, 1 + 0.036 * wave, 1 + 0.046 * wave);
  blink(0.36 + 0.12 * wave);
  wings(-0.43);
});
export async function generate() {
  return new GLTFExporter().parseAsync(scene, {
    binary: true,
    animations: clips,
  });
}
