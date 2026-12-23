import * as THREE from 'three';
import { material, mesh, box, roundedRect, label, font } from './kit.js';
import { clockTexture, createDevice } from './devices.js';

export function createMachine(apps, actions) {
  const machine = new THREE.Group();
  const paint = material('#c93a22', 0.34, 0.1);
  const dark = material('#2a0d08', 0.6);
  const cream = material('#f6e9d6', 0.6);
  const chrome = material('#dfe3e6', 0.2, 1);
  const W = 5.8, H = 9, cx = -0.62, gw = 3.95, gh = 5.75, gy = 0.42;

  const plate = (outer, holes, depth, z) => {
    outer.holes.push(...holes);
    return mesh(new THREE.ExtrudeGeometry(outer, { depth, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 16 }), paint, 0, 0, z);
  };
  machine.add(plate(roundedRect(W, H, 0.32), [roundedRect(W - 0.4, H - 0.4, 0.2, 0, 0, THREE.Path)], 2.3, -1.2));
  machine.add(plate(roundedRect(W, H, 0.32), [roundedRect(gw, gh, 0.16, cx, gy, THREE.Path), roundedRect(2.7, 0.85, 0.14, cx, -3.2, THREE.Path)], 0.12, 1.15));
  machine.add(box(W - 0.2, H - 0.2, 0.1, paint, 0, 0, -1.2));
  const lining = material('#2d5650', 0.75);
  machine.add(box(gw + 0.3, gh + 0.3, 0.06, lining, cx, gy, -0.8));
  [-1, 1].forEach(side => machine.add(box(0.06, gh + 0.3, 2, lining, cx + side * (gw / 2 + 0.08), gy, 0.15)));
  machine.add(box(gw + 0.2, 0.06, 2, lining, cx, gy + gh / 2 + 0.08, 0.15));
  machine.add(box(3, 1.1, 0.06, dark, cx, -3.2, 0.5));
  [-2.3, 2.3].forEach(x => machine.add(box(0.55, 0.22, 2, dark, x, -4.62, 0)));

  const strip = mesh(new THREE.BoxGeometry(gw - 0.2, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.5, 1.2) }), cx, gy + gh / 2 - 0.03, 0.98);
  strip.castShadow = false;
  machine.add(strip);
  [[2.9, 5], [1, 3.2], [-0.9, 3.2]].forEach(([y, power]) => {
    const light = new THREE.PointLight('#ffe9c8', power, 7, 1.6);
    light.position.set(cx, y, 0.95);
    machine.add(light);
  });

  const sign = label(5, 0.95, (c, w, h) => {
    c.fillStyle = '#fff3df'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c93a22'; c.font = font(h * 0.92, 700);
    const gap = h * 0.07, parts = ['na', '-', 'hua'], widths = parts.map(part => c.measureText(part).width);
    let x = (w - widths.reduce((a, b) => a + b) - gap * 2) / 2;
    parts.forEach((part, i) => { c.fillText(part, x, h * 0.78); x += widths[i] + gap; });
  });
  const signPlane = mesh(new THREE.PlaneGeometry(5, 0.86), new THREE.MeshBasicMaterial({ map: sign.texture, color: new THREE.Color(0.98, 0.95, 0.88) }), 0, 3.88, 1.33);
  sign.texture.repeat.y = 0.905; sign.texture.offset.y = 0.047;
  signPlane.castShadow = signPlane.receiveShadow = false;
  machine.add(signPlane);

  const glass = mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.05, roughness: 0.05, envMapIntensity: 0.35 }), cx, gy, 1.22);
  glass.castShadow = glass.receiveShadow = false;
  machine.add(glass);

  const flap = new THREE.Group();
  flap.position.set(cx, -2.8, 1.12);
  flap.add(box(2.62, 0.78, 0.05, material('#7d1f0b', 0.3), 0, -0.4, 0, 0.02));
  const push = label(2, 0.7, (c, w, h) => { c.fillStyle = '#ffd9cc'; c.font = font(h * 0.34); c.textAlign = 'center'; c.fillText('push', w / 2, h * 0.62); });
  const pushPlane = mesh(new THREE.PlaneGeometry(2, 0.7), new THREE.MeshBasicMaterial({ map: push.texture, transparent: true }), 0, -0.4, 0.03);
  pushPlane.castShadow = false;
  flap.add(pushPlane);
  machine.add(flap);

  const px = 2.12;
  const screen = label(1.1, 0.5, () => {}, 400);
  const say = (top, bottom) => screen.paint((c, w, h) => {
    c.fillStyle = '#230a04'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd36a';
    c.font = font(h * 0.34); c.fillText(top, w * 0.07, h * 0.44);
    let size = h * 0.24;
    c.font = font(size);
    while (c.measureText(bottom).width > w * 0.86) c.font = font(--size);
    c.fillText(bottom, w * 0.07, h * 0.79);
  });
  machine.add(box(1.2, 0.62, 0.08, dark, px, 2.75, 1.32, 0.05));
  const screenMesh = mesh(new THREE.PlaneGeometry(1.1, 0.5), new THREE.MeshBasicMaterial({ map: screen.texture }), px, 2.75, 1.366);
  screenMesh.castShadow = false;
  machine.add(screenMesh);

  const hits = [], keys = {};
  ['1', '2', '3', '4', '5', 'i'].forEach((name, i) => {
    const key = new THREE.Group();
    key.position.set(px - 0.36 + (i % 3) * 0.36, 2.12 - Math.floor(i / 3) * 0.37, 1.34);
    key.add(box(0.3, 0.3, 0.14, cream, 0, 0, 0, 0.05));
    const text = label(0.28, 0.28, (c, w, h) => { c.fillStyle = '#2b0a02'; c.font = font(h * 0.62, 700); c.textAlign = 'center'; c.fillText(name, w / 2, h * 0.72); }, 400);
    const top = mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: text.texture, transparent: true }), 0, 0, 0.073);
    top.castShadow = false;
    key.add(top);
    key.userData.press = () => actions.key(name);
    machine.add(key);
    hits.push(key);
    keys[name] = key;
  });
  machine.add(box(0.5, 0.62, 0.07, chrome, px, 1, 1.31, 0.05), box(0.05, 0.34, 0.03, dark, px, 1.02, 1.35, 0.01), box(1.05, 0.2, 0.1, dark, px, 0.2, 1.31, 0.04));
  const slip = new THREE.Group();
  slip.position.set(px, 0.18, 1.38);
  slip.rotation.x = -0.12;
  const slipText = label(0.82, 0.86, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1b1b1b'; c.textAlign = 'center';
    c.font = font(h * 0.2, 700); c.fillText('résumé', w / 2, h * 0.4);
    [0.55, 0.66, 0.77].forEach((y, i) => c.fillRect(w * 0.16, h * y, w * (i === 2 ? 0.42 : 0.68), h * 0.03));
  }, 400);
  slip.add(mesh(new THREE.PlaneGeometry(0.82, 0.86), new THREE.MeshStandardMaterial({ map: slipText.texture, roughness: 0.9, side: THREE.DoubleSide }), 0, -0.42, 0.05));
  slip.userData = { press: () => actions.resume(), hint: 'Print my résumé' };
  machine.add(slip);
  hits.push(slip);

  const shelfY = [1.55, -0.33, -2.2];
  shelfY.forEach(y => {
    machine.add(box(gw - 0.06, 0.07, 1.75, cream, cx, y, 0.05, 0.02));
    machine.add(box(gw - 0.06, 0.2, 0.05, dark, cx, y - 0.04, 0.94, 0.02));
  });

  const spare = label(1.3, 0.8, (c, w, h) => {
    c.fillStyle = '#fff3df'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c93a22'; c.textAlign = 'center'; c.font = font(h * 0.2, 700);
    c.fillText('Next project', w / 2, h * 0.45); c.fillText('goes here', w / 2, h * 0.7);
  }, 300);
  const card = mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshStandardMaterial({ map: spare.texture, roughness: 0.8, side: THREE.DoubleSide }), cx + 0.98, shelfY[2] + 0.46, 0.2);
  card.rotation.set(-0.16, -0.08, 0);
  machine.add(card);

  const slots = apps.filter(app => app.device !== 'watch').map((app, i) => {
    const x = cx + (i % 2 ? 0.98 : -0.98), y = shelfY[Math.floor(i / 2)];
    const holder = new THREE.Group();
    holder.position.set(x, y + 0.05, 0.3);
    const devices = [];
    const add = (kind, scale, dx, dz, turn) => {
      const device = createDevice(kind);
      device.group.scale.setScalar(scale);
      device.group.position.set(dx, scale * (kind === 'phone' ? 0.53 : 0.6), dz);
      device.group.rotation.set(-0.06, turn, 0);
      holder.add(device.group);
      devices.push(device);
    };
    if (app.device === 'phone') { add('phone', 1.52, -0.45, 0.1, 0.12); }
    else add('laptop', 1.12, 0, -0.35, i % 2 ? -0.06 : 0.06);
    machine.add(holder);
    const tag = label(1.86, 0.17, (c, w, h) => {
      c.fillStyle = '#fff3df'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2b0a02'; c.font = font(h * 0.8, 650); c.fillText(`${app.code}  ${app.name}`, h * 0.4, h * 0.78);
    }, 400);
    const tagPlane = mesh(new THREE.PlaneGeometry(1.8, 0.165), new THREE.MeshBasicMaterial({ map: tag.texture }), x, y - 0.04, 0.975);
    tagPlane.castShadow = false;
    machine.add(tagPlane);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2, 1), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, y + 0.86, 0.7);
    hit.userData = { index: i, press: () => actions.pick(i), hint: app.name };
    if (app.device === 'phone') { hit.scale.x = 0.5; hit.position.x -= 0.46; }
    machine.add(hit);
    hits.push(hit);
    return { holder, devices, home: holder.position.clone(), nudge: 0 };
  });
  apps.forEach((app, i) => {
    if (app.device !== 'watch') return;
    const beside = slots[apps.findIndex(other => other.id === app.beside)];
    const holder = new THREE.Group();
    holder.position.copy(beside.home);
    holder.position.x += 0.47;
    const device = createDevice('watch');
    device.show(clockTexture());
    device.group.scale.setScalar(0.5);
    device.group.position.set(0, 0.68, 0.12);
    device.group.rotation.x = -0.08;
    device.strap.wrap(1);
    holder.add(device.group);
    const stand = box(0.34, 0.62, 0.26, cream, holder.position.x, holder.position.y + 0.3, holder.position.z - 0.14, 0.1);
    machine.add(holder, stand);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.6, 1), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(holder.position.x, holder.position.y + 0.8, 0.72);
    hit.userData = { index: i, press: () => actions.pick(i), hint: 'Put on the watch' };
    machine.add(hit);
    hits.push(hit);
    slots[i] = { holder, devices: [device], home: holder.position.clone(), nudge: 0 };
  });

  return { group: machine, slots, hits, keys, say, flap, hatch: new THREE.Vector3(cx, -3.2, 1.5), front: H };
}
