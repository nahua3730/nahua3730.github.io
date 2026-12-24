import * as THREE from 'three';
import { mesh, material } from './kit.js';

export const shape = () => innerHeight < 480 && innerWidth > innerHeight ? 'short' : innerWidth < 700 ? 'tall' : 'wide';

export async function createPane(ctx, { name, cover, sizes, widths, x, z, base, rim = '#8a5230', foot = false }) {
  const { $, camera, player } = ctx, hold = $('hold'), group = new THREE.Group();
  const picture = await new THREE.TextureLoader().loadAsync(cover);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  const edge = material(rim, 0.6), glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: picture })), back = mesh(new THREE.BoxGeometry(1, 1, 1), edge), legs = foot ? [-1, 1].map(() => mesh(new THREE.BoxGeometry(1, 1, 1), edge)) : [];
  group.add(back, glass, ...legs);
  group.position.set(x, 0, z);
  let W = 0, H = 0, Y = 0, page = null, seated = false;
  function fit() {
    [W, H] = sizes[shape()];
    Y = base + H / 2;
    glass.scale.set(W, H, 1);
    glass.position.set(0, Y, 0.02);
    const ratio = W / H, own = picture.image.width / picture.image.height;
    picture.repeat.set(Math.min(1, ratio / own), Math.min(1, own / ratio));
    picture.offset.set(0, 1 - picture.repeat.y);
    back.scale.set(W + 0.5, H + 0.5, 0.36);
    back.position.set(0, Y, -0.19);
    legs.forEach((leg, i) => { leg.scale.set(0.4, base + 0.2, 0.4); leg.position.set((i ? 1 : -1) * W * 0.34, base / 2 - 0.1, -0.2); });
  }
  fit();
  function stance() {
    const panel = $('lesson').offsetHeight / innerHeight, slope = 2 * Math.tan(camera.fov * Math.PI / 360), tall = Math.max((H + 0.35) / ((1 - panel) * 0.95), (W + 0.4) / (camera.aspect * 0.97));
    return { x, y: Y - tall * panel / 2, z: z + 0.02 + tall / slope, tall };
  }
  function place() {
    if (!page) return;
    const s = stance(), k = innerHeight / s.tall, w = W * k, h = H * k, vw = widths[shape()];
    Object.assign(hold.style, { left: `${innerWidth / 2 - w / 2}px`, top: `${innerHeight / 2 - (Y - s.y) * k - h / 2}px`, width: `${w}px`, height: `${h}px`, borderRadius: '0', translate: 'none', visibility: seated ? 'visible' : 'hidden' });
    Object.assign(page.style, { width: `${vw}px`, height: `${vw * h / w}px`, transform: `scale(${w / vw})` });
  }
  return {
    group, fit,
    top: () => Y + H / 2,
    middle: () => Y,
    live: () => !!page,
    load(url, loaded, leave) {
      page = document.createElement('iframe');
      page.title = name;
      page.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');
      const frame = page;
      frame.addEventListener('load', () => {
        if (page !== frame) return;
        frame.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') leave(); });
        loaded(frame.contentWindow, frame.contentDocument);
      });
      frame.src = url;
      hold.hidden = false;
      hold.replaceChildren(frame);
      place();
    },
    async sit() { const s = stance(); await player.glide(s.x, s.z, 0, 0, s.y); seated = true; place(); },
    seated: () => seated,
    close() { seated = false; page = null; hold.hidden = true; hold.replaceChildren(); },
    resize() { fit(); if (page && seated) { place(); const s = stance(); player.stand(s.x, s.y, s.z); } }
  };
}
