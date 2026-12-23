import * as THREE from 'three';
import { mesh } from './kit.js';

export const fur = new THREE.MeshPhysicalMaterial({ color: '#ffdb2e', roughness: 0.92, sheen: 1, sheenColor: '#fff2a0', sheenRoughness: 0.55, emissive: '#c79a00', emissiveIntensity: 0.4 });
const poses = {
  relaxed: { bend: 0.3, thumb: [-0.5, -0.16, -0.72] },
  open: { bend: 0.02, thumb: [-0.62, 0, -0.56] },
  point: { bend: 0.12, thumb: [-0.42, -0.24, -0.72] },
  grip: { bend: 1, thumb: [-0.4, -0.42, -0.76] },
  hold: { bend: 0.75, thumb: [-0.52, -0.38, -0.66] }
};

function capsule(px, py, pz, c) {
  const ax = px - c[0], ay = py - c[1], az = pz - c[2];
  const h = Math.max(0, Math.min(1, (ax * c[3] + ay * c[4] + az * c[5]) / c[6]));
  return Math.hypot(ax - c[3] * h, ay - c[4] * h, az - c[5] * h) - (c[7] + (c[8] - c[7]) * h);
}
const segment = (a, b, ra, rb) => { const d = b.map((v, i) => v - a[i]); return [...a, ...d, d[0] ** 2 + d[1] ** 2 + d[2] ** 2, ra, rb]; };
const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

function shape({ bend, thumb }) {
  const knuckle = [0, 0, -0.62], tip = [0, -Math.sin(bend) * 0.48, -0.62 - Math.cos(bend) * 0.48];
  const palm = segment([0, 0, -0.2], knuckle, 0.36, 0.4), front = segment(knuckle, tip, 0.4, 0.33), digit = segment([-0.18, -0.03, -0.36], thumb, 0.2, 0.17), arm = segment([0, 0, 0.05], [0, 0, 5], 0.42, 0.66);
  return (x, y, z) => {
    const flat = y / 0.8;
    let d = blend(capsule(x, flat, z, palm), capsule(x, flat, z, front), 0.05);
    d = blend(d, capsule(x, flat, z, arm), 0.22);
    return blend(d, capsule(x, y, z, digit), 0.12) * 0.85;
  };
}

export function surface(field, step = 0.06, low = [-0.96, -1.1, -1.6], n = [33, 32, 104]) {
  const id = (x, y, z) => x + n[0] * (y + n[1] * z);
  const values = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) values[id(x, y, z)] = field(low[0] + x * step, low[1] + y * step, low[2] + z * step);
  const cells = new Int32Array(values.length).fill(-1), points = [], index = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    const v = corners.map(c => values[id(x + c[0], y + c[1], z + c[2])]);
    const p = [0, 0, 0];
    let count = 0;
    for (const [a, b] of edges) {
      if (v[a] < 0 === v[b] < 0) continue;
      const t = v[a] / (v[a] - v[b]);
      for (let k = 0; k < 3; k++) p[k] += corners[a][k] + (corners[b][k] - corners[a][k]) * t;
      count++;
    }
    if (!count) continue;
    cells[id(x, y, z)] = points.length / 3;
    points.push(low[0] + (x + p[0] / count) * step, low[1] + (y + p[1] / count) * step, low[2] + (z + p[2] / count) * step);
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) >= 0) index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); };
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
    const s = values[id(x, y, z)] < 0;
    if (s !== values[id(x + 1, y, z)] < 0) quad(cells[id(x, y - 1, z - 1)], cells[id(x, y, z - 1)], cells[id(x, y - 1, z)], cells[id(x, y, z)], !s);
    if (s !== values[id(x, y + 1, z)] < 0) quad(cells[id(x - 1, y, z - 1)], cells[id(x, y, z - 1)], cells[id(x - 1, y, z)], cells[id(x, y, z)], s);
    if (s !== values[id(x, y, z + 1)] < 0) quad(cells[id(x - 1, y - 1, z)], cells[id(x, y - 1, z)], cells[id(x - 1, y, z)], cells[id(x, y, z)], !s);
  }
  const geometry = new THREE.BufferGeometry(), normals = [], e = 0.01;
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = points.slice(i, i + 3);
    const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
    const l = Math.hypot(...g) || 1;
    normals.push(g[0] / l, g[1] / l, g[2] / l);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}

const built = {};
export function createHand(side, names) {
  const group = new THREE.Group(), views = {};
  names.forEach(name => {
    built[name] ??= surface(shape(poses[name]));
    views[name] = mesh(built[name], fur);
    group.add(views[name]);
  });
  const arm = mesh(new THREE.CylinderGeometry(0.98, 0.632, 9, 40, 1, true), fur, 0, 0, 8.9);
  arm.rotation.x = Math.PI / 2;
  arm.scale.z = 0.8;
  group.add(arm);
  const pose = name => names.forEach(n => { views[n].visible = n === name; });
  pose(names[0]);
  group.traverse(o => { o.castShadow = o.receiveShadow = false; });
  const size = value => group.scale.set(value * side, value, value);
  return { group, pose, size };
}

const strapPoints = [];
for (let i = 0; i <= 8; i++) {
  const start = Math.asin(0.5 / 0.78), a = start + (Math.PI - start) * i / 8;
  strapPoints.push(new THREE.Vector2(Math.sin(a) * 0.78, -0.66 + Math.cos(a) * 0.52));
}
export { capsule, segment, blend };
export function createStrap(mat) {
  const group = new THREE.Group(), halves = [1, -1].map(dir => strapPoints.slice(1).map((p, i) => {
    const length = p.distanceTo(strapPoints[i]);
    const part = mesh(new THREE.BoxGeometry(0.6, length * 1.16, 0.07), mat);
    group.add(part);
    return { part, length, dir };
  }));
  const wrap = amount => halves.forEach((half, k) => {
    const dir = k ? -1 : 1;
    let y = strapPoints[0].x, z = strapPoints[0].y + (1 - amount) * 0.16;
    half.forEach(({ part, length }, i) => {
      const a = strapPoints[i], b = strapPoints[i + 1];
      const turn = Math.atan2(a.y - b.y, b.x - a.x) * amount;
      const dy = Math.cos(turn) * length, dz = -Math.sin(turn) * length;
      part.position.set(0, (y + dy / 2) * dir, z + dz / 2);
      part.rotation.x = -turn * dir;
      y += dy; z += dz;
    });
  });
  wrap(0);
  return { group, wrap };
}
