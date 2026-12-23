import * as THREE from 'three';
import { material, mesh, reduced } from './kit.js';
import { fur, surface, blend } from './hands.js';

const cone = (a, b, ra, rb) => ({ a, d: b.map((v, i) => v - a[i]), ra, rb });
function capsule(x, y, z, { a, d, ra, rb }) {
  const px = x - a[0], py = y - a[1], pz = z - a[2], long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, rr = ra - rb, a2 = long - rr * rr;
  const up = px * d[0] + py * d[1] + pz * d[2], over = up - long;
  const side = (px * long - d[0] * up) ** 2 + (py * long - d[1] * up) ** 2 + (pz * long - d[2] * up) ** 2;
  const y2 = up * up * long, z2 = over * over * long, k = Math.sign(rr) * rr * rr * side;
  if (Math.sign(over) * a2 * z2 > k) return Math.sqrt(side + z2) / long - rb;
  if (Math.sign(up) * a2 * y2 < k) return Math.sqrt(side + y2) / long - ra;
  return (Math.sqrt(side * a2 / long) + up * rr) / long - ra;
}
const legs = [-1, 1].map(side => cone([side * 0.54, -1.2, 0], [side * 0.54, -2.4, 0], 0.46, 0.46));
const flame = [cone([0, 0.2, 0], [0.05, 0.95, 0], 1.42, 0.86), cone([0.14, 0.95, 0], [0.52, 2.3, 0], 0.8, 0.29), cone([0.95, 0.2, 0], [1.24, 1.56, 0], 0.8, 0.23), cone([-0.95, 0.2, 0], [-1.12, 1.4, 0], 0.8, 0.23)];
function body(x, y, z) {
  const low = Math.max(0, -y) * 0.08;
  let d = (Math.hypot(x / (2.1 + low), (y + 0.3) / 1.66, z / 1.62) - 1) * 1.55;
  const deep = z / 1.02;
  flame.forEach((part, i) => { d = blend(d, capsule(x, y, deep, part), i > 1 ? 0.14 : 0.5); });
  legs.forEach(leg => { d = blend(d, capsule(x, y, z, leg), 0.09); });
  return d * 0.75;
}
function front(x, y) {
  let z = 3;
  for (let i = 0; i < 80; i++) z -= body(x, y, z) * 0.9;
  return z;
}

export function createCreature() {
  const group = new THREE.Group(), limbs = {}, base = 3.05;
  const white = material('#fbfaf7', 0.25), blue = material('#2f9fe0', 0.18), black = material('#1a1512', 0.5), boots = material('#f4f1ec', 0.5), shine = new THREE.MeshBasicMaterial({ color: '#fff' });
  const shaft = cone([0, 0.62, 0], [0, 0.5, 0], 0.56, 0.56), toe = cone([0, 0.42, 0], [0, 0.4, 0.42], 0.52, 0.5);
  const bootShape = surface((x, y, z) => Math.max(blend(Math.max(capsule(x, y, z, shaft), y - 0.98), capsule(x, y, z, toe), 0.16), 0.02 - y) * 0.9, 0.05, [-0.7, -0.1, -0.7], [29, 25, 36]);
  const skin = fur.clone();
  skin.color.set('#fff');
  skin.vertexColors = true;
  const geometry = surface(body, 0.085, [-2.45, -3, -1.9], [58, 68, 46]), p = geometry.attributes.position, colors = [];
  const yellow = fur.color, red = new THREE.Color('#ee2f1c'), mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const near = p.getZ(i) > 0 ? Math.min(Math.hypot(p.getX(i) - 0.98, p.getY(i) + 0.06), Math.hypot(p.getX(i) + 0.98, p.getY(i) + 0.06)) : 9;
    mix.copy(yellow).lerp(red, 0.96 * THREE.MathUtils.smoothstep(0.44 - near, 0, 0.34));
    colors.push(mix.r, mix.g, mix.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const torso = new THREE.Group();
  torso.position.y = base;
  torso.add(mesh(geometry, skin));
  const pupils = [];
  [-1, 1].forEach(side => {
    const x = side * 0.32, y = 0.52, eye = new THREE.Group();
    eye.position.set(x, y, front(0.3, y) - 0.04);
    eye.rotation.set(-0.12, side * 0.05, side * -0.04);
    const ball = mesh(new THREE.SphereGeometry(1, 36, 24), white);
    ball.scale.set(0.36, 0.54, 0.24);
    const pupil = new THREE.Group(), iris = mesh(new THREE.SphereGeometry(1, 32, 20), blue), spark = mesh(new THREE.SphereGeometry(1, 16, 12), shine, -0.08, 0.17, 0.115);
    iris.scale.set(0.275, 0.43, 0.12);
    spark.scale.set(0.045, 0.1, 0.03);
    spark.rotation.z = -0.3;
    pupil.add(iris, spark);
    pupil.position.set(-side * 0.04, 0.02, 0.15);
    eye.add(ball, pupil);
    [0.28, 0.72].forEach((lean, i) => { const lash = mesh(new THREE.CapsuleGeometry(0.026, 0.16, 6, 10), black, side * (0.36 - i * 0.12), 0.42 + i * 0.13, 0.02); lash.rotation.z = -side * (1.05 - lean); eye.add(lash); });
    pupils.push(pupil);
    torso.add(eye);
    const boot = mesh(bootShape, boots, side * 0.54, 0, 0);
    group.add(boot);
    const arm = new THREE.Group();
    arm.position.set(side * 1.72, base - 0.55, 0.1);
    const parts = [cone([0, 0.1, 0], [0, -1.35, 0], 0.36, 0.38), cone([-side * 0.12, -1.05, 0.1], [-side * 0.4, -1.16, 0.26], 0.15, 0.13)];
    arm.add(mesh(surface((x, y, z) => blend(capsule(x, y, z, parts[0]), capsule(x, y, z, parts[1]), 0.12) * 0.9, 0.055, [-0.72, -1.95, -0.6], [27, 48, 24]), fur));
    group.add(arm);
    limbs[side] = arm;
  });
  const smile = mesh(new THREE.TorusGeometry(0.25, 0.026, 12, 28, Math.PI * 0.72), black, 0, -0.12, Math.max(front(0, -0.38), front(0.24, -0.2)) + 0.012);
  smile.rotation.set(0.12, 0, Math.PI * 1.14);
  torso.add(smile);
  group.add(torso);
  group.visible = false;
  let hold = null;
  const spot = (x, y) => { const px = 1.72 + (x - 0.72) * 1.9, py = 2.62 + (y + 0.08) * 1.9, z = front(px, py - base); return new THREE.Vector3(px, py, z > 0 ? Math.max(0.6, z + 0.32) : 0.6); };
  const down = new THREE.Vector3(0, -1, 0), way = new THREE.Vector3();
  function aim() {
    const arm = limbs[1];
    arm.position.set(1.72, base - 0.55, 0.7);
    way.copy(spot(hold.x, hold.y)).sub(arm.position);
    const far = way.length();
    arm.quaternion.setFromUnitVectors(down, way.normalize());
    arm.position.addScaledVector(way, far - 1.3);
    arm.scale.setScalar(1);
  }
  const reach = paw => { hold = paw; };
  const update = time => {
    if (!group.visible) return;
    const t = reduced ? 0.4 : time;
    if (hold) aim();
    else { limbs[1].position.set(1.72, base - 0.55, 0.1); limbs[1].scale.setScalar(1); limbs[1].rotation.set(0, 0, 2.35 + Math.sin(t * 7) * 0.26); }
    limbs[-1].rotation.z = -0.28 - Math.sin(t * 2) * 0.05;
    torso.scale.y = 1 + Math.sin(t * 2.4) * 0.008;
    group.rotation.z = Math.sin(t * 3.5) * 0.02;
    const blink = t % 3.4 < 0.14 && !reduced ? 0.08 : 1;
    pupils.forEach(pupil => { pupil.scale.y = blink; });
  };
  return { group, update, reach, spot };
}
