import * as THREE from 'three';
import { material, mesh, box, roundedRect, label, font } from './kit.js';
import { createStrap } from './hands.js';

const aluminium = material('#aeb4b8', 0.32, 0.85);
const black = material('#0a0b0d', 0.25, 0.3);
const keyColor = material('#17191c', 0.6);

export const viewport = { laptop: [1180, 738], phone: [402, 874], watch: [208, 248] };

const strapColor = material('#e8dcc4', 0.7);
const clock = label(2.08, 2.48, () => {});
let minute = '';
function tick() {
  const now = new Date(), time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ [AP]M/, '');
  if (time === minute) return;
  minute = time;
  clock.paint((c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.fillStyle = '#fff3df'; c.font = font(h * 0.3, 600); c.fillText(time, w / 2, h * 0.56);
    c.fillStyle = '#ffc46b'; c.font = font(h * 0.095, 600); c.fillText(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), w / 2, h * 0.24);
  });
}
export function clockTexture() { tick(); return clock.texture; }
setInterval(tick, 5000);

function screenPlane(w, h, radius) {
  const geometry = new THREE.ShapeGeometry(roundedRect(w, h, radius), 10);
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const plane = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#111', toneMapped: false }));
  return plane;
}

export function createDevice(kind) {
  const group = new THREE.Group();
  const height = 1, width = viewport[kind][0] / viewport[kind][1];
  const screen = screenPlane(width, height, { phone: 0.055, laptop: 0.012, watch: 0.2 }[kind]);
  let base, strap;
  if (kind === 'phone') {
    group.add(box(width + 0.055, height + 0.055, 0.075, aluminium, 0, 0, -0.045, 0.035));
    group.add(mesh(new THREE.ShapeGeometry(roundedRect(width + 0.035, height + 0.035, 0.07), 12), black, 0, 0, -0.006));
    group.add(box(0.012, 0.13, 0.03, aluminium, width / 2 + 0.031, 0.16, -0.045, 0.005));
  } else if (kind === 'watch') {
    group.add(box(width + 0.12, height + 0.12, 0.2, black, 0, 0, -0.1, 0.09));
    group.add(mesh(new THREE.ShapeGeometry(roundedRect(width + 0.1, height + 0.1, 0.25), 16), black, 0, 0, 0.0005));
    const shell = new THREE.ExtrudeGeometry(roundedRect(width + 0.16, height + 0.16, 0.28), { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 5, curveSegments: 16 });
    group.add(mesh(shell, aluminium, 0, 0, -0.21));
    const crown = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 32), aluminium, width / 2 + 0.13, 0.2, -0.12);
    crown.rotation.z = Math.PI / 2;
    group.add(crown, box(0.03, 0.3, 0.07, aluminium, width / 2 + 0.11, -0.2, -0.12, 0.012));
    strap = createStrap(strapColor);
    group.add(strap.group);
  } else {
    group.add(box(width + 0.07, height + 0.08, 0.03, aluminium, 0, 0, -0.024, 0.014));
    group.add(mesh(new THREE.ShapeGeometry(roundedRect(width + 0.05, height + 0.06, 0.035), 12), black, 0, 0, -0.007));
    base = new THREE.Group();
    base.position.set(0, -height / 2 - 0.045, -0.02);
    base.rotation.x = 0.13;
    base.add(box(width + 0.07, 0.035, 1.02, aluminium, 0, 0, 0.5, 0.016));
    const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.088, 0.008, 0.075), keyColor, 60);
    const place = new THREE.Matrix4();
    for (let i = 0; i < 60; i++) keys.setMatrixAt(i, place.makeTranslation((i % 12 - 5.5) * 0.108, 0.02, 0.14 + Math.floor(i / 12) * 0.094));
    base.add(keys);
    base.add(box(0.56, 0.006, 0.3, material('#9ea4a8', 0.4, 0.7), 0, 0.017, 0.8, 0.002));
    group.add(base);
  }
  screen.position.z = 0.002;
  group.add(screen);
  const show = texture => { screen.material.map = texture; screen.material.color.set(texture ? '#fff' : '#111'); screen.material.needsUpdate = true; };
  return { group, base, strap, screen, width, height, show, kind };
}
