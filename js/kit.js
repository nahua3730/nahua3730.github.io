import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function material(color, roughness = 0.45, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export function mesh(geometry, mat, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, mat);
  result.position.set(x, y, z);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

export function box(w, h, d, mat, x, y, z, radius = 0.04) {
  return mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z);
}

export function roundedRect(w, h, r, cx = 0, cy = 0, Type = THREE.Shape) {
  const s = new Type();
  const l = cx - w / 2, b = cy - h / 2;
  s.moveTo(l + r, b);
  s.lineTo(l + w - r, b); s.absarc(l + w - r, b + r, r, -Math.PI / 2, 0);
  s.lineTo(l + w, b + h - r); s.absarc(l + w - r, b + h - r, r, 0, Math.PI / 2);
  s.lineTo(l + r, b + h); s.absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(l, b + r); s.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

export function label(w, h, draw, scale = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = fn => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fn(ctx, canvas.width, canvas.height);
    texture.needsUpdate = true;
  };
  paint(draw);
  return { texture, paint };
}

export const font = (size, weight = 600) => `${weight} ${size}px "Host Grotesk", system-ui, sans-serif`;

export const damp = (a, b, speed, dt) => reduced ? b : b + (a - b) * Math.exp(-speed * dt);

const tweens = new Set();
export function tween(seconds, update, ease = t => t * t * (3 - 2 * t)) {
  if (reduced) { update(1); return Promise.resolve(); }
  return new Promise(done => tweens.add({ time: 0, seconds, update, ease, done }));
}
export function stepTweens(dt) {
  for (const item of [...tweens]) {
    item.time = Math.min(item.time + dt, item.seconds);
    item.update(item.ease(item.time / item.seconds));
    if (item.time >= item.seconds) { tweens.delete(item); item.done(); }
  }
}

let audio = null;
export const sound = { on: false };
export function beep(frequency = 700, length = 0.07, type = 'square', volume = 0.04) {
  if (!sound.on) return;
  audio ??= new AudioContext();
  audio.resume();
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, audio.currentTime);
  if (type === 'sine') osc.frequency.exponentialRampToValueAtTime(frequency / 3, audio.currentTime + length);
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + length);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + length);
}
let hiss = null;
function clack() {
  if (!sound.on) return;
  audio ??= new AudioContext();
  audio.resume();
  if (!hiss) {
    hiss = audio.createBuffer(1, audio.sampleRate * 0.04, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / data.length * 7);
  }
  const key = audio.createBufferSource(), tone = audio.createBiquadFilter(), gain = audio.createGain();
  key.buffer = hiss;
  key.playbackRate.value = 0.8 + Math.random() * 0.5;
  tone.type = 'bandpass';
  tone.frequency.value = 1500 + Math.random() * 1300;
  tone.Q.value = 0.8;
  gain.gain.value = 0.22;
  key.connect(tone).connect(gain).connect(audio.destination);
  key.start();
}
const typists = new WeakMap();
export function typeOut(element, text, quiet = false) {
  typists.get(element)?.();
  const spoken = document.createElement('span'), shown = document.createElement('span'), typed = document.createElement('span'), rest = document.createElement('span');
  spoken.className = 'spoken';
  spoken.textContent = text;
  shown.setAttribute('aria-hidden', 'true');
  rest.style.visibility = 'hidden';
  shown.append(typed, rest);
  element.replaceChildren(spoken, shown);
  return new Promise(done => {
    let timer = 0, i = 0;
    const put = () => { typed.textContent = text.slice(0, i); rest.textContent = text.slice(i); };
    const end = () => { clearTimeout(timer); i = text.length; put(); typists.delete(element); done(); };
    typists.set(element, end);
    if (reduced) return end();
    const step = () => {
      i++;
      put();
      const letter = text[i - 1];
      if (!quiet && letter !== ' ') clack();
      if (i >= text.length) return end();
      timer = setTimeout(step, '.?!,'.includes(letter) ? 210 : 34 + Math.random() * 34);
    };
    put();
    step();
  });
}
export const thud = () => beep(150, 0.22, 'sine', 0.35);
