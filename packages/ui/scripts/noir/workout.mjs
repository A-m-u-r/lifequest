import { Matrix4, Quaternion, Vector3 } from "three";
const V = (...v) => new Vector3(...v);
const { PI, cos } = Math;
const turn = (axis, x) => new Quaternion().setFromAxisAngle(axis, x);
const pitch = (x) => turn(V(1, 0, 0), x);
const roll = (x) => turn(V(0, 1, 0), x);
const ease = (t) => (1 - cos(PI * Math.min(1, Math.max(0, t)))) / 2;
// Analytic two-link IK. Noir has short, rounded legs and an oversized head.
// Extend the segments proportionally if a planted paw is beyond reach.
function elbow(a, b, pole, length) {
  const axis = b.clone().sub(a).normalize();
  const normal = pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  return a
    .clone()
    .lerp(b, 0.5)
    .addScaledVector(
      normal,
      Math.sqrt(Math.max(0.000025, length ** 2 - a.distanceToSquared(b) / 4)),
    );
}
export function bakeWorkout({
  nodes,
  coords,
  skin,
  inverses,
  weights,
  joints,
  saveClip,
}) {
  const hips = 64,
    spine = 63,
    head = 35;
  const rest = nodes.map((n) => n.getWorldQuaternion(new Quaternion()));
  const bind = nodes.map((n) => n.getWorldPosition(V()));
  const origin = nodes.map((n) => n.position.clone());
  const local = nodes.map((n) => n.quaternion.clone());
  const world = (i) => nodes[i].getWorldPosition(V());
  const orient = (i, rotation) => {
    const parent = nodes[i].parent.getWorldQuaternion(new Quaternion());
    nodes[i].quaternion.copy(
      parent.invert().multiply(rotation).multiply(rest[i]),
    );
  };
  const place = (i, p) =>
    nodes[i].position.copy(nodes[i].parent.worldToLocal(p.clone()));
  function link(i, j, target) {
    const dir = target.clone().sub(world(i)).normalize();
    const delta = new Quaternion().setFromUnitVectors(
      bind[j].clone().sub(bind[i]).normalize(),
      dir,
    );
    orient(i, delta);
    place(j, target);
  }
  const inverse = skin.joints.map((_, i) =>
    new Matrix4().fromArray(inverses, i * 16),
  );
  const matrix = inverse.map(() => new Matrix4());
  // Measure the actual deformed paw pads, not the joint pivot at their centre.
  const group = skin.joints.map((id) =>
    id <= 2
      ? 2
      : id === 3
        ? 3
        : id <= 7 && id >= 5
          ? 7
          : id === 8
            ? 8
            : id >= 10 && id <= 30
              ? 30
              : id === 31
                ? 31
                : id >= 37 && id <= 57
                  ? 57
                  : id === 58
                    ? 58
                    : 0,
  );
  function floor() {
    nodes[66].updateMatrixWorld(true);
    skin.joints.forEach((id, j) =>
      matrix[j].multiplyMatrices(nodes[id].matrixWorld, inverse[j]),
    );
    const low = Array(66).fill(Infinity);
    for (let i = 0, j = 0; i < coords.length; i += 3, j += 4) {
      let y = 0,
        g = 0,
        w = 0;
      for (let k = j; k < j + 4; k++) {
        if (!weights[k]) continue;
        const m = matrix[joints[k]].elements;
        y +=
          weights[k] *
          (m[1] * coords[i] +
            m[5] * coords[i + 1] +
            m[9] * coords[i + 2] +
            m[13]);
        if (weights[k] > w) {
          w = weights[k];
          g = group[joints[k]];
        }
      }
      if ((g === 2 || g === 7) && coords[i + 1] > 0.035 && coords[i + 2] < 0.05)
        g++;
      low[g] = Math.min(y, low[g]);
    }
    return low;
  }
  const tracks = new Map();
  const times = Array.from({ length: 391 }, (_, i) => i / 30);
  const key = (node, path, values) => {
    const id = node + path;
    if (!tracks.has(id)) tracks.set(id, { node, path, values: [] });
    const data = tracks.get(id).values;
    if (
      path === "rotation" &&
      data.length &&
      values.reduce((sum, x, j) => sum + x * data[data.length - 4 + j], 0) < 0
    )
      values = values.map((x) => -x);
    data.push(...values);
  };
  const animated = [64, 63, 35, 32, 31, 30, 59, 58, 57, 4, 3, 2, 9, 8, 7];
  for (let f = 0; f <= 390; f++) {
    for (const i of animated) {
      nodes[i].position.copy(origin[i]);
      nodes[i].quaternion.copy(local[i]);
    }
    const plank = f < 60,
      nordic = f >= 240 && f < 360,
      hold = f >= 360;
    const wide = f < 120,
      diamond = f >= 120 && f < 180,
      cross = f >= 180 && f < 240;
    const lean = ease((f - 240) / 60) - ease((f - 300) / 60);
    const dip = f <= 30 ? ease(f / 30) : 1 - 2 * ease((f - 30) / 30);
    const down = hold ? 1 : ease((f % 60) / 30);
    const angle = nordic
      ? -0.63 * lean
      : plank
        ? 1.36
        : hold
          ? 1.49
          : 0.99 + 0.33 * down;
    const torso = pitch(angle);
    const twist = plank ? -0.74 * dip : 0;
    const pelvis = torso.clone().multiply(roll(twist));
    const root = nordic
      ? V(0, 0.064, 0).add(V(0, 0.108, 0).applyQuaternion(torso))
      : plank
        ? V(0, 0.182, -0.166)
        : hold
          ? V(0, 0.192, -0.166)
          : V(0, 0.193 - 0.005 * down, -0.116);
    nodes[hips].position.copy(root);
    orient(hips, pelvis);
    orient(spine, torso);
    orient(head, pitch(nordic ? angle : angle - (hold ? 1.24 : 0.87)));
    const offsets = Array(66).fill(0);
    const arms = [32, 59],
      legs = [4, 9];
    const contacts = [30, 57];
    if (plank) contacts.push(31, 58);
    if (nordic) contacts.length = 0;
    contacts.push(2, 7);
    function solve() {
      for (const [i, s] of [
        [0, 1],
        [1, -1],
      ]) {
        const arm = arms[i],
          fore = arm - 1,
          hand = arm - 2;
        const shoulder = world(arm);
        const wrist = nordic
          ? root.clone().add(V(0.18 * s, 0.064, 0.107).applyQuaternion(torso))
          : V(
              (plank ? 0.157 : wide ? 0.223 : diamond ? 0.068 : 0.17) * s,
              0.038 + offsets[hand],
              plank ? 0.15 : 0.054,
            );
        const mid = plank
          ? V(0.157 * s, 0.044 + offsets[fore], 0.055)
          : elbow(shoulder, wrist, V(s, 0, -0.76), nordic ? 0.09 : 0.124);
        link(arm, fore, mid);
        link(fore, hand, wrist);
        const palm = V(
          nordic ? -0.78 * s : diamond ? -0.51 * s : 0.12 * s,
          nordic ? 0.35 : 0,
          1,
        ).normalize();
        orient(
          hand,
          new Quaternion().setFromUnitVectors(
            V(0.74 * s, -0.45, 0.58).normalize(),
            palm,
          ),
        );
        const leg = legs[i],
          knee = leg - 1,
          foot = leg - 2;
        const ankle = cross
          ? V(-s * 0.023, 0.158 + 0.017 * s, -0.251)
          : V(
              s * (wide && !plank ? 0.047 : 0.095),
              0.052 + offsets[foot],
              nordic ? -0.094 : plank || hold ? -0.33 : -0.27,
            );
        const kneePos =
          plank || hold
            ? elbow(world(leg), ankle, V(0, -1, 0), 0.094)
            : V(
                s * (wide ? 0.164 : cross ? 0.076 : 0.104),
                0.055 + offsets[foot],
                nordic ? 0 : cross ? -0.207 : -0.184,
              );
        link(leg, knee, kneePos);
        link(knee, foot, ankle);
        orient(foot, pitch(plank || hold ? 1.26 : cross ? 2.54 : 2.98));
      }
    }
    for (let pass = 0; pass < 8; pass++) {
      solve();
      const low = floor();
      for (const foot of [2, 7]) low[foot] = Math.min(low[foot], low[foot + 1]);
      for (const id of contacts) offsets[id] += 0.85 * (0.0008 - low[id]);
    }

    for (const id of animated) {
      key(id, "rotation", nodes[id].quaternion.toArray());
      if (id !== head && id !== spine)
        key(id, "translation", nodes[id].position.toArray());
    }
  }
  // Blend the changes of support into the next pose before each camera cut.
  for (const [cut, span] of [
    [60, 6],
    [120, 5],
    [180, 6],
    [240, 10],
    [360, 9],
  ]) {
    for (const { path, values } of tracks.values()) {
      const Type = path === "rotation" ? Quaternion : Vector3;
      const stride = path === "rotation" ? 4 : 3;
      const start = new Type().fromArray(values, (cut - span) * stride);
      const end = new Type().fromArray(values, cut * stride);
      for (let step = 1; step < span; step++) {
        const t = ease(step / span);
        const value =
          path === "rotation"
            ? start.clone().slerp(end, t)
            : start.clone().lerp(end, t);
        value.toArray(values, (cut - span + step) * stride);
      }
    }
  }
  const heights = tracks.get(hips + "translation").values;
  for (let f = 0; f <= 390; f++) {
    for (const { node, path, values } of tracks.values()) {
      if (path === "rotation") nodes[node].quaternion.fromArray(values, f * 4);
      else nodes[node].position.fromArray(values, f * 3);
    }
    const y = Math.min(...floor());
    if (!Number.isFinite(y)) throw Error("Invalid pose " + f);

    heights[f * 3 + 1] += 0.0006 - y;
  }
  // Account for quaternion interpolation between frames during fast transitions.
  function sample(frame, t) {
    for (const { node, path, values } of tracks.values()) {
      const q = path === "rotation";
      const target = q ? nodes[node].quaternion : nodes[node].position;
      const stride = q ? 4 : 3;
      target.fromArray(values, frame * stride);
      const end = target.clone().fromArray(values, (frame + 1) * stride);
      if (q) target.slerp(end, t);
      else target.lerp(end, t);
    }
    return Math.min(...floor());
  }
  for (let frame = 0; frame < 390; frame++) {
    for (const t of [0.25, 0.5, 0.75]) {
      const y = sample(frame, t);
      if (y < 0) {
        heights[frame * 3 + 1] += 0.0001 - y;
        heights[frame * 3 + 4] += 0.0001 - y;
      }
    }
  }
  saveClip("Workout", times, tracks);
}
