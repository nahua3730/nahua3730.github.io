import * as THREE from 'three';
import { typeOut, reduced, tween, beep, thud, material, mesh, label, font } from './kit.js';
import { cube, solid, createTrain } from './blocks.js';
import { createPlatform, forgotten } from './platform.js';
import { createPane } from './pane.js';
import { createCrew } from './crew.js';

const LINE = 2.6, DOOR = 3.4;

export async function createGate(ctx) {
  const { $, camera, player, noise, scenery, tell, pause } = ctx, group = new THREE.Group();
  const site = createPlatform({ from: -70, to: 70, front: -5, back: 27 });
  group.add(site.group);
  [[-24, -2.4], [-13, -2.4], [13, -2.4], [26, -2.4], [-17, 14], [17, 14]].forEach(p => site.lamp(...p));
  site.fence(-40, -2.9, LINE);
  site.fence(2.9, 40, LINE);
  site.bench(8.6, 9.4, -0.5);
  site.bench(-20, -1, 0);
  [[-13.6, 3.9, 1], [5.4, 4, 2], [11, 4, 3], [17, 4, 4], [-19, 3.9, 5], [23, 4, 2]].forEach(p => site.planter(...p));
  [[-27, 9, 1.1], [27, 10, 1.2], [-40, 15, 1.5], [38, 17, 1.4], [16, 21, 1.1]].forEach(p => site.tree(...p));
  site.nameboard(15.5, -2.6, forgotten);
  const train = createTrain([[26 - DOOR, 'Quiet car']]);
  train.rotation.y = Math.PI;
  train.position.set(26, 0, -9);
  group.add(train);
  const doorX = DOOR;
  const bed = mesh(cube(180, 1, 8), material('#a79a8a', 1), 0, -2.4, -9);
  bed.castShadow = false;
  group.add(bed);
  [-10, -8].forEach(z => group.add(mesh(cube(180, 0.2, 0.2), material('#c4ccd2', 0.25, 0.6), 0, -1.8, z)));

  const cabinet = side => { const o = solid([[cube(1.3, 3.2, 4), '#3f8f86', 0, 1.6, 0], [cube(1.36, 0.24, 4.06), '#fdf6e6', 0, 3.2, 0], [cube(1.34, 0.3, 4.04), '#e2bd78', 0, 0.5, 0]]); o.position.set(side * 2.2, 0, LINE); group.add(o); return o; };
  cabinet(-1);
  const right = cabinet(1);
  const pad = label(1, 1.4, (c, w, h) => { c.fillStyle = '#1d3b38'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffc46b'; c.lineWidth = w * 0.06; [0.14, 0.26, 0.38].forEach(r => { c.beginPath(); c.arc(w * 0.34, h * 0.5, w * r, -0.8, 0.8); c.stroke(); }); }, 160), reader = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.26), new THREE.MeshBasicMaterial({ map: pad.texture }));
  reader.rotation.x = -Math.PI / 2;
  reader.position.set(0, 3.34, 1.1);
  right.add(reader);
  const lampOff = new THREE.MeshBasicMaterial({ color: '#c33a2c' }), lampOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.9, 0.8) }), light = mesh(new THREE.SphereGeometry(0.2, 20, 14), lampOff, 0, 3.42, 0);
  right.add(light);
  const wings = [-1, 1].map(side => { const hinge = new THREE.Group(), leaf = mesh(new THREE.BoxGeometry(1.45, 1.9, 0.12), new THREE.MeshStandardMaterial({ color: '#f08a5d', roughness: 0.4 }), -side * 0.74, 0, 0); hinge.position.set(side * 1.52, 2, LINE); hinge.add(leaf); group.add(hinge); return { hinge, side }; });
  const arch = label(6.4, 1.2, (c, w, h) => { c.fillStyle = '#2f6f69'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6e2'; c.font = font(h * 0.54, 650); c.textAlign = 'center'; c.fillText('To the sea', w / 2, h * 0.68); }, 150);
  const lintel = mesh(cube(6.4, 1.2, 0.4), [0, 0, 0, 0, 1, 1].map(face => face ? new THREE.MeshStandardMaterial({ map: arch.texture, roughness: 0.7 }) : material('#2f6f69', 0.7)), 0, 9.2, LINE);
  group.add(lintel, solid([[cube(0.34, 9.8, 0.34), '#2f6f69', -3, 4.9, LINE], [cube(0.34, 9.8, 0.34), '#2f6f69', 3, 4.9, LINE]]));

  const pane = await createPane(ctx, { name: 'Cardfolio', cover: 'shelf/cardfolio-home.jpg', sizes: { short: [9, 3.9], tall: [4.6, 6.6], wide: [8, 5] }, widths: { short: 1100, tall: 420, wide: 1280 }, x: -8, z: LINE + 1.4, base: 2.2, foot: true });
  group.add(pane.group);
  const card = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.01, 0.03), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.35 }));
  card.visible = false;
  card.castShadow = true;
  group.add(card);
  const crew = createCrew(group, player, [['pebble', 1, 9.2, 0.95, { x: 9.2, y: 1.78, face: -0.5 }], ['drop', 1, -1.2, 1, { x: 8, y: 0, face: -0.5 }], ['cloud', 1, -1.8, 1, { x: 10.6, y: 0, face: -0.5 }], ['bloom', -1, -1.4, 1, { x: -3.6, y: 0, face: 0.4 }]], 0);

  let busy = false, armed = true, paid = false;
  const swing = t => wings.forEach(({ hinge, side }) => { hinge.rotation.y = side * t * 1.5; });
  function unlock() { self.open = true; swing(1); light.material = lampOn; }
  async function begin() {
    if (pane.live() || busy) return;
    ctx.focus(true);
    armed = false;
    $('word').firstElementChild.textContent = 'Cardfolio';
    $('word').lastElementChild.textContent = self.open ? 'Gate open' : 'Gate closed';
    $('go').hidden = $('show').hidden = true;
    $('tip').textContent = self.open ? 'Look around. Every page works.' : 'Press Open under Next step.';
    $('lesson').hidden = false;
    pane.load('apps/cardfolio/index.html', loaded, leave);
    await pane.sit();
    typeOut($('tip'), self.open ? 'Look around. Every page works.' : 'The gate wants a card. Press Open under Next step.');
  }
  async function loaded(inside, doc) {
    const step = doc.querySelector('.first-step');
    if (step && !self.open) {
      await pause(reduced ? 200 : 1700);
      const r = step.getBoundingClientRect();
      if (r.bottom > inside.innerHeight - 80) inside.scrollTo({ top: inside.scrollY + r.top - 60, behavior: reduced ? 'auto' : 'smooth' });
    }
    if (self.open || paid || !/accounts-/.test(inside.location.pathname)) return;
    paid = true;
    const art = doc.querySelector('main img[src$=".svg"], img[src*="a/"][src$=".svg"]'), name = ([...doc.querySelectorAll('h1,h2')].filter(e => e.offsetParent).sort((a, b) => parseFloat(inside.getComputedStyle(b).fontSize) - parseFloat(inside.getComputedStyle(a).fontSize))[0]?.textContent || 'That card').trim();
    typeOut($('tip'), `${name}. The gate likes that one.`);
    if (art) new THREE.TextureLoader().load(art.src, map => { map.colorSpace = THREE.SRGBColorSpace; card.material.map = map; card.material.needsUpdate = true; });
    await pause(1900);
    pay();
  }
  async function pay() {
    busy = true;
    pane.close();
    $('lesson').hidden = true;
    const from = new THREE.Vector3(-8, pane.middle(), LINE + 1.8), to = new THREE.Vector3(2.2, 3.5, LINE + 1.1);
    card.visible = true;
    card.position.copy(from);
    await player.glide(0, LINE + (camera.aspect < 0.8 ? 11 : 8.6), -0.02, 0);
    await tween(1.1, t => { card.position.lerpVectors(from, to, t); card.position.y += Math.sin(t * Math.PI) * 2.4; card.rotation.set(-Math.PI / 2 * t, Math.sin(t * Math.PI) * 2.4, 0); });
    beep(1318, 0.13, 'sine', 0.1);
    setTimeout(() => beep(1760, 0.2, 'sine', 0.1), 130);
    light.material = lampOn;
    await pause(reduced ? 0 : 350);
    thud();
    await tween(0.6, swing);
    card.visible = false;
    unlock();
    crew.wave(4);
    noise.chime();
    ctx.done('cardfolio');
    busy = false;
    ctx.focus(false);
    tell(['Cardfolio. I’m still building that one.', 'The gate’s open. The train is waiting for me.'], false);
  }
  async function leave() {
    if (!pane.live() || !pane.seated() || busy) return;
    pane.close();
    $('lesson').hidden = true;
    await player.glide(-3, LINE + 10.5, 0, 0);
    ctx.focus(false);
  }
  const self = {
    id: 'cardfolio', cover: ['The platform'], group, begin, leave, crew, open: false, unlock,
    note: 'These are the real pages with made-up people and cards. Saving is off in this copy. Cardfolio is still in development, and the gate is only part of this story.',
    gem: [-8, pane.top() + 1, LINE + 1.4],
    targets: [pane.group, right],
    light: [2, 2, 42, 30],
    ready: () => self.open,
    bounds: (x, z) => {
      if (Math.abs(x) > 24 || z > 22 || z < -4.2 && !(Math.abs(x - doorX) < 1.5 && z > -5.4)) return false;
      if (Math.abs(z - LINE) < 2.5 && Math.abs(x) < 3.1) return self.open && Math.abs(x) < 1.1;
      if (Math.abs(z - LINE) < 0.9) return false;
      if (x < -3 && x > -13 && z > LINE && z < LINE + 3.2) return false;
      if (x > 5.6 && x < 11.6 && z > 7.6 && z < 11.2) return false;
      return !crew.riders.some(({ group: g }) => Math.hypot(g.position.x - x, g.position.z - z) < 1.6);
    },
    exit: () => player.z < -4.6 && Math.abs(player.x - doorX) < 1.6 ? 1 : 0,
    spawn: forward => forward ? { x: 0, z: 14.5, yaw: 0, pitch: 0.02 } : { x: doorX, z: -2.8, yaw: Math.PI, pitch: 0 },
    reach: x => THREE.MathUtils.clamp(x, -20, 20),
    near() { const close = Math.hypot(player.x + 8, player.z - LINE - 5) < 3.4 || !self.open && player.z < LINE + 4.6 && player.z > LINE && Math.abs(player.x) < 3; if (!close) armed = true; return close && armed && !self.open; },
    offer: () => self.open && Math.hypot(player.x + 8, player.z - LINE - 5) < 4 ? { text: 'Open Cardfolio' } : null,
    arrive() { ctx.sky(0, 0); scenery.dusk = scenery.night = 0; scenery.halt(true); noise.quiet(0.4); noise.sea(true); ctx.mark([-8, pane.top() + 1, LINE + 1.4]); },
    depart() { scenery.halt(false); noise.sea(false); },
    async start() {
      ctx.focus(false);
      if (!self.open) await tell(['There’s a train. I think I’m supposed to be on it.', 'The gate wants a card first.'], false);
    },
    drag: () => pane.live(),
    key: () => false,
    resize() { pane.resize(); },
    update(dt, time) { crew.update(dt, time); }
  };
  return self;
}
