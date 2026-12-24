import * as THREE from 'three';
import { material, mesh, box, label, font } from './kit.js';
import { cube, solid, painted, weld, rand } from './blocks.js';

export function createPlatform({ from, to, front, back }) {
  const group = new THREE.Group(), long = to - from, deep = back - front, mid = (from + to) / 2;
  const tiles = label(4, 4, (c, w, h) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 226 + Math.round(rand(i * 4 + j, 3) * 16); c.fillStyle = `rgb(${v},${v - 9},${v - 24})`; c.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); c.strokeStyle = 'rgba(150,128,100,.4)'; c.lineWidth = 3; c.strokeRect(i * w / 4, j * h / 4, w / 4, h / 4); }
  }, 128);
  tiles.texture.wrapS = tiles.texture.wrapT = THREE.RepeatWrapping;
  tiles.texture.repeat.set(long / 8, deep / 8);
  const deck = mesh(new THREE.BoxGeometry(long, 7, deep), [0, 0, 1, 0, 0, 0].map(face => face ? new THREE.MeshStandardMaterial({ map: tiles.texture, roughness: 0.85 }) : material('#cdbf9f', 0.95)), mid, -3.5, (front + back) / 2);
  deck.castShadow = false;
  const strip = mesh(cube(long, 0.05, 0.9), material('#f3b92f', 0.8), mid, 0.02, front + 1.1);
  strip.castShadow = false;
  group.add(deck, strip);
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.35, 1) });
  const lamp = (x, z) => {
    const o = solid([[new THREE.CylinderGeometry(0.13, 0.2, 9, 10), '#2f6f69', 0, 4.5, 0], [new THREE.CylinderGeometry(0.36, 0.44, 0.5, 14), '#2f6f69', 0, 0.25, 0], [new THREE.CylinderGeometry(0.12, 0.62, 0.42, 18), '#2f6f69', 0, 9.5, 0]]);
    o.add(Object.assign(mesh(new THREE.SphereGeometry(0.38, 20, 14), bulb, 0, 9.12, 0), { castShadow: false }));
    o.position.set(x, 0, z);
    group.add(o);
  };
  const bench = (x, z, turn = 0) => {
    const parts = [];
    for (let i = 0; i < 4; i++) parts.push([cube(5, 0.16, 0.42), '#c98a52', 0, 1.7, -0.75 + i * 0.5]);
    for (let i = 0; i < 3; i++) parts.push([cube(5, 0.4, 0.14), '#c98a52', 0, 2.3 + i * 0.5, -1.05 - i * 0.07]);
    [-2, 2].forEach(s => parts.push([cube(0.2, 1.65, 1.8), '#2f6f69', s, 0.82, 0], [cube(0.2, 2, 0.2), '#2f6f69', s, 2.6, -1.18]));
    const o = solid(parts);
    o.position.set(x, 0, z);
    o.rotation.y = turn;
    group.add(o);
  };
  const petal = new THREE.IcosahedronGeometry(0.2, 0), shades = ['#7fa8ee', '#a58ae6', '#f0a3c8', '#8fc3f4', '#ffffff'];
  const planter = (x, z, seed = 1) => {
    const parts = [[cube(3.6, 1, 1.3), '#b9673f', 0, 0.5, 0], [cube(3.8, 0.22, 1.5), '#c97a4e', 0, 1.02, 0]];
    for (let i = 0; i < 6; i++) parts.push([new THREE.IcosahedronGeometry(0.62, 1), i % 2 ? '#5fae5c' : '#4c9a58', -1.4 + i * 0.56, 1.4 + rand(i, seed) * 0.2, (rand(i, seed + 1) - 0.5) * 0.4]);
    for (let i = 0; i < 40; i++) { const k = i % 5, a = rand(i, seed + 2) * 6.3, t = rand(i, seed + 3); parts.push([petal, shades[(k + seed) % 5], -1.3 + k * 0.65 + Math.cos(a) * t * 0.36, 2 + Math.sqrt(1 - t * t) * 0.28 + rand(k, seed) * 0.3, 0.15 + Math.sin(a) * t * 0.42]); }
    const o = solid(parts);
    o.position.set(x, 0, z);
    group.add(o);
  };
  const tree = (x, z, s) => { const o = solid([[new THREE.CylinderGeometry(0.3, 0.46, 5, 8), '#8a6448', 0, 2.5, 0], [new THREE.IcosahedronGeometry(2.6, 2), '#5fae5c', 0, 6.4, 0], [new THREE.IcosahedronGeometry(1.9, 2), '#78c069', 1.5, 7.4, 0.8], [new THREE.IcosahedronGeometry(1.7, 2), '#4c9a58', -1.6, 5.8, 0.7]]); o.position.set(x, 0, z); o.scale.setScalar(s); group.add(o); };
  const fence = (a, b, z) => {
    const parts = [[cube(b - a, 0.24, 0.24), '#fdf6e6', (a + b) / 2, 3, z], [cube(b - a, 0.2, 0.18), '#fdf6e6', (a + b) / 2, 1.2, z]], posts = Math.round((b - a) / 1.1);
    for (let i = 0; i <= posts; i++) parts.push([cube(i % 5 ? 0.2 : 0.36, i % 5 ? 2.9 : 3.5, i % 5 ? 0.12 : 0.36), '#fdf6e6', a + (b - a) * i / posts, i % 5 ? 1.55 : 1.75, z]);
    group.add(solid(parts));
  };
  const plate = label(7, 2.7, () => {}, 130);
  const nameboard = (x, z, draw) => {
    const o = solid([[cube(7.6, 3.2, 0.24), '#fdf6e6', 0, 5.2, 0], [cube(0.32, 7, 0.32), '#2f6f69', -3.5, 3.5, -0.2], [cube(0.32, 7, 0.32), '#2f6f69', 3.5, 3.5, -0.2]]), face = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.7), new THREE.MeshStandardMaterial({ map: plate.texture, roughness: 0.7 }));
    face.position.set(0, 5.2, 0.13);
    o.add(face);
    o.position.set(x, 0, z);
    group.add(o);
    plate.paint((c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f8f86'; c.fillRect(0, h * 0.66, w, h * 0.16); c.textAlign = 'center'; draw(c, w, h); });
    return o;
  };
  return { group, lamp, bench, planter, tree, fence, nameboard, plate };
}
export const named = (c, w, h) => { c.fillStyle = '#23403c'; c.font = font(h * 0.42, 700); c.fillText('Na Hua', w / 2, h * 0.5); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(w / 2, h * 0.74, h * 0.055, 0, 7); c.fill(); };
export const forgotten = (c, w, h) => {
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(35,64,60,${0.03 + rand(i, 1) * 0.07})`; c.beginPath(); c.ellipse(w * (0.28 + rand(i, 2) * 0.44), h * (0.2 + rand(i, 3) * 0.3), w * 0.05, h * 0.035, rand(i, 4) * 3, 0, 7); c.fill(); }
};
