import * as THREE from 'three';
import { label, font, reduced, beep, tween } from './kit.js';

export const words = [
  { word: 'Hello', hint: 'Start beside my cheek, then swing out.', travel: 0.164, path: [[0.72, 0.22], [0.72, 0.22], [0.74, 0.23], [0.76, 0.23], [0.8, 0.25], [0.85, 0.26], [0.88, 0.27], [0.93, 0.28], [0.97, 0.28], [1.01, 0.28], [1.02, 0.28], [1.04, 0.28]] },
  { word: 'Good', hint: 'Start at my mouth, then bring it down.', travel: 0.187, path: [[0.23, -0.11], [0.23, -0.11], [0.23, -0.13], [0.21, -0.15], [0.21, -0.2], [0.19, -0.25], [0.22, -0.32], [0.23, -0.4], [0.23, -0.44], [0.22, -0.46]] },
  { word: 'Think', hint: 'Come in toward the side of my head.', travel: 0.09, path: [[0.92, 0.17], [0.93, 0.18], [0.93, 0.18], [0.88, 0.2], [0.88, 0.2], [0.82, 0.22], [0.78, 0.24], [0.74, 0.25], [0.71, 0.24]] },
  { word: 'Me', hint: 'Point in to my chest.', travel: 0.115, path: [[0.53, -0.33], [0.52, -0.32], [0.5, -0.3], [0.47, -0.29], [0.43, -0.27], [0.39, -0.25], [0.36, -0.23], [0.35, -0.23], [0.35, -0.23], [0.34, -0.23], [0.32, -0.23]] }
];
words.forEach(entry => {
  const middle = [0, 1].map(k => entry.path.reduce((sum, p) => sum + p[k], 0) / entry.path.length);
  entry.path = entry.path.map(p => p.map((v, k) => middle[k] + (v - middle[k]) * 1.6));
  const shift = Math.min(1, entry.travel / 0.2) * 8;
  entry.good = 70 - shift;
  entry.okay = 51 - shift;
});
const REST = { x: 1.02, y: -0.5 };
const steps = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

export function compare(buffer, template) {
  if (!buffer.length) return 0;
  let row = new Array(buffer.length + 1).fill(0);
  for (const point of template) {
    const next = [Infinity];
    buffer.forEach((sample, j) => next.push(Math.hypot(point[0] - sample[0], point[1] - sample[1]) + Math.min(row[j + 1], next[j], row[j])));
    row = next;
  }
  return 100 * Math.exp(-3 * Math.min(...row) / template.length);
}

export function createSign({ renderer, environment, creature, home, glass, say }) {
  const studio = new THREE.Scene(), view = new THREE.PerspectiveCamera(20, 1291 / 505, 1, 60);
  studio.environment = environment;
  studio.environmentIntensity = 0.5;
  view.position.set(0.5, 3.3, 15.6);
  const wall = label(2, 1, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fabac'); g.addColorStop(1, '#6b8688'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 64);
  studio.background = wall.texture;
  const key = new THREE.DirectionalLight('#fff', 2.1), fill = new THREE.HemisphereLight('#ffffff', '#d9b45a', 1.7);
  key.position.set(-4, 7, 9);
  studio.add(key, fill);
  const target = new THREE.WebGLRenderTarget(1291, 505, { type: THREE.HalfFloatType, samples: 4 });

  const [gw, gh] = glass.userData.size, board = document.createElement('canvas');
  Object.assign(board, { width: 1600, height: 1000 });
  const c = board.getContext('2d'), page = new THREE.CanvasTexture(board);
  page.colorSpace = THREE.SRGBColorSpace;
  page.anisotropy = 8;
  const image = new Image();
  image.src = 'shelf/talking-fingers-practice.jpg';
  image.onload = () => paint();
  const front = new THREE.Group();
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: target.texture }));
  const chip = label(2, 1, () => {}, 128), badge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: chip.texture, transparent: true }));
  plane.position.z = 0.004;
  badge.position.z = 0.008;
  front.add(plane, badge);
  front.visible = false;
  glass.add(front);

  const white = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6, depthTest: false }), faint = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.4, depthTest: false }), violet = new THREE.MeshBasicMaterial({ color: '#b14ccf', depthTest: false });
  const guide = new THREE.Group(), dot = new THREE.SphereGeometry(0.055, 14, 10);
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 20), faint), mark = new THREE.Group();
  mark.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 32), violet), new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false })));
  [ghost, ...mark.children].forEach((o, i) => { o.renderOrder = 4 + i; });
  studio.add(guide, ghost, mark);

  let nudged = false, current = 0, live = false, crop = false, score = 0, best = 0, still = 0, state = 'try', results = [], hop = 0, wait = 0, shown = '', turn = 0;
  const paw = { ...REST }, held = new Set(), buffer = [];

  function paint() {
    if (!image.complete || !image.naturalWidth) return;
    const [x, y, w, h] = crop ? [214, 141, 1372, 857.5] : [0, 0, 1600, 1000];
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 1600, 1000);
    c.drawImage(image, x, y, w, h, 0, 0, 1600, 1000);
    const k = 1600 / w, at = (px, py) => [(px - x) * k, (py - y) * k];
    c.fillStyle = '#222';
    c.textAlign = 'center';
    c.font = `700 ${60 * k}px -apple-system, "Helvetica Neue", sans-serif`;
    c.fillText(words[current].word.toUpperCase(), ...at(900, 264));
    c.fillStyle = '#a7c583';
    const [bx, by] = at(228, 897);
    c.beginPath(); c.roundRect(bx, by, 1345 * k, 75 * k, 20 * k); c.fill();
    c.fillStyle = '#fff';
    c.font = `600 ${29 * k}px -apple-system, "Helvetica Neue", sans-serif`;
    c.fillText(state === 'done' ? 'Next Word' : state === 'demo' ? 'Watch' : 'Your turn', ...at(900, 945));
    page.needsUpdate = true;
    const place = (o, px, py, pw, ph) => { const [l, t] = at(px, py); o.scale.set(pw * k / 1600 * gw, ph * k / 1000 * gh, 1); o.position.x = (l + pw * k / 2) / 1600 * gw - gw / 2; o.position.y = gh / 2 - (t + ph * k / 2) / 1000 * gh; };
    place(plane, 255, 300, 1291, 505);
    place(badge, 1392, 314, 140, 70);
  }
  function rate() {
    const { good, okay } = words[current], name = score >= good ? 'Good' : score >= okay ? 'Okay' : 'Bad';
    const text = buffer.length ? name : '';
    if (text === shown) return;
    shown = text;
    chip.paint((x, w, h) => {
      if (!text) return;
      x.fillStyle = 'rgba(205,228,230,.92)'; x.beginPath(); x.roundRect(0, h * 0.16, w, h * 0.68, h * 0.34); x.fill();
      x.fillStyle = { Good: '#1f7d2c', Okay: '#8a6200', Bad: '#b3261e' }[text]; x.font = font(h * 0.42, 700); x.textAlign = 'center'; x.fillText(text, w / 2, h * 0.65);
    });
    if (text === 'Good') beep(880, 0.09, 'sine', 0.07);
  }
  const world = ([x, y]) => creature.spot(x, y);
  function begin(i) {
    turn++;
    current = i;
    score = best = still = wait = 0;
    buffer.length = 0;
    state = 'try';
    guide.clear();
    const path = words[i].path;
    path.forEach((p, k) => { const o = new THREE.Mesh(dot, white); o.position.copy(world(p)); o.position.z += 0.45; o.renderOrder = 3; o.scale.setScalar(k === path.length - 1 ? 2.2 : 1); guide.add(o); });
    rate();
    paint();
    tell(words[i].hint);
  }
  const tell = text => say({ word: words[current].word, text, count: `${current + 1} of ${words.length}`, done: state === 'done', last: current === words.length - 1, results });
  function finish() {
    state = 'done';
    const value = Math.round(best), name = best >= words[current].good ? 'Good' : 'Okay';
    results[current] = Math.max(results[current] || 0, value);
    hop = 1;
    beep(660, 0.1, 'sine', 0.08);
    setTimeout(() => beep(990, 0.18, 'sine', 0.08), 110);
    const all = results.filter(Boolean).length === words.length;
    paint();
    tell(all ? `${value}%. ${name}. That’s all four, and you averaged ${Math.round(results.reduce((a, b) => a + b, 0) / words.length)}%.` : `${value}%. ${name}.`);
  }
  function sample() {
    const last = buffer.at(-1);
    if (last && Math.hypot(paw.x - last[0], paw.y - last[1]) < 0.02) return;
    buffer.push([paw.x, paw.y]);
    if (buffer.length > 70) buffer.shift();
    score = compare(buffer, words[current].path);
    best = Math.max(best, score);
    still = 0;
    nudged = false;
    rate();
  }
  async function demo() {
    if (state === 'demo') return;
    begin(current);
    const mine = turn, path = words[current].path;
    state = 'demo';
    paint();
    tell('Watch my paw.');
    const go = async (to, seconds) => { const from = { ...paw }; await tween(seconds, t => { if (mine === turn) { paw.x = from.x + (to[0] - from.x) * t; paw.y = from.y + (to[1] - from.y) * t; if (live) sample(); } }); };
    await go(path[0], 0.7);
    for (const p of path) await go(p, 0.09);
    await tween(0.9, () => {});
    if (mine !== turn || !live) return;
    await go([REST.x, REST.y], 0.6);
    if (mine === turn && live) begin(current);
  }
  const next = () => { if (state === 'done' && current === words.length - 1) results = []; tween(0.4, back()); begin((current + 1) % words.length); };
  const back = () => { const from = { ...paw }; return t => { paw.x = from.x + (REST.x - from.x) * t; paw.y = from.y + (REST.y - from.y) * t; }; };

  function start(small, resume = false) {
    live = true;
    crop = small;
    creature.group.position.set(0, 0, 0);
    creature.group.rotation.set(0, 0, 0);
    studio.add(creature.group);
    creature.group.visible = true;
    Object.assign(paw, REST);
    if (!resume || results.filter(Boolean).length === words.length) results = [];
    front.visible = true;
    glass.material.map = page;
    glass.material.needsUpdate = true;
    begin(Math.max(0, words.findIndex((_, i) => !results[i])));
  }
  function stop() {
    if (!live) return;
    live = false;
    turn++;
    held.clear();
    creature.reach(null);
    creature.group.visible = false;
    creature.group.position.set(0, 0, 0);
    home.add(creature.group);
    front.visible = false;
  }
  const clamp = () => { paw.x = THREE.MathUtils.clamp(paw.x, -0.1, 1.45); paw.y = THREE.MathUtils.clamp(paw.y, -0.66, 0.6); };
  const free = () => live && state === 'try';
  function update(dt, time) {
    if (!live) return;
    if (free()) {
      let x = 0, y = 0;
      held.forEach(code => { x += steps[code][0]; y += steps[code][1]; });
      const l = Math.hypot(x, y);
      if (l) { paw.x += x / l * dt * 0.85; paw.y += y / l * dt * 0.85; clamp(); sample(); }
      still += dt;
      if (buffer.length > 6 && !held.size && still > 1 && best < words[current].okay && !nudged) { nudged = true; tell('Not yet. Follow the white dots.'); }
      if (buffer.length > 6 && !held.size && still > 0.6 && best >= words[current].okay) finish();
    }
    hop = Math.max(0, hop - dt * 1.6);
    creature.group.position.y = reduced ? 0 : Math.abs(Math.sin(hop * Math.PI * 2)) * 0.32 * hop;
    creature.reach(paw);
    mark.position.copy(world([paw.x, paw.y]));
    mark.position.z += 0.5;
    const path = words[current].path, t = reduced ? 1 : Math.min(1, (time % 2.1) / 1.3), f = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f));
    ghost.visible = guide.visible = state !== 'done';
    ghost.position.copy(world(path[i].map((v, k) => v + (path[i + 1][k] - v) * (f - i))));
    ghost.position.z += 0.4;
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(studio, view);
    renderer.setRenderTarget(before);
  }
  return {
    start, stop, update, demo, next, paw, rest: REST, again: () => { tween(0.4, back()); begin(current); },
    key(code, down) {
      if (!live || !steps[code]) return false;
      if (down && state === 'done') return true;
      if (down) held.add(code); else held.delete(code);
      return true;
    },
    drag(dx, dy, unit) { if (!free()) return; paw.x += dx * unit; paw.y -= dy * unit; clamp(); sample(); },
    live: () => live
  };
}
