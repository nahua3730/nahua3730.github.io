import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { apps } from './apps.js';
import { clockTexture } from './devices.js';
import { createMachine } from './machine.js';
import { createStation } from './station.js';
import { createPlaces } from './places.js';
import { createPlayer } from './player.js';
import { createActs, FOV, slope } from './acts.js';
import { createQuests } from './quests.js';
import { createCreature } from './creature.js';
import { createSign } from './sign.js';
import { createPaper } from './paper.js';
import { reduced, damp, tween, stepTweens, sound, beep, thud, typeOut } from './kit.js';

const $ = id => document.getElementById(id);
const canvas = $('scene');
const profiles = { github: 'https://github.com/nahua3730', linkedin: 'https://www.linkedin.com/in/na-hua' };
const small = () => matchMedia('(max-width:699px),(max-width:899px) and (orientation:portrait)').matches;
const arcadeView = small() ? [402, 620] : [1440, 901];
const clips = new Map(), loader = new THREE.TextureLoader();
let quests = null;

function clip(src) {
  if (clips.has(src)) return clips.get(src);
  const video = document.createElement('video');
  Object.assign(video, { src, muted: true, loop: true, playsInline: true, preload: 'auto' });
  if (!reduced) video.play().catch(() => {});
  else video.addEventListener('loadedmetadata', () => { video.currentTime = Math.max(0, video.duration - 0.4); }, { once: true });
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  const entry = { video, texture };
  clips.set(src, entry);
  return entry;
}
function picture(src) {
  const texture = loader.load(src);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function openEyes(wait) {
  const lids = $('lids');
  if (!lids) return;
  if (!wait) { lids.remove(); document.body.classList.add('awake'); return; }
  setTimeout(() => document.body.classList.add('waking'), wait);
  setTimeout(waking, reduced ? wait : wait + 3300);
  setTimeout(() => lids.remove(), wait + 3500);
}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch { 
  document.body.classList.add('flat');
  openEyes(0);
  $('start').hidden = true;
  document.querySelectorAll('#bar [data-app]').forEach(link => {
    const app = apps.find(item => item.id === link.dataset.app), page = app.screens.find(screen => screen.page || screen.clip);
    link.href = page.page || page.clip;
  });
}

function openDialog(id, focus) {
  const box = $(id);
  if (!box.open) box.showModal();
  if (focus) $(focus)?.focus();
  if (id === 'receipt') quests?.finish('resume');
}
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { thud(); b.closest('dialog')?.close(); openDialog(b.dataset.open); }));
document.querySelectorAll('dialog').forEach(box => box.addEventListener('click', e => { if (e.target === box) box.close(); }));
let muted = false;
function setSound(on) { sound.on = on; $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); }
$('sound').addEventListener('click', () => { setSound(!sound.on); muted = !sound.on; beep(); });
const upright = matchMedia('(pointer:coarse) and (orientation:portrait) and (max-width:899px)');
async function waking() {
  const lines = [...document.querySelectorAll('#home .who, #home .plot')].map(element => [element, element.textContent]);
  document.body.classList.add('awake');
  if (reduced || !document.body.classList.contains('title')) { turnHint(); return; }
  lines.slice(1).forEach(([element]) => { element.style.visibility = 'hidden'; });
  turnHint();
  for (const [element, text] of lines) { element.style.visibility = ''; await typeOut(element, text); }
}
async function turnHint() {
  const hint = $('turn');
  if (!upright.matches) return;
  const leave = () => { hint.hidden = true; };
  hint.hidden = false;
  hint.addEventListener('click', leave);
  upright.addEventListener('change', leave, { once: true });
  await typeOut(hint, 'It’s better if you turn your phone sideways.');
  setTimeout(leave, 7000);
}
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = b.dataset.copy; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1600);
}));

if (renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.06, 1200);
  scene.add(camera);
  const player = createPlayer(camera);
  const home = { x: 0, z: 13, near: 9, pitch: 0, arcade: arcadeView };
  let open = -1, busy = false, playing = false, current = null, focusBack = null;
  player.enabled = () => playing && open < 0 && !busy;

  const actions = {
    pick: i => show(i),
    key(name) {
      const key = machine.keys[name];
      key.position.z = 1.29;
      setTimeout(() => { key.position.z = 1.34; }, 160);
      beep(560 + name.charCodeAt(0) * 5);
      if (name === 'i') openDialog('receipt'); else show(Number(name) - 1);
    },
    resume() { beep(420, 0.3, 'sawtooth', 0.02); openDialog('receipt'); },
    contact(kind) { thud(); openDialog('contact', kind); },
    go(id) { window.open(profiles[id], '_blank', 'noopener'); }
  };
  await document.fonts.load('700 40px "Host Grotesk"').catch(() => {});
  const station = createStation(scene, apps, actions);
  const machine = createMachine(apps, actions);
  machine.group.position.y = 4.73;
  scene.add(machine.group);
  const places = createPlaces(scene, apps, i => show(i), arcadeView);
  const idle = () => machine.say('Pick one', 'Press 1 to 5');

  const pmrem = new THREE.PMREMGenerator(renderer), skyScene = new THREE.Scene(), parent = station.sky.parent;
  skyScene.add(station.sky);
  scene.environment = pmrem.fromScene(skyScene, 0, 0.1, 1000).texture;
  scene.environmentIntensity = 0.7;
  parent.add(station.sky);

  const cover = (app, kind) => app.device === 'watch' ? app.screens[0].clip ? clip(app.screens[0].clip).texture : clockTexture() : app.screens.some(s => s.clip) ? clip(app.screens.find(s => s.clip).clip).texture : picture(`shelf/${app.id}${kind === 'phone' ? '-phone' : ''}.webp`);
  machine.slots.forEach(({ devices }, i) => devices.forEach(device => device.show(cover(apps[i], device.kind))));
  const byId = id => apps.findIndex(app => app.id === id);
  places.show(places.arcade.glass, cover(apps[byId('jobfinder')], small() ? 'phone' : 'laptop'));
  places.show(places.display.glass, cover(apps[byId('talking-fingers')]));
  places.bench.laptop.show(cover(apps[byId('patternlift')], 'laptop'));

  const creature = createCreature();
  scene.add(creature.group);
  const sign = createSign({ renderer, environment: scene.environment, creature, home: scene, glass: places.display.glass, say(news) {
    $('play-word').firstElementChild.textContent = news.word;
    $('play-word').lastElementChild.textContent = news.count;
    typeOut($('play-text'), news.text);
    $('play-go').textContent = news.done ? news.last ? 'Play again' : 'Next word' : 'Start over';
    $('play-go').onclick = () => { beep(); if (news.done) sign.next(); else sign.again(); };
  } });
  $('play-show').addEventListener('click', () => { beep(); sign.demo(); });
  let picking = null;
  async function ask(text, label, limit = 15000) {
    $('line').classList.add('in');
    $('take').textContent = label;
    $('story').hidden = $('take').hidden = false;
    $('skip').hidden = true;
    $('take').focus({ preventScroll: true });
    typeOut($('line'), text);
    await new Promise(done => { picking = done; if (limit) setTimeout(done, limit); });
    picking = null;
    $('story').hidden = $('take').hidden = true;
  }
  const { acts, update: updateActs, poke, stare, grab, rest, hide } = createActs({ ask, sign, camera, player, station, machine, places, small, home });
  quests = createQuests(scene, id => id === 'resume' ? visit(resumeBoard) : show(byId(id)));
  const paper = createPaper(scene);
  const resumeBoard = station.hits.find(hit => hit.userData.hint === 'Print my résumé');
  const hits = [...station.hits, ...machine.hits, ...places.hits, ...quests.hits];

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.6, 1.05));
  composer.addPass(new OutputPass());

  function resize() {
    const ratio = Math.min(devicePixelRatio, small() ? 1.5 : 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(ratio);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    const top = small() ? 118 : 24, bottom = small() ? 118 : 60, unit = 9.5 / (innerHeight - top - bottom);
    home.z = THREE.MathUtils.clamp(Math.max(unit * innerHeight / slope, 6.6 / (slope * camera.aspect)) + 1.3, 12, 24);
    home.near = home.z * 0.8;
    home.pitch = Math.atan((4.75 + (top - bottom) / 2 * unit - 5.6) / home.z);
    if (open >= 0 && !busy) layout();
    else if (!playing) pose();
  }
  const lying = () => small() ? { x: 0.6, z: 15.5, y: 1.1, yaw: 0.05, pitch: 0.2, roll: 0.5 } : { x: 3.4, z: 13, y: 0.85, yaw: 0.5, pitch: 0.2, roll: 0.62 };
  function pose() { Object.assign(player, lying()); }

  function layout() {
    const act = acts[apps[open].id], f = act.layout(), glass = $('glass');
    const radius = { phone: 0.055, watch: 0.2 }[act.device?.kind] ?? 0.012;
    Object.assign(glass.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.width}px`, height: `${f.height}px`, borderRadius: `${f.height * radius}px` });
    const page = glass.firstElementChild, [w, h] = act.view();
    if (page?.tagName === 'IFRAME') Object.assign(page.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${f.width / w})` });
    $('info').style.top = small() ? `${Math.min(f.end + 14, innerHeight * 0.68)}px` : '';
  }

  const usable = app => app.screens.filter(s => !(s.wide && acts[app.id].device?.kind === 'phone'));
  function wire(page, act) {
    page.addEventListener('load', () => {
      const inside = page.contentWindow;
      try {
        inside.addEventListener('keydown', e => { if (e.key === 'Escape') close(); else act.press?.(); });
        inside.addEventListener('paw', () => act.press?.());
        inside.addEventListener('pointerdown', () => (act.tap || act.press)?.call(act));
        if (act.lean) inside.addEventListener('pointermove', e => act.lean(e.clientX / inside.innerWidth * 2 - 1, e.clientY / inside.innerHeight * 2 - 1));
      } catch { return; }
    });
  }
  function hold(e, down) {
    if (e.code !== 'Space' || open < 0 || apps[open].id !== 'jobfinder' || e.target.closest?.('button,a')) return;
    const brick = $('glass').querySelector('iframe')?.contentDocument?.getElementById('questionBrick');
    if (!brick) return;
    e.preventDefault();
    if (e.repeat) return;
    if (down) acts.jobfinder.tap();
    brick.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'Space' }));
  }
  addEventListener('keydown', e => hold(e, true));
  addEventListener('keyup', e => hold(e, false));
  function setScreen(i) {
    const app = apps[open], act = acts[app.id], screen = usable(app)[i], glass = $('glass');
    $('screens').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    glass.replaceChildren();
    if (screen.game) sign.start(small());
    else if (sign.live()) { sign.stop(); places.show(places.display.glass, cover(app)); }
    document.body.classList.toggle('playing', !!screen.game);
    $('play').hidden = !screen.game;
    glass.hidden = !!act.live || !(screen.clip || screen.page);
    current = screen.clip ? clip(screen.clip) : null;
    if (current && !reduced) { current.video.currentTime = 0; current.video.play().catch(() => {}); }
    $('pause').hidden = !(act.live && current);
    $('pause').textContent = current?.video.paused ? 'Play video' : 'Pause video';
    if (current && !act.live) {
      act.device?.show(current.texture);
      const view = document.createElement('video');
      Object.assign(view, { src: screen.clip, muted: true, loop: true, playsInline: true, autoplay: !reduced, controls: act.device?.kind !== 'watch' });
      view.setAttribute('aria-label', `${app.name}: ${screen.name}`);
      glass.append(view);
    } else if (screen.page) {
      const page = document.createElement('iframe');
      page.title = `${app.name}: ${screen.name}`;
      page.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');
      wire(page, act);
      page.src = screen.page;
      glass.append(page);
    }
    $('full').hidden = !screen.page;
    if (screen.page) $('full').href = screen.page;
    layout();
  }
  $('pause').addEventListener('click', () => {
    const { video } = current;
    if (video.paused) video.play(); else video.pause();
    $('pause').textContent = video.paused ? 'Play video' : 'Pause video';
  });

  function fill(app) {
    for (const part of ['name', 'line', 'body', 'note']) $(`app-${part}`).textContent = app[part];
    $('back').textContent = { jobfinder: 'Leave the arcade', patternlift: 'Stand up', 'talking-fingers': 'Step back', 'jotdown-watch': 'Take it off' }[app.id] || 'Put it away';
    $('stack').replaceChildren(...app.stack.map(name => Object.assign(document.createElement('li'), { textContent: name })));
    $('screens').replaceChildren(...usable(app).map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s.name;
      b.addEventListener('click', () => { beep(); setScreen(i); });
      return b;
    }));
    $('screens').hidden = usable(app).length < 2;
    $('links').replaceChildren(...app.links.map(([text, href]) => Object.assign(document.createElement('a'), { textContent: text, href, target: '_blank', rel: 'noopener' })));
    $('swap').hidden = !app.id.startsWith('jotdown');
    $('swap').textContent = app.id === 'jotdown' ? 'Try it on the watch' : 'Back to the phone';
  }
  $('swap').addEventListener('click', () => show(byId(apps[open].id === 'jotdown' ? 'jotdown-watch' : 'jotdown')));

  async function show(i, push = true) {
    if (busy || i === open || !apps[i]) return;
    if (!playing) begin(false);
    busy = true;
    try {
      const app = apps[i], act = acts[app.id];
      if (open < 0) focusBack = document.activeElement;
      else await leave();
      machine.say(app.code || '2', app.name);
      $('live').textContent = `Opening ${app.name}`;
      document.body.classList.add('viewing');
      $('bar').inert = $('quests').inert = true;
      await act.enter(app.device === 'watch' || app.device === 'phone' ? cover(app) : cover(app, small() || app.id === 'cardfolio' ? 'phone' : 'laptop'));
      open = i;
      fill(app);
      $('app').hidden = false;
      setScreen(0);
      requestAnimationFrame(() => $('app').classList.add('ready'));
      $('app-name').focus({ preventScroll: true });
      quests.finish(app.id);
      if (push) history.pushState({ app: app.id }, '', `#${app.id}`);
    } finally { busy = false; }
  }
  async function leave() {
    const act = acts[apps[open].id];
    $('app').classList.remove('ready');
    $('glass').replaceChildren();
    $('app').hidden = true;
    if (sign.live()) { sign.stop(); places.show(places.display.glass, cover(apps[open])); }
    document.body.classList.remove('playing');
    $('play').hidden = true;
    current = null;
    open = -1;
    await act.leave();
  }
  async function close(push = true) {
    if (busy || open < 0) return;
    busy = true;
    try {
      await leave();
      document.body.classList.remove('viewing');
      $('bar').inert = $('quests').inert = false;
      idle();
      if (focusBack?.isConnected) focusBack.focus({ preventScroll: true });
      if (push) history.pushState({}, '', location.pathname);
    } finally { busy = false; }
    remember();
  }
  async function visit(object) {
    const { stand, press } = object.userData;
    if (busy) return;
    if (!stand) return press();
    if (!playing) begin(false);
    busy = true;
    const near = Math.hypot(player.x - stand[0], player.z - stand[1]) < 1.6 && Math.abs(Math.sin(player.yaw / 2)) < 0.25;
    if (!near) await player.glide(stand[0], small() ? stand[1] + 4 : stand[1], 0.02);
    await poke(object.getWorldPosition(new THREE.Vector3()).setY(object === resumeBoard ? 4.6 : 3.2));
    busy = false;
    press();
  }

  $('back').addEventListener('click', () => close());
  $('next').addEventListener('click', () => show((open + 1) % apps.length));
  $('prev').addEventListener('click', () => show((open + apps.length - 1) % apps.length));
  document.querySelectorAll('#bar [data-app]').forEach(link => link.addEventListener('click', e => { e.preventDefault(); show(byId(link.dataset.app)); }));
  const fromHash = () => { const i = byId(location.hash.slice(1)); if (i >= 0) show(i, false); else close(false); };
  addEventListener('popstate', fromHash);
  const typed = (e, down) => { if (!e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector('dialog[open]') && sign.key(e.code, down)) e.preventDefault(); };
  addEventListener('keydown', e => typed(e, true));
  addEventListener('keyup', e => typed(e, false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (tucking) tucking(); else if (telling) telling(); else close(); } });

  let telling = null, speech = 0, tucking = null;
  async function tell(lines, skippable = true) {
    telling?.();
    const turn = ++speech;
    const box = $('story');
    let stop = false;
    box.hidden = false;
    $('skip').hidden = !skippable;
    for (const line of lines) {
      if (stop || turn !== speech) break;
      $('line').classList.add('in');
      await new Promise(done => {
        let timer = 0;
        telling = () => { stop = true; clearTimeout(timer); done(); };
        typeOut($('line'), line).then(() => { if (!stop) timer = setTimeout(done, 1300); });
      });
    }
    if (turn !== speech) return;
    telling = null;
    box.hidden = true;
  }
  $('skip').addEventListener('click', () => telling?.());
  async function begin(withStory = true) {
    if (playing) return;
    playing = true;
    openEyes(0);
    document.body.classList.remove('title');
    $('home').inert = true;
    if (!withStory) { Object.assign(player, { y: 5.6, roll: 0, z: home.z }); return; }
    busy = true;
    document.body.classList.add('story');
    $('quests').classList.add('ready');
    const from = { ...player };
    const move = (a, b, seconds) => tween(seconds, t => { for (const key in b) player[key] = a[key] + (b[key] - a[key]) * t; });
    const knees = { y: 2.5, roll: 0.16, pitch: -0.5, yaw: 0.2 };
    thud();
    await move(from, knees, 1);
    await stare(() => move({ ...player }, { y: 3.1, roll: 0, pitch: -0.42 }, 1.5));
    rest(0.6);
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
    paper.position.set(player.x - s * 4.6, 0.02, player.z - c * 4.6);
    paper.rotation.set(-Math.PI / 2, 0, 0.3);
    paper.visible = true;
    await move({ ...player }, { y: 3.3, pitch: -0.62 }, 0.9);
    await ask('There’s a note on the ground.', 'Pick it up', 0);
    const note = $('quests');
    await grab(paper);
    paper.visible = false;
    rest(0.5);
    note.open = true;
    note.classList.add('big');
    note.classList.remove('ready');
    beep(300, 0.12, 'sawtooth', 0.015);
    $('tuck').focus({ preventScroll: true });
    await new Promise(done => { tucking = done; });
    tucking = null;
    note.classList.remove('big');
    note.open = false;
    await move({ ...player }, { x: home.x, y: 5.6, z: home.z, pitch: home.pitch, yaw: 0 }, 1.3);
    busy = false;
    document.body.classList.remove('story');
    $('quests').querySelector('summary').focus({ preventScroll: true });
  }
  $('take').addEventListener('click', () => picking?.());
  $('quests').addEventListener('click', e => { if (tucking) { e.preventDefault(); e.stopPropagation(); tucking(); } }, true);
  $('end').addEventListener('close', () => { creature.group.visible = false; hide(false); if (!playing) begin(false); });
  $('start').addEventListener('click', () => { if (!muted) setSound(true); begin(); });
  async function ending() {
    if (busy) return;
    busy = true;
    station.arrive();
    await player.glide(home.x, Math.min(home.z + 3, 18.8), small() ? -0.36 : -0.04);
    await tell(['I remember now.']);
    creature.group.position.set(small() ? 0 : -2.6, 0, player.z - (small() ? 14 : 11));
    creature.group.rotation.y = small() ? 0 : 0.22;
    creature.group.visible = true;
    hide(true);
    beep(784, 0.12, 'sine', 0.08);
    setTimeout(() => beep(1046, 0.24, 'sine', 0.08), 140);
    await tell(['It’s me. I’m Na.'], false);
    busy = false;
    $('end-train').hidden = false;
    openDialog('end');
  }
  async function remember() {
    const memory = quests.recall();
    if (memory) await tell([memory], false);
    if (quests.complete() && !station.arrived()) ending();
  }
  $('receipt').addEventListener('close', () => { if (open < 0 && playing && !busy) remember(); });

  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = new THREE.Vector3();
  let drag = null, hover = null;
  const find = e => {
    pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    ray.setFromCamera(pointer, camera);
    const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    let object = ray.intersectObjects(hits, true).find(hit => shown(hit.object) || hit.object.material.visible === false)?.object;
    while (object && !object.userData.press) object = object.parent;
    return object;
  };
  canvas.addEventListener('pointerdown', e => {
    if (picking) return picking();
    if (drag || !(player.enabled() || sign.live())) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.id === e.pointerId) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.far += Math.hypot(dx, dy);
      drag.x = e.clientX; drag.y = e.clientY;
      if (sign.live()) { const f = acts[apps[open].id].area(); sign.drag(dx, dy, (small() ? 1.9 : 2.8) / f.width); return; }
      if (drag.far > 6) player.look(dx * (small() ? 0.0062 : 0.0036), dy * (small() ? 0.005 : 0.0032));
      return;
    }
    if (e.pointerType !== 'mouse') return;
    hover = player.enabled() ? find(e) : null;
    canvas.style.cursor = hover ? 'pointer' : playing ? 'grab' : 'default';
    $('hint').textContent = hover?.userData.hint || '';
    $('hint').style.translate = `${Math.min(e.clientX + 14, innerWidth - 230)}px ${e.clientY + 18}px`;
  });
  canvas.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    const still = drag.far <= 6;
    drag = null;
    if (!still || !player.enabled()) return;
    const object = find(e);
    if (object) visit(object);
    else if (ray.ray.intersectPlane(floor, spot) && spot.distanceTo(camera.position) < 40) player.walkTo(spot.x, spot.z);
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { hover = null; $('hint').textContent = ''; });
  canvas.addEventListener('wheel', e => { if (player.enabled()) player.nudge(THREE.MathUtils.clamp(-e.deltaY, -60, 60) * 0.012); }, { passive: true });

  const stick = $('stick'), knob = stick.firstElementChild;
  const steer = e => {
    const r = stick.getBoundingClientRect(), reach = r.width / 2 - 12;
    const x = (e.clientX - r.left - r.width / 2) / reach, y = (e.clientY - r.top - r.height / 2) / reach, l = Math.max(1, Math.hypot(x, y));
    player.stick = { x: x / l, y: y / l };
    knob.style.translate = `${x / l * reach}px ${y / l * reach}px`;
  };
  const release = () => { player.stick = null; knob.style.translate = ''; };
  stick.addEventListener('pointerdown', e => { if (!player.enabled()) return; stick.setPointerCapture(e.pointerId); steer(e); });
  stick.addEventListener('pointermove', e => { if (player.stick) steer(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => stick.addEventListener(name, release));

  document.addEventListener('visibilitychange', () => { if (!reduced) clips.forEach(entry => { const { video } = entry; if (document.hidden) { entry.was = !video.paused; video.pause(); } else if (entry.was) video.play().catch(() => {}); }); });

  addEventListener('resize', resize);
  resize();
  pose();
  idle();
  let last = performance.now(), time = 0;
  renderer.setAnimationLoop(now => {
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.05);
    last = now;
    time += dt;
    stepTweens(dt);
    if (!playing && !reduced) { const bed = lying(); player.y = bed.y + Math.sin(time * 1.1) * 0.035; player.roll = bed.roll + Math.sin(time * 0.55) * 0.012; }
    player.update(dt);
    machine.slots.forEach((slot, i) => {
      if (busy || !slot.holder.visible) return;
      slot.nudge = damp(slot.nudge, hover?.userData.index === i ? 1 : 0, 9, dt);
      slot.holder.position.z = slot.home.z + slot.nudge * 0.22;
    });
    station.update(dt, time, reduced);
    quests.update(time, !playing || open >= 0 || busy);
    creature.update(time);
    sign.update(dt, time);
    updateActs(dt, time, open >= 0 ? apps[open].id : null);
    composer.render(dt);
  });
  document.body.classList.add('running');
  if (byId(location.hash.slice(1)) >= 0) { openEyes(0); setTimeout(fromHash, 400); }
  else openEyes(1000);
}
