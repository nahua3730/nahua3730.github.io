import * as THREE from 'three';
import { material, mesh, box, label, font } from './kit.js';
import { createDevice } from './devices.js';

const green = material('#234a42', 0.45, 0.25), wood = material('#7a4a2c', 0.7), dark = material('#14181a', 0.5), cream = material('#efe2c8', 0.6), metal = material('#a9b0b0', 0.3, 0.8);

function text(w, h, words, back, front) {
  const art = label(w, h, (c, cw, ch) => {
    c.fillStyle = back; c.fillRect(0, 0, cw, ch);
    c.fillStyle = front; c.textAlign = 'center'; c.font = font(ch * 0.62, 700); c.fillText(words, cw / 2, ch * 0.71);
  }, 180);
  const plane = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: art.texture }));
  plane.castShadow = plane.receiveShadow = false;
  return plane;
}
function screen(w, h) {
  const plane = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#111' }));
  plane.castShadow = plane.receiveShadow = false;
  plane.userData.size = [w, h];
  return plane;
}
const show = (plane, texture) => { plane.material.map = texture; plane.material.color.set('#fff'); plane.material.needsUpdate = true; };
const at = (object, x, y, z) => { object.position.set(x, y, z); return object; };

function createArcade(view) {
  const h = view[0] > view[1] ? 2.6 : 3, w = h * view[0] / view[1], W = Math.max(w + 0.7, 3.2);
  const group = new THREE.Group(), lime = material('#8cc63f', 0.4), brown = material('#5a3824', 0.6);
  [-1, 1].forEach(side => {
    const outline = new THREE.Shape([[-1.5, 0], [0.9, 0], [0.9, 3], [1.35, 3.3], [1.35, 3.75], [0.5, 4], [0.35, 7], [1, 7.3], [1, 8.2], [-1.5, 8.2]].map(([x, y]) => new THREE.Vector2(x, y)));
    const panel = mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), lime);
    panel.rotation.y = -Math.PI / 2;
    panel.position.x = side * W / 2 + 0.08;
    group.add(panel);
  });
  group.add(box(W, 8, 0.2, brown, 0, 4, -1.4), box(W, 3, 1.9, brown, 0, 1.55, -0.2), box(W, 0.2, 2.2, brown, 0, 8.05, -0.3), box(W, 3.4, 0.2, dark, 0, 5.45, 0));
  const glass = at(screen(w, h), 0, 5.35, 0.12);
  const sign = at(text(W - 0.2, 0.78, 'Job Finder', '#fff3df', '#4d7a16'), 0, 7.72, 0.92);
  const panel = new THREE.Group();
  panel.position.set(0, 3.52, 0.72);
  panel.rotation.x = 0.12;
  panel.add(box(W, 0.16, 1.25, dark, 0, 0, 0));
  const stick = new THREE.Group();
  stick.position.set(-0.75, 0.08, 0.38);
  stick.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 16), metal, 0, 0.25, 0), mesh(new THREE.SphereGeometry(0.17, 28, 20), material('#d23c22', 0.25), 0, 0.55, 0));
  panel.add(mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 32), metal, -0.75, 0.1, 0.38), stick);
  const buttons = ['#ffc21f', '#2ba8e0', '#d23c22'].map((color, i) => { const b = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 28), material(color, 0.3), 0.35 + i * 0.42, 0.12, 0.12 - (i % 2) * 0.12); panel.add(b); return b; });
  group.add(glass, sign, panel, box(1.1, 1.3, 0.06, dark, 0, 1.6, 0.77));
  [-0.25, 0.25].forEach(x => group.add(box(0.08, 0.34, 0.04, material('#ffb02e', 0.3, 0, { emissive: '#ff8a00', emissiveIntensity: 1.2 }), x, 1.8, 0.81, 0.01)));
  const light = new THREE.PointLight('#d9ff9a', 10, 7, 1.6);
  light.position.set(0, 6, 2);
  group.add(light);
  return { group, glass, stick, buttons, panel };
}

function createDisplay() {
  const group = new THREE.Group(), h = 3.3, w = h * 1180 / 738;
  group.add(box(w + 0.4, h + 0.4, 0.3, dark, 0, 5.3, 0, 0.12), box(0.26, 3.6, 0.26, green, -2, 1.8, -0.1), box(0.26, 3.6, 0.26, green, 2, 1.8, -0.1), box(5, 0.2, 1.6, green, 0, 0.1, 0));
  const glass = at(screen(w, h), 0, 5.3, 0.17);
  const camera = mesh(new THREE.SphereGeometry(0.06, 16, 12), material('#0b1a2a', 0.1, 0.5), 0, 7.03, 0.17);
  group.add(glass, camera, box(3.6, 0.75, 0.2, green, 0, 7.75, 0), at(text(3.4, 0.6, 'Talking Fingers', '#15302b', '#fff3df'), 0, 7.75, 0.12));
  return { group, glass };
}

function createGate() {
  const group = new THREE.Group();
  const flaps = [-1, 1].map(side => {
    group.add(box(0.8, 3.6, 3, cream, side * 1.75, 1.8, 0, 0.16), box(0.82, 0.5, 3.02, green, side * 1.75, 0.5, 0, 0.1));
    const flap = new THREE.Group();
    flap.position.set(side * 1.36, 2.3, 0);
    flap.add(box(1.25, 1.7, 0.08, new THREE.MeshStandardMaterial({ color: '#ff8c5a', transparent: true, opacity: 0.72, roughness: 0.2 }), -side * 0.64, 0, 0, 0.03));
    group.add(flap);
    return { flap, side };
  });
  const pad = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 36), new THREE.MeshStandardMaterial({ color: '#0d2b45', emissive: '#2f9bff', emissiveIntensity: 1.1, roughness: 0.3 }), -1.75, 3.65, -0.95);
  group.add(pad, box(0.16, 5.2, 0.16, green, -2, 5.6, 0), box(0.16, 5.2, 0.16, green, 2, 5.6, 0), box(4.6, 0.95, 0.24, green, 0, 7.8, 0));
  const sign = at(text(4.2, 0.72, 'Cardfolio', '#fff3df', '#8a5b00'), 0, 7.8, -0.14);
  sign.rotation.y = Math.PI;
  group.add(sign);
  return { group, flaps, pad, open: t => flaps.forEach(({ flap, side }) => { flap.rotation.y = side * t * 1.35; }) };
}

function createBench() {
  const group = new THREE.Group();
  [0, 0.42, 0.84].forEach(z => group.add(box(5, 0.12, 0.34, wood, 0, 1.9, z, 0.03)));
  [2.45, 2.9].forEach(y => group.add(box(5, 0.32, 0.1, wood, 0, y, -0.28, 0.03)));
  [-2.1, 2.1].forEach(x => group.add(box(0.14, 1.9, 1.1, green, x, 0.95, 0.4, 0.03), box(0.14, 1.4, 0.14, green, x, 2.5, -0.36, 0.03)));
  group.rotation.y = Math.PI;
  const laptop = createDevice('laptop');
  laptop.group.scale.setScalar(1.15);
  laptop.group.position.set(0, 2.7, 2.2);
  laptop.group.rotation.y = Math.PI;
  group.add(laptop.group, box(3, 0.12, 1.7, wood, 0, 1.94, 2.35, 0.04), box(2.5, 0.1, 0.1, green, 0, 0.5, 2.35, 0.02));
  [-1.25, 1.25].forEach(x => group.add(box(0.12, 1.9, 0.12, green, x, 0.95, 2.35, 0.03), box(0.16, 0.12, 1.4, green, x, 0.06, 2.35, 0.03)));
  return { group, laptop };
}

export function createPlaces(scene, apps, pick, view) {
  const arcade = createArcade(view), display = createDisplay(), gate = createGate(), bench = createBench();
  at(arcade.group, 23, 0, 3.4);
  at(display.group, -27.2, 0, 1.5);
  at(gate.group, 0, 0, 21.5);
  at(bench.group, -18, 0, 5.2);
  const hits = [['jobfinder', arcade, 'Play Job Finder'], ['talking-fingers', display, 'Sign with Talking Fingers'], ['cardfolio', gate, 'Tap in with Cardfolio'], ['patternlift', bench, 'Sit down with PatternLift']].map(([id, place, hint]) => {
    place.group.userData = { press: () => pick(apps.findIndex(app => app.id === id)), hint };
    scene.add(place.group);
    return place.group;
  });
  return { arcade, display, gate, bench, hits, show };
}
