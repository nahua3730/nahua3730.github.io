import * as THREE from 'three';
import { typeOut, reduced, tween, beep, thud, material, mesh, box, label, font } from './kit.js';
import { createCrew } from './crew.js';
import { cube, solid, painted, weld, rand, createTrain } from './blocks.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const STEP = 4, START = 8, row = r => START - r * STEP;
const stages = [
  { r: 1, name: 'Applied', color: '#9c9c9c', speed: 9.5, miss: 'Never heard back.' },
  { r: 2, name: 'Review', color: '#1ea7f0', speed: -11.5, miss: 'They went with someone else.' },
  { r: 4, name: 'Interview', color: '#8a49ad', rail: true, miss: 'That was the interview.' },
  { r: 5, name: 'Offer', color: '#4caf50', speed: 12.5, miss: 'So close.' }
];
const REACH = 66, LAST = 6, BOARD_Z = -21;


function createChicken() {
  const group = new THREE.Group(), body = new THREE.Group();
  body.add(solid([
    [cube(1.25, 1.5, 1.5), '#ffffff', 0, 1.25, 0], [cube(1.25, 0.6, 0.45), '#ffffff', 0, 1.25, 0.9], [cube(0.24, 0.62, 0.86), '#d8d8dc', 0.7, 1.15, 0.12], [cube(0.24, 0.62, 0.86), '#d8d8dc', -0.7, 1.15, 0.12],
    [cube(0.36, 0.3, 0.74), '#e23b3b', 0, 2.14, -0.18], [cube(0.4, 0.3, 0.42), '#ff9a1f', 0, 1.5, -0.93], [cube(0.08, 0.7, 0.08), '#a8683c', 0, 2.3, 0.42], [cube(0.24, 0.24, 0.2), '#e23b3b', 0, 1.24, -0.82],
    [cube(0.05, 0.28, 0.24), '#1a1a1a', 0.64, 1.64, -0.44], [cube(0.05, 0.28, 0.24), '#1a1a1a', -0.64, 1.64, -0.44]
  ]));
  const legs = solid([[cube(0.16, 0.5, 0.16), '#ff9a1f', 0.32, 0.27, 0], [cube(0.16, 0.5, 0.16), '#ff9a1f', -0.32, 0.27, 0], [cube(0.4, 0.1, 0.46), '#ff9a1f', 0.32, 0.05, -0.08], [cube(0.4, 0.1, 0.46), '#ff9a1f', -0.32, 0.05, -0.08]]);
  const form = label(1.7, 1.15, (c, w, h) => {
    c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a24'; c.lineWidth = h * 0.035; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#4caf50'; c.fillRect(w * 0.02, h * 0.03, w * 0.96, h * 0.24); c.fillStyle = '#fff'; c.font = font(h * 0.17, 700); c.fillText('Application', w * 0.08, h * 0.21);
    c.fillStyle = '#2b2018'; c.font = font(h * 0.27, 700); c.fillText('Na H.', w * 0.08, h * 0.58); c.fillStyle = '#c9bfae'; c.fillRect(w * 0.08, h * 0.7, w * 0.8, h * 0.05); c.fillRect(w * 0.08, h * 0.82, w * 0.56, h * 0.05);
  }, 160);
  const paper = mesh(new THREE.BoxGeometry(1.7, 1.15, 0.05), [0, 0, 0, 0, 1, 1].map(face => new THREE.MeshStandardMaterial(face ? { map: form.texture, roughness: 0.9 } : { color: '#fffdf4' })), 0, 2.98, 0.5);
  paper.scale.set(0.82, 0.82, 1);
  paper.rotation.x = -0.35;
  body.add(paper);
  group.add(body, legs);
  return { group, body, paper };
}
function carShape(i) {
  const paint = ['#e23b3b', '#e23b3b', '#ffc72e', '#f4f1e8', '#3f8fd8', '#e23b3b'][i % 6], long = i % 5 === 3;
  const parts = long
    ? [[cube(9, 3.2, 2.7), '#f4f1e8', -0.9, 2.5, 0], [cube(9.02, 0.6, 2.74), paint, -0.9, 2.2, 0], [cube(2.4, 2.3, 2.6), paint, 4.9, 2, 0], [cube(0.8, 0.9, 2.64), '#20303c', 5.75, 2.4, 0]]
    : [[cube(6.4, 1.25, 2.7), paint, 0, 1.28, 0], [cube(3.3, 1.1, 2.4), i % 6 === 2 ? '#20303c' : '#fff', -0.35, 2.4, 0], [cube(0.7, 0.72, 2.44), '#20303c', 1, 2.35, 0], [cube(1.5, 0.72, 2.44), '#20303c', -0.7, 2.35, 0]];
  const nose = long ? 6.12 : 3.22, tail = long ? -5.42 : -3.22;
  [-1, 1].forEach(s => parts.push([cube(0.1, 0.36, 0.5), '#fff3b0', nose, 1.3, s * 0.9], [cube(0.1, 0.36, 0.5), '#a81c1c', tail, 1.3, s * 0.9]));
  (long ? [-3.8, 0, 4.4] : [-2, 2]).forEach(x => [-1, 1].forEach(s => parts.push([new THREE.CylinderGeometry(0.62, 0.62, 0.4, 14).rotateX(Math.PI / 2), '#22201f', x, 0.62, s * 1.2], [new THREE.CylinderGeometry(0.28, 0.28, 0.44, 10).rotateX(Math.PI / 2), '#d8d8dc', x, 0.62, s * 1.2])));
  const m = solid(parts);
  m.userData.half = long ? 5.9 : 3.3;
  return m;
}

export async function createCrossing(ctx) {
  const { $, scene, camera, player, noise, scenery, tell, pause } = ctx;
  const group = new THREE.Group();
  const lawn = material('#82c95a', 0.95), lawnDark = material('#74ba4e', 0.95), tar = material('#4b4f58', 0.9), kerb = material('#e9e4d6', 0.9), gravel = material('#a79a8a', 1), sand = material('#f4e3bd', 1), oak = material('#8a5230', 0.65), dark = material('#4a3024', 0.7);
  const flat = (w, d, mat, x, y, z, h = 0.4) => { const o = mesh(cube(w, h, d), mat, x, y - h / 2, z); o.castShadow = false; group.add(o); return o; };
  flat(190, 60, sand, 0, -0.55, 6.5, 5); flat(180, 25, lawn, 0, 0, 22.5, 1.4); flat(180, 9.8, lawn, 0, 0, -18.9, 1.4);
  flat(180, STEP, lawn, 0, 0, row(0), 1.4);
  for (let i = 0; i < 9; i++) flat(10, STEP, lawnDark, -80 + i * 20, 0.012, row(0), 0.02);
  flat(180, STEP, lawn, 0, 0, row(3), 1.4);
  stages.filter(s => !s.rail).forEach(s => flat(180, STEP, tar, 0, -0.1, row(s.r), 1.2));
  flat(180, STEP, gravel, 0, -0.06, row(4), 1.2);
  [[row(0) - 2], [row(3) + 2], [row(5) - 2]].forEach(([z]) => flat(180, 0.36, kerb, 0, 0.07, z, 0.4));
  const dash = new THREE.InstancedMesh(cube(2, 0.02, 0.2), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 }), 36), sleeper = new THREE.InstancedMesh(cube(0.6, 0.16, 3), oak, 100), at = new THREE.Matrix4();
  for (let i = 0; i < 36; i++) dash.setMatrixAt(i, at.makeTranslation(-88 + i * 5, -0.085, (row(1) + row(2)) / 2));
  for (let i = 0; i < 100; i++) sleeper.setMatrixAt(i, at.makeTranslation(-90 + i * 1.8, -0.02, row(4)));
  dash.receiveShadow = sleeper.receiveShadow = true;
  group.add(dash, sleeper);
  const steel = material('#c4ccd2', 0.25, 0.6);
  [-1, 1].forEach(s => flat(180, 0.18, steel, 0, 0.2, row(4) + s * 0.95, 0.2));
  flat(15, 1.55, material('#8d8f94', 0.95), 0, 0.13, row(4), 0.2);
  stages.forEach(s => {
    const art = label(7, 1.7, (c, w, h) => { c.fillStyle = s.color; c.beginPath(); c.roundRect(0, h * 0.06, w, h * 0.88, h * 0.16); c.fill(); c.fillStyle = '#fff'; c.font = font(h * 0.62, 700); c.textAlign = 'center'; c.fillText(s.name, w / 2, h * 0.72); }, 110);
    [-12.5, 12.5].forEach(x => { const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.7), new THREE.MeshStandardMaterial({ map: art.texture, transparent: true, roughness: 0.9 })); sign.rotation.x = -Math.PI / 2; sign.position.set(x, s.rail ? 0.3 : -0.07, row(s.r)); sign.receiveShadow = true; group.add(sign); });
  });

  const petals = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; petals.push([new THREE.OctahedronGeometry(0.3).scale(1, 0.5, 0.22), i % 2 ? '#ffc21f' : '#ffd84a', Math.cos(a) * 0.5, 2.6 + Math.sin(a) * 0.5, 0.14, [0, 0, a]]); }
  const flower = weld([[new THREE.CylinderGeometry(0.06, 0.08, 2.5, 4, 1, true), '#5a9a3e', 0, 1.25, 0], [new THREE.OctahedronGeometry(0.44).scale(1, 0.18, 0.5), '#6fb04a', 0.36, 1.25, 0, [0, 0, 0.4]], [new THREE.OctahedronGeometry(0.44).scale(1, 0.18, 0.5), '#6fb04a', -0.36, 0.95, 0, [0, 0, -0.4]], [new THREE.CylinderGeometry(0.36, 0.36, 0.2, 10).rotateX(Math.PI / 2), '#6b4326', 0, 2.6, 0.2], ...petals]);
  const spots = [];
  for (let i = 0; i < 330; i++) {
    const side = i % 2 ? 1 : -1, back = i < 230, x = side * (back ? 9.5 + rand(i, 1) * 34 : 15 + rand(i, 1) * 32), z = back ? -18.6 - rand(i, 2) * 4.8 : 10.8 + rand(i, 2) * 4;
    spots.push([x, z, 0.8 + rand(i, 3) * 0.55, (rand(i, 4) - 0.5) * 0.7]);
  }
  const field = new THREE.InstancedMesh(flower, painted, spots.length), pose = new THREE.Object3D();
  spots.forEach(([x, z, s, turn], i) => { pose.position.set(x, 0, z); pose.rotation.set(0, turn, 0); pose.scale.setScalar(s); pose.updateMatrix(); field.setMatrixAt(i, pose.matrix); });
  field.castShadow = true;
  group.add(field);
  const tuft = new THREE.InstancedMesh(weld([-0.14, 0, 0.14].map((x, i) => [new THREE.ConeGeometry(0.07, 0.5 + i * 0.1, 4), i ? '#63a844' : '#92d268', x, 0.25, (i % 2) * 0.1, [0, 0, -x * 2]])), painted, 260);
  for (let i = 0; i < 260; i++) { const z = [row(3), row(0), row(LAST), 12][i % 4] + (rand(i, 6) - 0.5) * 3.4; pose.position.set((rand(i, 5) - 0.5) * 90, 0, z); pose.rotation.set(0, i, 0); pose.scale.setScalar(0.7 + rand(i, 7) * 0.7); pose.updateMatrix(); tuft.setMatrixAt(i, pose.matrix); }
  group.add(tuft);
  const bush = (x, z, s) => { const o = solid([[new THREE.CylinderGeometry(0.26, 0.36, 2.6, 8), '#8a6448', 0, 1.3, 0], [new THREE.IcosahedronGeometry(1.7, 1), '#5fae5c', 0, 3.5, 0], [new THREE.IcosahedronGeometry(1.2, 2), '#78c069', 0.9, 4.2, 0.5], [new THREE.IcosahedronGeometry(1.05, 2), '#4c9a58', -1, 3.1, 0.5]]); o.position.set(x, 0, z); o.scale.setScalar(s); group.add(o); };
  [[-17, row(3), 0.72], [19, row(3), 0.78], [-29, row(3), 0.9], [33, row(3), 0.85], [-47, row(3), 1], [51, row(3), 1], [-46, -20, 1.5], [44, -20, 1.4], [-60, -19, 1.7], [58, -19, 1.8], [-34, 13, 1.3], [36, 13, 1.35], [-52, 14, 1.6], [54, 14, 1.6], [-74, -19, 2], [74, -19, 2.1]].forEach(b => bush(...b));
  const house = (x, z, roof, s) => { const o = solid([[cube(8, 5, 6), '#fdf6e6', 0, 2.5, 0], [new THREE.CylinderGeometry(0.2, 5.1, 2.8, 4, 1).rotateY(Math.PI / 4).scale(1.22, 1, 0.95), roof, 0, 6.3, 0], [cube(1.4, 2.8, 0.1), '#a8683c', -2, 1.4, 3.02], [cube(2.2, 1.6, 0.1), '#8fd0ec', 1.4, 2.8, 3.02], [cube(2.4, 0.16, 0.24), '#fff', 1.4, 1.95, 3.06]]); o.position.set(x, 0, z); o.scale.setScalar(s); group.add(o); };
  house(-54, -18.4, '#e0705a', 1); house(66, -18, '#4d9fd6', 1.1); house(-66, -18.2, '#e2b13c', 1.05);

  const pole = x => { const o = solid([[new THREE.CylinderGeometry(0.2, 0.26, 17, 10), '#6d6a66', 0, 8.5, 0], [cube(0.2, 0.2, 4), '#6d6a66', 0, 15.6, 0], [cube(0.2, 0.2, 3), '#6d6a66', 0, 14.2, 0]]); o.position.set(x, 0, 10.2); group.add(o); };
  [-56, -24, 24, 56].forEach(pole);
  const wire = new THREE.LineBasicMaterial({ color: '#55565c' });
  [[-1.8, 15.7], [1.8, 15.7], [-1.3, 14.3], [1.3, 14.3]].forEach(([dz, y]) => { const points = []; [-88, -56, -24, 24, 56].forEach((x, i, list) => { const end = list[i + 1] ?? 88; for (let t = 0; t <= 1; t += 0.06) points.push(V(x + (end - x) * t, y - Math.sin(t * Math.PI) * (end - x) * 0.045, 10.2 + dz)); }); group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), wire)); });

  const lampOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.35, 0.25) }), lampOff = new THREE.MeshStandardMaterial({ color: '#5a1512', roughness: 0.4 }), signals = [], gates = [];
  [[-8.6, row(3) - 1.35, 1], [8.6, row(5) + 1.35 + 0.9, -1]].forEach(([x, z, dir]) => {
    const post = new THREE.Group(), stripes = [];
    for (let i = 0; i < 9; i++) stripes.push([new THREE.CylinderGeometry(0.17, 0.17, 0.72, 12), i % 2 ? '#26241f' : '#ffcc22', 0, 0.36 + i * 0.72, 0]);
    [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) stripes.push([cube(0.62, 0.36, 0.1), i % 2 ? '#26241f' : '#ffcc22', (i - 2) * 0.6 * Math.cos(s * 0.7), 6.9 + (i - 2) * 0.6 * Math.sin(s * 0.7), 0.05, [0, 0, s * 0.7]]); });
    stripes.push([cube(2.5, 0.8, 0.24), '#26241f', 0, 5.2, 0]);
    const lamps = [-0.75, 0.75].map(lx => { const l = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 20).rotateX(Math.PI / 2), lampOff, lx, 5.2, 0); post.add(l); return l; });
    const arm = new THREE.Group(), bars = [];
    for (let i = 0; i < 10; i++) bars.push([cube(0.8, 0.2, 0.14), i % 2 ? '#26241f' : '#ffcc22', dir * (0.4 + i * 0.8), 0, 0]);
    arm.add(solid(bars));
    arm.position.set(0, 1.5, 0.3);
    arm.rotation.z = dir * 1.35;
    post.add(solid(stripes), arm);
    post.position.set(x, 0, z);
    signals.push(lamps);
    gates.push({ arm, dir });
    group.add(post);
  });

  const express = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const parts = [[cube(17, 5.2, 3), '#fffaf0', 0, 3.7, 0], [cube(17.04, 0.8, 3.04), '#e0503c', 0, 2.2, 0], [cube(17, 0.8, 2.6), '#4a5058', 0, 0.8, 0], [cube(16.4, 0.4, 2.6), '#c9ced2', 0, 6.4, 0]];
    for (let i = 0; i < 6; i++) parts.push([cube(1.9, 1.7, 3.06), '#7cc4e4', -6.5 + i * 2.6, 4.6, 0]);
    const wagon = solid(parts);
    wagon.position.x = k * 17.6;
    express.add(wagon);
  }
  express.position.set(200, 0.1, row(4));
  group.add(express);

  const doors = [-7.5, 7.5], train = createTrain([[-7.5, 'Driver’s cab'], [7.5, 'Mail car']]);
  train.position.set(0, 0, 21);
  group.add(train);

  const picture = await new THREE.TextureLoader().loadAsync('shelf/jobfinder-board.jpg');
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  const board = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: picture })), rim = [0, 1, 2, 3].map(() => mesh(cube(1, 1, 1), oak)), props = [0, 1].map(() => mesh(cube(1, 1, 1), dark)), backing = mesh(cube(1, 1, 1), dark);
  const crown = label(5, 1, (c, w, h) => { c.fillStyle = '#6b4a3a'; c.beginPath(); c.roundRect(0, 0, w, h, h * 0.14); c.fill(); c.fillStyle = '#fff6e2'; c.font = font(h * 0.56, 700); c.textAlign = 'center'; c.fillText('Job Finder', w / 2, h * 0.69); }, 180), top = mesh(cube(5, 1, 0.3), [0, 0, 0, 0, 1, 0].map(face => face ? new THREE.MeshStandardMaterial({ map: crown.texture, roughness: 0.8 }) : material('#6b4a3a', 0.8)));
  top.rotation.z = -0.035;
  board.add(backing, glass, ...rim, ...props, top);
  board.position.z = BOARD_Z;
  group.add(board);
  let W = 0, H = 0, Y = 0;
  const shape = () => innerHeight < 480 && innerWidth > innerHeight ? 'short' : innerWidth < 700 ? 'tall' : 'wide';
  function fit() {
    [W, H] = { short: [14, 5.6], tall: [6.6, 9.4], wide: [13.6, 8.5] }[shape()];
    Y = H / 2 + 1.5;
    glass.scale.set(W, H, 1);
    glass.position.set(0, Y, 0.02);
    const ratio = W / H, own = 1.6;
    picture.repeat.set(Math.min(1, ratio / own), Math.min(1, own / ratio));
    picture.offset.set(shape() === 'tall' ? 0.05 : 0, 1 - picture.repeat.y);
    backing.scale.set(W + 0.3, H + 0.3, 0.3); backing.position.set(0, Y, -0.2);
    rim.forEach((r, i) => { const flatways = i < 2, s = i % 2 ? 1 : -1; r.scale.set(flatways ? W + 0.9 : 0.45, flatways ? 0.45 : H + 0.9, 0.55); r.position.set(flatways ? 0 : s * (W / 2 + 0.22), Y + (flatways ? s * (H / 2 + 0.22) : 0), 0); });
    props.forEach((p, i) => { p.scale.set(0.5, Y + 1, 0.5); p.position.set((i ? 1 : -1) * W * 0.36, (Y + 1) / 2 - 0.5, -0.5); });
    top.position.set(0, Y + H / 2 + 0.85, 0.1);
  }
  fit();

  const chicken = createChicken();
  group.add(chicken.group);
  const cars = [];
  stages.filter(s => !s.rail).forEach((s, lane) => { for (let i = 0; i < 6; i++) { const m = carShape(lane * 2 + i); m.rotation.y = s.speed > 0 ? 0 : Math.PI; const car = { m, r: s.r, speed: s.speed, x: -REACH + i * 22 + rand(i, lane + 11) * 6 }; m.position.set(car.x, -0.08, row(s.r)); group.add(m); cars.push(car); } });
  const fluff = Array.from({ length: 16 }, (_, i) => { const m = mesh(cube(0.24, 0.05, 0.4), new THREE.MeshStandardMaterial({ color: i % 5 ? '#fff' : '#ffd8d8' })); m.visible = false; group.add(m); return { m, v: V(), life: 0 }; });
  const confetti = Array.from({ length: 70 }, (_, i) => { const m = new THREE.Mesh(cube(0.2, 0.2, 0.03), new THREE.MeshBasicMaterial({ color: ['#1ea7f0', '#8a49ad', '#4caf50', '#ffcc22', '#e23b3b'][i % 5] })); m.visible = false; group.add(m); return { m, v: V(), life: 0 }; });
  const burst = (pool, from, power, seconds) => { if (!reduced) pool.forEach((p, i) => { p.m.visible = true; p.m.position.copy(from); p.v.set((rand(i, 21) - 0.5) * power, (0.5 + rand(i, 22) * 0.6) * power, (rand(i, 23) - 0.5) * power); p.life = seconds * (0.7 + rand(i, 24) * 0.4); }); };

  const crew = createCrew(group, player, [['bloom', -1, 9.6, 1, { x: -6.2, y: 0, face: 2.5 }], ['drop', 1, 9.4, 1, { x: 6.4, y: 0, face: -2.6 }], ['pebble', 1, 11, 0.9, { x: 10.2, y: 0, face: -2.3 }], ['sprout', -1, 10.8, 0.95, { x: -10, y: 0, face: 2.3 }], ['moon', -1, -17, 1, { x: -9.4, y: 0, face: 0.4 }], ['cloud', 1, -17, 1, { x: 9.6, y: 0, face: -0.4 }]], 0);

  const touch = matchMedia('(pointer:coarse)').matches;
  let mode = '', page = null, won = false, armed = true, met = false;
  const hen = { r: 0, c: 0, x: 0, z: row(0), y: 0, turn: 0, hop: 1, from: V(), to: V(), down: 0, safe: 0 }, queue = [];
  let traffic = 1, best = 0, tries = 0, eye = 0, bell = 0, runner = 8, warned = false, swipe = [0, 0], swiped = false, seat = false, moved = 0;
  const hold = $('hold'), look = V(0, 0, row(0));
  const stageAt = r => stages.find(s => s.r === r);
  const settle = () => { chicken.group.position.set(hen.x, hen.y + (stageAt(hen.r) && !stageAt(hen.r).rail ? -0.08 : 0), hen.z); };
  settle();
  function face() {
    const s = stageAt(hen.r);
    $('word').lastElementChild.textContent = s ? s.name : hen.r === 0 ? 'Not started' : hen.r === 3 ? 'Halfway' : 'Delivered';
  }
  function hop(dx, dr) {
    if (mode !== 'cross' || hen.down > 0 || won && hen.r === LAST) return;
    if (hen.hop < 1) { if (queue.length < 2) queue.push([dx, dr]); return; }
    const c = THREE.MathUtils.clamp(hen.c + dx, -2, 2), r = Math.max(0, Math.min(LAST, hen.r + dr));
    hen.turn = dr > 0 ? 0 : dr < 0 ? Math.PI : dx > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (c === hen.c && r === hen.r) return;
    hen.from.set(hen.x, 0, hen.z);
    hen.c = c; hen.r = r;
    hen.to.set(c * 3, 0, row(r));
    hen.hop = reduced ? 0.999 : 0;
    beep(520 + r * 60, 0.05, 'square', 0.03);
    const stage = stageAt(r);
    if (stage && r > best) { best = r; beep(760, 0.1, 'sine', 0.06); }
    if (r === 3) hen.safe = Math.max(hen.safe, 3);
    face();
    if (r === LAST) deliver();
  }
  function hit(stage) {
    if (hen.down > 0) return;
    tries++;
    hen.down = 1.25;
    queue.length = 0;
    thud();
    burst(fluff, V(hen.x, 1.4, hen.z), 9, 1.1);
    typeOut($('tip'), stage.miss);
  }
  async function begin(target) {
    if (mode) return;
    if (won && !(target && inside(target, chicken.group))) return showBoard();
    ctx.focus(true);
    armed = false;
    mode = 'cross';
    if (won) { traffic = 1; Object.assign(hen, { r: 0, c: 0, x: 0, z: row(0), safe: 0, turn: 0 }); best = 0; won = false; settle(); chicken.paper.visible = true; }
    $('word').firstElementChild.textContent = 'Cross the road';
    face();
    $('go').hidden = true;
    $('show').hidden = false;
    $('show').textContent = 'Stop the traffic';
    $('show').onclick = () => { traffic = 0; typeOut($('tip'), 'All clear. Go on.'); $('show').hidden = true; };
    $('lesson').hidden = false;
    typeOut($('tip'), touch ? 'Tap to hop forward. Swipe to go sideways or back.' : 'Up arrow or W to hop. Any arrow to dodge.');
  }
  const inside = (o, parent) => { while (o) { if (o === parent) return true; o = o.parent; } return false; };
  async function deliver() {
    won = true;
    queue.length = 0;
    traffic = 0;
    await pause(reduced ? 0 : 420);
    burst(confetti, V(hen.x, 3, hen.z), 13, 2.2);
    ctx.done('jobfinder');
    chicken.paper.visible = false;
    noise.chime();
    crew.wave(5);
    $('show').hidden = true;
    await typeOut($('tip'), tries ? `Delivered. It only took ${tries + 1} tries.` : 'Delivered. First try.');
    await pause(900);
    $('lesson').hidden = true;
    mode = 'walk';
    tell(['Na H. I think that’s me.'], false);
    await pause(reduced ? 600 : 2300);
    ctx.mark([0, Y + H / 2 + 2.6, BOARD_Z + 0.6]);
    self.open = true;
    mode = '';
    await showBoard(!met);
  }

  function stance() {
    const panel = $('lesson').offsetHeight / innerHeight, slope = 2 * Math.tan(camera.fov * Math.PI / 360), tall = Math.max((H + 0.5) / ((1 - panel) * 0.94), (W + 0.5) / (camera.aspect * 0.97));
    return { x: 0, y: Y - tall * panel / 2, z: BOARD_Z + 0.02 + tall / slope, tall };
  }
  function place() {
    if (mode !== 'board') return;
    const s = stance(), k = innerHeight / s.tall, w = W * k, h = H * k, vw = { short: 1210, tall: 500, wide: 1280 }[shape()];
    Object.assign(hold.style, { left: `${innerWidth / 2 - w / 2}px`, top: `${innerHeight / 2 - (Y - s.y) * k - h / 2}px`, width: `${w}px`, height: `${h}px`, borderRadius: '0', translate: 'none', visibility: seat ? 'visible' : 'hidden' });
    if (page) Object.assign(page.style, { width: `${vw}px`, height: `${vw * h / w}px`, transform: `scale(${w / vw})` });
  }
  function show(doc, card) {
    const win = doc.defaultView, r = card.getBoundingClientRect();
    if (r.top < 40 || r.bottom > win.innerHeight - 20) win.scrollTo({ top: win.scrollY + r.top - Math.max(60, (win.innerHeight - r.height) / 2), behavior: reduced ? 'auto' : 'smooth' });
  }
  function shift(doc, card, column) {
    const from = card.closest('.pipeline-column');
    if (!column || from === column) return false;
    column.prepend(card);
    card.classList.add('lane-hop');
    setTimeout(() => card.classList.remove('lane-hop'), 320);
    doc.defaultView.filterPipeline?.();
    show(doc, card);
    return true;
  }
  function open(url, mine) {
    page = document.createElement('iframe');
    page.title = 'Job Finder';
    page.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    page.addEventListener('load', async () => {
      const frame = page, win = frame.contentWindow, doc = win.document, columns = [...doc.querySelectorAll('.pipeline-column')];
      win.addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });
      if (!columns.length) return;
      doc.querySelectorAll('.pipeline-card .cr-btn-yellow').forEach(button => button.removeAttribute('data-off'));
      if (shape() !== 'wide') win.scrollTo(0, win.scrollY + doc.querySelector('.cr-stage-card').getBoundingClientRect().top - 14);
      const lanes = new Map(columns.flatMap(column => [...column.querySelectorAll('.pipeline-card')].map(card => [card, column])));
      new win.MutationObserver(() => {
        columns.forEach(column => column.querySelectorAll('.pipeline-card').forEach(card => {
          if (lanes.get(card) === column) return;
          lanes.set(card, column);
          landed(card, column);
        }));
      }).observe(columns[0].closest('.row') || doc.body, { childList: true, subtree: true });
      win.addEventListener('click', e => {
        const button = e.target.closest('.pipeline-card .cr-btn-yellow');
        if (!button) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const card = button.closest('.pipeline-card'), i = columns.indexOf(card.closest('.pipeline-column'));
        shift(doc, card, columns[Math.min(3, i + 1)]);
      }, true);
      if (!mine) return;
      await pause(1500);
      if (page !== frame) return;
      const card = columns[2].querySelector('[data-username="na"]');
      if (card) shift(doc, card, columns[3]);
    });
    page.src = url;
    hold.replaceChildren(page);
  }
  const help = () => touch ? 'Tap Move on any card.' : 'Drag a card, or tap Move.';
  function landed(card, column) {
    const who = card.querySelector('.applicant-name-text').textContent.trim(), lane = column.closest('.cr-stage-card').querySelector('.cr-stage-header').textContent.trim().replace(/\s*\d+$/, '');
    moved++;
    beep(660, 0.09, 'sine', 0.07);
    const name = lane[0].toUpperCase() + lane.slice(1).toLowerCase();
    if (name === 'Offer') { burst(confetti, V(0, Y + H / 2 + 1, BOARD_Z + 1.5), 9, 1.8); noise.chime(); crew.wave(3); }
    if (moved === 1 && card.dataset.username === 'na') typeOut($('tip'), `Na H. is in Offer now. ${help()}`);
    else typeOut($('tip'), `${who} is in ${name} now.`);
  }
  async function showBoard(first = false) {
    if (mode) return;
    ctx.focus(true);
    armed = false;
    mode = 'board';
    seat = false;
    let seeker = false;
    $('word').firstElementChild.textContent = 'Job Finder';
    $('word').lastElementChild.textContent = 'Hiring board';
    $('go').hidden = true;
    $('show').hidden = false;
    $('show').textContent = 'Look for a job instead';
    $('show').onclick = () => {
      seeker = !seeker;
      $('word').lastElementChild.textContent = seeker ? 'Job search' : 'Hiring board';
      $('show').textContent = seeker ? 'Back to the hiring board' : 'Look for a job instead';
      typeOut($('tip'), seeker ? 'Hold the question mark brick to get in.' : help());
      open(seeker ? 'apps/jobfinder/index.html' : 'apps/jobfinder/r-applications-recruiter-pipeline.html', false);
      place();
    };
    $('tip').textContent = '';
    $('lesson').hidden = false;
    hold.hidden = false;
    open('apps/jobfinder/r-applications-recruiter-pipeline.html', first);
    place();
    const s = stance();
    await player.glide(s.x, s.z, 0, 0, s.y);
    seat = true;
    place();
    typeOut($('tip'), first ? 'There it is. Interview.' : help());
  }
  async function leave() {
    if (mode === 'cross') {
      if (won) return;
      mode = '';
      $('lesson').hidden = true;
      await player.glide(0, 14.4, 0, 0);
      ctx.focus(false);
    } else if (mode === 'board' && seat) {
      hold.hidden = true;
      hold.replaceChildren();
      page = null;
      mode = '';
      $('lesson').hidden = true;
      if (met) await player.glide(0, BOARD_Z + (camera.aspect < 0.8 ? 15 : 11.5), 0.03, 0);
      else await player.glide(-2.5, -9, 0.05, Math.PI - 0.12);
      ctx.focus(false);
      if (!met) { met = true; tell(['The train’s whistling. The driver’s cab is open now.'], false); }
    }
  }

  const self = {
    id: 'jobfinder', group, begin, leave, crew, hen, hop, open: false,
    cover: ['The crossing', 'The train has stopped. There’s a chicken waiting to cross.'],
    note: 'These are the real pages with made-up jobs and people. Cards move, but nothing is saved. In the app you drag cards between lanes. Here you can also tap Move, so it works on a phone.',
    gem: [0, 4.6, row(0)],
    targets: [chicken.group, board],
    light: [0, -5, 40, 30],
    crew,
    ready: () => won || self.open,
    sight(r) { const stage = stageAt(r); if (!stage) return true; if (stage.rail) return runner > 0.7; return !cars.some(car => { const gap = (hen.x - car.x) * Math.sign(car.speed), edge = car.m.userData.half + 0.6; return car.r === r && gap > -edge && gap < edge + Math.abs(car.speed) * 0.75; }); },
    bounds: (x, z) => Math.abs(x) < 13 && z < 17.4 && z > (self.open ? BOARD_Z + 4 : 10.4) && !crew.riders.some(({ group: g }) => Math.hypot(g.position.x - x, g.position.z - z) < 1.7) && Math.hypot(hen.x - x, hen.z - z) > 1.5 && (z < 16.2 || doors.some(d => Math.abs(d - x) < 1.6)),
    exit: () => player.z < 16.9 ? 0 : player.x > 0 ? -1 : self.open ? 1 : 0,
    spawn: forward => forward ? { x: 0, z: 15.6, yaw: 0, pitch: -0.03 } : { x: -7.5, z: 14.6, yaw: 0, pitch: 0 },
    reach: x => THREE.MathUtils.clamp(x, -12, 12),
    near() { const close = self.open ? player.z < BOARD_Z + 8.5 && Math.abs(player.x) < 6 : player.z < 12.4 && Math.abs(player.x) < 3.6; if (!close) armed = true; return close && armed && !self.open; },
    offer: () => !self.open ? null : player.z < BOARD_Z + 9 && Math.abs(player.x) < 6 ? { text: 'Open the hiring board' } : player.z > 9 && player.z < 14 && Math.abs(player.x - hen.x) < 4 && hen.r === 0 ? { text: 'Cross the road', target: chicken.group } : null,
    arrive() { ctx.sky(0, 0); scenery.dusk = scenery.night = 0; scenery.halt(true); noise.quiet(1); noise.sea(true); },
    depart() { scenery.halt(false); noise.sea(false); },
    async start() {
      ctx.focus(false);
      if (won) return;
      await tell(['It’s morning. We’ve stopped.', 'There’s a chicken at the crossing, holding somebody’s application.', 'The name on it is Na H.'], false);
    },
    drag(dx, dy) {
      if (mode === 'board') return true;
      if (mode !== 'cross') return false;
      swipe[0] += dx; swipe[1] += dy;
      if (!swiped && Math.hypot(...swipe) > 26) { swiped = true; if (Math.abs(swipe[0]) > Math.abs(swipe[1])) hop(Math.sign(swipe[0]), 0); else hop(0, swipe[1] < 0 ? 1 : -1); }
      return true;
    },
    release(tap) { if (mode === 'cross' && tap && !swiped) hop(0, 1); swipe = [0, 0]; swiped = false; },
    key(code, down) {
      const way = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], Space: [0, 1] }[code];
      if (mode !== 'cross' || !way || code === 'Space' && document.activeElement?.tagName === 'BUTTON') return false;
      if (down) hop(...way);
      return true;
    },
    resize() { fit(); if (self.open && mode !== 'cross') ctx.mark([0, Y + H / 2 + 2.6, BOARD_Z + 0.6]); if (mode === 'board') { place(); const s = stance(); player.stand(s.x, s.y, s.z); } },
    update(dt, time) {
      crew.update(dt, time);
      top.visible = !(mode === 'board' && shape() === 'tall');
      cars.forEach(car => {
        car.x += car.speed * dt * (traffic ? 1 : 2.2);
        if (Math.abs(car.x) > REACH && Math.sign(car.x) === Math.sign(car.speed)) { if (traffic) car.x -= Math.sign(car.speed) * REACH * 2; else car.x = Math.sign(car.speed) * (REACH + 1); }
        car.m.visible = Math.abs(car.x) <= REACH;
        car.m.position.x = car.x;
        car.m.position.y = -0.08 + (reduced ? 0 : Math.abs(Math.sin(time * 13 + car.x)) * 0.04);
      });
      runner -= dt;
      const passing = runner < 0, ringing = traffic && runner < 1.9 || passing;
      if (runner < 1.9 && !warned && !passing) warned = true;
      if (passing) express.position.x = 62 + runner * 74;
      if (express.position.x < -130) { runner = traffic ? 5.5 + Math.random() * 2.5 : 1e9; express.position.x = 200; warned = false; }
      if (!traffic && !passing) runner = 1e9; else if (traffic && runner > 100) runner = 5;
      express.visible = passing;
      bell -= dt;
      const blink = ringing && Math.floor(time * 3.2) % 2;
      signals.forEach(pair => pair.forEach((l, i) => { l.material = ringing && blink === i ? lampOn : lampOff; }));
      if (ringing && bell < 0 && (mode === 'cross' || player.z < 20)) { bell = 0.31; beep(700, 0.12, 'triangle', 0.05); }
      gates.forEach(({ arm, dir }) => { const to = ringing ? 0.02 : dir * 1.35; arm.rotation.z += (to - arm.rotation.z) * Math.min(1, dt * 5); });
      if (hen.hop < 1) {
        hen.hop = Math.min(1, hen.hop + dt / 0.17);
        hen.x = hen.from.x + (hen.to.x - hen.from.x) * hen.hop;
        hen.z = hen.from.z + (hen.to.z - hen.from.z) * hen.hop;
        hen.y = reduced ? 0 : Math.sin(hen.hop * Math.PI) * 1.1;
        if (hen.hop === 1 && queue.length) hop(...queue.shift());
      }
      const g = chicken.group, spin = Math.atan2(Math.sin(hen.turn - g.rotation.y), Math.cos(hen.turn - g.rotation.y));
      g.rotation.y += spin * Math.min(1, dt * 18);
      if (hen.down > 0) {
        hen.down -= dt;
        g.scale.set(1.35, 0.14, 1.35);
        if (hen.down <= 0) { g.scale.setScalar(1); Object.assign(hen, { r: hen.safe, c: 0, x: 0, z: row(hen.safe), y: 0, hop: 1, turn: 0 }); face(); }
      } else {
        const squash = hen.hop < 1 ? 1 + Math.sin(hen.hop * Math.PI) * 0.12 : 1 + (reduced ? 0 : Math.sin(time * 5) * 0.02);
        g.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
        const stage = stageAt(hen.r);
        if (mode === 'cross' && stage) {
          if (stage.rail ? passing && express.position.x - 8.5 < hen.x + 0.6 && express.position.x + 44 > hen.x - 0.6 : cars.some(car => car.r === hen.r && Math.abs(car.x - hen.x) < car.m.userData.half + 0.45 && Math.abs(hen.z - row(hen.r)) < 1.9)) hit(stage);
        }
      }
      settle();
      [fluff, confetti].forEach(pool => pool.forEach((p, i) => { if (p.life <= 0) return; p.life -= dt; p.v.y -= dt * 13; p.v.multiplyScalar(1 - dt * 1.4); p.m.position.addScaledVector(p.v, dt); p.m.rotation.set(time * 4 + i, time * 3 + i, i); if (p.life <= 0 || p.m.position.y < 0) { p.life = 0; p.m.visible = false; } }));
      const want = mode === 'cross' ? 1 : 0;
      eye = reduced ? want : eye + (want - eye) * Math.min(1, dt * 3.6);
      look.x += (hen.x * 0.55 - look.x) * Math.min(1, dt * 5);
      look.z += (Math.min(hen.z, 3.5) - look.z) * Math.min(1, dt * 5);
      if (eye > 0.002) {
        const tall = camera.aspect < 0.8, seatAt = V(look.x + (tall ? 3.4 : 6), tall ? 25 : 17.5, look.z + (tall ? 19 : 15.5)), k = eye * eye * (3 - 2 * eye), q = camera.quaternion.clone();
        camera.position.lerp(seatAt, k);
        spy.position.copy(seatAt);
        spy.lookAt(look.x, 0, look.z - (tall ? 1.5 : 2));
        camera.quaternion.copy(q.slerp(spy.quaternion, k));
      }
      if (want === 0 && eye < 0.01) eye = 0;
    }
  };
  const spy = new THREE.PerspectiveCamera();
  return self;
}
