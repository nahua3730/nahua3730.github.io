import * as THREE from 'three';
import { mesh, box, material, label, font } from './kit.js';

export function weld(parts) {
  const position = [], normal = [], color = [], tone = new THREE.Color();
  for (const [shape, paint, x = 0, y = 0, z = 0, turn = null] of parts) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    if (turn) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)));
    g.translate(x, y, z);
    tone.set(paint);
    position.push(...g.attributes.position.array);
    normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) color.push(tone.r, tone.g, tone.b);
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  result.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  result.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return result;
}
export const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
export const solid = parts => mesh(weld(parts), painted);
export const rand = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };

export function createTrain(doors) {
  const oak = material('#8a5230', 0.65);
  const train = new THREE.Group(), hull = [[cube(64, 3.2, 5), '#3f8f86', 0, 2.6, 0], [cube(64, 1.9, 5), '#f7ecd6', 0, 8.9, 0], [cube(64, 0.36, 5.1), '#e2bd78', 0, 4.24, 0], [cube(63, 0.7, 4.6), '#c9b48e', 0, 10.1, 0], [cube(62, 1.1, 4), '#3a3a40', 0, 0.55, 0]];
  const panes = [];
  for (let x = -30; x <= 30; x += 5) if (!doors.some(([d]) => Math.abs(x - d) < 3.2)) { hull.push([cube(0.9, 3.9, 5), '#f7ecd6', x + 2.5, 6.2, 0]); panes.push(x); }
  doors.forEach(([d]) => [-1, 1].forEach(s => hull.push([cube(0.7, 7, 5.04), '#c98a52', d + s * 2.3, 4.6, 0])));
  train.add(solid(hull));
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.28, 1) }), view = new THREE.MeshStandardMaterial({ color: '#8fd0ec', roughness: 0.15, metalness: 0.2 });
  train.add(Object.assign(mesh(cube(63, 3.8, 4.7), view, 0, 6.2, 0.1), { castShadow: false }));
  doors.forEach(([d, text]) => {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 6.9), lit);
    glow.rotation.y = Math.PI;
    glow.position.set(d, 4.6, -2.54);
    const art = label(3.4, 0.7, (c, w, h) => { c.fillStyle = '#2f6f69'; c.beginPath(); c.roundRect(0, 0, w, h, h * 0.2); c.fill(); c.fillStyle = '#fff6e2'; c.font = font(h * 0.5, 650); c.textAlign = 'center'; c.fillText(text, w / 2, h * 0.68); }, 180), plate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), new THREE.MeshBasicMaterial({ map: art.texture, transparent: true }));
    plate.rotation.y = Math.PI;
    plate.position.set(d, 8.75, -2.56);
    train.add(glow, plate, box(4.4, 0.5, 1.5, oak, d, 0.62, -3.1, 0.06), box(4.4, 0.4, 1.1, oak, d, 0.2, -4, 0.06));
  });
  return train;
}
