import * as THREE from 'three';
import { mesh } from './kit.js';

const TAU = Math.PI * 2;
const bake = `
  varying vec2 at;
  vec2 hash(vec2 p) { p.x = mod(p.x, wrap); p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float puff(vec2 p, float w) {
    wrap = w;
    vec2 i = floor(p), f = fract(p);
    float near = 1.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + .15 + .7 * hash(i + g) - f; near = min(near, dot(o, o)); }
    return 1. - sqrt(near);
  }
  float smoothNoise(float x, float w) { wrap = w; float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(vec2(i, 3.)).x, hash(vec2(i + 1., 3.)).x, f); }
  float bump(float x, float c, float w) { float d = abs(fract(x - c + .5) - .5) / w; return sqrt(max(0., 1. - d * d)); }
  float lobes(vec2 p) { vec2 q = vec2(p.x, p.y * .3); return puff(q * 22., 22.) * .52 + puff(q * 47., 47.) * .3 + puff(q * 101., 101.) * .18; }
  float heap(vec2 p, float seed, float tall) {
    float x = p.x + seed, top = 0.;
    for (int i = 0; i < 9; i++) {
      float k = float(i), r = fract(sin(k * 12.99 + seed * 7.) * 4375.5), q = fract(sin(k * 78.23 + seed * 3.) * 2341.7);
      float big = i < 3 ? 1. : .42, c = (k + r * .8) / 9., w = mix(.045, .085, q) * (i < 3 ? 1.15 : .9);
      top = max(top, bump(x, c, w) * big * mix(.55, .8, r) * tall);
      top = max(top, bump(x, c + w * .35, w * .45) * big * mix(.8, 1.05, q) * tall);
    }
    top = max(top, .07 * tall + .05 * smoothNoise(x * 24., 24.));
    vec2 q = vec2(x, p.y * .3);
    float lumps = puff(q * 22., 22.) * .46 + puff(q * 47., 47.) * .28 + puff(q * 101., 101.) * .15 + puff(q * 211., 211.) * .08 + puff(q * 431., 431.) * .03;
    return (top - p.y) * 1.5 + (lumps - .55) * .75 * smoothstep(-.05, .2, p.y);
  }`;

export function bakeClouds(renderer) {
  const target = new THREE.WebGLRenderTarget(8192, 2048, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  target.texture.wrapS = THREE.RepeatWrapping;
  target.texture.anisotropy = 8;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `float wrap = 1.; ${bake}
      vec2 cloud(float seed, float tall) {
        float d = heap(at, seed, tall), cover = smoothstep(0., .035, d), light = 0.;
        for (int i = 1; i <= 7; i++) light += max(0., heap(at + vec2(.0014, .014) * float(i), seed, tall));
        vec2 q = at + vec2(seed, 0.);
        float round_ = lobes(q) - lobes(q + vec2(.004, .03));
        return vec2(cover, clamp(exp(-light * .8) * .8 + smoothstep(-.05, .3, round_) * .5 * smoothstep(.02, .3, at.y), 0., 1.));
      }
      void main() {
        vec2 near = cloud(0., .8), far = cloud(.37, .5);
        gl_FragColor = vec4(near, far);
      }`
  }));
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  scene.add(quad);
  quad.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return target.texture;
}

const skyCode = `
  uniform float time, dusk, night;
  uniform vec3 sun, moon, meteor;
  uniform sampler2D clouds;
  vec3 ink(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }
  float grain(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 air(vec3 d) {
    float h = clamp(d.y, 0., 1.), warm = pow(max(dot(normalize(d.xz + 1e-5), normalize(sun.xz)), 0.), 1.5);
    vec3 day = mix(ink(196., 238., 255.), ink(96., 186., 250.), smoothstep(0., .22, h));
    day = mix(day, ink(28., 112., 226.), smoothstep(.14, .72, h));
    vec3 low = mix(ink(255., 170., 160.), ink(255., 206., 118.), warm);
    vec3 eve = mix(low, mix(ink(214., 116., 168.), ink(255., 136., 104.), warm), smoothstep(.02, .22, h));
    eve = mix(eve, ink(118., 86., 172.), smoothstep(.16, .46, h));
    eve = mix(eve, ink(44., 52., 128.), smoothstep(.4, .85, h));
    vec3 glow = mix(ink(74., 92., 168.), ink(236., 138., 150.), warm * .8);
    vec3 dark = mix(glow, ink(44., 66., 146.), smoothstep(0., .2, h));
    dark = mix(dark, ink(16., 26., 84.), smoothstep(.14, .5, h));
    return mix(mix(day, eve, dusk), dark, night);
  }
  vec3 sky(vec3 d, float blur) {
    vec3 c = air(d);
    float s = max(dot(d, sun), 0.);
    c += mix(ink(255., 250., 225.), ink(255., 176., 92.), dusk) * (pow(s, 40.) * .35 + pow(s, 400.) * .5) * mix(.6, 1., dusk) * (1. - night);
    if (dusk > .55 && d.y > .25) c += step(.9982, grain(floor(d.xz / (d.y + .3) * 150.))) * smoothstep(.55, 1., dusk) * smoothstep(.25, .6, d.y) * (.4 + .6 * noise(d.xz * 90. + time)) * .8;
    if (night > .02) {
      vec2 grid = vec2(atan(d.x, -d.z) * 46., d.y * 52.);
      for (int i = 0; i < 3; i++) {
        float k = float(i), size = 1. + k * .9;
        vec2 cell = floor(grid * size + k * 17.), f = fract(grid * size + k * 17.) - .5, o = vec2(grain(cell), grain(cell + 9.)) - .5;
        float rare = step(.72 + k * .02, grain(cell + 31.)), dotted = smoothstep(.12 - k * .015, 0., length(f - o * .7));
        c += rare * dotted * (.55 + .45 * sin(time * (1. + o.x * 3.) + o.y * 40.)) * mix(ink(255., 240., 214.), ink(190., 216., 255.), grain(cell + 5.)) * night * smoothstep(.02, .16, d.y) * (1.5 - k * .35);
      }
      float band = exp(-pow((d.y - .34 - .22 * sin(atan(d.x, -d.z) * 1.4 + 1.)) * 4.6, 2.));
      c += (ink(120., 120., 214.) * .3 + ink(226., 160., 214.) * .16 * noise(d.xz * 5.)) * band * smoothstep(.3, .75, noise(d.xz * 7. + d.y * 6.) * .6 + noise(d.zy * 17.) * .4) * night;
      float m = max(dot(d, moon), 0.);
      c += ink(190., 210., 255.) * (pow(m, 60.) * .16 + pow(m, 700.) * .4) * night;
      c = mix(c, vec3(1.7, 1.62, 1.36), smoothstep(.99915, .99935, m) * night);
      vec2 p = vec2(atan(d.x, -d.z), d.y) - vec2(meteor.x, meteor.y), way = normalize(vec2(meteor.x > 0. ? .9 : -.9, -.42));
      float run = dot(p, way) - meteor.z * .62, off = abs(dot(p, vec2(-way.y, way.x)));
      float tail = smoothstep(-.3, 0., run) * step(run, 0.) * smoothstep(.0042 * smoothstep(-.34, 0., run) + .0006, 0., off);
      c += vec3(1.5, 1.6, 2.) * tail * sin(clamp(meteor.z, 0., 1.) * 3.1416) * night;
    }
    float turn_ = atan(d.x, -d.z) / 6.2831853, wrapped = fract(turn_), around = fwidth(turn_) <= fwidth(wrapped) + 0.01 ? turn_ : wrapped, up = d.y / .47;
    vec4 a = texture2D(clouds, vec2(around + time * .00022, up), blur), b = texture2D(clouds, vec2(around + .13 + time * .0001, up * 1.5), blur);
    float lit = pow(max(dot(normalize(d.xz + 1e-5), normalize(sun.xz)), 0.), 2.);
    vec3 shine = mix(ink(255., 255., 255.), mix(ink(255., 176., 178.), ink(255., 226., 164.), lit), dusk);
    vec3 half_ = mix(ink(206., 228., 252.), mix(ink(214., 122., 166.), ink(255., 150., 122.), lit), dusk);
    vec3 shade = mix(ink(134., 178., 232.), mix(ink(112., 84., 160.), ink(176., 92., 134.), lit), dusk);
    shine = mix(shine, mix(ink(112., 128., 204.), ink(214., 160., 196.), lit * .6), night);
    half_ = mix(half_, ink(70., 84., 160.), night);
    shade = mix(shade, ink(34., 46., 112.), night);
    vec3 far = mix(shade, half_, smoothstep(.1, .4, b.a));
    far = mix(far, shine, smoothstep(.45, .75, b.a));
    float edge = smoothstep(.0, .05, d.y) * smoothstep(.98, .8, up * 1.5);
    c = mix(c, mix(far, air(vec3(d.x, .05, d.z)), .5), b.b * .85 * edge);
    vec3 close = mix(shade, half_, smoothstep(.06, .3, a.g));
    close = mix(close, shine, smoothstep(.36, .62, a.g));
    c = mix(c, mix(air(vec3(d.x, .02, d.z)), close, smoothstep(-.02, .2, d.y)), a.r * smoothstep(.98, .86, up) * smoothstep(-.01, .05, d.y));
    c = mix(c, vec3(3., 2.3, 1.25), smoothstep(.9982, .9986, s) * dusk * (1. - night));
    c += ink(255., 170., 90.) * pow(s, 260.) * dusk * .6 * (1. - night);
    return c;
  }`;

function islands() {
  const group = new THREE.Group(), grass = ['#5fae5c', '#4c9a58', '#78c069'], items = [];
  const lump = new THREE.IcosahedronGeometry(1, 4), leaf = new THREE.IcosahedronGeometry(1, 1), sand = new THREE.CylinderGeometry(1, 1.08, 1, 40);
  const paint = color => new THREE.MeshLambertMaterial({ color });
  const greens = grass.map(paint), beach = paint('#f4e3bd'), trunk = paint('#8a6448'), white = paint('#fdfaf2'), red = paint('#e0503c'), roof = paint('#d9694c');
  const add = (parent, geometry, mat, x, y, z, a, b = a, c = a) => { const o = new THREE.Mesh(geometry, mat); o.position.set(x, y, z); o.scale.set(a, b, c); parent.add(o); return o; };
  const make = (kind, side, far, start) => {
    const one = new THREE.Group();
    const size = kind === 'light' ? 9 : 14 + (start * 7919 % 9);
    add(one, sand, beach, 0, -0.4, 0, size * 1.18, 1.4, size * 1.3);
    add(one, lump, greens[0], 0, -0.6, 0, size, size * 0.42, size * 1.1);
    if (kind !== 'light') add(one, lump, greens[1], size * 0.1, -0.6, size * 0.55, size * 0.62, size * 0.34, size * 0.6);
    for (let i = 0; i < (kind === 'light' ? 3 : 9); i++) {
      const t = i * 2.399 + start, r = size * (0.25 + 0.55 * ((i * 0.618) % 1)), x = Math.cos(t) * r, z = Math.sin(t) * r, y = size * 0.42 * Math.sqrt(Math.max(0.05, 1 - (r / size) ** 2)) - 0.6, k = 1.5 + (i % 3) * 0.45;
      add(one, new THREE.CylinderGeometry(0.16, 0.22, 2.4, 8), trunk, x, y + 0.9, z, 1);
      add(one, leaf, greens[i % 3], x, y + 2.6 + k * 0.4, z, k, k * 1.08, k);
      add(one, leaf, greens[(i + 1) % 3], x + 0.6, y + 2.1 + k * 0.3, z + 0.7, k * 0.7);
    }
    if (kind === 'light') {
      add(one, new THREE.CylinderGeometry(1, 1.4, 11, 24), white, 0, 8.4, 0, 1);
      add(one, new THREE.CylinderGeometry(1.2, 1.26, 2, 24), red, 0, 8, 0, 1);
      add(one, new THREE.CylinderGeometry(0.9, 0.9, 1.6, 24), new THREE.MeshBasicMaterial({ color: '#fff4c4' }), 0, 14.6, 0, 1);
      add(one, new THREE.ConeGeometry(1.35, 1.4, 24), red, 0, 16, 0, 1);
    } else if (start % 2) {
      const y = size * 0.3;
      add(one, new THREE.BoxGeometry(3.4, 2.2, 2.6), white, -size * 0.45, y, 0, 1);
      const top = add(one, new THREE.ConeGeometry(2.9, 1.7, 4), roof, -size * 0.45, y + 1.9, 0, 1);
      top.rotation.y = Math.PI / 4;
    }
    one.position.set(side * far, -4, start * 97 % 700 - 350);
    items.push({ one, pace: 9 });
    group.add(one);
  };
  make('home', 1, 95, 1); make('light', 1, 70, 3); make('wood', 1, 150, 4); make('home', 1, 210, 7);
  make('wood', -1, 110, 2); make('light', -1, 82, 5); make('home', -1, 180, 9); make('wood', -1, 240, 6);
  return { group, items };
}

export function createScenery(scene, renderer) {
  const sun = new THREE.Vector3(), shared = { time: { value: 0 }, dusk: { value: 0 }, night: { value: 0 }, moon: { value: new THREE.Vector3(1, 0.27, -0.55).normalize() }, meteor: { value: new THREE.Vector3(1.3, 0.4, 0) }, sun: { value: sun }, clouds: { value: bakeClouds(renderer) } };
  const world = 'varying vec3 dir; void main() { vec4 w = modelMatrix * vec4(position, 1.); dir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }';
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ uniforms: shared, side: THREE.BackSide, depthWrite: false, vertexShader: world, fragmentShader: `varying vec3 dir; ${skyCode} void main() { gl_FragColor = vec4(sky(normalize(dir), 0.), 1.); }` }));
  dome.renderOrder = -2;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.ShaderMaterial({
    uniforms: { ...shared, travel: { value: 0 } },
    vertexShader: 'varying vec3 dir; varying vec2 spot; void main() { vec4 w = modelMatrix * vec4(position, 1.); dir = w.xyz - cameraPosition; spot = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 dir; varying vec2 spot; uniform float travel; ${skyCode}
      void main() {
        float far = length(dir);
        vec3 d = dir / far;
        vec2 p = spot - vec2(0., travel);
        float calm = 1. / (1. + far * .018);
        vec2 w = vec2(noise(p * vec2(.5, .16) + time * .3) + noise(p * vec2(1.4, .5) - time * .5) * .5, noise(p * vec2(.42, .2) + 9. - time * .25) + noise(p * vec2(1.7, .6) + time * .6) * .5) - .75;
        vec3 n = normalize(vec3(w.x * .1 * calm + w.x * .012, 1., w.y * .07 * calm));
        vec3 r = reflect(d, n);
        r.y = abs(r.y) + .004;
        vec3 mirror = sky(normalize(r), 1.2);
        float steep = pow(1. - max(-d.y, 0.), 3.);
        vec3 deep = mix(mix(ink(28., 168., 196.), ink(92., 214., 214.), smoothstep(.3, .9, noise(p * .035))), mix(ink(120., 84., 158.), ink(228., 132., 142.), noise(p * .03)), dusk);
        deep = mix(deep, mix(ink(12., 30., 84.), ink(38., 70., 140.), noise(p * .03)), night);
        vec3 c = mix(deep, mirror, clamp(.3 + .7 * steep, 0., 1.));
        float crest = smoothstep(.62, .68, noise(p * vec2(.9, .2) + time * .35) * noise(p * vec2(.31, .09) - time * .1) * 1.55);
        c = mix(c, mix(vec3(1.), ink(255., 214., 180.), dusk) * mix(1., .34, night), crest * .5 * calm * smoothstep(420., 60., far));
        float path = pow(max(dot(normalize(r), sun), 0.), mix(60., 130., dusk)) * (1. - night) + pow(max(dot(normalize(r), moon), 0.), 150.) * night * .8;
        float glint = step(.93, grain(floor(p * vec2(2.2, .9)) + floor(time * 3.)));
        c += mix(vec3(1.), ink(255., 206., 128.), dusk) * mix(vec3(1.), vec3(.62, .8, 1.5), night) * (path * .55 + glint * path * 2.2);
        c = mix(c, air(vec3(d.x, .01, d.z)), smoothstep(200., 850., far) * .7);
        gl_FragColor = vec4(c, 1.);
      }`
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -4.2;
  water.renderOrder = -1;
  const { group, items } = islands();

  const posts = new THREE.Group(), iron = new THREE.MeshLambertMaterial({ color: '#4a5a66' }), stone = new THREE.MeshLambertMaterial({ color: '#c9c4b8' });
  const GAP = 46;
  for (let i = -5; i <= 5; i++) {
    const post = new THREE.Group();
    [[0.3, 20, 0.3, 0, 6, 0], [0.18, 0.18, 0.18, 0, 16, 0]].forEach(([w, h, d, x, y, z]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), iron); o.position.set(x, y, z); post.add(o); });
    [13.4, 11.8].forEach(y => { const o = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.18), iron); o.position.y = y; post.add(o); });
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.4, 20), stone);
    foot.position.y = -3.8;
    post.add(foot);
    post.position.set(19, 0, i * GAP);
    posts.add(post);
  }
  const line = new THREE.LineBasicMaterial({ color: '#4a5a66' });
  [[-1.5, 13.6], [1.5, 13.6], [0, 12]].forEach(([dx, y]) => {
    const points = [];
    for (let i = -5; i < 5; i++) for (let t = 0; t < 1; t += 0.1) points.push(new THREE.Vector3(19 + dx, y - Math.sin(t * Math.PI) * 1.1, (i + t) * GAP));
    posts.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), line));
  });
  scene.add(dome, water, group, posts);

  const flock = [], wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.28, 0, 0, 0.28, 1.7, 0.1, 0.24], 3));
  const feather = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const bird = new THREE.Group(), left = new THREE.Mesh(wing, feather), right = new THREE.Mesh(wing, feather);
    right.rotation.y = Math.PI;
    bird.add(left, right);
    bird.userData = { x: (i % 3 ? 1 : -1) * (30 + i * 5), y: 7 + (i * 37 % 9), z: (i * 53 % 80) - 40, seed: i * 1.7 };
    scene.add(bird);
    flock.push(bird);
  }

  const lambert = new Set();
  [group, posts].forEach(part => part.traverse(o => { if (o.material?.isMeshLambertMaterial) lambert.add(o.material); }));
  const whites = [...lambert].map(m => [m, m.color.clone()]), blue = new THREE.Color('#4a5a9c');
  let travel = 0, streak = 0, parked = null, pace = 1;
  const halt = on => {
    if (on === !!parked) return;
    posts.visible = !on;
    if (on) { parked = items.map(({ one }) => one.position.clone()); [[-70, -150], [34, -120], [-150, -190], [105, -175], [-330, -40], [330, 60], [340, -40], [-340, 80]].forEach(([x, z], i) => items[i].one.position.set(x, -4, z)); }
    else { items.forEach(({ one }, i) => one.position.copy(parked[i])); parked = null; }
  };
  const wish = () => { if (streak > 0) return; const side = Math.random() < 0.72 ? 1 : -1; shared.meteor.value.set(side * (0.9 + Math.random() * 0.7), 0.34 + Math.random() * 0.12, 0); streak = 0.001; };
  function update(dt, time, still) {
    shared.time.value = still ? 30 : time;
    if (!still && !parked) travel += dt * 9 * pace;
    water.material.uniforms.travel.value = travel;
    const t = shared.dusk.value, n = shared.night.value;
    if (streak > 0) { streak += dt / 1.5; if (streak >= 1) streak = 0; }
    shared.meteor.value.z = streak;
    if (n !== update.night) { update.night = n; whites.forEach(([m, c]) => m.color.copy(c).lerp(blue, n * 0.55)); feather.color.set('#ffffff').lerp(blue, n * 0.7); }
    sun.set(1, THREE.MathUtils.lerp(0.95, 0.15, t) - n * 0.3, THREE.MathUtils.lerp(-0.75, -0.42, t)).normalize();
    items.forEach(({ one }) => { if (parked) return; if (!still) one.position.z += dt * 9 * pace; if (one.position.z > 350) one.position.z -= 700; });
    posts.position.z = travel * 1.6 % GAP;
    flock.forEach(bird => {
      const { x, y, z, seed } = bird.userData, k = still ? 0 : time;
      bird.position.set(x + Math.sin(k * 0.2 + seed) * 6, y + Math.sin(k * 0.6 + seed) * 1.2, z + Math.sin(k * 0.13 + seed * 2) * 26);
      bird.rotation.y = Math.PI / 2 + Math.cos(k * 0.13 + seed * 2) * 0.6;
      const flap = Math.sin(k * 5 + seed) * 0.5 * (Math.sin(k * 0.7 + seed) > -0.2 ? 1 : 0.15) + 0.12;
      bird.children[0].rotation.z = flap;
      bird.children[1].rotation.z = flap;
    });
  }
  return { wish, halt, get pace() { return pace; }, set pace(v) { pace = v; }, get night() { return shared.night.value; }, set night(v) { shared.night.value = v; }, update, sun, shared, dome, get dusk() { return shared.dusk.value; }, set dusk(v) { shared.dusk.value = v; } };
}
