import * as THREE from 'three';
import { reduced, beep } from './kit.js';

const EYE = 5.6;
const walls = [[-3.4, 3.4, -1.6, 3.2], [-12.2, -6.2, -1.7, 0.2], [-6.5, -4.3, 3.1, 5.3], [4.8, 10.6, -1.6, 0.2], [12.3, 16.1, -0.4, 3.6], [-21, -15, 1.6, 6.2], [20.2, 25.8, 1.4, 5.6], [-30.2, -24.2, 0.3, 2.8], [-14.6, -12.4, 7.4, 9.6], [17.4, 19.6, -1.2, 1], [28.4, 30.6, 0.4, 2.6], [-2.6, -0.9, 19.5, 23.5], [0.9, 2.6, 19.5, 23.5], [-1, 1, 21, 22]];
const free = (x, z) => x > -33 && x < 33 && z > -2.6 && z < 25.6 && !walls.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
const codes = { KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'left', ArrowRight: 'right' };
const ease = t => t * t * (3 - 2 * t);


export function createPlayer(camera) {
  const player = { x: 0, z: 12, yaw: 0, pitch: 0, roll: 0, moved: false, pace: 0, stride: 0, y: EYE, stick: null };
  const keys = new Set();
  let trip = null, goal = null, step = 0;
  const stop = () => { if (trip) { trip.done(false); trip = null; } goal = null; };
  addEventListener('keydown', e => {
    if (!codes[e.code] || e.metaKey || e.ctrlKey || e.altKey || !player.enabled() || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    stop();
    keys.add(codes[e.code]);
  });
  addEventListener('keyup', e => keys.delete(codes[e.code]));
  addEventListener('blur', () => keys.clear());

  player.enabled = () => true;
  player.look = (dx, dy) => {
    if (trip) return;
    player.yaw += dx;
    player.pitch = THREE.MathUtils.clamp(player.pitch + dy, -1.1, 1.1);
    player.moved = true;
  };
  player.walkTo = (x, z) => { stop(); goal = { x, z }; player.moved = true; };
  player.nudge = amount => {
    if (trip) return;
    move(-Math.sin(player.yaw) * amount, -Math.cos(player.yaw) * amount);
    player.moved = true;
  };
  player.glide = (x, z, pitch = 0, yaw = 0, y = EYE) => {
    stop();
    keys.clear();
    const turn = yaw + Math.round((player.yaw - yaw) / (Math.PI * 2)) * Math.PI * 2;
    const from = [player.x, player.z, player.yaw, player.pitch, player.y], to = [x, z, turn, pitch, y];
    const seconds = Math.min(1.5, Math.max(Math.hypot(x - from[0], z - from[1]) / 13, Math.abs(turn - from[2]) / 2.6, Math.abs(pitch - from[3]) / 2.6, Math.abs(y - from[4]) / 4));
    if (reduced || seconds < 0.03) { [player.x, player.z, player.yaw, player.pitch, player.y] = to; return Promise.resolve(true); }
    return new Promise(done => { trip = { time: 0, seconds, from, to, done }; });
  };
  function move(dx, dz) {
    player.rise = true;
    if (!free(player.x, player.z)) { player.x += dx; player.z += dz; return Math.hypot(dx, dz); }
    const { x, z } = player;
    if (free(x + dx, z)) player.x += dx;
    if (free(player.x, z + dz)) player.z += dz;
    return Math.hypot(player.x - x, player.z - z);
  }
  player.update = dt => {
    let travelled = 0;
    if (trip) {
      trip.time += dt;
      const t = ease(Math.min(1, trip.time / trip.seconds)), [x, z, yaw, pitch, y] = trip.from.map((v, i) => v + (trip.to[i] - v) * t);
      travelled = Math.hypot(x - player.x, z - player.z);
      Object.assign(player, { x, z, yaw, pitch, y });
      if (trip.time >= trip.seconds) { const { done } = trip; trip = null; done(true); }
    } else if (keys.size || player.stick) {
      const has = key => keys.has(key) ? 1 : 0;
      const ahead = has('ahead') - has('back') - (player.stick?.y || 0), side = has('right') - has('left') + (player.stick?.x || 0), speed = 8.5 * dt / Math.max(1, Math.hypot(ahead, side));
      const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
      travelled = move((-s * ahead + c * side) * speed, (-c * ahead - s * side) * speed);
      player.moved = true;
    } else if (goal) {
      const dx = goal.x - player.x, dz = goal.z - player.z, far = Math.hypot(dx, dz), speed = Math.min(far, 9 * dt);
      travelled = far > 0.05 ? move(dx / far * speed, dz / far * speed) : 0;
      if (travelled < speed * 0.4 || far <= 0.05) goal = null;
    }
    if (trip || player.y >= EYE) player.rise = false;
    if (player.rise) player.y = Math.min(EYE, player.y + dt * 4);
    player.pace += (Math.min(1, travelled / (dt || 1) / 8) - player.pace) * Math.min(1, dt * 9);
    player.stride += travelled;
    if (player.stride - step > 2.6) { step = player.stride; beep(90, 0.06, 'sine', 0.12); }
    camera.position.set(player.x, player.y + (reduced ? 0 : Math.abs(Math.sin(player.stride * 1.2)) * 0.13 * player.pace), player.z);
    camera.rotation.set(player.pitch, player.yaw, player.roll, 'YXZ');
  };
  player.stand = (x, y, z) => Object.assign(player, { x, y, z, yaw: 0, pitch: 0 });
  player.busy = () => !!trip;
  return player;
}
