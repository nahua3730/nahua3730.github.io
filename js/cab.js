import * as THREE from 'three';
import { typeOut, reduced, tween, beep, material, mesh, box, label, font } from './kit.js';
import { cube, solid } from './blocks.js';
import { createPane } from './pane.js';
import { createCrew } from './crew.js';

const HALF = 6, NOSE = -7, REAR = 8;

export async function createCab(ctx) {
  const { $, camera, player, noise, scenery, tell, pause } = ctx, group = new THREE.Group();
  const cream = material('#f7ecd6', 0.7), teal = material('#3f8f86', 0.6), honey = material('#c98a52', 0.55), oak = material('#8a5230', 0.65), brass = material('#e2bd78', 0.35, 0.25), dark = material('#2b3036', 0.6), floor = material('#a9713f', 0.7);
  const add = (...o) => group.add(...o);
  const long = REAR - NOSE, mid = (REAR + NOSE) / 2;
  add(mesh(cube(HALF * 2 + 0.6, 0.3, long), floor, 0, -0.15, mid), mesh(cube(HALF * 2 + 0.8, 0.5, long + 0.4), cream, 0, 9.9, mid));
  for (let i = -5; i <= 5; i++) add(Object.assign(mesh(cube(0.05, 0.02, long), oak, i * 1.1, 0.012, mid), { castShadow: false }));
  [-1, 1].forEach(side => {
    const x = side * (HALF + 0.12), door = side > 0;
    const run = (a, b, y, h, mat, w = 0.36) => add(mesh(cube(w, h, b - a), mat, x, y, (a + b) / 2));
    run(NOSE, door ? 0.8 : REAR, 1.7, 3.4, teal);
    if (door) run(4.9, REAR, 1.7, 3.4, teal);
    run(NOSE, REAR, 9, 1.7, cream);
    run(NOSE, door ? 0.8 : REAR, 3.45, 0.2, brass, 0.5);
    [[NOSE, NOSE + 0.6], [-2.6, -2], [door ? 0.3 : 2.4, door ? 0.8 : 3], [door ? 4.9 : 7.4, REAR]].forEach(([a, b]) => run(a, b, 5.8, 4.8, cream, 0.42));
  });
  add(mesh(cube(HALF * 2 + 0.6, 3.2, 0.4), teal, 0, 1.6, NOSE), mesh(cube(HALF * 2 + 0.6, 1.4, 0.4), cream, 0, 9.1, NOSE), ...[-HALF, 0.75, HALF].map(x => mesh(cube(0.34, 5.4, 0.4), cream, x, 5.9, NOSE)));
  add(box(HALF * 2 - 0.1, 0.4, 3.2, honey, 0, 3.1, NOSE + 1.8, 0.12), box(HALF * 2 - 0.3, 3, 2.7, oak, 0, 1.5, NOSE + 1.7, 0.08));
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.36, 1.05) });
  const plaque = text => label(3, 0.62, (c, w, h) => { c.fillStyle = '#2f6f69'; c.beginPath(); c.roundRect(0, 0, w, h, h * 0.2); c.fill(); c.fillStyle = '#fff6e2'; c.font = font(h * 0.52, 650); c.textAlign = 'center'; c.fillText(text, w / 2, h * 0.68); }, 200).texture;
  const sign = (text, x, y, z, turn) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.54), new THREE.MeshBasicMaterial({ map: plaque(text), transparent: true })); o.position.set(x, y, z); o.rotation.y = turn; add(o); };
  add(mesh(cube(1.8, 10, 0.4), teal, -5.1, 5, REAR), mesh(cube(8, 10, 0.4), teal, 2.2, 5, REAR), mesh(cube(2.5, 2.4, 0.4), teal, -3, 8.8, REAR));
  const behind = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.7), glow);
  behind.rotation.y = Math.PI;
  behind.position.set(-3, 3.8, REAR + 0.6);
  add(behind);
  sign('The crossing', -3, 8.1, REAR - 0.22, Math.PI);
  const way = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.2), glow);
  way.rotation.y = -Math.PI / 2;
  way.position.set(HALF + 0.5, 4.1, 2.85);
  const slab = box(0.24, 8, 4.1, honey, HALF + 0.05, 4, 2.85, 0.05);
  add(way, slab);
  sign('Last stop', HALF - 0.1, 8.6, 2.85, -Math.PI / 2);

  const roller = label(6.4, 0.95, () => {}, 170), show = (text, on) => roller.paint((c, w, h) => { c.fillStyle = '#161a1c'; c.fillRect(0, 0, w, h); c.fillStyle = on ? '#ffc46b' : '#6b5a3c'; c.textAlign = 'center'; let size = h * 0.62; do { c.font = font(size, 650); size -= 4; } while (c.measureText(text).width > w * 0.92 && size > 12); c.fillText(text, w / 2, h * 0.7); });
  show('Not in service');
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.95), new THREE.MeshBasicMaterial({ map: roller.texture }));
  board.position.set(2.6, 9.05, NOSE + 0.34);
  add(board, box(6.7, 1.2, 0.2, dark, 2.6, 9.05, NOSE + 0.22, 0.05));

  const dials = [2, 3.5, 5].map((x, i) => {
    const face = label(1, 1, (c, w) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.48, 0, 7); c.fill(); c.strokeStyle = '#2b3036'; c.lineWidth = w * 0.025; for (let k = 0; k <= 8; k++) { const a = 2.36 + k * 0.59; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * 0.35, w / 2 + Math.sin(a) * w * 0.35); c.lineTo(w / 2 + Math.cos(a) * w * 0.43, w / 2 + Math.sin(a) * w * 0.43); c.stroke(); } }, 200);
    const dial = new THREE.Group(), needle = mesh(cube(0.05, 0.42, 0.03), material('#d8452f', 0.5), 0, 0.17, 0);
    const pivot = new THREE.Group();
    pivot.add(needle);
    pivot.position.z = 0.04;
    dial.add(new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), new THREE.MeshBasicMaterial({ map: face.texture, transparent: true })), mesh(new THREE.TorusGeometry(0.6, 0.07, 12, 40), brass), pivot);
    dial.position.set(x, 3.75, NOSE + 2.5);
    dial.rotation.x = -0.55;
    add(dial);
    return { pivot, i };
  });
  const lever = new THREE.Group();
  lever.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 12), brass, 0, 0.75, 0), mesh(new THREE.SphereGeometry(0.26, 20, 14), material('#d8452f', 0.35), 0, 1.55, 0));
  lever.position.set(1, 3.25, NOSE + 2.7);
  lever.rotation.x = 0.5;
  const cord = new THREE.Group();
  cord.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.7, 8), brass, 0, -0.85, 0), mesh(new THREE.SphereGeometry(0.2, 18, 12), honey, 0, -1.8, 0));
  cord.position.set(5.2, 9.6, NOSE + 2.4);
  add(lever, cord, box(1.9, 0.3, 1.9, teal, 3.3, 2, NOSE + 5.4, 0.14), box(1.9, 2.2, 0.3, teal, 3.3, 3.2, NOSE + 6.3, 0.14), mesh(new THREE.CylinderGeometry(0.16, 0.3, 1.9, 16), brass, 3.3, 0.95, NOSE + 5.4));
  const cap = solid([[new THREE.CylinderGeometry(0.62, 0.52, 0.42, 24), '#27345e', 0, 0.3, 0], [new THREE.CylinderGeometry(0.54, 0.54, 0.12, 24), '#e2a64a', 0, 0.12, 0], [new THREE.CylinderGeometry(0.46, 0.46, 0.05, 24).scale(1, 1, 0.8), '#1c2440', 0, 0.07, -0.42]]);
  cap.position.set(3.3, 2.15, NOSE + 5.4);
  add(cap);

  const ahead = new THREE.Group(), causeway = mesh(cube(8, 3, 420), material('#d9ccae', 0.95), 0, -4.4, -218);
  causeway.castShadow = false;
  const sleepers = new THREE.InstancedMesh(cube(4.4, 0.2, 0.7), oak, 150), at = new THREE.Matrix4();
  for (let i = 0; i < 150; i++) sleepers.setMatrixAt(i, at.makeTranslation(0, -2.85, NOSE - 2 - i * 2.4));
  sleepers.frustumCulled = false;
  ahead.add(causeway, sleepers);
  const steel = material('#c4ccd2', 0.25, 0.6);
  [-1.45, 1.45].forEach(x => ahead.add(mesh(cube(0.2, 0.24, 400), steel, x, -2.66, -208)));
  const walls = [-1, 1].map(s => mesh(cube(0.5, 0.9, 420), cream, s * 3.8, -2.6, -218));
  ahead.add(...walls);
  add(ahead);

  const pane = await createPane(ctx, { name: 'PatternLift', cover: 'shelf/patternlift-hello.jpg', sizes: { short: [6, 2.7], tall: [3.6, 5], wide: [6, 3.75] }, widths: { short: 1080, tall: 430, wide: 1240 }, x: -2.6, z: NOSE + 2.6, base: 3.7, rim: '#2b3036' });
  add(pane.group);
  const crew = createCrew(group, player, [['moon', -1, 4.4, 1, { x: -4.6, y: 0, face: 2 }], ['sprout', 1, 6.6, 0.9, { x: 4.4, y: 0, face: -2.6 }]], 0);

  let armed = true, real = false, busy = false, roll = 0, told = false;
  function horn() { [311, 392].forEach(f => beep(f, 0.9, 'triangle', 0.12)); cord.position.y = 9.3; setTimeout(() => { cord.position.y = 9.6; }, 260); }
  const inside = (o, parent) => { while (o) { if (o === parent) return true; o = o.parent; } return false; };
  function load() {
    $('word').lastElementChild.textContent = real ? 'Two Sum' : 'Hello, world';
    pane.load(`apps/patternlift/practice-problem-two-sum-mode-practice-coach-optional.html${real ? '' : '?hello#hello'}`, (win, doc) => {
      win.addEventListener('ran', e => ran(e.detail));
      win.addEventListener('solved', solved);
      const bar = doc.querySelector('.session-command-bar');
      if (bar && innerHeight < 900) setTimeout(() => bar.scrollIntoView({ block: 'start' }), 60);
    }, leave);
  }
  const advice = () => real ? 'Write it yourself, or let my paws type it.' : matchMedia('(pointer:coarse)').matches ? 'Tap Type it for me, then Run.' : 'Press any keys, then Run.';
  async function begin(target) {
    if (target && inside(target, cord)) return horn();
    if (pane.live() || busy) return;
    ctx.focus(true);
    armed = false;
    real = self.open;
    $('word').firstElementChild.textContent = 'PatternLift';
    $('go').hidden = true;
    $('show').hidden = !self.open;
    $('show').textContent = real ? 'Back to the warm-up' : 'Try a real problem';
    $('show').onclick = () => { real = !real; $('show').textContent = real ? 'Back to the warm-up' : 'Try a real problem'; load(); typeOut($('tip'), advice()); };
    $('tip').textContent = advice();
    $('lesson').hidden = false;
    load();
    await pane.sit();
    typeOut($('tip'), advice());
  }
  async function close(x, z, pitch) {
    pane.close();
    $('lesson').hidden = true;
    await player.glide(x, z, pitch, 0);
  }
  async function ran(text) {
    if (self.open || busy) { typeOut($('tip'), 'It runs. The train says hello again.'); horn(); show(text, true); return; }
    busy = true;
    typeOut($('tip'), 'Wait. Did you feel that?');
    beep(110, 0.5, 'sine', 0.2);
    await pause(1500);
    await close(2.5, camera.aspect < 0.8 ? 4 : 1.8, 0.05);
    show(text, true);
    horn();
    noise.back(3);
    crew.wave(5);
    ctx.sky(1, 0);
    tween(1.2, t => { lever.rotation.x = 0.5 - t; });
    tween(5, t => { scenery.pace = t * 1.5; });
    await tell(['It said hello back.', 'PatternLift. I built it to coach people through interviews.'], false);
    unlock();
    ctx.done('patternlift');
    busy = false;
    ctx.focus(false);
    tell(['We’re nearly there. The door on the right is open.'], false);
  }
  function solved() { horn(); crew.wave(3); typeOut($('tip'), 'All three pass. That’s a hash map.'); scenery.pace = 2.2; }
  function unlock() { self.open = true; slab.visible = false; lever.rotation.x = -0.5; }
  async function leave() {
    if (!pane.live() || !pane.seated() || busy) return;
    await close(0.6, 4.6, 0.03);
    ctx.focus(false);
  }
  const self = {
    id: 'patternlift', group, begin, leave, crew, open: false, unlock,
    note: 'These are the real pages with a sample account. The warm-up only knows print, and Two Sum runs as JavaScript here. The live app runs Python and coaches you as you go.',
    gem: [-2.6, pane.top() + 0.75, NOSE + 2.9],
    targets: [pane.group, cord],
    light: [0, -4, 20, 16],
    ready: () => self.open,
    bounds: (x, z) => {
      if (x > 4.9 && !(self.open && z > 1.5 && z < 4.2 && x < 6)) return false;
      if (x < -4.9 || z < NOSE + 4.6 || z > 6.8 && !(Math.abs(x + 3) < 0.9 && z < 7.8)) return false;
      if (x > 1.9 && x < 4.7 && z < NOSE + 7.4) return false;
      return !crew.riders.some(({ group: g }) => Math.hypot(g.position.x - x, g.position.z - z) < 1.3);
    },
    exit: () => player.x > 5.3 && self.open ? 1 : player.z > 7.2 && Math.abs(player.x + 3) < 1 ? -1 : 0,
    spawn: forward => forward ? { x: -1, z: 5.6, yaw: 0, pitch: 0.02 } : { x: 3.4, z: 2.8, yaw: Math.PI / 2, pitch: 0 },
    reach: x => THREE.MathUtils.clamp(x, -4.6, 5.8),
    near() { const close = player.z < NOSE + 6.4 && player.x < 1; if (!close) armed = true; return close && armed && !self.open; },
    offer: () => self.open && player.z < NOSE + 6.6 && player.x < 1 ? { text: 'Open PatternLift' } : null,
    arrive() { const t = self.open ? 1 : 0; ctx.sky(t, 0); scenery.dusk = t; scenery.night = 0; scenery.pace = t * 1.5; if (t) noise.back(0.6); else noise.quiet(0.4); },
    depart() { scenery.pace = 1; },
    async start() {
      ctx.focus(false);
      if (self.open || told) return;
      told = true;
      await tell(['Nobody’s driving.', 'The screen is waiting for one line of code.'], false);
    },
    drag: () => pane.live(),
    key: () => false,
    resize() { pane.resize(); ctx.mark([-2.6, pane.top() + 0.75, NOSE + 2.9]); },
    update(dt, time) {
      crew.update(dt, time);
      const pace = scenery.pace;
      if (!reduced) roll = (roll + dt * pace * 15) % 2.4;
      sleepers.position.z = roll;
      dials.forEach(({ pivot, i }) => { const to = 2.2 - Math.min(1.6, pace) * (2.1 - i * 0.35) + (reduced ? 0 : Math.sin(time * 9 + i * 2) * 0.03 * pace); pivot.rotation.z += (to - pivot.rotation.z) * Math.min(1, dt * 3); });
    }
  };
  return self;
}
