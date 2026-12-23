import * as THREE from 'three';
import { material, mesh, box, label, font } from './kit.js';

const sun = new THREE.Vector3(0.34, 0.075, -1).normalize();
const skyCode = `
  uniform float time;
  uniform vec3 sun;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
  vec3 sky(vec3 d) {
    float h = clamp(d.y, 0., 1.);
    float near = pow(max(dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(sun.x, 0., sun.z))), 0.), 3.);
    vec3 low = mix(vec3(.62, .30, .27), vec3(1.05, .47, .16), near);
    vec3 c = mix(low, vec3(.56, .25, .25), smoothstep(0., .13, h));
    c = mix(c, vec3(.13, .20, .31), smoothstep(.08, .32, h));
    c = mix(c, vec3(.02, .055, .12), smoothstep(.28, .8, h));
    float s = max(dot(d, sun), 0.);
    c += vec3(1., .5, .18) * pow(s, 60.) * .5 + vec3(1., .75, .4) * pow(s, 900.) * 1.2;
    return c;
  }`;

function createSky() {
  const uniforms = { time: { value: 0 }, sun: { value: sun } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 dir; ${skyCode}
      void main() {
        vec3 d = normalize(dir), c = sky(d);
        if (d.y > 0.) {
          vec2 p = vec2(d.x / (abs(d.z) + .2) * 3., d.y * 17.);
          float cloud = smoothstep(.5, .8, fbm(p + vec2(time * .004, 0.))) * smoothstep(.015, .07, d.y) * smoothstep(.55, .2, d.y);
          float lit = pow(max(dot(d, sun), 0.), 5.);
          c = mix(c, mix(vec3(.34, .19, .24), vec3(1.15, .48, .24), lit), cloud * .75);
          float star = step(.9975, hash(floor(d.xy * 330.))) * smoothstep(.3, .6, d.y);
          c += star * .6;
        }
        c += vec3(5., 3.1, 1.35) * smoothstep(.99955, .9997, dot(d, sun));
        gl_FragColor = vec4(c, 1.);
      }`
  }));
  sky.renderOrder = -1;
  return { sky, uniforms };
}

function createSea() {
  const uniforms = { time: { value: 0 }, sun: { value: sun } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec3 world; void main() { vec4 w = modelMatrix * vec4(position, 1.); world = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 world; ${skyCode}
      float waves(vec2 p) {
        return noise(p * vec2(.22, .7) + vec2(time * .25, time * .5)) + noise(p * vec2(.6, 1.7) - vec2(time * .4, -time * .7)) * .5 + noise(p * vec2(1.7, 4.2) + time * .9) * .22;
      }
      void main() {
        vec3 view = world - cameraPosition;
        float far = length(view);
        view /= far;
        vec2 p = world.xz;
        float e = .08 + far * .0025;
        float h = waves(p);
        float bump = .34 / (1. + far * .012);
        vec3 n = normalize(vec3((h - waves(p + vec2(e, 0.))) / e * bump, 1., (h - waves(p + vec2(0., e))) / e * bump));
        vec3 r = reflect(view, n);
        r.y = abs(r.y);
        float fresnel = .06 + .94 * pow(1. - max(dot(-view, n), 0.), 4.);
        vec3 c = mix(vec3(.012, .045, .062), sky(r), fresnel);
        c += vec3(2.6, 1.35, .5) * pow(max(dot(r, sun), 0.), 320.) * 1.6;
        c += vec3(1., .42, .14) * pow(max(dot(r, sun), 0.), 26.) * .16;
        c = mix(c, sky(normalize(vec3(view.x, .004, view.z))), smoothstep(220., 800., far) * .75);
        gl_FragColor = vec4(c, 1.);
      }`
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -3.4, 0);
  return { sea, uniforms };
}

function createTrain() {
  const train = new THREE.Group();
  const side = label(16, 4.4, (c, w, h) => {
    c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f5a50'; c.fillRect(0, h * 0.6, w, h * 0.4); c.fillRect(0, 0, w, h * 0.1);
    c.fillStyle = '#c93a22'; c.fillRect(0, h * 0.575, w, h * 0.025);
    c.strokeStyle = '#0d2b27'; c.lineWidth = h * 0.008;
    [0.12, 0.47, 0.82].forEach(x => { c.fillStyle = '#d6c8a8'; c.fillRect(w * x, h * 0.16, w * 0.066, h * 0.74); c.strokeRect(w * x, h * 0.16, w * 0.033, h * 0.74); c.strokeRect(w * (x + 0.033), h * 0.16, w * 0.033, h * 0.74); });
  }, 100);
  const glow = label(16, 4.4, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const pane = (x, width) => {
      const g = c.createLinearGradient(0, h * 0.2, 0, h * 0.52);
      g.addColorStop(0, '#fff0c4'); g.addColorStop(1, '#e79a4c');
      c.fillStyle = g; c.beginPath(); c.roundRect(w * x, h * 0.2, w * width, h * 0.32, h * 0.02); c.fill();
    };
    [0.02, 0.065, 0.2, 0.265, 0.33, 0.395, 0.55, 0.615, 0.68, 0.745, 0.9, 0.945].forEach((x, i) => pane(x, i < 2 || i > 9 ? 0.036 : 0.056));
    [0.126, 0.159, 0.476, 0.509, 0.826, 0.859].forEach(x => pane(x, 0.021));
    c.fillStyle = 'rgba(70,32,18,.8)';
    [[0.215, 1], [0.35, 0.9], [0.57, 1.05], [0.7, 0.92], [0.765, 1]].forEach(([x, s]) => { c.beginPath(); c.arc(w * x + h * 0.06, h * 0.4, h * 0.042 * s, 0, 7); c.fill(); c.beginPath(); c.roundRect(w * x, h * 0.45, h * 0.12, h * 0.07, h * 0.03); c.fill(); });
  }, 100);
  const skin = new THREE.MeshStandardMaterial({ map: side.texture, emissiveMap: glow.texture, emissive: '#fff', emissiveIntensity: 1.1, roughness: 0.4 });
  const roof = material('#59615f', 0.6, 0.3), under = material('#15181a', 0.8);
  for (let i = 0; i < 3; i++) {
    const car = new THREE.Group();
    car.position.x = i * 16.8;
    const body = box(16, 4.4, 3.2, material('#1f5a50', 0.4), 0, 2.9, 0, 0.3);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 4.1), skin);
    panel.position.set(0, 2.9, 1.61);
    car.add(body, panel, box(15.4, 0.4, 2.6, roof, 0, 5.2, 0, 0.18), box(3, 0.35, 1.6, roof, -3, 5.5, 0, 0.1), box(14, 0.7, 2.4, under, 0, 0.4, 0, 0.1));
    [-6, -4.6, 4.6, 6].forEach(x => { const wheel = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 24), under, x, 0.1, 1.25); wheel.rotation.x = Math.PI / 2; car.add(wheel); });
    train.add(car);
  }
  const lamp = new THREE.PointLight('#ffc888', 60, 16, 1.6);
  lamp.position.set(16, 3, 4.5);
  train.add(lamp);
  train.traverse(o => { o.castShadow = false; });
  train.position.set(-200, -2.4, -7.6);
  return train;
}

export function createStation(scene, apps, actions) {
  const { sky, uniforms: skyUniforms } = createSky();
  const { sea, uniforms: seaUniforms } = createSea();
  scene.add(sky, sea);
  scene.fog = new THREE.Fog('#a45a48', 60, 420);

  const light = new THREE.DirectionalLight('#ff9a52', 3.2);
  light.position.set(sun.x * 60, 17, -60);
  light.target.position.set(2, 0, 2);
  light.castShadow = true;
  light.shadow.mapSize.set(3072, 2048);
  Object.assign(light.shadow.camera, { left: -35, right: 35, top: 20, bottom: -14, near: 10, far: 130 });
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.05;
  scene.add(light, light.target, new THREE.HemisphereLight('#7c93b8', '#4a2c26', 1.25));
  const fill = new THREE.DirectionalLight('#8fb0dc', 0.75);
  fill.position.set(-8, 14, 26);
  scene.add(fill);

  const hits = [];
  const ground = label(4, 4, (c, w, h) => {
    c.fillStyle = '#8d8781'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 105 + Math.random() * 70; c.fillStyle = `rgba(${v},${v - 5},${v - 12},.35)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.strokeStyle = 'rgba(40,34,30,.55)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
  }, 128);
  ground.texture.wrapS = ground.texture.wrapT = THREE.RepeatWrapping;
  ground.texture.repeat.set(16, 7);
  const platform = mesh(new THREE.BoxGeometry(80, 2.6, 36), new THREE.MeshStandardMaterial({ map: ground.texture, roughness: 0.5 }), 0, -1.3, 13.6);
  scene.add(platform);
  const tactile = label(1, 1, (c, w, h) => { c.fillStyle = '#d99a1c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 25; i++) { const x = (i % 5 + 0.5) * w / 5, y = (Math.floor(i / 5) + 0.5) * h / 5; c.fillStyle = '#8d5f0c'; c.beginPath(); c.arc(x + 3, y + 4, w * 0.062, 0, 7); c.fill(); c.fillStyle = '#f3bd45'; c.beginPath(); c.arc(x, y, w * 0.058, 0, 7); c.fill(); } });
  tactile.texture.wrapS = THREE.RepeatWrapping;
  tactile.texture.repeat.x = 80;
  const strip = mesh(new THREE.PlaneGeometry(80, 1), new THREE.MeshStandardMaterial({ map: tactile.texture, roughness: 0.7 }), 0, 0.012, -3.1);
  strip.rotation.x = -Math.PI / 2;
  scene.add(strip, box(80, 0.2, 0.5, material('#c9c1b6', 0.7), 0, -0.08, -4.2, 0.03));

  const bed = mesh(new THREE.BoxGeometry(160, 1, 7), material('#3b3431', 1), 0, -3.2, -7.8);
  scene.add(bed);
  const rail = material('#a49a92', 0.3, 0.9);
  [-6.5, -8.9].forEach(z => scene.add(box(160, 0.16, 0.14, rail, 0, -2.55, z, 0.02)));

  const green = material('#234a42', 0.45, 0.25), wood = material('#7a4a2c', 0.7), steel = material('#5c6664', 0.4, 0.6);
  for (let x = -36; x <= 27; x += 9) {
    const post = x + 4.5;
    scene.add(box(0.34, 10, 0.34, green, post, 5, -1.9, 0.05), box(0.6, 0.5, 0.6, green, post, 0.25, -1.9, 0.05));
    [-1, 1].forEach(dir => { const brace = box(0.16, 2.1, 0.16, green, post + dir * 0.72, 9, -1.9, 0.03); brace.rotation.z = -dir * 0.78; scene.add(brace); });
    if (x === 0) continue;
    const shade = mesh(new THREE.ConeGeometry(0.62, 0.42, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#1f3e38', roughness: 0.4, side: THREE.DoubleSide }), x, 8.55, 0.4);
    const bulb = mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 1) }), x, 8.38, 0.4);
    bulb.castShadow = shade.castShadow = false;
    scene.add(shade, bulb, box(0.03, 1.2, 0.03, steel, x, 9.3, 0.4, 0.01));
  }
  [-27, -14, 0, 14, 24].forEach(x => {
    const lamp = new THREE.PointLight('#ffbf7a', 26, 18, 1.7);
    lamp.position.set(x, 8, 1.6);
    scene.add(lamp);
  });
  scene.add(box(80, 0.42, 0.3, green, 0, 9.95, -1.9, 0.03), box(80, 0.5, 0.16, material('#efe2c8', 0.6), 0, 10.35, -4.1, 0.03));
  const roof = mesh(new THREE.BoxGeometry(80, 0.16, 12), material('#4a3a30', 0.8), 0, 10.5, 1.8);
  roof.castShadow = false;
  scene.add(roof);
  for (let x = -38; x <= 38; x += 2) scene.add(box(0.14, 0.24, 11.6, wood, x, 10.32, 1.8, 0.02));

  for (let i = -3; i <= 3; i++) scene.add(box(0.22, 15, 0.22, steel, i * 22 + 13, 4.5, -11.6, 0.03), box(4.6, 0.14, 0.14, steel, i * 22 + 13, 10.9, -10, 0.02));
  [11.4, 10.4, 7.9].forEach((y, k) => {
    const points = [];
    for (let i = -7; i <= 6; i++) for (let t = 0; t < 1; t += 0.125) points.push(new THREE.Vector3((i + t) * 11 + 2, y - Math.sin(t * Math.PI) * 0.35, -9.8 - k * 0.5));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#1a1b1f' })));
  });

  const island = new THREE.Group();
  const hill = new THREE.MeshBasicMaterial({ color: '#34303f' });
  [[-150, 46, 17], [-112, 30, 11], [-188, 38, 9]].forEach(([x, w, h]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hill); o.scale.set(w, h, 14); o.position.set(x, -3.6, -300); island.add(o); });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 12, 16), new THREE.MeshBasicMaterial({ color: '#6b5a5c' }));
  tower.position.set(-98, 11, -296);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff' }));
  beacon.position.set(-98, 18, -296);
  island.add(tower, beacon);
  scene.add(island);

  const plank = (w, h, draw, x, y, z, basic = false, scale = 160) => {
    const art = label(w, h, draw, scale);
    const plane = mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: art.texture }) : new THREE.MeshStandardMaterial({ map: art.texture, roughness: 0.6 }), x, y, z);
    plane.castShadow = false;
    return plane;
  };
  const press = (group, action, hint) => { group.userData = { press: action, hint }; hits.push(group); scene.add(group); return group; };

  const signboard = new THREE.Group();
  signboard.position.set(-9.2, 0, -0.9);
  signboard.add(box(5.4, 2.5, 0.22, material('#f3ead9', 0.5), 0, 4.7, 0, 0.06), box(0.2, 6, 0.2, green, -2.45, 3, -0.12, 0.03), box(0.2, 6, 0.2, green, 2.45, 3, -0.12, 0.03));
  signboard.add(plank(5.2, 2.3, (c, w, h) => {
    c.fillStyle = '#fbf4e6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#15302b'; c.textAlign = 'center'; c.font = font(h * 0.38, 700); c.fillText('Na Hua', w / 2, h * 0.42);
    c.fillStyle = '#c93a22'; c.fillRect(0, h * 0.56, w, h * 0.14);
    c.fillStyle = '#fbf4e6'; c.fillRect(w / 2 - h * 0.07, h * 0.56, h * 0.14, h * 0.14);
    c.fillStyle = '#15302b'; c.font = font(h * 0.125, 600);
    c.textAlign = 'left'; c.fillText('← GitHub', w * 0.05, h * 0.89);
    c.textAlign = 'right'; c.fillText('LinkedIn →', w * 0.95, h * 0.89);
  }, 0, 4.7, 0.115));
  scene.add(signboard);
  [[-1, 'github', 'GitHub'], [1, 'linkedin', 'LinkedIn']].forEach(([dir, id, hint]) => {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(-9.2 + dir * 1.32, 4.7, -0.7);
    press(hit, () => actions.go(id), hint);
  });

  const post = new THREE.Group();
  post.position.set(-5.4, 0, 4.2);
  const red = material('#b9301c', 0.35, 0.1);
  post.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.7, 40), red, 0, 1.75, 0), mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.4, 40), red, 0, 0.2, 0), mesh(new THREE.SphereGeometry(0.74, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 3.1, 0), mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.14, 40), red, 0, 3.05, 0));
  post.children[2].scale.y = 0.5;
  post.add(box(0.7, 0.1, 0.12, material('#1c0a07', 0.6), 0, 2.62, 0.58, 0.02));
  const letter = box(0.56, 0.36, 0.03, material('#fff8ea', 0.8), 0.02, 2.82, 0.62, 0.01);
  letter.rotation.z = 0.08;
  post.add(letter, plank(0.76, 0.42, (c, w, h) => { c.fillStyle = '#fbf4e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9301c'; c.textAlign = 'center'; c.font = font(h * 0.52, 700); c.fillText('Email', w / 2, h * 0.68); }, 0, 2, 0.632, false, 400));
  press(post, () => actions.contact('email'), 'Email me');
  post.userData.stand = [-5.4, 10];

  const board = new THREE.Group();
  board.position.set(7.7, 0, -0.8);
  board.add(box(5.3, 4.3, 0.26, green, 0, 4.4, 0, 0.08), box(0.2, 2.4, 0.2, green, -2.2, 1.2, 0, 0.03), box(0.2, 2.4, 0.2, green, 2.2, 1.2, 0, 0.03));
  board.add(plank(5, 4, (c, w, h) => {
    c.fillStyle = '#0d1714'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffcf7a'; c.font = font(h * 0.095, 700); c.fillText('Résumé', w * 0.05, h * 0.13);
    c.textAlign = 'right'; c.fillStyle = '#e9e2d2'; c.font = font(h * 0.052, 500); c.fillText('Tap to print', w * 0.95, h * 0.125);
    c.textAlign = 'left';
    [['2026', 'Review Tailor', 'Software engineering intern'], ['2026', 'Empathy Bytes', 'Web developer'], ['2025', 'Georgia Tech iOS Club', 'iOS developer'], ['Now', 'Georgia Tech', 'Computer Science']].forEach(([when, where, what], i) => {
      const y = h * (0.2 + i * 0.195);
      c.fillStyle = i % 2 ? '#13211d' : '#182a25'; c.fillRect(w * 0.035, y, w * 0.93, h * 0.175);
      c.fillStyle = '#ffcf7a'; c.font = font(h * 0.062, 650); c.fillText(when, w * 0.06, y + h * 0.107);
      c.fillStyle = '#fdf6e6'; c.fillText(where, w * 0.215, y + h * 0.08);
      c.fillStyle = '#b9c7bf'; c.font = font(h * 0.047, 500); c.fillText(what, w * 0.215, y + h * 0.143);
    });
  }, 0, 4.4, 0.135, true));
  press(board, () => actions.resume(), 'Print my résumé');
  board.userData.stand = [7.7, 7.5];

  const booth = new THREE.Group();
  booth.position.set(14.2, 0, 1.6);
  booth.rotation.y = -0.35;
  const frame = material('#1c5f54', 0.4, 0.2);
  [[-1.2, -1.1], [1.2, -1.1], [-1.2, 1.1], [1.2, 1.1]].forEach(([x, z]) => booth.add(box(0.18, 6.6, 0.18, frame, x, 3.3, z, 0.03)));
  booth.add(box(2.8, 0.75, 2.6, frame, 0, 6.7, 0, 0.1), box(2.6, 0.2, 2.4, frame, 0, 0.1, 0, 0.03), box(2.3, 6.2, 0.08, frame, 0, 3.4, -1.1, 0.02));
  const pane = new THREE.MeshPhysicalMaterial({ color: '#cfe7e6', transparent: true, opacity: 0.1, roughness: 0.05 });
  [-1.2, 1.2].forEach(x => { const g = new THREE.Mesh(new THREE.BoxGeometry(0.04, 5.8, 2), pane); g.position.set(x, 3.3, 0); booth.add(g); });
  booth.add(plank(2.4, 0.5, (c, w, h) => { c.fillStyle = '#fff3df'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c5f54'; c.textAlign = 'center'; c.font = font(h * 0.7, 700); c.fillText('Say hello', w / 2, h * 0.75); }, 0, 6.72, 1.31, true));
  booth.add(box(1.7, 0.1, 1, wood, 0, 2.6, -0.5, 0.02), box(1.05, 1.25, 0.5, material('#3f9c6d', 0.4), 0, 3.28, -0.6, 0.08), box(0.44, 0.5, 0.05, material('#e9e2d2', 0.5), 0.2, 3.2, -0.33, 0.03));
  const receiver = new THREE.Group();
  receiver.position.set(-0.33, 3.35, -0.28);
  receiver.add(box(0.14, 0.86, 0.14, material('#14181a', 0.4), 0, 0, 0, 0.06), box(0.24, 0.22, 0.24, material('#14181a', 0.4), 0, 0.38, -0.04, 0.08), box(0.24, 0.22, 0.24, material('#14181a', 0.4), 0, -0.38, -0.04, 0.08));
  booth.add(receiver);
  const boothLight = new THREE.PointLight('#fff0cf', 16, 6, 1.5);
  boothLight.position.set(0, 5.9, 0.3);
  booth.add(boothLight);
  press(booth, () => actions.contact('email'), 'Say hello');
  booth.userData.stand = [13.4, 9.2];

  const leaf = material('#2f6b4a', 0.8), moss = material('#417f4c', 0.8), clay = material('#a4553a', 0.8);
  [[-13.5, 8.5, 1], [18.5, -0.1, 1.15], [29.5, 1.5, 0.9]].forEach(([x, z, size]) => {
    const plant = new THREE.Group();
    plant.position.set(x, 0, z);
    plant.scale.setScalar(size);
    plant.add(mesh(new THREE.CylinderGeometry(0.72, 0.55, 1.1, 32), clay, 0, 0.55, 0), mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.18, 32), clay, 0, 1.12, 0), mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.6, 12), wood, 0, 1.8, 0));
    [[0, 3, 0, 0.8], [-0.5, 2.5, 0.2, 0.55], [0.5, 2.6, 0.1, 0.58], [0.1, 2.5, -0.45, 0.55], [0.1, 3.6, 0.05, 0.5]].forEach(([dx, y, dz, r], i) => plant.add(mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? moss : leaf, dx, y, dz)));
    scene.add(plant);
  });

  const wall = new THREE.Group();
  wall.position.z = 27;
  const plaster = material('#d8c7a6', 0.85), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.78, 0.42) });
  wall.add(box(80, 10, 0.5, plaster, 0, 5, 0.3, 0.05), box(80, 3, 0.3, green, 0, 1.5, 0, 0.04), box(80, 0.18, 0.5, wood, 0, 3.05, 0, 0.04), box(80, 0.3, 5, wood, 0, 10, -1.6, 0.05));
  [-24, -16, -8, 8, 16, 24].forEach(x => {
    const glow = mesh(new THREE.PlaneGeometry(4, 3.6), lit, x, 6, -0.02);
    glow.rotation.y = Math.PI;
    glow.castShadow = false;
    wall.add(glow, box(4.4, 0.22, 0.24, green, x, 7.9, -0.08, 0.03), box(4.4, 0.22, 0.34, green, x, 4.1, -0.08, 0.03), box(4.2, 0.1, 0.12, green, x, 6, -0.08, 0.02));
    [-2.1, 0, 2.1].forEach(dx => wall.add(box(dx ? 0.22 : 0.1, 3.8, 0.2, green, x + dx, 6, -0.08, 0.02)));
  });
  [-1.35, 1.35].forEach(x => {
    wall.add(box(2.6, 7, 0.24, wood, x, 3.5, -0.2, 0.05));
    const glow = mesh(new THREE.PlaneGeometry(1.7, 2.7), lit, x, 5, -0.33);
    glow.rotation.y = Math.PI;
    wall.add(glow, box(0.1, 0.9, 0.16, steel, x * 0.22, 3.1, -0.4, 0.03));
  });
  const title = plank(7, 0.9, (c, w, h) => { c.fillStyle = '#15302b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3df'; c.textAlign = 'center'; c.font = font(h * 0.6, 650); c.fillText('Waiting room', w / 2, h * 0.7); }, 0, 7.9, -0.36, true);
  title.rotation.y = Math.PI;
  wall.add(title);
  scene.add(wall);
  [-34, 34].forEach(x => {
    [1.6, 3].forEach(y => scene.add(box(0.14, 0.14, 30, green, x, y, 11.6, 0.03)));
    for (let z = -3; z <= 27; z += 5) scene.add(box(0.24, 3.4, 0.24, green, x, 1.7, z, 0.04));
  });

  const train = createTrain();
  scene.add(train);
  let trainTime = 0, stopping = false;
  const update = (dt, time, still) => {
    skyUniforms.time.value = seaUniforms.time.value = still ? 4 : time;
    receiver.rotation.z = still ? 0 : Math.max(0, Math.sin(time * 0.7) - 0.86) * Math.sin(time * 38) * 0.7;
    const blink = still ? 1 : Math.pow(Math.max(0, Math.sin(time * 0.9)), 8);
    beacon.material.color.setRGB(0.4 + blink * 5, 0.36 + blink * 4, 0.3 + blink * 2.6);
    if (still) { if (stopping) train.position.x = -16.8; return; }
    if (stopping) train.position.x += (-16.8 - train.position.x) * Math.min(1, dt * 1.5);
    else { trainTime = (trainTime + dt) % 38; train.position.x = -95 + trainTime * 13.5; }
    train.position.y = -2.4 + Math.sin(time * 9) * 0.012;
  };
  const arrive = () => { stopping = true; train.position.x = -95; };
  const depart = () => { trainTime = 5.6; };
  return { hits, update, arrive, depart, arrived: () => stopping, sky, sun };
}
