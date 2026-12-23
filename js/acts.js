import * as THREE from 'three';
import { tween, beep, thud, reduced, mesh, box, material } from './kit.js';
import { createDevice, clockTexture, viewport } from './devices.js';
import { createHand } from './hands.js';

export const FOV = 52;
export const slope = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const DISTANCE = 4;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const turned = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)));
const behind = basis([-1, 0, 0], [0, 0, -1], [0, -1, 0]);
const across = basis([0, -1, 0], [0, 0, 1], [-1, 0, 0]);
const soft = t => 1 - Math.pow(1 - t, 3);

export function createActs({ ask, sign, camera, player, station, machine, places, small, home }) {
  const names = ['relaxed', 'point', 'grip', 'hold', 'open'];
  const rig = { right: createHand(1, names), left: createHand(-1, names) };
  Object.values(rig).forEach(hand => { camera.add(hand.group); hand.at = V(0, -3, -2); hand.turn = turned(0, 0, 0); hand.scale = 0.4; hand.free = true; });
  const hero = { phone: createDevice('phone'), laptop: createDevice('laptop'), watch: createDevice('watch') };
  Object.values(hero).forEach(d => { d.group.visible = false; d.group.traverse(o => { o.castShadow = o.receiveShadow = false; }); camera.add(d.group); });
  hero.laptop.base.scale.z = 0.34;
  hero.laptop.base.rotation.x = 0.05;
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: '#060b12', transparent: true, opacity: 0, depthWrite: false, fog: false }));
  veil.position.z = -6.4;
  camera.add(veil);
  const lamp = new THREE.PointLight('#fff1de', 0, 9, 1.4);
  lamp.position.set(-0.8, 1.6, -1.2);
  camera.add(lamp);

  const card = box(0.98, 0.62, 0.02, material('#f0c33c', 0.35, 0.3), -0.42, -0.62, -1.24, 0.05);
  card.add(box(0.16, 0.12, 0.01, material('#fff0c0', 0.3, 0.7), -0.28, 0.06, 0.012, 0.01));
  card.rotation.set(0.5, 0.1, 0);
  const wallet = new THREE.Group();
  wallet.add(box(1.15, 0.86, 0.1, material('#5b3220', 0.7), 0, 0, 0, 0.05), box(1.15, 0.8, 0.08, material('#6d3e28', 0.7), 0, -0.05, 0.13, 0.05), box(0.98, 0.3, 0.03, material('#e9e2d2', 0.5), 0, 0.42, 0.06, 0.02), box(0.98, 0.3, 0.03, material('#3b7fb8', 0.4), 0, 0.34, 0.09, 0.02));
  wallet.position.set(-0.1, -0.4, -1.05);
  wallet.rotation.set(Math.PI / 2 + 0.25, Math.PI, 0);
  card.visible = wallet.visible = false;
  rig.right.group.add(card);
  rig.left.group.add(wallet);

  const set = (hand, at, turn, scale) => { hand.at.copy(at); hand.turn.copy(turn); hand.scale = scale; };
  const send = (hand, seconds, at, turn, scale = hand.scale) => {
    hand.free = false;
    const a = hand.at.clone(), q = hand.turn.clone(), s = hand.scale;
    return tween(seconds, t => { hand.at.lerpVectors(a, at, t); hand.turn.slerpQuaternions(q, turn, t); hand.scale = s + (scale - s) * t; });
  };
  const idle = side => {
    const wide = Math.min(1.2, camera.aspect * 0.86), size = Math.min(0.44, 0.24 + camera.aspect * 0.13);
    return [V(side * wide, small() ? -1.36 : -1.17, -2.15), turned(0.16, side * 0.22, side * -0.1), size];
  };
  const rest = (seconds = 0.45) => Promise.all([[rig.right, 1], [rig.left, -1]].map(async ([hand, side]) => { hand.pose('relaxed'); await send(hand, seconds, ...idle(side)); hand.free = true; }));
  const local = world => { camera.updateMatrixWorld(); return camera.worldToLocal(world.clone()); };
  const toward = (point, far) => { const p = point.clone(); return p.multiplyScalar(Math.min(1, far / p.length())); };
  const aim = p => turned(Math.atan2(p.y + 0.9, Math.abs(p.z)) * 0.8, -Math.atan2(p.x, Math.abs(p.z)) * 0.9, 0);
  const dim = (from, to, t) => { veil.material.opacity = from + (to - from) * t; };

  async function poke(world) {
    const hand = rig.right, p = toward(local(world), 3);
    hand.pose('point');
    const tip = V(0.12, 0, 0.62).applyQuaternion(aim(p));
    await send(hand, 0.24, p.clone().add(tip), aim(p));
    beep(640);
    hand.pose('point');
    send(hand, 0.34, ...idle(1)).then(() => { hand.pose('relaxed'); hand.free = true; });
  }

  async function stare(turn) {
    const up = side => [V(side * (small() ? 0.34 : 0.5), small() ? -0.66 : -0.6, -1.7), turned(0.95, side * -0.12, side * 0.1), small() ? 0.34 : 0.46];
    Object.values(rig).forEach(hand => hand.pose('open'));
    await Promise.all([send(rig.right, 0.7, ...up(1)), send(rig.left, 0.7, ...up(-1)), turn()]);
    rest(0.6);
  }

  async function grab(object) {
    const hand = rig.right, p = toward(local(object.position), 2.9), face = V(0, -0.02, -1.25);
    hand.pose('relaxed');
    await send(hand, 0.55, p.clone().add(V(0.12, 0.12, 0.5)), aim(p));
    hand.pose('grip');
    camera.attach(object);
    const from = object.position.clone(), turn = object.quaternion.clone(), flat = turned(-0.1, 0, 0.03);
    send(hand, 0.7, V(0.42, -0.4, -1.05), turned(0.5, 0.3, 0.2));
    await tween(0.7, t => { object.position.lerpVectors(from, face, t); object.quaternion.slerpQuaternions(turn, flat, t); });
  }

  function area(view, { below = 0, tall = 1 } = {}) {
    const phone = small(), short = innerHeight < 480;
    const left = phone ? 16 : Math.min(innerWidth * 0.33, 470), right = phone ? 16 : 48, top = phone ? 66 : short ? 18 : 56;
    const room = phone ? innerHeight * (view[0] > view[1] ? 0.42 : 0.56) - top : innerHeight - top * 2;
    const width = innerWidth - left - right;
    const height = Math.min(room * tall / (1 + below), width * view[1] / view[0]);
    const w = height * view[0] / view[1];
    return { x: left + (width - w) / 2, y: top + (room - height * (1 + below)) / 2, width: w, height, end: top + Math.max(height * (1 + below), room * tall) };
  }
  const centre = f => { const unit = DISTANCE * slope / innerHeight; return { point: V((f.x + f.width / 2 - innerWidth / 2) * unit, (innerHeight / 2 - f.y - f.height / 2) * unit, -DISTANCE), size: f.height * unit }; };
  const facing = (place, f) => {
    const world = place.glass.getWorldPosition(V()), unit = place.glass.userData.size[1] / f.height;
    return { x: world.x - (f.x + f.width / 2 - innerWidth / 2) * unit, y: world.y + (f.y + f.height / 2 - innerHeight / 2) * unit, z: world.z + unit * innerHeight / slope };
  };

  const holdAt = (f, side = 1, scale = 0.6) => {
    const { point, size } = centre(f), wide = f.width / f.height;
    const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), side * 0.62).multiply(behind);
    return [point.add(V(side * (wide * 0.5 + 0.12) * size, -0.74 * size, -0.27 * size)), turn, size * scale];
  };
  const put = (device, f, m = 1, from = null, spin = 0) => {
    const { point, size } = centre(f);
    device.group.position.copy(from ? from.clone().lerp(point, m) : point);
    device.group.scale.setScalar(from ? THREE.MathUtils.lerp(size * 0.42, size, m) : size);
    device.group.rotation.set(0, (1 - m) * spin, 0);
  };
  const hatch = () => local(machine.hatch.clone().add(machine.group.position));

  async function vend(slot) {
    await player.glide(home.x, Math.max(home.near, Math.min(player.z, home.z)), home.pitch, 0);
    await poke(slot.holder.getWorldPosition(V()).setX(machine.group.position.x + 2.1));
    const from = slot.home;
    await tween(0.45, t => { slot.holder.position.z = from.z + t * 0.55; });
    await tween(0.32, t => { slot.holder.position.y = from.y - t * 3.2; slot.holder.scale.setScalar(1 - t * 0.35); }, t => t * t);
    slot.holder.visible = false;
    thud();
    const p = toward(hatch(), 3), hand = rig.right;
    hand.pose('relaxed');
    await send(hand, 0.36, p.clone().add(V(0.25, 0.1, 0.5)), aim(p));
    tween(0.4, t => { machine.flap.rotation.x = Math.sin(t * Math.PI) * -0.7; });
    return p;
  }
  function restock(slot) {
    slot.holder.visible = true;
    slot.holder.scale.setScalar(1);
    slot.holder.position.copy(slot.home);
    tween(0.4, t => { slot.holder.position.z = slot.home.z - (1 - t) * 0.5; });
  }

  let turnOf = 0;
  const tapWith = hand => tween(0.16, t => { hand.dip = Math.sin(t * Math.PI) * 0.05; });
  const phoneAct = slot => ({
    press() { tapWith(rig.right); },
    device: hero.phone,
    view: () => viewport.phone,
    area() { return area(viewport.phone, { tall: small() ? 1 : 0.96 }); },
    async enter(texture) {
      hero.phone.show(texture);
      const from = await vend(slot()), f = this.area(), hand = rig.right;
      this.from = from;
      hero.phone.group.visible = true;
      hand.pose('hold');
      const [at, turn, scale] = holdAt(f);
      send(hand, 0.8, at, turn, scale);
      await tween(0.8, t => { put(hero.phone, f, t, from, 2.6); dim(0, 0.8, t); lamp.intensity = t * 5; }, soft);
    },
    layout() { const f = this.area(); put(hero.phone, f); set(rig.right, ...holdAt(f)); return f; },
    async leave() {
      const f = this.area();
      rest(0.5);
      await tween(0.45, t => { put(hero.phone, f, 1 - t, this.from, 2.6); dim(0.8, 0, t); lamp.intensity = (1 - t) * 5; });
      hero.phone.group.visible = false;
      restock(slot());
    }
  });

  const watchAct = slot => ({
    device: hero.watch,
    view: () => viewport.watch,
    area() { const f = area(viewport.watch, { below: small() ? 0.7 : 0, tall: small() ? 0.9 : 0.4 }); return small() ? f : { ...f, y: (innerHeight - f.height) / 2 - innerHeight * 0.02 }; },
    wrist(f, drop = 0) { const { point, size } = centre(f); return [point.add(V(0.9 * size, (-0.02 - drop) * size, -0.66 * size)), across, size * 1.62]; },
    async enter(texture) {
      const watch = hero.watch;
      watch.show(texture);
      const from = await vend(slot()), f = this.area(), { point, size } = centre(f), left = rig.left, right = rig.right;
      this.from = from;
      watch.strap.wrap(0);
      watch.group.visible = true;
      right.pose('grip');
      left.pose('relaxed');
      const [at, turn, scale] = this.wrist(f, 0.1);
      set(left, V(at.x - 5 * size, at.y - 3 * size, at.z), across, scale);
      const above = point.clone().add(V(0.25 * size, 0.85 * size, 0.7 * size));
      const pinch = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5).multiply(turned(-0.5, 0.35, 0));
      const grab = p => p.clone().add(V(0.85 * size, -0.05 * size, 0.75 * size));
      send(right, 0.75, grab(above), pinch, size * 1.25);
      send(left, 0.85, at, turn, scale);
      await tween(0.85, t => { watch.group.position.lerpVectors(from, above, t); watch.group.scale.setScalar(size * (0.42 + 0.58 * t)); watch.group.rotation.set(-0.5 * t, (1 - t) * 1.4, 0.18 * t); dim(0, 0.72, t); lamp.intensity = t * 5; }, soft);
      send(right, 0.42, grab(point), pinch, size * 1.25);
      await tween(0.42, t => { watch.group.position.lerpVectors(above, point, t); watch.group.rotation.set(-0.5 * (1 - t), 0, 0.18 * (1 - t)); });
      thud();
      await tween(0.65, t => watch.strap.wrap(t));
      beep(980, 0.09, 'sine', 0.08);
      right.pose('relaxed');
      await send(right, 0.45, V(1.7, -2.6, -1.8), turned(0, 0, 0), size);
    },
    layout() { const f = this.area(); put(hero.watch, f); hero.watch.strap.wrap(1); set(rig.left, ...this.wrist(f)); return { ...f, end: f.y + f.height * 1.75 }; },
    async leave() {
      const f = this.area(), watch = hero.watch, { point, size } = centre(f);
      await tween(0.3, t => watch.strap.wrap(1 - t));
      const at = rig.left.at.clone();
      send(rig.left, 0.45, at.add(V(-5 * size, -3 * size, 0)), across);
      await tween(0.45, t => { watch.group.position.lerpVectors(point, this.from, t); watch.group.scale.setScalar(size * (1 - 0.58 * t)); dim(0.72, 0, t); lamp.intensity = (1 - t) * 5; });
      watch.group.visible = false;
      set(rig.left, V(-1, -2.6, -2), turned(0, 0, 0), 0.4);
      rest();
      restock(slot());
    }
  });

  const arcade = places.arcade, lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const arcadeAct = {
    view: () => home.arcade,
    area: () => area(home.arcade, { below: small() ? 0.42 : 0.3 }),
    spots() {
      const ball = local(arcade.stick.localToWorld(V(0, 0.55, 0))), key = local(arcade.buttons[1].getWorldPosition(V())), s = small() ? 0.62 : 0.5;
      if (small()) return { left: [ball.clone().add(V(-0.05, -0.2, 0.42)), turned(1.05, -0.1, 0.12), s], right: [key.clone().add(V(0.1, -0.12, 0.45)), turned(1.05, 0.1, -0.12), s] };
      return { left: [ball.clone().add(V(-0.02, -0.12, 0.42)), turned(0.62, -0.1, 0.1), s], right: [key.clone().add(V(0.12, 0.36, 0.6)), turned(-0.3, 0.1, 0), s] };
    },
    async enter() {
      const p = facing(arcade, this.area());
      await player.glide(p.x, p.z, 0, 0, p.y);
      camera.updateMatrixWorld();
      rig.left.pose('grip');
      rig.right.pose('relaxed');
      const { left, right } = this.spots();
      await Promise.all([send(rig.left, 0.45, ...left), send(rig.right, 0.45, ...right)]);
      beep(520); setTimeout(() => beep(780), 90); setTimeout(() => beep(1040, 0.14), 180);
    },
    layout() {
      const f = this.area(), p = facing(arcade, f);
      player.stand(p.x, p.y, p.z);
      camera.updateMatrixWorld();
      const { left, right } = this.spots();
      set(rig.left, ...left);
      set(rig.right, ...right);
      return { ...f, end: f.y + f.height * 1.42 };
    },
    lean(x, y) { lean.tx = x; lean.ty = y; },
    tap() { tween(0.16, t => { const d = Math.sin(t * Math.PI); arcade.buttons[1].position.y = 0.12 - d * 0.05; rig.right.dip = d * 0.09; }); },
    update(dt) {
      const k = reduced ? 1 : Math.min(1, dt * 12);
      lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k;
      arcade.stick.rotation.set(lean.y * 0.35, 0, -lean.x * 0.35);
      rig.left.sway = [lean.x * 0.17, 0, lean.y * 0.17];
    },
    async leave() { arcade.stick.rotation.set(0, 0, 0); rig.left.sway = null; rest(); await player.glide(player.x, player.z + 1.5, 0, 0); }
  };

  const signAct = {
    live: true,
    view: () => viewport.laptop,
    area: () => area(viewport.laptop, { below: small() ? 0.35 : 0.12 }),
    spots(f) {
      const { point, size } = centre(f), w = f.width / f.height, s = small() ? 0.36 : 0.26, up = small() ? -1.2 : -0.7;
      return [1, -1].map(side => [point.clone().add(V(side * (w / 2 - (small() ? 0.2 : 0.42)) * size, up * size, 0.75 * size)).multiplyScalar(0.72), turned(Math.PI / 2 - 0.15, 0, 0).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), side * 0.12)), size * s * 0.72]);
    },
    async enter() {
      const p = facing(places.display, this.area());
      await player.glide(p.x, p.z, 0, 0, p.y);
      Object.values(rig).forEach(hand => hand.pose('open'));
      const [r, l] = this.spots(this.area());
      await Promise.all([send(rig.right, 0.6, ...r), send(rig.left, 0.6, ...l)]);
    },
    layout() {
      const f = this.area(), p = facing(places.display, f), [r, l] = this.spots(f);
      player.stand(p.x, p.y, p.z);
      set(rig.right, ...r);
      set(rig.left, ...l);
      return { ...f, end: f.y + f.height * (small() ? 1.55 : 1) };
    },
    update(dt, time) {
      if (sign.live()) { rig.right.sway = [(sign.paw.x - sign.rest.x) * 0.22, (sign.paw.y - sign.rest.y) * 0.2, 0]; rig.right.tilt = 0; rig.left.sway = null; return; }
      if (reduced) return;
      const wave = Math.sin(time * 5) * (0.5 + 0.5 * Math.sin(time * 0.8));
      rig.right.sway = [wave * 0.05, Math.sin(time * 1.6) * 0.03, 0];
      rig.right.tilt = wave * -0.22;
      rig.left.sway = [0, Math.sin(time * 1.3 + 1) * 0.03, 0];
    },
    async leave() { rig.right.sway = rig.left.sway = null; rig.right.tilt = 0; rest(); await player.glide(player.x, Math.min(player.z + 1, 16), 0, 0); }
  };

  const gate = places.gate;
  const cardAct = {
    press() { tapWith(rig.right); },
    device: hero.phone,
    view: () => viewport.phone,
    area: () => area(viewport.phone, { tall: small() ? 1 : 0.96 }),
    async enter(texture) {
      hero.phone.show(texture);
      await player.glide(0, 14.6, -0.02, Math.PI);
      const { right, left } = rig, x = small() ? 0.42 : 0.55;
      wallet.visible = true;
      left.pose('hold');
      const open = turned(0.95, 0.1, 0);
      await send(left, 0.45, V(-x * 0.9, -0.62, -1.9), open, 0.42);
      right.pose('grip');
      await send(right, 0.35, V(-x * 0.35, 0.12, -1.75), turned(-0.15, 0.4, 0), 0.42);
      card.visible = true;
      beep(420, 0.05, 'sine', 0.06);
      await send(right, 0.35, V(x * 0.7, 0.05, -1.7), turned(0.05, 0.1, 0), 0.42);
      send(left, 0.4, V(-1.2, -2.4, -1.8), turned(0, 0, 0)).then(() => { wallet.visible = false; });
      await ask('Tap my card on the blue reader.', 'Tap in');
      const pad = toward(local(gate.pad.getWorldPosition(V())), 3);
      await send(right, 0.45, pad.clone().add(V(0.18, 0.42, 0.55)), turned(-0.25, 0.05, 0), 0.42);
      gate.pad.material.emissive.set('#4dff9a');
      beep(1180, 0.14, 'sine', 0.09);
      await tween(0.45, t => gate.open(t));
      await send(right, 0.35, V(1.3, -2.4, -1.8), turned(0, 0, 0));
      card.visible = false;
      const f = this.area(), low = centre(f).point.add(V(0, -4, 0));
      right.pose('hold');
      const [at, turn, scale] = holdAt(f);
      set(right, at.clone().add(V(0, -4, 0)), turn, scale);
      hero.phone.group.visible = true;
      send(right, 0.6, at, turn, scale);
      await tween(0.6, t => { put(hero.phone, f, 1); hero.phone.group.position.lerpVectors(low, centre(f).point, t); dim(0, 0.6, t); lamp.intensity = t * 5; });
    },
    layout() { const f = this.area(); put(hero.phone, f); set(rig.right, ...holdAt(f)); return f; },
    async leave() {
      const f = this.area(), { point } = centre(f);
      send(rig.right, 0.45, rig.right.at.clone().add(V(0, -4, 0)), rig.right.turn.clone());
      await tween(0.45, t => { hero.phone.group.position.copy(point).add(V(0, -4 * t, 0)); dim(0.6, 0, t); lamp.intensity = (1 - t) * 5; gate.open(1 - t); });
      hero.phone.group.visible = false;
      gate.pad.material.emissive.set('#2f9bff');
      set(rig.right, V(1, -2.6, -2), turned(0, 0, 0), 0.4);
      rest();
    }
  };

  const benchAct = {
    press() { turnOf++; tapWith(this.device === hero.laptop && turnOf % 2 ? rig.left : rig.right); },
    device: small() ? hero.phone : hero.laptop,
    view() { return this.device === hero.phone ? viewport.phone : viewport.laptop; },
    area() { return this.device === hero.phone ? area(viewport.phone) : area(viewport.laptop, { below: 0.2 }); },
    spots(f) {
      const { point, size } = centre(f);
      return [1, -1].map(side => [point.clone().add(V(side * 0.5 * size, -0.62 * size, 0.62 * size)), turned(0.28, side * 0.24, 0), size * 0.3]);
    },
    async enter(texture) {
      this.device = small() ? hero.phone : hero.laptop;
      this.device.show(texture);
      const seat = places.bench.group.position;
      if (Math.hypot(player.x - seat.x, player.z - seat.z) > 1) await player.glide(seat.x + 3.6, seat.z - 1.2, 0, 0);
      await player.glide(seat.x, seat.z - 0.2, 0.02, 0, 4.1);
      places.bench.laptop.group.visible = false;
      const f = this.area(), { point } = centre(f), low = point.clone().add(V(0, -3.6, 0));
      this.device.group.visible = true;
      const typing = this.device === hero.laptop, hands = typing ? this.spots(f) : [holdAt(f)];
      rig.right.pose(typing ? 'relaxed' : 'hold');
      send(rig.right, 0.7, ...hands[0]);
      if (hands[1]) send(rig.left, 0.7, ...hands[1]);
      await tween(0.7, t => { put(this.device, f); this.device.group.position.lerpVectors(low, point, t); dim(0, small() ? 0.6 : 0.25, t); lamp.intensity = t * 4; });
    },
    layout() {
      const f = this.area();
      put(this.device, f);
      if (this.device === hero.laptop) { const [r, l] = this.spots(f); set(rig.right, ...r); set(rig.left, ...l); } else set(rig.right, ...holdAt(f));
      return f;
    },
    update(dt, time) {
      if (reduced || this.device !== hero.laptop) return;
      rig.right.sway = [0, Math.sin(time * 1.6) * 0.008, 0];
      rig.left.sway = [0, Math.sin(time * 1.6 + 1) * 0.008, 0];
    },
    async leave() {
      const f = this.area(), { point } = centre(f), from = veil.material.opacity;
      rig.right.sway = rig.left.sway = null;
      rest(0.5);
      await tween(0.45, t => { this.device.group.position.copy(point).add(V(0, -3.6 * t, 0)); dim(from, 0, t); lamp.intensity = (1 - t) * 4; });
      this.device.group.visible = false;
      places.bench.laptop.group.visible = true;
      await player.glide(player.x, player.z, 0.06, 0, 4.1);
    }
  };

  const acts = { 'talking-fingers': signAct, jotdown: phoneAct(() => machine.slots[1]), jobfinder: arcadeAct, patternlift: benchAct, cardfolio: cardAct, 'jotdown-watch': watchAct(() => machine.slots[5]) };
  const place = V(), spin = new THREE.Quaternion(), axis = V(0, 0, 1);
  function update(dt, time, active) {
    acts[active]?.update?.(dt, time);
    [[rig.right, 1], [rig.left, -1]].forEach(([hand, side]) => {
      if (hand.free) {
        const [at, turn, scale] = idle(side), swing = Math.sin(player.stride * 1.2 + (side > 0 ? 0 : Math.PI)) * player.pace;
        set(hand, at.add(V(0, reduced ? 0 : Math.sin(time * 1.4 + side) * 0.012 + Math.abs(swing) * 0.05, swing * 0.28)), turn, scale);
      }
      const g = hand.group;
      place.copy(hand.at);
      if (hand.sway) place.add(V(...hand.sway));
      if (hand.dip) place.y -= hand.dip;
      g.position.copy(place);
      g.quaternion.copy(hand.turn);
      if (hand.tilt) g.quaternion.premultiply(spin.setFromAxisAngle(axis, hand.tilt));
      hand.size(hand.scale);
    });
  }
  const hide = on => Object.values(rig).forEach(hand => { hand.group.visible = !on; });
  return { acts, hide, update, poke, stare, grab, rest, clockTexture };
}
