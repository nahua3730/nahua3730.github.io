import * as THREE from 'three';
import { typeOut, reduced, tween, beep, thud, mesh, box, material, label, font } from './kit.js';
import { createCarriage, WIDE, FRONT } from './carriage.js';
import { createCrew } from './crew.js';
import { createHand } from './hands.js';
import { createDevice, clockTexture } from './devices.js';
import { all, categories } from '../apps/jotdown/notes.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)));
const behind = basis([-1, 0, 0], [0, 0, -1], [0, -1, 0]), across = basis([0, 1, 0], [0, 0, 1], [1, 0, 0]);
const SHELF = [-1.95, 5.15, FRONT + 0.95], CW = 6.5, CH = 5;
const tint = { Travel: '#4d9fd6', Food: '#ee8a5a', School: '#e2b13c', Health: '#66b47a', Projects: '#8d7ed6', Other: '#a49a8e' };

export async function createMail(ctx) {
  const { $, camera, player, noise, scenery, tell, pause } = ctx;
  const group = new THREE.Group();
  const car = createCarriage(group, 'JotDown', { cloth: '#b4493c', trim: '#8a3029', wood: '#a8683c', mail: true, rear: 'Quiet car', ahead: 'Step outside' });
  const oak = material('#8a5230', 0.6), dark = material('#5a3520', 0.75), sack = material('#e6d3ac', 0.95), kraft = material('#c79a63', 0.9), brass = material('#e2bd78', 0.35, 0.25), navy = material('#2c3c66', 0.8);

  const shelf = new THREE.Group();
  shelf.position.set(...SHELF);
  shelf.add(box(CW, CH, 0.14, dark, 0, 0, -0.72, 0.03));
  for (let i = 0; i < 4; i++) shelf.add(box(0.16, CH + 0.16, 1.5, oak, (i / 3 - 0.5) * CW, 0, 0, 0.04));
  for (let i = 0; i < 3; i++) shelf.add(box(CW + 0.3, 0.16, 1.56, oak, 0, (i / 2 - 0.5) * CH, 0.01, 0.04));
  shelf.add(box(CW + 0.7, 0.24, 1.8, oak, 0, CH / 2 + 0.16, 0, 0.08));
  const title = label(4, 0.7, (c, w, h) => { c.fillStyle = '#fff3d8'; c.font = font(h * 0.8, 650); c.textAlign = 'center'; c.fillText('JotDown', w / 2, h * 0.78); }, 200);
  const head = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.455), new THREE.MeshBasicMaterial({ map: title.texture, transparent: true }));
  const crest = box(3.3, 0.72, 0.2, material('#8a3029', 0.7), 0, CH / 2 + 0.62, 0.5, 0.12);
  head.position.set(0, CH / 2 + 0.62, 0.62);
  shelf.add(crest, head);
  group.add(shelf);

  const sheetWhite = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.9, side: THREE.DoubleSide });
  const slots = {};
  categories.forEach((name, i) => {
    const x = (i % 3 - 1) * CW / 3, y = i < 3 ? CH / 4 : -CH / 4, w = CW / 3 - 0.16;
    const plate = label(2, 0.5, () => {}, 200), face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, (w - 0.1) / 4), new THREE.MeshBasicMaterial({ map: plate.texture, transparent: true }));
    face.position.set(x, y - CH / 4 + 0.36, 0.8);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, CH / 2 - 0.16), new THREE.MeshBasicMaterial({ color: tint[name], transparent: true, opacity: 0, depthWrite: false }));
    glow.position.set(x, y, -0.63);
    const pile = Array.from({ length: 8 }, (_, k) => {
      const p = mesh(new THREE.BoxGeometry(1.15, 0.9, 0.03), sheetWhite, x - 0.2 + (k * 37 % 10) * 0.04, y - 0.18 + (k * 13 % 7) * 0.03, -0.45 + k * 0.1);
      p.rotation.set(-0.14, 0, ((k * 29 % 11) - 5) * 0.022);
      p.visible = false;
      shelf.add(p);
      return p;
    });
    shelf.add(face, glow);
    const slot = {
      count: 0, glow,
      at: V(SHELF[0] + x, SHELF[1] + y, SHELF[2] - 0.1),
      set(n) {
        slot.count = n;
        pile.forEach((p, k) => { p.visible = k < n; });
        plate.paint((c, cw, ch) => {
          c.fillStyle = '#fff6e2'; c.beginPath(); c.roundRect(0, 0, cw, ch, ch * 0.2); c.fill();
          c.fillStyle = tint[name]; c.fillRect(ch * 0.2, ch * 0.24, ch * 0.13, ch * 0.52);
          c.fillStyle = '#3b2a20'; c.font = font(ch * 0.5, 650); c.textAlign = 'left'; c.fillText(name, ch * 0.5, ch * 0.68);
          c.textAlign = 'right'; c.fillStyle = '#7a6353'; c.fillText(n, cw - ch * 0.28, ch * 0.68);
        });
      },
      flash(power = 0.9) { tween(1.3, t => { glow.material.opacity = power * (1 - t); }, t => t); }
    };
    slot.set(0);
    slots[name] = slot;
  });

  const leaf = new THREE.PlaneGeometry(1.24, 0.93, 8, 6), bend = leaf.attributes.position;
  for (let i = 0; i < bend.count; i++) bend.setZ(i, Math.sin(bend.getX(i) * 2.1 + 0.6) * 0.05 + bend.getY(i) * bend.getY(i) * 0.09);
  leaf.computeVertexNormals();
  function sheet(text, category) {
    const art = label(1.24, 0.93, (c, w, h) => {
      c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
      c.fillStyle = tint[category] || '#ddd'; c.fillRect(0, 0, w, h * 0.07);
      if (!text) { c.fillStyle = '#d9cfbf'; [0.28, 0.44, 0.6, 0.76].forEach((y, i) => c.fillRect(w * 0.1, h * y, w * [0.8, 0.7, 0.76, 0.4][i], h * 0.025)); return; }
      c.fillStyle = '#4b3b30'; c.font = font(h * 0.125, 560);
      let line = '', y = h * 0.28;
      for (const word of text.split(' ')) {
        if (c.measureText(line + word).width > w * 0.84 && line) { if (y > h * 0.8) { line += '…'; break; } c.fillText(line, w * 0.08, y); line = ''; y += h * 0.165; }
        line += word + ' ';
      }
      c.fillText(line, w * 0.08, y);
    }, text ? 260 : 60);
    const m = new THREE.Mesh(leaf, new THREE.MeshStandardMaterial({ map: art.texture, roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: art.texture, emissiveIntensity: 0.22 }));
    m.castShadow = true;
    group.add(m);
    return m;
  }
  const mine = [...all()], papers = [];
  const rand = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
  function loose(text, category, i) {
    const m = sheet(text, category), side = i % 2 ? 1 : -1;
    const paper = { m, text, category, state: 'loose', seed: i * 1.37, home: V(side * (0.9 + rand(i, 1) * 2.7), 3 + rand(i, 2) * 4.6, -13 + rand(i, 3) * 25), spin: rand(i, 4) - 0.5 };
    m.scale.setScalar(0.72);
    m.position.copy(paper.home);
    papers.push(paper);
    return paper;
  }
  mine.slice(0, 16).forEach((note, i) => loose(note.text, note.category, i));
  for (let i = 0; i < 26; i++) loose('', categories[i % 5], i + 20);

  const scenes = [['#7cc4f2', '#fff', '#3a8fc4'], ['#ffb38a', '#ffe9a8', '#b05a80'], ['#2a3a7c', '#ffe9b8', '#16245a'], ['#a8dcc8', '#fff', '#4c9a72'], ['#ffd1dc', '#ff8fa8', '#c46a94']].map(([sky, sun, sea], i) => label(1, 0.74, (c, w, h) => {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.rect(w * 0.06, h * 0.08, w * 0.88, h * 0.84); c.clip();
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = sun; c.beginPath(); c.arc(w * (0.3 + i * 0.1), h * 0.4, h * 0.14, 0, 7); c.fill();
    c.fillStyle = sea; c.beginPath(); c.moveTo(0, h * 0.62); for (let x = 0; x <= 10; x++) c.lineTo(x * w / 10, h * (0.62 + Math.sin(x * 1.3 + i) * 0.05)); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.restore();
  }, 128).texture);
  const lines = [], cord = new THREE.LineBasicMaterial({ color: '#7a5a40' }), peg = material('#e0b070', 0.7);
  [-1, 1].forEach(side => {
    const height = z => 8.02 - Math.abs(Math.sin((z + 15.75) / 6.3 * Math.PI)) * 0.42, points = [];
    for (let z = -15.75; z <= 15.76; z += 0.45) points.push(V(side * 2.7, height(z), z));
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), cord));
    for (let i = 0; i < 15; i++) {
      const z = -14.6 + i * 2.05, card = new THREE.Group(), print = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.72), new THREE.MeshStandardMaterial({ map: scenes[(i + (side > 0 ? 2 : 0)) % 5], side: THREE.DoubleSide, roughness: 0.85 }));
      print.position.y = -0.4;
      print.rotation.y = 0.35 * side;
      print.castShadow = true;
      card.add(print, box(0.07, 0.2, 0.07, peg, 0, -0.03, 0, 0.02));
      card.position.set(side * 2.7, height(z), z);
      card.userData.seed = i * 1.9 + side;
      lines.push(card);
      group.add(card);
    }
  });

  const parcel = (w, h, d, x, y, z, turn = 0) => { const p = new THREE.Group(); p.add(box(w, h, d, kraft, 0, h / 2, 0, 0.05), box(w + 0.02, h + 0.02, 0.09, sack, 0, h / 2, 0, 0.01), box(0.09, h + 0.02, d + 0.02, sack, 0, h / 2, 0, 0.01)); p.position.set(x, y, z); p.rotation.y = turn; group.add(p); };
  const TOP = 3.17;
  parcel(1.1, 0.8, 1.3, -4.3, TOP, 13.4, 0.2); parcel(0.8, 0.5, 0.8, -4.3, TOP + 0.8, 13.5, -0.3); parcel(1.2, 0.6, 1, -4.35, TOP, 8.6, -0.15); parcel(1, 0.9, 1.1, -4.35, TOP, 2.2, 0.15); parcel(0.9, 0.45, 0.9, -4.35, TOP, -2.8, 0.4); parcel(0.6, 0.6, 0.6, -4.3, TOP + 0.45, -2.8, 0.1);
  const bag = (x, y, z, s) => { const g = new THREE.LatheGeometry([[0, 0], [0.75, 0.02], [0.95, 0.4], [0.86, 1.1], [0.5, 1.6], [0.36, 1.72], [0.56, 2], [0.4, 1.98]].map(p => new THREE.Vector2(...p)), 28), b = mesh(g, sack, x, y, z), tie = mesh(new THREE.TorusGeometry(0.39, 0.05, 8, 26), oak, x, y + 1.71 * s, z); b.scale.setScalar(s); tie.scale.setScalar(s); tie.rotation.x = Math.PI / 2; group.add(b, tie); };
  bag(-4.35, TOP, 10.9, 0.72); bag(-4.4, TOP, 5.4, 0.8); bag(-4.4, TOP, -0.4, 0.66); bag(4.4, 0, 17.2, 0.9); bag(-4.2, 0, 17, 1); bag(4.4, 0, -17.2, 0.95);

  const crew = createCrew(group, player, [['moon', 1, -13.4, 1, { face: -1.1 }], ['sprout', 1, -9.8], ['drop', 1, -6.4], ['cloud', 1, -1.6], ['pebble', 1, 3.4], ['bloom', 1, 8], ['pebble', -1, 6.9, 0.7, { x: -4.2, y: TOP }]], car.seat);
  const [conductor] = crew.riders, cap = new THREE.Group();
  cap.add(mesh(new THREE.CylinderGeometry(0.98, 0.78, 0.46, 40), navy, 0, 0.24, 0), mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.14, 40), brass, 0, 0.02, 0));
  const brim = mesh(new THREE.SphereGeometry(0.72, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), navy, 0, -0.06, 0.55);
  brim.scale.y = 0.12;
  cap.add(brim, mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 24).rotateX(Math.PI / 2), brass, 0, 0.26, 0.88));
  cap.position.set(0, 2.72, 0);
  cap.rotation.x = -0.08;
  conductor.group.add(cap);
  bag(-4.4, 0, -12.6, 0.85);
  group.add(box(CW - 0.2, 2.72, 1.3, oak, SHELF[0], 1.36, SHELF[2] - 0.1, 0.04));

  const stand = new THREE.Group(), spare = createDevice('watch'), post = mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 28), sack, 0, 0.98, 0), tag = label(2.6, 0.6, (c, w, h) => { c.fillStyle = '#8a3029'; c.beginPath(); c.roundRect(0, 0, w, h, h * 0.2); c.fill(); c.fillStyle = '#fff6e2'; c.font = font(h * 0.5, 650); c.textAlign = 'center'; c.fillText('Try the watch', w / 2, h * 0.67); }, 200), plate = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.45), new THREE.MeshBasicMaterial({ map: tag.texture, transparent: true })), spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#ffc46b' }));
  spare.show(clockTexture());
  spare.strap.wrap(1);
  spare.group.scale.setScalar(1.15);
  spare.group.position.set(0, 2.35, 0.3);
  plate.position.set(0, 0.42, 0.86);
  spark.position.set(0, 3.75, 0);
  stand.add(box(2.1, 0.7, 1.5, oak, 0, 0.35, 0, 0.08), post, spare.group, plate, spark);
  stand.position.set(-4.15, TOP, -7.4);
  stand.rotation.y = 1.0;
  group.add(stand);

  const lamps = [-7, 7].map(z => { const l = new THREE.PointLight('#ffcf8c', 0, 26, 1.1); l.position.set(0, 8.2, z); group.add(l); return l; });

  const phone = createDevice('phone'), watch = createDevice('watch'), right = createHand(1, ['hold']), wrist = createHand(1, ['relaxed']);
  const rig = new THREE.Group();
  rig.add(phone.group, watch.group, right.group, wrist.group);
  rig.traverse(o => { o.castShadow = o.receiveShadow = false; });
  rig.visible = false;
  watch.strap.wrap(1);
  camera.add(rig);
  const DISTANCE = 2.6, hold = $('hold');
  let clear = 0, mode = '', page = null, away = 1, filed = 0, asked = 0, armed = true, turn = 0, out = [];

  const split = () => innerWidth / innerHeight > 1.2 && innerHeight > 480, wide = () => innerHeight < 480 && innerWidth > innerHeight;
  const slope = () => 2 * Math.tan(camera.fov * Math.PI / 360);
  function frame() {
    const panel = $('lesson').offsetHeight, top = split() ? 34 : wide() ? 10 : 62, room = innerHeight - panel - top - (wide() ? 0 : 12);
    const [vw, vh] = mode === 'watch' ? [208, 248] : wide() ? [760, 350] : [402, 874];
    const most = mode === 'watch' ? Math.min(room * (wide() ? 0.94 : 0.6), 400) : room, h = Math.min(most, (innerWidth - 40) * vh / vw), w = h * vw / vh;
    return { vw, vh, w, h, x: split() ? innerWidth * 0.78 - w / 2 : (innerWidth - w) / 2, y: top + (room - h) / 2 };
  }
  function place() {
    if (!mode) return;
    const f = frame(), drop = away * (innerHeight - f.y + 120), unit = DISTANCE * slope() / innerHeight, device = mode === 'watch' ? watch : phone, flat = f.vw > f.vh && mode !== 'watch';
    const size = (flat ? f.w : f.h) * unit, at = V((f.x + f.w / 2 - innerWidth / 2) * unit, (innerHeight / 2 - f.y - f.h / 2 - drop) * unit, -DISTANCE);
    phone.group.visible = mode === 'phone';
    watch.group.visible = wrist.group.visible = mode === 'watch';
    right.group.visible = mode === 'phone' && !flat;
    device.group.position.copy(at);
    device.group.scale.set(size, size, size * 0.4);
    device.group.rotation.z = flat ? Math.PI / 2 : 0;
    right.group.position.copy(at).add(V((f.w / f.h * 0.5 + 0.12) * size, -0.74 * size, -0.27 * size));
    right.group.quaternion.setFromAxisAngle(V(0, 0, 1), 0.62).multiply(behind);
    right.size(size * 0.6);
    wrist.group.position.copy(at).add(V(-0.9 * size, -0.02 * size, -0.66 * size));
    wrist.group.quaternion.copy(across);
    wrist.size(size * 1.62);
    const long = Math.max(f.w, f.h);
    Object.assign(hold.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px`, height: `${f.h}px`, borderRadius: `${long * (mode === 'watch' ? 0.2 : 0.055)}px`, translate: `0 ${drop}px`, visibility: away > 0.98 ? 'hidden' : 'visible' });
    if (page) Object.assign(page.style, { width: `${f.vw}px`, height: `${f.vh}px`, transform: `scale(${f.w / f.vw})` });
  }
  const slide = (to, seconds = 0.6) => { const from = away; return tween(seconds, t => { away = from + (to - from) * t; place(); }); };
  function stance() {
    const panel = $('lesson').offsetHeight / innerHeight, high = CH + 1.6, clear = 1 - panel, share = split() ? 0.54 : 0.95;
    const tall = Math.max(high / (clear * 0.96), (CW + 0.6) / (camera.aspect * share));
    return { x: SHELF[0] + (split() ? (0.5 - 0.31) * tall * camera.aspect : 0), y: SHELF[1] + 0.45 - tall * panel / 2, z: SHELF[2] + 0.8 + tall / slope() };
  }
  const say = text => typeOut($('tip'), text);
  const count = () => { $('word').lastElementChild.textContent = `${mine.length} notes`; };

  function load(kind) {
    mode = kind;
    page = document.createElement('iframe');
    page.title = kind === 'watch' ? 'JotDown on Apple Watch' : 'JotDown';
    page.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    page.addEventListener('load', () => {
      const inside = page.contentWindow;
      inside.addEventListener('filed', e => file(e.detail));
      inside.addEventListener('found', e => fetch_(e.detail));
      inside.addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });
    });
    page.src = kind === 'watch' ? 'apps/jotdown/watch.html' : 'apps/jotdown/index.html';
    hold.replaceChildren(page);
    $('word').firstElementChild.textContent = kind === 'watch' ? 'On the watch' : 'JotDown';
    $('show').textContent = kind === 'watch' ? 'Back to the phone' : 'Try the watch';
    $('show').onclick = async () => { const next = mode === 'watch' ? 'phone' : 'watch'; turn++; back(); await slide(1, 0.35); load(next); count(); slide(0); say(next === 'watch' ? 'The conductor’s watch. Tap Add Thought.' : 'Write a note, or tap the magnifying glass and ask.'); };
    count();
  }
  const inside = (o, parent) => { while (o) { if (o === parent) return true; o = o.parent; } return false; };
  async function begin(target) {
    if (mode) return;
    const kind = target && inside(target, stand) ? 'watch' : 'phone';
    ctx.focus(true);
    armed = false;
    $('go').hidden = true;
    $('show').hidden = false;
    $('show').classList.add('loud');
    $('tip').textContent = '';
    load(kind);
    $('lesson').hidden = false;
    away = 1;
    rig.visible = true;
    hold.hidden = false;
    place();
    const s = stance();
    await player.glide(s.x, s.z, 0, 0, s.y);
    slide(0);
    say(kind === 'watch' ? 'JotDown on the watch. Tap Add Thought.' : filed ? 'Write another. Or tap the magnifying glass and ask your notes.' : 'Pick a line or write your own. Then tap the tick.');
  }
  async function shut() {
    turn++;
    back();
    if (!mode) return;
    await slide(1, 0.4);
    hold.hidden = true;
    hold.replaceChildren();
    rig.visible = false;
    $('lesson').hidden = true;
    $('show').classList.remove('loud');
    mode = '';
    page = null;
  }
  async function leave() {
    if (!mode || away > 0) return;
    await shut();
    await player.glide(0, FRONT + 10.5, 0, 0);
    ctx.focus(false);
  }

  function fly(paper, seconds, delay = 0) {
    const { m } = paper, slot = slots[paper.category], from = m.position.clone(), q = m.quaternion.clone(), scale = m.scale.x, flat = new THREE.Quaternion();
    const mid = from.clone().lerp(slot.at, 0.45).add(V((rand(paper.seed, 5) - 0.5) * 3, 1.1 + rand(paper.seed, 6) * 1.4, 1.2)), tip = new THREE.Euler(), roll = new THREE.Quaternion();
    paper.state = 'flying';
    return tween(delay || 0.01, () => {}).then(() => tween(seconds, t => {
      const a = 1 - t;
      m.position.set(0, 0, 0).addScaledVector(from, a * a).addScaledVector(mid, 2 * a * t).addScaledVector(slot.at, t * t);
      m.quaternion.slerpQuaternions(q, flat, t).multiply(roll.setFromEuler(tip.set(Math.sin(t * 9) * 0.5 * a, Math.sin(t * 7 + 1) * 0.6 * a, Math.sin(t * 5) * 0.4 * a)));
      m.scale.setScalar(scale + (0.85 - scale) * t);
    })).then(() => {
      paper.state = 'in';
      m.visible = false;
      slot.set(slot.count + 1);
    });
  }
  async function file(note) {
    const me = ++turn, swap = !split() || mode === 'watch';
    mine.unshift(note);
    count();
    filed++;
    const paper = loose(note.text, note.category, 60 + filed), f = frame(), unit = DISTANCE * slope() / innerHeight;
    paper.state = 'held';
    back();
    camera.updateMatrixWorld();
    paper.m.position.copy(camera.localToWorld(V((f.x + f.w / 2 - innerWidth / 2) * unit, (innerHeight / 2 - f.y - f.h * 0.45) * unit, -DISTANCE + 0.2)));
    paper.m.scale.setScalar(0.62);
    beep(880, 0.12, 'sine', 0.08);
    const lift = paper.m.position.clone(), show = camera.localToWorld(V(swap ? 0 : (f.x - innerWidth / 2) * unit - 0.55, 0.35, -DISTANCE - 0.6));
    if (swap) slide(1, 0.55);
    await tween(0.7, t => { paper.m.position.lerpVectors(lift, show, t); paper.m.scale.setScalar(0.62 + t * 0.3); paper.m.rotation.set(-0.1, Math.sin(t * 3) * 0.25, 0.06); });
    await pause(reduced ? 0 : 450);
    await fly(paper, 1.25);
    slots[note.category].flash();
    thud();
    if (filed > 1) scenery.wish();
    ctx.sky(1, Math.min(1, ctx.goal.night + 0.4));
    if (filed === 1) return gust();
    if (me !== turn) return;
    await say(note.category === 'Other' ? 'No idea what that one is, so it went to Other.' : `It read that and picked ${note.category}.`);
    if (swap) { await pause(500); if (me === turn) slide(0); }
  }
  async function gust() {
    ctx.focus(true);
    await say(`${papers.at(-1).category}. I never told it that.`);
    await pause(900);
    await shut();
    await player.glide(0.4, camera.aspect < 0.8 ? -1.5 : -5.5, 0.02, 0, 5.6);
    noise.gust();
    const wild = papers.filter(p => p.state === 'loose');
    const landing = wild.map((p, i) => fly(p, 1.5 + rand(i, 8) * 0.9, 0.1 + i * 0.055).then(() => { if (i % 3 === 0) beep(420 + rand(i, 9) * 500, 0.06, 'sine', 0.05); }));
    crew.all(1);
    await Promise.all([...landing, tell(['Wait. All of them?'], false)]);
    categories.forEach((name, i) => { slots[name].set(mine.filter(n => n.category === name).length); setTimeout(() => slots[name].flash(0.7), i * 90); });
    noise.chime();
    scenery.wish();
    await tell(['Everything I was scared of forgetting is right there.'], false);
    self.open = true;
    ctx.done('jotdown');
    car.slide(1);
    ctx.focus(false);
    tell(['The next car is open. There’s a watch on the counter, too. It writes to the same shelf.'], false);
  }
  function back() {
    out.forEach(paper => { fly(paper, 0.7); });
    out = [];
  }
  async function fetch_(found) {
    turn++;
    back();
    asked++;
    ctx.sky(1, 1);
    if (!found.length) { say('Nothing about that in here yet.'); return; }
    scenery.wish();
    say(found.length > 1 ? `${found.length} notes came back out.` : 'One note came back out.');
    out = found.map((note, i) => {
      let paper = papers.find(p => p.text === note.text && p.state === 'in');
      if (!paper) { paper = loose(note.text, note.category, 90 + i); }
      const slot = slots[note.category], { m } = paper;
      paper.state = 'out';
      m.visible = true;
      slot.set(Math.max(0, slot.count - 1));
      slot.flash(0.6);
      const to = V(SHELF[0] + (i - (found.length - 1) / 2) * 1.78 + 0.1, SHELF[1] + 0.35 - (i % 2) * 0.5, SHELF[2] + 2.1);
      tween(0.9 + i * 0.15, t => { m.position.lerpVectors(slot.at, to, t); m.position.y += Math.sin(t * Math.PI) * 0.6; m.scale.setScalar(0.5 + t * 0.7); m.rotation.set(-0.05 * t, Math.sin(t * Math.PI) * 0.8, (i - 1) * -0.05 * t); });
      return paper;
    });
  }

  const self = {
    id: 'jotdown', cover: ['The mail car', 'Every thought I ever had is loose in here.'], group, car, begin, leave, crew, slots, papers, open: false,
    note: 'The phone and watch here run in your browser and sort by matching words. The iPhone app does the sorting and answering with Apple’s on-device model, and the recordings show that.',
    gem: [SHELF[0], 9.1, SHELF[2] + 0.4],
    targets: [shelf, stand],
    ready: () => filed > 0,
    blocked: (x, z) => Math.abs(x) > WIDE - 2.35 && z > -16.6 && z < 16.6,
    near() { const close = player.z < FRONT + 6.2 && player.x < 1; if (!close && player.z > FRONT + 8) armed = true; return close && armed && !self.open; },
    offer() {
      if (player.z < FRONT + 7 && player.x < 1.2) return { text: 'Write a note' };
      if (Math.abs(player.z + 7.4) < 3.6 && player.x < 1) return { text: 'Try the watch', target: stand };
    },
    arrive() { if (scenery.dusk < 0.5) scenery.dusk = 1; ctx.sky(1, ctx.goal.night); },
    async start() {
      noise.back(1.2);
      ctx.sky(1, ctx.goal.night);
      await player.glide(0, 11, 0, 0);
      ctx.focus(false);
      if (!filed) await tell(['Paper. Everywhere.', 'It’s all my handwriting. Things I didn’t want to forget.', 'Maybe if I write one more, it’ll know where to go.'], false);
    },
    greet(rider) {
      const line = crew.greet(rider);
      if (rider !== conductor) return [line];
      return filed ? ['The conductor taps the shelf. Nothing gets lost on this train.', 'You can borrow the watch, too. It writes to the same shelf.'] : ['The conductor points at the shelf, then at my phone.', 'Write it down. The train knows where it goes.'];
    },
    drag: () => !!mode,
    key: () => false,
    live: () => !!mode,
    resize() { if (mode) { place(); const s = stance(); player.stand(s.x, s.y, s.z); } },
    update(dt, time) {
      car.update(dt, time, reduced);
      crew.update(dt, time);
      const t = reduced ? 0 : time;
      clear += ((mode ? 1 : 0) - clear) * (reduced ? 1 : Math.min(1, dt * 2.6));
      papers.forEach(({ m, state, home, seed, spin }) => {
        if (state === 'loose') {
          m.position.set(home.x + Math.sin(t * 0.5 + seed * 3) * 0.6, home.y + Math.sin(t * 0.8 + seed * 2) * 0.45, home.z + Math.sin(t * 0.31 + seed) * 1.5 + (home.z < 1 ? clear * 14 : 0));
          m.rotation.set(Math.sin(t * 0.7 + seed) * 0.5, spin * 1.2 + Math.sin(t * 0.45 + seed) * 0.7, Math.sin(t * 0.6 + seed * 4) * 0.4);
        }
      });
      lines.forEach(card => { card.rotation.z = Math.sin(t * 1.7 + card.userData.seed) * 0.12; card.rotation.y = Math.sin(t * 0.9 + card.userData.seed) * 0.14; });
      spare.group.rotation.y = Math.sin(t * 0.9) * 0.35;
      spark.rotation.y = t * 1.6;
      spark.position.y = 3.75 + Math.sin(t * 2.4) * 0.1;
      lamps.forEach(l => { l.intensity = 6 + scenery.night * 34; });
    }
  };
  return self;
}
