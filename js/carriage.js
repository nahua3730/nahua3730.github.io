import * as THREE from 'three';
import { material, mesh, box, label, font } from './kit.js';

export const WIDE = 5.2, FRONT = -19, BACK = 19;
const HIGH = 9.6;

export function createCarriage(scene, name, { cloth: fabric = '#3f8f86', trim = '#2f6f69', wood = '#c98a52', mail = false, rear = '', ahead = 'Next car' } = {}) {
  const group = new THREE.Group();
  scene.add(group);
  const cream = material('#f7ecd6', 0.7), honey = material(wood, 0.55), oak = material('#a9683a', 0.6), velvet = material(fabric, 0.95), piping = material(trim, 0.9), brass = material('#e2bd78', 0.35, 0.25), dark = material('#3a2a24', 0.6);
  const add = (...items) => group.add(...items);

  const planks = label(4, 8, (c, w, h) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
      const v = (i * 7 + j * 5) % 6;
      c.fillStyle = ['#b9804f', '#c38a58', '#b27747', '#c79062', '#ad7244', '#bd8453'][v];
      c.fillRect(i * w / 8, (j - (i % 2) * 0.5) * h / 2.5, w / 8, h / 2.5);
      c.strokeStyle = 'rgba(70,36,16,.35)'; c.lineWidth = 2; c.strokeRect(i * w / 8, (j - (i % 2) * 0.5) * h / 2.5, w / 8, h / 2.5);
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(80,40,18,${Math.random() * 0.1})`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 30 + Math.random() * 90); }
  }, 128);
  planks.texture.wrapS = planks.texture.wrapT = THREE.RepeatWrapping;
  planks.texture.repeat.set(2.6, 4.8);
  const long = BACK - FRONT;
  const floor = mesh(new THREE.BoxGeometry(WIDE * 2 + 0.6, 0.3, long), new THREE.MeshStandardMaterial({ map: planks.texture, roughness: 0.42 }), 0, -0.15, 0);
  floor.castShadow = false;
  add(floor);

  const ceiling = new THREE.Shape();
  ceiling.moveTo(-WIDE - 0.3, 8.4);
  ceiling.quadraticCurveTo(-WIDE, HIGH, 0, HIGH + 0.35);
  ceiling.quadraticCurveTo(WIDE, HIGH, WIDE + 0.3, 8.4);
  ceiling.lineTo(WIDE + 0.3, 11);
  ceiling.lineTo(-WIDE - 0.3, 11);
  const top = mesh(new THREE.ExtrudeGeometry(ceiling, { depth: long, bevelEnabled: false, curveSegments: 24 }), cream, 0, 0, FRONT);
  add(top);
  for (let z = FRONT + 3.2; z < BACK; z += 6.3) {
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-WIDE, 8.45, z), new THREE.Vector3(0, HIGH + 1.35, z), new THREE.Vector3(WIDE, 8.45, z)), 24, 0.09, 8), honey);
    add(rib);
  }
  const globe = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.12, 0.86) });
  for (let z = -12.6; z <= 12.7; z += 6.3) add(mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.18, 28), brass, 0, HIGH + 0.02, z), Object.assign(mesh(new THREE.SphereGeometry(0.42, 28, 18), globe, 0, HIGH - 0.32, z), { castShadow: false }));

  const PITCH = 6.3, panes = [-12.6, -6.3, 0, 6.3, 12.6], glass = new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.04, depthWrite: false });
  [-1, 1].forEach(side => {
    const x = side * (WIDE + 0.12);
    add(box(0.34, 3.1, long, honey, x, 1.55, 0, 0.03), box(0.34, 1.1, long, cream, x, 8.6, 0, 0.03));
    add(box(0.5, 0.16, long, oak, x - side * 0.1, 3.14, 0, 0.05), box(0.42, 0.14, long, oak, x - side * 0.06, 8.02, 0, 0.04));
    for (let i = 0; i <= panes.length; i++) add(box(0.4, 5.2, 0.62, honey, x, 5.6, -15.75 + i * PITCH, 0.08));
    [-1, 1].forEach(end => add(box(0.34, 5.2, 3.3, cream, x, 5.6, end * 17.4, 0.03)));
    panes.forEach(z => {
      add(box(0.16, 0.12, PITCH - 0.6, brass, x, 6.5, z, 0.03));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(PITCH - 0.6, 4.8), glass);
      pane.position.set(x, 5.6, z);
      pane.rotation.y = -side * Math.PI / 2;
      add(pane);
    });
    const seat = side * (WIDE - 0.95);
    if (mail && side < 0) {
      add(box(2, 0.22, 27, oak, seat, 3.06, 2.4, 0.06), box(1.7, 2.9, 26.6, honey, seat - 0.05, 1.45, 2.4, 0.04));
      for (let z = -9.6; z < 15.6; z += 2.4) add(box(0.06, 0.95, 2.1, oak, seat + 0.83, 2.25, z, 0.03), box(0.06, 1.2, 2.1, oak, seat + 0.83, 1, z, 0.03), box(0.12, 0.1, 0.5, brass, seat + 0.89, 2.35, z, 0.04), box(0.12, 0.1, 0.5, brass, seat + 0.89, 1.15, z, 0.04));
    } else {
    add(box(1.9, 0.5, 31.6, velvet, seat, 1.55, 0, 0.2), box(1.7, 1.3, 31.2, oak, seat + side * 0.05, 0.65, 0, 0.05));
    const back = box(0.42, 1.7, 31.6, velvet, side * (WIDE - 0.24), 2.55, 0, 0.18);
    add(back);
    for (let i = 0; i <= 10; i++) add(box(0.05, 0.06, 0.05, piping, seat, 1.8, -15.75 + i * 3.15, 0.02), box(1.86, 0.04, 0.06, piping, seat, 1.8, -15.75 + i * 3.15, 0.02));
    [-15.9, 15.9].forEach(z => add(box(1.95, 2.3, 0.18, honey, seat, 2, z, 0.08)));
    add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 8.6, 16), brass, side * (WIDE - 1.9), 4.6, 15.9));
    }
    const rod = mesh(new THREE.CylinderGeometry(0.06, 0.06, 31.6, 14), brass, side * 2.7, 8.15, 0);
    rod.rotation.x = Math.PI / 2;
    add(rod);
    const rack = [0, 0.4, 0.8].map(d => { const o = mesh(new THREE.CylinderGeometry(0.045, 0.045, 31.6, 10), brass, side * (WIDE - 0.4 - d), 7.72 - d * 0.1, 0); o.rotation.x = Math.PI / 2; return o; });
    add(...rack);
  });

  const straps = [];
  const cloth = material('#f3e3c2', 0.8), ring = new THREE.TorusGeometry(0.27, 0.05, 12, 30);
  if (!mail) [-1, 1].forEach(side => { for (let z = -14.2; z <= 14.3; z += 2.03) {
    const strap = new THREE.Group();
    strap.position.set(side * 2.7, 8.1, z);
    const loop = mesh(ring, cream, 0, -1.28, 0);
    loop.rotation.y = Math.PI / 2;
    strap.add(box(0.05, 1, 0.16, cloth, 0, -0.52, 0, 0.02), loop);
    strap.userData.seed = z * 0.7 + side;
    straps.push(strap);
    group.add(strap);
  } });

  const plaque = text => label(3, 0.62, (c, w, h) => { c.fillStyle = trim; c.beginPath(); c.roundRect(0, 0, w, h, h * 0.2); c.fill(); c.fillStyle = '#fff6e2'; c.font = font(h * 0.52, 650); c.textAlign = 'center'; c.fillText(text, w / 2, h * 0.68); }, 200).texture;
  const wall = (z, dir) => {
    const w = WIDE * 2 + 0.6;
    if (dir > 0) add(box(w, HIGH + 1, 0.4, honey, 0, HIGH / 2, z, 0.04));
    else {
      add(box(6.9, HIGH + 1, 0.4, cream, -2.05, HIGH / 2, z, 0.04), box(1, HIGH + 1, 0.4, cream, 5, HIGH / 2, z, 0.04), box(3.7, 3, 0.4, cream, 2.95, 8.6, z + 0.002, 0.04), box(6.9, 1.9, 0.46, honey, -2.05, 0.95, z, 0.04), box(1, 1.9, 0.46, honey, 5, 0.95, z, 0.04));
    }
  };
  wall(FRONT, -1);
  if (!rear) wall(BACK, 1);
  else {
    const back = new THREE.Group(), w = WIDE * 2 + 0.6;
    back.add(box(6.9, HIGH + 1, 0.4, honey, -2.05, HIGH / 2, 0, 0.04), box(1, HIGH + 1, 0.4, honey, 5, HIGH / 2, 0, 0.04), box(3.7, 3, 0.4, honey, 2.95, 8.6, 0.002, 0.04));
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 7.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.36, 1.05) }));
    glow.position.set(2.95, 3.6, -1.2);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshBasicMaterial({ map: plaque(rear), transparent: true }));
    board.position.set(2.95, 7.95, 0.24);
    back.add(glow, board);
    back.position.z = BACK;
    back.rotation.y = Math.PI;
    add(back);
  }

  const door = new THREE.Group();
  door.position.set(2.95, 0, FRONT + 0.02);
  door.add(box(3.1, 3, 0.16, oak, 0, 1.5, 0, 0.04), box(3.1, 0.6, 0.16, oak, 0, 6.85, 0, 0.04), box(0.45, 4, 0.16, oak, -1.32, 5, 0, 0.04), box(0.45, 4, 0.16, oak, 1.32, 5, 0, 0.04), box(0.12, 0.9, 0.16, brass, -1.25, 3.4, 0.14, 0.05));
  add(door);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 7.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.36, 1.05) }));
  beyond.position.set(2.95, 3.6, FRONT - 1.4);
  add(beyond, box(3.6, 0.2, 1.8, dark, 2.95, -0.1, FRONT - 0.9), box(0.2, 7.4, 1.6, honey, 1.2, 3.6, FRONT - 0.8), box(0.2, 7.4, 1.6, honey, 4.7, 3.6, FRONT - 0.8), box(3.6, 0.2, 1.6, honey, 2.95, 7.3, FRONT - 0.8));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshBasicMaterial({ map: plaque(ahead), transparent: true }));
  sign.position.set(2.95, 7.95, FRONT + 0.24);
  add(sign);

  const h = 3.7, w = h * 1.6, frame = new THREE.Group();
  frame.position.set(-1.95, 5.35, FRONT + 0.3);
  frame.add(box(w + 0.36, h + 0.36, 0.24, dark, 0, 0, 0, 0.12));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#111' }));
  screen.position.z = 0.135;
  screen.userData.size = [w, h];
  frame.add(screen);
  const title = label(4, 0.6, (c, cw, ch) => { c.fillStyle = '#6b4a34'; c.font = font(ch * 0.66, 650); c.textAlign = 'center'; c.fillText(name, cw / 2, ch * 0.72); }, 200);
  const heading = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.6), new THREE.MeshBasicMaterial({ map: title.texture, transparent: true }));
  heading.position.set(0, h / 2 + 0.62, 0.02);
  frame.add(heading);
  if (!mail) add(frame);

  const beams = [];
  const beamMaterial = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { tint: { value: new THREE.Color('#fff2d0') }, power: { value: 0.1 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 at; uniform vec3 tint; uniform float power; void main() { gl_FragColor = vec4(tint, power * smoothstep(0., .25, at.x) * smoothstep(1., .75, at.x) * (1. - at.y) * smoothstep(0., .1, at.y)); }' });
  panes.forEach(z => { const beam = new THREE.Mesh(new THREE.BufferGeometry(), beamMaterial); beam.userData.z = z; beam.renderOrder = 5; beams.push(beam); group.add(beam); });
  function shine(sun, tint, power) {
    beamMaterial.uniforms.tint.value.copy(tint);
    beamMaterial.uniforms.power.value = power;
    beams.forEach(beam => {
      const z = beam.userData.z, points = [], uv = [], index = [];
      [0, 0.33, 0.66, 1].forEach((k, i) => {
        const y = 3.4 + k * 4.4, reach = Math.min(WIDE * 2, y / Math.max(0.05, sun.y) * sun.x);
        [[z - 2.7, 0], [z + 2.7, 1]].forEach(([pz, u]) => { points.push(WIDE, y, pz, WIDE - reach, y - reach * sun.y / sun.x, pz - reach * sun.z / sun.x); uv.push(u, 0, u, 1); });
        const o = i * 4;
        index.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      });
      beam.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      beam.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      beam.geometry.setIndex(index);
      beam.geometry.computeBoundingSphere();
    });
  }
  function update(dt, time, still) {
    if (still) return;
    straps.forEach(strap => { strap.rotation.x = Math.sin(time * 1.9 + strap.userData.seed * 0.12) * 0.09 + Math.sin(time * 3.1 + strap.userData.seed) * 0.025; strap.rotation.z = Math.sin(time * 1.3 + strap.userData.seed) * 0.03; });
  }
  const slide = t => { door.position.x = 2.95 + t * 3; door.visible = t < 0.98; };
  return { globe, group, screen, frame, door, slide, update, shine, seat: 1.82 };
}
