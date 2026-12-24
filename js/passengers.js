import * as THREE from 'three';
import { mesh, reduced } from './kit.js';
import { surface, blend, capsule } from './hands.js';
import { words } from './sign.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ball = (x, y, z, cx, cy, cz, rx, ry = rx, rz = rx) => (Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz);
const stick = (x, y, z, a, b, ra, rb = ra) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - ra - (rb - ra) * t;
};
const join = (k, ...parts) => parts.reduce((a, b) => blend(a, b, k));

export const cast = {
  cloud: {
    name: 'Cloud', color: '#fdfbff', low: '#b9cdf0', hand: '#ffffff', cheek: '#ffb7c5', eye: 'sleepy', face: [1.62, 0.34], shoulder: [1.42, 1.35], high: 3,
    body: (x, y, z) => join(0.16, ball(x, y, z, 0, 1.15, 0, 1.45, 1.1, 1.05), ball(x, y, z, -1.05, 0.95, 0.05, 0.85), ball(x, y, z, 1.05, 0.95, 0.05, 0.85), ball(x, y, z, -0.62, 1.95, -0.05, 0.82), ball(x, y, z, 0.42, 2.2, -0.05, 0.92), ball(x, y, z, 1.02, 1.72, -0.1, 0.62), ball(x, y, z, 0, 0.62, 0.35, 0.95, 0.62, 0.8))
  },
  drop: {
    name: 'Drop', color: '#6cc5f4', low: '#3b8fe0', hand: '#c9efff', cheek: '#ff9fb4', eye: 'wide', face: [1.4, 0.36], shoulder: [1.1, 1.05], high: 3.4,
    body: (x, y, z) => join(0.3, ball(x, y, z, 0, 1.12, 0, 1.22, 1.12, 1.12), stick(x, y, z, [0, 1.75, 0], [0.12, 2.75, 0], 0.72, 0.2), stick(x, y, z, [0.12, 2.75, 0], [0.42, 3.1, 0], 0.2, 0.12))
  },
  sprout: {
    name: 'Sprout', color: '#fff0cf', low: '#e3b98a', hand: '#fff8e6', cheek: '#ff9c8a', eye: 'dot', face: [1.78, 0.32], shoulder: [0.98, 1.3], high: 3.6,
    body: (x, y, z) => join(0.25, ball(x, y, z, 0, 0.95, 0, 1.1, 0.98, 1), ball(x, y, z, 0, 1.75, 0, 0.92, 0.95, 0.86)),
    extra(group) {
      const green = new THREE.MeshStandardMaterial({ color: '#6fbf5a', roughness: 0.7, side: THREE.DoubleSide });
      group.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.6, 12), green, 0, 2.9, 0));
      [-1, 1].forEach(side => { const leaf = mesh(new THREE.SphereGeometry(1, 28, 16), green, side * 0.5, 3.35, 0); leaf.scale.set(0.58, 0.1, 0.34); leaf.rotation.z = side * 0.5; group.add(leaf); });
    }
  },
  moon: {
    name: 'Moon', color: '#d9c8f7', low: '#a58bd8', hand: '#f1e8ff', cheek: '#ff9ec4', eye: 'calm', face: [1.55, 0.4], shoulder: [1.34, 1.2], high: 3,
    body: (x, y, z) => {
      const round = ball(x, y, z, 0, 1.45, 0, 1.45, 1.42, 1.3);
      const dents = Math.min(ball(x, y, z, -0.75, 2.45, 0.95, 0.34), ball(x, y, z, 0.88, 2.2, 0.92, 0.22), ball(x, y, z, 0.35, 2.75, 0.62, 0.2), ball(x, y, z, 1.12, 0.8, 0.86, 0.26));
      return -blend(-round, dents, 0.08);
    }
  },
  bloom: {
    name: 'Bloom', color: '#ffb3c7', low: '#ee7fa3', hand: '#ffe3ea', cheek: '#ff6d8f', eye: 'dot', face: [1.72, 0.3], shoulder: [0.92, 1.18], high: 3.8,
    body: (x, y, z) => {
      const a = Math.atan2(x, y - 1.95), r = Math.hypot(x, y - 1.95), petal = 0.92 + 0.62 * Math.sqrt(Math.abs(Math.cos(a * 2.5)));
      const ruff = Math.max(r - petal, Math.abs(z + 0.22) - 0.16) * 0.7 - 0.08;
      return join(0.14, ball(x, y, z, 0, 0.88, 0, 0.98, 0.92, 0.92), ball(x, y, z, 0, 1.92, 0.08, 0.9, 0.86, 0.82), ruff);
    }
  },
  pebble: {
    name: 'Pebble', color: '#7d8798', low: '#4e5669', hand: '#c8d0dd', cheek: '#ff9d8c', eye: 'wide', face: [0.98, 0.34], shoulder: [1.12, 0.74], high: 2.1,
    body: (x, y, z) => ball(x, y, z, 0, 0.92, 0, 1.3, 0.95, 1.05) + Math.sin(x * 2.1 + 1) * Math.sin(y * 2.7) * 0.05,
    extra(group) {
      const moss = new THREE.MeshStandardMaterial({ color: '#7fbf63', roughness: 1 });
      [[0, 1.84, 0, 0.62], [-0.42, 1.76, 0.12, 0.42], [0.44, 1.74, 0.06, 0.4]].forEach(([x, y, z, r]) => { const o = mesh(new THREE.SphereGeometry(r, 24, 16), moss, x, y, z); o.scale.y = 0.34; group.add(o); });
    }
  }
};

const fingers = [-0.21, -0.07, 0.07, 0.21];
const flat = (x, y, z) => {
  let d = blend(ball(x, y, z, 0, 0.16, 0, 0.32, 0.32, 0.16), stick(x, y, z, [-0.18, 0.06, 0.02], [-0.47, 0.32, 0.05], 0.1, 0.085), 0.05);
  fingers.forEach((f, i) => { d = blend(d, stick(x, y, z, [f, 0.3, 0], [f * 1.24, 0.72 - Math.abs(f) * 0.42, 0], 0.092, 0.08), 0.022); });
  return d * 0.85;
};
const point = (x, y, z) => {
  let d = blend(ball(x, y, z, 0, 0.16, 0, 0.33, 0.33, 0.2), stick(x, y, z, [-0.1, 0.12, 0.16], [0.12, 0.2, 0.2], 0.1), 0.05);
  d = blend(d, stick(x, y, z, [-0.16, 0.3, 0.02], [-0.18, 0.84, 0.02], 0.1, 0.085), 0.03);
  [-0.02, 0.11, 0.24].forEach(f => { d = blend(d, stick(x, y, z, [f, 0.36, 0.04], [f, 0.22, 0.2], 0.095), 0.03); });
  return d * 0.85;
};
const shapes = {};
const hands = () => shapes.flat ? shapes : Object.assign(shapes, { flat: surface(flat, 0.035, [-0.66, -0.28, -0.3], [38, 34, 20]), point: surface(point, 0.035, [-0.5, -0.28, -0.32], [32, 36, 22]) });
const turns = { Hello: ['flat', 0.18, -0.42], Good: ['flat', 0.5, 0.75], Think: ['point', 0.75, 0.95], Me: ['point', 1.25, 1.5] };

function front(body, x, y) { let z = 3; for (let i = 0; i < 70; i++) z -= body(x, y, z) * 0.7; return z; }

export function createPassenger(kind, scale = 1) {
  const who = cast[kind], group = new THREE.Group(), torso = new THREE.Group(), geometry = shapes[kind] ??= surface(who.body, 0.075, [-2.1, -0.25, -1.55], [56, Math.ceil((who.high + 0.6) / 0.075), 42]);
  if (!geometry.attributes.color) {
    const p = geometry.attributes.position, colors = [], a = new THREE.Color(who.color), b = new THREE.Color(who.low), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, THREE.MathUtils.smoothstep(p.getY(i), -0.2, 1.7)); if (kind === 'bloom') { const far = Math.hypot(p.getX(i), p.getY(i) - 1.95); if (far > 0.8 && p.getZ(i) < 0.3 && p.getY(i) > 1) c.lerp(new THREE.Color('#ff7fa6'), THREE.MathUtils.smoothstep(1.55 - far, 0, 0.7) * 0.75).lerp(new THREE.Color('#fff0f4'), THREE.MathUtils.smoothstep(far, 1.05, 1.5) * 0.7); } colors.push(c.r, c.g, c.b); }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  const soft = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5, ...extra });
  torso.add(mesh(geometry, soft('#fff', { vertexColors: true })));
  who.extra?.(torso);
  const ink = new THREE.MeshStandardMaterial({ color: '#2a2130', roughness: 0.25 }), glow = new THREE.MeshBasicMaterial({ color: '#fff' }), blush = new THREE.MeshStandardMaterial({ color: who.cheek, roughness: 0.9, transparent: true, opacity: 0.75 });
  const [eyeY, gap] = who.face, lids = [];
  [-1, 1].forEach(side => {
    const x = side * gap, eye = new THREE.Group();
    eye.position.set(x, eyeY, Math.max(front(who.body, x, eyeY), front(who.body, x - 0.1, eyeY), front(who.body, x + 0.1, eyeY)) + 0.012);
    eye.rotation.y = side * 0.22;
    if (who.eye === 'sleepy' || who.eye === 'calm') {
      const arc = mesh(new THREE.TorusGeometry(0.13, 0.034, 10, 24, Math.PI), ink);
      arc.rotation.z = who.eye === 'sleepy' ? Math.PI : 0;
      eye.add(arc);
    } else {
      const big = who.eye === 'wide' ? 1.35 : 1, dot = mesh(new THREE.SphereGeometry(1, 24, 18), ink);
      dot.scale.set(0.095 * big, 0.135 * big, 0.05);
      const shine = mesh(new THREE.SphereGeometry(0.034 * big, 12, 10), glow, 0.032 * big, 0.055 * big, 0.045);
      eye.add(dot, shine);
      lids.push(eye);
    }
    const cheek = mesh(new THREE.SphereGeometry(1, 20, 14), blush), cx = side * (gap + 0.24), cy = eyeY - 0.25;
    cheek.position.set(cx, cy, front(who.body, cx, cy) - 0.02);
    cheek.scale.set(0.15, 0.095, 0.04);
    cheek.rotation.y = side * 0.4;
    cheek.castShadow = false;
    torso.add(eye, cheek);
    const foot = mesh(new THREE.SphereGeometry(1, 24, 16), soft(who.low), side * 0.5, 0.05, 0.92);
    foot.scale.set(0.34, 0.27, 0.44);
    group.add(foot);
  });
  const smile = mesh(new THREE.TorusGeometry(0.11, 0.026, 10, 22, Math.PI * 0.8), ink, 0, eyeY - 0.12, front(who.body, 0, eyeY - 0.2) + 0.01);
  smile.rotation.z = Math.PI * 1.1;
  torso.add(smile);
  group.add(torso);

  const skin = soft(who.hand, { emissive: who.hand, emissiveIntensity: 0.12 }), sleeve = soft(who.color), arms = [-1, 1].map(side => {
    const arm = mesh(new THREE.CapsuleGeometry(0.17, 1, 8, 18), sleeve), hand = new THREE.Group(), poses = {};
    ['flat', 'point'].forEach(name => { poses[name] = mesh(hands()[name], skin); poses[name].visible = name === 'flat'; hand.add(poses[name]); });
    hand.scale.set(-side * 1.15, 1.15, 1.15);
    group.add(arm, hand);
    return { side, arm, hand, poses, at: V(), tilt: 2.9, pose: 'flat' };
  });
  const from = V(...[who.shoulder[0] * 0.86, who.shoulder[1], 0.35]), up = V(0, 1, 0), way = V(), goal = V();
  const lapAt = side => goal.set(side * 0.62, 0.62, front(who.body, 0.62, 0.62) + 0.16);
  arms.forEach(a => a.at.copy(lapAt(a.side)));
  function place(a) {
    const root = V(a.side * from.x, from.y, from.z);
    way.copy(a.at).sub(root);
    const long = way.length();
    a.arm.position.copy(root).addScaledVector(way, 0.5);
    a.arm.quaternion.setFromUnitVectors(up, way.normalize());
    a.arm.scale.y = long / 1.17;
    a.hand.position.copy(a.at);
    a.hand.rotation.set(a.tilt > 2 ? 0.5 : 0, 0, -a.side * a.tilt);
  }
  const path = (word, t) => {
    const list = words[word].path, f = Math.min(0.9999, Math.max(0, t)) * (list.length - 1), i = Math.floor(f), p = list[i].map((v, k) => v + (list[i + 1][k] - v) * (f - i));
    const sign = words[word].word, x = p[0] * 1.28 + (who.shoulder[0] - 0.95) * 0.55 + (sign === 'Think' ? 0.42 : 0), y = eyeY + p[1] * 1.3 - (sign === 'Think' ? 0.25 : sign === 'Good' ? 0.22 : 0);
    return goal.set(x, y, Math.max(0.75, front(who.body, x, y) + 0.32));
  };
  const seed = Math.random() * 9;
  let word = -1, clock = 0, look = 0, wish = 0, hop = 0, wait = 0;
  const say = (index, delay = 0) => { word = index; clock = -delay; };
  function update(dt, time) {
    const t = reduced ? 1 : time + seed, a = arms[1];
    clock += dt;
    torso.scale.set(1 - Math.sin(t * 2) * 0.006, 1 + Math.sin(t * 2) * 0.012, 1);
    lids.forEach(eye => { eye.scale.y = t % 4.1 < 0.13 && !reduced ? 0.1 : 1; });
    if (wait > 0) wait -= dt; else hop = Math.max(0, hop - dt * 1.7);
    group.position.y = group.userData.y + (reduced || wait > 0 ? 0 : Math.abs(Math.sin(hop * Math.PI * 2)) * 0.42 * hop);
    look += (wish - look) * Math.min(1, dt * 3);
    group.rotation.y = group.userData.face + look;
    const active = word >= 0 && clock > 0;
    let k = 0;
    if (active) {
      const [pose, a0, a1] = turns[words[word].word], lift = 0.42, stroke = 0.95, hold = 0.5, end = lift + stroke + hold + 0.45, move = THREE.MathUtils.clamp((clock - lift) / stroke, 0, 1);
      k = clock < lift ? clock / lift : clock > end - 0.45 ? Math.max(0, (end - clock) / 0.45) : 1;
      k = k * k * (3 - 2 * k);
      if (k > 0.15 && a.pose !== pose) { a.poses[a.pose].visible = false; a.pose = pose; a.poses[pose].visible = true; }
      const spot = path(word, move).clone();
      a.at.copy(lapAt(1)).lerp(spot, k);
      a.at.z += Math.sin(k * Math.PI) * 0.35;
      a.tilt = 2.9 + (-(a0 + (a1 - a0) * move) - 2.9) * k;
      if (clock > end) word = -1;
    } else { a.at.copy(lapAt(1)); a.tilt = 2.9; if (a.pose !== 'flat') { a.poses[a.pose].visible = false; a.pose = 'flat'; a.poses.flat.visible = true; } }
    torso.rotation.z = k * -0.05 + Math.sin(t * 1.3) * 0.012;
    arms.forEach(place);
  }
  group.scale.setScalar(scale);
  group.userData.face = 0;
  group.userData.y = 0;
  return { group, kind, say, update, busy: () => word >= 0, turn(v) { wish = v; }, react(index, delay = 0) { hop = 1; wait = delay; say(index, delay + 0.25); } };
}
