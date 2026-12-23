import * as THREE from 'three';

function crumple(width, height) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  const c = canvas.getContext('2d'), image = c.createImageData(width, height);
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const folds = Array.from({ length: 46 }, (_, i) => {
    const a = random() * Math.PI;
    return { x: random() * width, y: random() * height, dx: Math.cos(a), dy: Math.sin(a), reach: (0.12 + random() * (i < 8 ? 0.9 : 0.3)) * height, force: (random() - 0.5) * (i < 8 ? 26 : 34) };
  });
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let shade = 0;
    for (const f of folds) {
      const px = x - f.x, py = y - f.y, side = px * f.dx + py * f.dy, along = Math.abs(-px * f.dy + py * f.dx);
      if (along > f.reach) continue;
      shade += (side > 0 ? 1 : -0.7) * f.force * (1 - along / f.reach) * Math.exp(-Math.abs(side) / (f.reach * 0.3));
    }
    const i = (y * width + x) * 4, v = Math.max(-34, Math.min(10, shade)) + (random() - 0.5) * 5;
    image.data.set([244 + v, 234 + v, 212 + v * 1.05, 255], i);
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

export function createPaper(scene) {
  const sheet = crumple(420, 560);
  document.documentElement.style.setProperty('--paper', `url(${sheet.toDataURL('image/jpeg', 0.85)})`);
  const art = document.createElement('canvas');
  Object.assign(art, { width: 420, height: 560 });
  const c = art.getContext('2d');
  c.drawImage(sheet, 0, 0);
  c.strokeStyle = 'rgba(40,44,70,.75)';
  c.lineWidth = 5;
  for (let row = 0; row < 8; row++) {
    c.beginPath();
    for (let x = 60; x < (row ? 330 - (row * 53) % 90 : 260); x += 9) c.lineTo(x, 80 + row * 56 + Math.sin(x * 0.16 + row) * Math.cos(x * 0.31) * (row ? 5 : 9));
    c.stroke();
    if (row) c.strokeRect(32, 68 + row * 56, 15, 15);
  }
  const texture = new THREE.CanvasTexture(art);
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(0.9, 1.2, 14, 18), p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + p.getY(i) * 5) * 0.025 + Math.sin(p.getY(i) * 13 - p.getX(i) * 6) * 0.02 + 0.05);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, side: THREE.DoubleSide, flatShading: true }));
  mesh.castShadow = true;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}
