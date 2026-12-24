import * as THREE from 'three';
import { words } from './sign.js';
import { WIDE } from './carriage.js';
import { createPassenger } from './passengers.js';

const quirks = {
  cloud: [0, 0, 'Cloud is half asleep, and still waves back.'],
  drop: [1, 0, 'Drop says it’s good.'],
  sprout: [2, 0, 'Sprout is thinking about it.'],
  moon: [0, 0, 'Moon has been smiling this whole time.'],
  bloom: [3, 0, 'Bloom means Bloom. Obviously.'],
  pebble: [0, 1.6, 'Pebble gets there in the end.']
};

export function createCrew(parent, player, seats, seat) {
  const riders = seats.map(([kind, side, z, scale = 1, more = {}]) => {
    const rider = createPassenger(kind, scale * 0.95), y = more.y ?? seat;
    rider.group.position.set(more.x ?? side * (WIDE - 1.35), y, z);
    rider.group.userData.face = more.face ?? -side * Math.PI / 2;
    rider.group.userData.y = y;
    rider.quirk = quirks[kind];
    parent.add(rider.group);
    return rider;
  });
  const aim = rider => {
    const p = rider.group.position, want = Math.atan2(player.x - p.x, player.z - p.z) - rider.group.userData.face;
    return THREE.MathUtils.clamp(Math.atan2(Math.sin(want), Math.cos(want)), -1.1, 1.1);
  };
  let chat = 1, waving = 0;
  return {
    riders,
    wave(seconds) { waving = seconds; riders.forEach((rider, i) => rider.say(0, i * 0.16)); },
    all(index) { waving = 0; riders.forEach((rider, i) => rider.say(index, i * 0.12)); },
    hit(ray) { return riders.find(rider => ray.intersectObject(rider.group, true).length); },
    greet(rider) { const [index, delay, line] = rider.quirk; rider.react(index, delay); return line; },
    update(dt, time) {
      riders.forEach(rider => rider.update(dt, time));
      if (waving > 0) { waving -= dt; riders.forEach((rider, i) => { rider.turn(aim(rider)); if (!rider.busy()) rider.say(0, 0.2 + i % 3 * 0.15); }); return; }
      riders.forEach(rider => rider.turn(aim(rider) * (Math.hypot(player.x - rider.group.position.x, player.z - rider.group.position.z) < 6 ? 0.9 : 0.5)));
      chat -= dt;
      if (chat > 0) return;
      chat = 0.55 + Math.random() * 0.7;
      const free = riders.filter(rider => !rider.busy());
      if (free.length) free[Math.floor(Math.random() * free.length)].say(Math.floor(Math.random() * words.length));
    }
  };
}
