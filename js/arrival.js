import * as THREE from 'three';
import { reduced, tween, beep, label, font } from './kit.js';
import { cube, solid, createTrain } from './blocks.js';
import { createPlatform, named, forgotten } from './platform.js';
import { createCreature } from './creature.js';
import { createCrew } from './crew.js';

const ME = [9, -4], AIM = [Math.sin(0.96), -Math.cos(0.96)];

export async function createArrival(ctx) {
  const { $, camera, player, noise, scenery, tell, pause } = ctx, group = new THREE.Group();
  const site = createPlatform({ from: -60, to: 17, front: -11, back: 17 });
  group.add(site.group);
  [[-24, -8], [-12.5, -8.4], [14.6, 8]].forEach(p => site.lamp(...p));
  site.bench(-13, 6, Math.PI / 2);
  [[-17, -8.4, 1], [-22, -8.4, 3], [-9, 13.5, 2], [9.5, 13.5, 4]].forEach(p => site.planter(...p));
  [[-27, 9, 1.2], [-34, -5, 1.4], [-20, 12, 1]].forEach(p => site.tree(...p));
  const board = site.nameboard(-3.4, -8.4, forgotten);
  const train = createTrain([[0, 'Driver’s cab']]);
  train.position.set(-14, 0, 21);
  group.add(train);
  const table = label(5, 5.6, (c, w, h) => {
    c.fillStyle = '#23403c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6e2'; c.font = font(h * 0.105, 700); c.fillText('Where I’ve been', w * 0.07, h * 0.15);
    [['Now', 'Empathy Bytes'], ['2026', 'Review Tailor'], ['2025', 'Georgia Tech iOS Club'], ['2027', 'Georgia Tech, CS']].forEach(([when, what], i) => { const y = h * (0.32 + i * 0.145); c.fillStyle = '#ffc46b'; c.font = font(h * 0.062, 650); c.fillText(when, w * 0.07, y); c.fillStyle = '#fff6e2'; c.fillText(what, w * 0.27, y); c.fillStyle = 'rgba(255,246,226,.2)'; c.fillRect(w * 0.07, y + h * 0.045, w * 0.86, 2); });
    c.fillStyle = '#ffc46b'; c.font = font(h * 0.06, 650); c.fillText('Read my résumé', w * 0.07, h * 0.92);
  }, 170);
  const post = solid([[cube(5.4, 6, 0.24), '#c98a52', 0, 4.7, 0], [cube(0.32, 8, 0.32), '#2f6f69', -2.5, 4, -0.2], [cube(0.32, 8, 0.32), '#2f6f69', 2.5, 4, -0.2]]), face = new THREE.Mesh(new THREE.PlaneGeometry(5, 5.6), new THREE.MeshBasicMaterial({ map: table.texture }));
  face.position.set(0, 4.7, 0.14);
  post.add(face);
  post.position.set(-10.6, 0, -4.6);
  post.rotation.y = 0.5;
  group.add(post);

  const creature = createCreature();
  creature.group.visible = true;
  creature.group.position.set(ME[0], 0, ME[1]);
  const facing = Math.atan2(-AIM[0], -AIM[1]);
  creature.group.rotation.y = facing + Math.PI;
  group.add(creature.group);
  const p = k => [ME[0] + 0.57 * k, ME[1] + 0.82 * k], rider = (kind, k, scale) => { const [x, z] = p(k); return [kind, 1, z, scale, { x, y: 0, face: facing }]; };
  const crew = createCrew(group, player, [rider('bloom', 3.9, 0.95), rider('drop', 6.4, 0.9), rider('cloud', -3.7, 0.95), rider('sprout', -6.2, 0.9), ['pebble', -1, 6, 0.95, { x: -8, y: 0, face: 1.6 }], ['moon', -1, 9, 1, { x: 7, y: 0, face: -2.4 }]], 0);

  let met = false, turned = false;
  const inside = (o, parent) => { while (o) { if (o === parent) return true; o = o.parent; } return false; };
  async function begin(target) {
    if (target && inside(target, post)) return ctx.dialog('receipt');
    if (met) return ctx.dialog('end');
    met = true;
    ctx.focus(true);
    const tall = camera.aspect < 0.8, far = tall ? 14 : 10.5;
    await player.glide(ME[0] - AIM[0] * far, ME[1] - AIM[1] * far, tall ? -0.16 : -0.05, -0.96 - (tall ? 0 : 0.2));
    await tell(['Somebody’s waiting here.'], false);
    const from = creature.group.rotation.y;
    await tween(1.7, t => { creature.group.rotation.y = from - Math.PI * t; if (!reduced) creature.group.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.22; });
    creature.group.rotation.y = facing;
    turned = true;
    beep(784, 0.12, 'sine', 0.08);
    setTimeout(() => beep(1046, 0.24, 'sine', 0.08), 140);
    crew.wave(9);
    noise.chime();
    scenery.wish();
    await pause(reduced ? 0 : 700);
    site.plate.paint((c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f8f86'; c.fillRect(0, h * 0.66, w, h * 0.16); c.textAlign = 'center'; named(c, w, h); });
    await tell(['It’s me.', 'I’m Na Hua.'], false);
    ctx.done('me');
    ctx.focus(false);
    ctx.dialog('end');
  }
  const self = {
    id: 'me', group, begin, leave() {}, crew, open: false,
    gem: [ME[0], 7.8, ME[1]],
    targets: [creature.group, post, board],
    light: [-4, 2, 34, 26],
    ready: () => false,
    bounds: (x, z) => {
      if (x < -24 || x > 15.4 || z < -9.6 || z > 16 && !(Math.abs(x + 14) < 1.5 && z < 17.4)) return false;
      if (Math.hypot(x - ME[0], z - ME[1]) < 3.2 || Math.hypot(x + 10.6, z + 4.6) < 3 || Math.abs(x + 3.4) < 4.2 && z < -7.2 || Math.abs(x + 13) < 2 && Math.abs(z - 6) < 3.2) return false;
      return !crew.riders.some(({ group: g }) => Math.hypot(g.position.x - x, g.position.z - z) < 1.6);
    },
    exit: () => player.z > 16.9 ? -1 : 0,
    spawn: () => ({ x: -13.4, z: 13.4, yaw: -0.8, pitch: 0.02 }),
    reach: x => THREE.MathUtils.clamp(x, -22, 15),
    near: () => !met && Math.hypot(player.x - ME[0], player.z - ME[1]) < 14,
    offer() { if (Math.hypot(player.x + 10.6, player.z + 4.6) < 7) return { text: 'Read my résumé', target: post }; if (met && Math.hypot(player.x - ME[0], player.z - ME[1]) < 13) return { text: 'Say hello' }; },
    arrive() { ctx.sky(1, 0); scenery.dusk = 1; scenery.night = 0; scenery.halt(true); noise.quiet(0.5); noise.sea(true); },
    depart() { scenery.halt(false); noise.sea(false); },
    async start() {
      ctx.focus(false);
      if (!met) await tell(['Last stop. Everybody’s getting off.', 'There’s someone at the end of the platform.'], false);
    },
    drag: () => false,
    key: () => false,
    resize() {},
    update(dt, time) {
      crew.update(dt, time);
      if (turned) creature.update(time);
    }
  };
  return self;
}
