import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { reduced, sound, stepTweens, typeOut } from './kit.js';
import { createPlayer } from './player.js';
import { createHand } from './hands.js';
import { createScenery } from './scenery.js';
import { WIDE, FRONT, BACK } from './carriage.js';
import { createNoise } from './noise.js';
import { createQuiet } from './quiet.js';
import { createMail } from './mail.js';
import { createCrossing } from './crossing.js';
import { createGate } from './gate.js';
import { createCab } from './cab.js';
import { createArrival } from './arrival.js';
import { createQuests } from './quests.js';
import { createWake } from './wake.js';
import { openDialog } from './start.js';
import { apps } from './apps.js';

const $ = id => document.getElementById(id), canvas = $('scene');
const small = () => matchMedia('(max-width:699px)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
await document.fonts.load('700 40px "Host Grotesk"').catch(() => {});

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, 0.06, 1200);
scene.add(camera);
const scenery = createScenery(scene, renderer), noise = createNoise();

const light = new THREE.DirectionalLight('#fff', 3), ambient = new THREE.HemisphereLight('#fff', '#fff', 1);
light.castShadow = true;
light.shadow.mapSize.set(2048, 2048);
Object.assign(light.shadow.camera, { left: -24, right: 24, top: 16, bottom: -16, near: 1, far: 90 });
light.shadow.bias = -0.0006;
light.shadow.normalBias = 0.04;
scene.add(light, light.target, ambient);
const tone = { sun: ['#fff1d2', '#ffc08a'], up: ['#e6f1ff', '#ffd3c4', '#8f9fe6'], down: ['#ffe6c4', '#c795a4', '#7a5a74'] };
Object.values(tone).forEach(pair => pair.forEach((c, i) => { pair[i] = new THREE.Color(c); }));
const moonlight = new THREE.Color('#a9bcff');
let painted = '', cars = [], now_ = null;
function paintLight() {
  const t = scenery.dusk, n = scenery.night, key = `${t.toFixed(3)} ${n.toFixed(3)} ${now_?.id}`;
  if (painted === key) return;
  painted = key;
  scenery.update(0, 0, true);
  const moon = n > 0.5, from = moon ? scenery.shared.moon.value : scenery.sun;
  light.color.lerpColors(tone.sun[0], tone.sun[1], t);
  if (moon) light.color.copy(moonlight);
  light.intensity = moon ? (n - 0.5) * 3.2 : (3.4 + t * 1.2) * (1 - n * 2);
  light.position.copy(from).multiplyScalar(45).add(light.target.position);
  ambient.color.lerpColors(tone.up[0], tone.up[1], t).lerp(tone.up[2], n);
  ambient.groundColor.lerpColors(tone.down[0], tone.down[1], t).lerp(tone.down[2], n);
  ambient.intensity = 2.3 - t * 0.6 - n * 0.75;
  if (from.y > 0.05) now_?.car?.shine(from, light.color, moon ? (n - 0.5) * 0.1 : (0.055 + t * 0.09) * (1 - n * 2));
}
const pmrem = new THREE.PMREMGenerator(renderer), skies = new THREE.Scene(), roomTone = [];
[[0, 0], [1, 0], [1, 1]].forEach(([t, n]) => { scenery.dusk = t; scenery.night = n; scenery.update(0, 0, true); skies.add(scenery.dome); roomTone.push(pmrem.fromScene(skies, 0.02, 0.1, 1000).texture); });
scene.add(scenery.dome);
scene.environment = roomTone[0];
scene.environmentIntensity = 0.45;

const query = new URLSearchParams(location.search), goal = { dusk: 0, night: 0 };
scenery.dusk = scenery.night = 0;
let busy = true, moving = false, started = false;
const player = createPlayer(camera, (x, z) => {
  if (now_?.bounds) return now_.bounds(x, z);
  const gap = x > 1.9 && x < 4, back = x < -1.9 && x > -4;
  return Math.abs(x) < WIDE - 1 && z < BACK - (at() > 0 && back ? 0.2 : 1.2) && z > FRONT + (now_?.open && gap ? -0.6 : 2.4) && !now_?.blocked(x, z);
});
Object.assign(player, { x: 0, z: 16.4 });
player.enabled = () => started && !busy;
const at = () => cars.indexOf(now_);

const paws = [-1, 1].map(side => { const hand = createHand(side, ['relaxed']); camera.add(hand.group); return { hand, side }; });
const hands = { up: 0, right: 0, shown: false };
const marker = new THREE.Group(), gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshBasicMaterial({ color: '#ffc46b' }));
gem.scale.y = 1.35;
marker.add(gem);
marker.visible = false;
scene.add(marker);

let speech = 0;
async function tell(lines, quiet) {
  const mine = ++speech;
  $('story').hidden = false;
  for (const line of lines) {
    $('line').classList.add('in');
    await typeOut($('line'), line, quiet);
    await new Promise(done => setTimeout(done, 1500));
    if (mine !== speech) return;
  }
  $('line').classList.remove('in');
  setTimeout(() => { if (mine === speech) $('story').hidden = true; }, 500);
}
function hush() { speech++; $('line').classList.remove('in'); $('story').hidden = true; }

const ctx = {
  $, scene, renderer, camera, player, noise, scenery, small, tell, goal, hands,
  dialog: openDialog,
  done: id => quests.finish(id),
  air: roomTone[0],
  pause: ms => new Promise(done => setTimeout(done, ms)),
  sky(dusk, night) { goal.dusk = dusk; goal.night = night; },
  mark(at) { marker.position.set(...at); },
  focus(on) {
    if (on) hush();
    busy = on;
    player.stick = null;
    document.body.classList.toggle('signing', on);
    marker.visible = !on;
    $('about').hidden = !now_.ready();
  }
};
const quests = createQuests(id => { if (id === 'resume') openDialog('receipt'); else visit(id); });
for (const create of [createGate, createQuiet, createMail, createCrossing, createCab, createArrival]) cars.push(await create(ctx));
cars.forEach(car => {
  scene.add(car.group);
  car.group.visible = false;
  if (!quests.has(car.id)) return;
  car.open = true;
  car.unlock?.();
  car.car?.slide(1);
});
const wake = createWake(ctx, cars[0].group), where = id => cars.findIndex(car => car.id === id);
const links = [...document.querySelectorAll('#bar [data-app]')];
function enter(i) {
  if (now_) { now_.group.visible = false; now_.depart?.(); }
  now_ = cars[i];
  now_.group.visible = true;
  now_.arrive?.();
  const [x, z, w, h] = now_.light || [0, 0, 24, 16];
  light.target.position.set(x, 0, z);
  Object.assign(light.shadow.camera, { left: -w, right: w, top: h, bottom: -h });
  light.shadow.camera.updateProjectionMatrix();
  painted = '';
  ctx.mark(now_.gem);
  now_.resize();
  const app = apps.find(item => item.id === now_.id);
  $('about').textContent = app ? `About ${app.name}` : '';
  links.forEach(link => { if (link.dataset.app === now_.id) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
}
async function go(i, forward, push = true) {
  if (moving) return;
  moving = true;
  busy = true;
  hush();
  $('veil').classList.add('on');
  await ctx.pause(reduced ? 0 : 520);
  enter(i);
  if (push) history.pushState({}, '', i ? `#${now_.id}` : location.pathname + location.search);
  Object.assign(player, now_.spawn ? now_.spawn(forward) : forward ? { x: 0, z: 16.2, yaw: 0, pitch: 0 } : { x: 2.4, z: FRONT + 5, yaw: Math.PI, pitch: 0 });
  await ctx.pause(120);
  $('veil').classList.remove('on');
  moving = false;
  if (forward) await now_.start(); else { if (now_.car) noise.back(1); ctx.focus(false); }
}
let rising = false;
function begin() {
  if (started) return;
  wake.up();
  started = true;
}
function visit(id, push = true) {
  const i = where(id);
  if (i < 0 || moving || rising) return;
  const fresh = !started;
  begin();
  if (i !== at()) return go(i, true, push);
  if (fresh) Object.assign(player, now_.spawn(true));
  if (busy && !fresh) return;
  now_.begin();
}
$('start').addEventListener('click', async () => {
  if (started || rising) return;
  rising = true;
  setSound(true);
  await wake.rise();
  rising = false;
  started = true;
  now_.start();
});
links.forEach(link => link.addEventListener('click', e => { e.preventDefault(); visit(link.dataset.app); }));
addEventListener('popstate', () => { if (!started && !location.hash) return; const i = where(location.hash.slice(1)); if (i !== at() && !busy) { begin(); go(Math.max(0, i), true, false); } });
addEventListener('opened', e => { if (e.detail === 'receipt') quests.finish('resume'); });
$('end').addEventListener('close', () => { const next = $('end').dataset.next; delete $('end').dataset.next; if (!next && !started) { begin(); Object.assign(player, now_.spawn(true)); now_.start(); } });
document.addEventListener('visibilitychange', () => noise.mute(document.hidden || !sound.on));
function setSound(on) { sound.on = on; if (on) noise.start(); noise.mute(!on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); }
$('sound').addEventListener('click', () => setSound(!sound.on));

const stills = { jobfinder: 'jobfinder-board', patternlift: 'patternlift-hello', cardfolio: 'cardfolio-home' };
const film = $('film'), video = film.querySelector('video');
function reel(clips, i) {
  $('film-clips').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  video.preload = 'auto';
  video.src = `${clips[i].clip}#t=0.1`;
  if (!reduced) video.play().catch(() => {});
}
$('about').addEventListener('click', () => {
  const app = apps.find(a => a.id === now_.id), clips = app.screens.filter(s => s.clip);
  $('film-title').textContent = app.name;
  $('film-text').textContent = `${app.line} ${app.body}`;
  $('film-stack').textContent = app.stack.join(', ');
  $('film-note').textContent = now_.note;
  $('film-code').hidden = !app.links.length;
  if (app.links.length) { $('film-code').textContent = app.links[0][0]; $('film-code').href = app.links[0][1]; }
  $('film-clips').hidden = clips.length < 2;
  $('film-still').hidden = clips.length > 0;
  video.hidden = !clips.length;
  if (!clips.length) $('film-still').alt = `${app.name}`, $('film-still').src = `shelf/${stills[app.id]}.jpg`;
  $('film-clips').replaceChildren(...clips.map((c, i) => Object.assign(document.createElement('button'), { type: 'button', textContent: c.name, onclick: () => reel(clips, i) })));
  film.classList.toggle('tall', app.device === 'phone');
  film.showModal();
  if (clips.length) reel(clips, 0);
});
film.addEventListener('close', () => video.pause());
film.addEventListener('click', e => { if (e.target === film) film.close(); });
$('leave').addEventListener('click', () => now_.leave());
addEventListener('keydown', e => { if (e.key === 'Escape' && busy && !film.open && !$('lesson').hidden) now_.leave(); else if (started && !document.querySelector('dialog[open]') && !e.metaKey && !e.ctrlKey && !e.altKey && now_.key(e.code, true)) e.preventDefault(); });
addEventListener('keyup', e => now_.key(e.code, false));

let offered = null;
function offer() {
  offered = started && !busy && !moving && now_.offer?.() || null;
  const text = offered?.text || '';
  if ($('use').textContent !== text) $('use').textContent = text;
  $('use').hidden = !offered;
}
$('use').addEventListener('click', () => { if (offered && !busy) now_.begin(offered.target); });
addEventListener('keydown', e => { if ((e.code === 'Enter' || e.code === 'KeyE') && offered && !document.querySelector('dialog[open]') && !e.target.closest('button,a,summary')) $('use').click(); });

const ray = new THREE.Raycaster(), spot = new THREE.Vector2();
let drag = null;
canvas.addEventListener('pointerdown', e => { if (e.isPrimary) { drag = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => {
  if (!drag || !e.isPrimary) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy);
  if (!now_.drag(dx, dy) && player.enabled()) player.look(dx * 0.0042, dy * 0.0036);
});
canvas.addEventListener('pointerup', e => {
  const tap = drag && drag.far < 8;
  drag = null;
  now_.release?.(tap);
  if (!tap || !player.enabled()) return;
  ray.setFromCamera(spot.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const [aim] = ray.intersectObjects([...now_.targets, marker], true);
  if (aim) return now_.begin(aim.object);
  const met = now_.crew.hit(ray);
  if (met) { tell(now_.greet ? now_.greet(met) : [now_.crew.greet(met)], false); return; }
  const down = ray.ray.direction.y;
  if (down < -0.02) { const t = -ray.ray.origin.y / down, p = ray.ray.at(t, new THREE.Vector3()); player.walkTo(now_.reach ? now_.reach(p.x) : THREE.MathUtils.clamp(p.x, -2.7, 3.4), p.z); }
});
const stick = $('stick'), knob = stick.firstElementChild;
const steer = e => { const r = stick.getBoundingClientRect(), reach = r.width / 2 - 12, x = (e.clientX - r.left - r.width / 2) / reach, y = (e.clientY - r.top - r.height / 2) / reach, l = Math.max(1, Math.hypot(x, y)); player.stick = { x: x / l, y: y / l }; knob.style.translate = `${x / l * 34}px ${y / l * 34}px`; };
stick.addEventListener('pointerdown', e => { if (!player.enabled()) return; stick.setPointerCapture(e.pointerId); steer(e); });
stick.addEventListener('pointermove', e => { if (player.stick) steer(e); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => stick.addEventListener(name, () => { player.stick = null; knob.style.translate = ''; }));

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.7, 1));
composer.addPass(new OutputPass());
function resize() {
  const ratio = Math.min(devicePixelRatio, small() ? 1.5 : 2);
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(ratio);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.8 ? 68 : 56;
  camera.updateProjectionMatrix();
  paws.forEach(({ hand, side }) => { hand.size(Math.min(0.4, 0.22 + camera.aspect * 0.11)); hand.group.position.set(side * Math.min(1.2, camera.aspect * 0.92), -1.42, -2.15); hand.group.rotation.set(0.16, side * 0.22, side * -0.1); });
  now_.resize();
}
const asked = where(location.hash.slice(1) || query.get('car') || '');
enter(Math.max(0, asked));
Object.assign(player, now_.spawn ? now_.spawn(true) : { x: 0, z: 16.4 });
addEventListener('resize', resize);
resize();

let before = performance.now(), time = 0;
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, (now - before) / 1000);
  before = now;
  time += dt;
  stepTweens(dt);
  const ease = (from, to, rate) => from + THREE.MathUtils.clamp(to - from, -dt * rate, dt * rate);
  scenery.dusk = ease(scenery.dusk, goal.dusk, now_.id === 'talking-fingers' ? 0.07 : 0.3);
  if (scenery.dusk > 0.95 || !goal.night) scenery.night = ease(scenery.night, goal.night, 0.09);
  paintLight();
  scene.environment = roomTone[scenery.night > 0.5 ? 2 : scenery.dusk > 0.5 ? 1 : 0];
  if (!started && !rising) wake.lie(time);
  player.update(dt);
  if (!reduced) { const sway = now_.car ? 1 : 0.15; camera.position.y += (Math.sin(time * 7.4) * 0.006 + Math.sin(time * 2.1) * 0.012) * sway; camera.rotation.z += Math.sin(time * 1.3) * 0.0022 * sway; }
  scenery.update(dt, time, reduced);
  now_.update(dt, time);
  gem.rotation.y = time * 1.6;
  gem.position.y = reduced ? 0 : Math.sin(time * 2.4) * 0.12;
  paws.forEach(({ hand, side }) => { const lift = Math.max(hands.up, side > 0 ? hands.right : 0); hand.group.visible = $('lesson').hidden && (started || hands.shown); hand.group.rotation.x = 0.16 + lift * 0.35; hand.group.position.y = -1.42 + lift * 0.62 + Math.sin(player.stride * 1.2 + side) * 0.05 * player.pace; });
  if (started && !busy && !player.busy()) {
    const way = now_.exit ? now_.exit() : now_.open && player.z < FRONT + 1 ? 1 : at() > 0 && player.z > BACK - 0.9 && player.x < -1.9 ? -1 : 0;
    if (cars[at() + way] && way) go(at() + way, way > 0);
    else if (now_.near()) now_.begin();
  }
  offer();
  composer.render(dt);
});
window.ride = query.has('test') ? { cars, player, scenery, quests, go, get now() { return now_; }, get busy() { return busy; } } : undefined;
document.body.classList.add('running');
$('start').textContent = 'Get up';
$('start').disabled = false;
if (asked >= 0) { begin(); now_.start(); }
else wake.eyes();
