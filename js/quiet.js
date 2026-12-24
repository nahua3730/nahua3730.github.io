import * as THREE from 'three';
import { typeOut, reduced } from './kit.js';
import { createSign, words } from './sign.js';
import { createCreature } from './creature.js';
import { createCarriage, WIDE, FRONT } from './carriage.js';
import { createCrew } from './crew.js';

export async function createQuiet(ctx) {
  const { $, scene, renderer, camera, player, noise, scenery, small, tell, pause } = ctx;
  const group = new THREE.Group();
  const car = createCarriage(group, 'Talking Fingers', { rear: 'Platform', ahead: 'Mail car' });
  const crew = createCrew(group, player, [['cloud', 1, -11.6], ['drop', -1, -11.2], ['pebble', -1, -7.6], ['bloom', 1, -5.4], ['moon', -1, -1.4], ['sprout', 1, 0.4], ['drop', 1, 6.4, 0.74], ['cloud', -1, 5.6, 0.92], ['sprout', -1, 10.4, 0.8], ['pebble', 1, 9.2, 0.9]], car.seat);
  const creature = createCreature();
  let done = 0, greeted = false;
  const sign = createSign({ renderer, environment: ctx.air, creature, home: scene, glass: car.screen, say(news) {
    $('word').firstElementChild.textContent = news.word;
    $('word').lastElementChild.textContent = news.count;
    typeOut($('tip'), news.text, !greeted);
    $('go').textContent = news.done ? news.last ? 'Play again' : 'Next word' : 'Start over';
    $('go').onclick = () => { if (news.done) sign.next(); else sign.again(); };
    if (news.done) passed(news.results.filter(Boolean).length);
  } });
  const still = await new THREE.ImageLoader().loadAsync('shelf/talking-fingers-practice.jpg'), sheet = document.createElement('canvas');
  Object.assign(sheet, { width: 1600, height: 1000 });
  const pen = sheet.getContext('2d');
  pen.drawImage(still, 0, 0, 1600, 1000);
  pen.fillStyle = '#222';
  pen.textAlign = 'center';
  pen.font = '700 60px -apple-system, "Helvetica Neue", sans-serif';
  pen.fillText('HELLO', 900, 264);
  const cover = new THREE.CanvasTexture(sheet);
  cover.colorSpace = THREE.SRGBColorSpace;
  cover.anisotropy = 8;
  car.screen.material.color.set('#fff');
  const showCover = () => { car.screen.material.map = cover; car.screen.material.needsUpdate = true; };
  showCover();

  function stance() {
    const [w, h] = car.screen.userData.size, slope = 2 * Math.tan(camera.fov * Math.PI / 360), at = car.screen.getWorldPosition(new THREE.Vector3());
    const panel = innerHeight < 480 ? 0.27 : small() ? 0.36 : 0.2, clear = 1 - panel, tall = Math.max(h / (clear * 0.8), w * (camera.aspect < 0.8 ? 0.95 : 1) / (camera.aspect * 0.94));
    return { x: at.x, y: at.y - tall * panel / 2 - tall * 0.012, z: at.z + tall / slope, tall };
  }
  const unit = () => stance().tall / innerHeight * (small() ? 0.36 : 0.45);
  async function begin() {
    ctx.focus(true);
    const s = stance();
    await player.glide(s.x, s.z, 0, 0, s.y);
    $('go').hidden = $('show').hidden = false;
    $('show').textContent = 'Show me';
    $('show').onclick = () => sign.demo();
    $('lesson').hidden = false;
    sign.start(small(), true);
  }
  function drop() {
    if (!sign.live()) return;
    sign.stop();
    showCover();
    $('lesson').hidden = true;
  }
  async function leave() {
    drop();
    await player.glide(player.x, FRONT + 9, 0, 0);
    ctx.focus(false);
  }
  async function passed(count) {
    ctx.sky(Math.max(ctx.goal.dusk, count / words.length), ctx.goal.night);
    if (count <= done) return;
    done = count;
    if (greeted) { crew.all(words.findIndex(w => w.word === $('word').firstElementChild.textContent)); if (count === words.length) finale(); return; }
    greeted = true;
    ctx.done('talking-fingers');
    await pause(1500);
    drop();
    await player.glide(0, camera.aspect < 0.8 ? -15.4 : -11.4, -0.03, Math.PI, 5.6);
    crew.wave(7);
    noise.back(2.5);
    noise.chime();
    await tell(['It was never quiet in here.', 'I just didn’t know how to listen.'], false);
    self.open = true;
    car.slide(1);
    await player.glide(0.3, FRONT + 9.5, 0, 0);
    ctx.focus(false);
    tell(['The next car is open. Or learn three more words, and watch the sky.'], false);
  }
  async function finale() {
    await pause(1900);
    drop();
    await player.glide(-1.6, 1.5, 0.05, -Math.PI / 2 + 0.38, 5.6);
    ctx.focus(false);
    noise.chime();
    tell(['Hello. Good. Think. Me.', 'Talking Fingers. We made an app that can read signs.'], false);
  }
  const self = {
    id: 'talking-fingers', cover: ['The quiet car', 'Everyone in here is talking. Nobody is making a sound.'], group, car, sign, unit, begin, leave, crew, open: false,
    note: 'The recording is the Mac app with animated characters in place of its demo video and the camera. In this car I don’t have fingers, so the practice screen only reads my arm. The passengers’ hands are simplified too.',
    gem: [car.frame.position.x, 8.75, FRONT + 0.9],
    targets: [car.frame],
    ready: () => greeted,
    blocked: (x, z) => Math.abs(x) > WIDE - 2.35 && z > -16.6 && z < 16.6,
    near: () => !self.open && player.z < FRONT + 6.6 && player.x < 1,
    offer: () => player.z < FRONT + 7 && player.x < 1 ? { text: done < words.length ? 'Learn another sign' : 'Sign again' } : null,
    arrive() { ctx.sky(done / words.length, 0); scenery.dusk = done / words.length; scenery.night = 0; },
    async start() {
      if (!greeted) {
        noise.back(0.1);
        await Promise.all([player.glide(0, 10.5, 0), pause(700).then(() => noise.quiet(1.6))]);
        ctx.focus(false);
        await tell(['I can’t hear anything.', 'But look at their hands. They’re all talking.', 'The screen up front might teach me.'], true);
      } else ctx.focus(false);
    },
    drag(dx, dy) { if (!sign.live()) return false; sign.drag(dx, dy, unit()); return true; },
    key: (code, down) => sign.key(code, down),
    resize() { if (sign.live()) { const s = stance(); player.stand(s.x, s.y, s.z); } },
    update(dt, time) { car.update(dt, time, reduced); crew.update(dt, time); creature.update(time); sign.update(dt, time); }
  };
  return self;
}
