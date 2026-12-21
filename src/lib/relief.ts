import * as THREE from 'three';
import { isHighQuality } from './quality';

const cache = new WeakMap<object, THREE.CanvasTexture>();

/**
 * Ricava dalla foto una "mappa del rilievo" (normal map): le zone chiare sono trattate come
 * più in alto. Così una luce radente fa vedere le pieghe della materia anche su una foto piatta.
 * Calcolata una volta per foto, nel browser.
 */
export function reliefMap(tex: THREE.Texture, strength = 1.8): THREE.CanvasTexture | null {
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  if (!img || !img.width || !img.height) return null;
  const hit = cache.get(img);
  if (hit) return hit;

  // lato massimo della mappa: basta per il rilievo; sul telefono più piccola, così si calcola in fretta
  const max = isHighQuality() ? 512 : 384;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(2, Math.round(img.width * k));
  const h = Math.max(2, Math.round(img.height * k));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0, w, h);
  let px: ImageData;
  try {
    px = g.getImageData(0, 0, w, h);
  } catch {
    return null; // immagine di un altro sito senza permesso: niente rilievo, la foto resta com'è
  }
  const d = px.data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  const at = (x: number, y: number) => lum[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const out = g.createImageData(w, h);
  const o = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // pendenza (Sobel) in orizzontale e in verticale
      const dx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const dy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      let nx = -dx * strength;
      let ny = dy * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * w + x) * 4;
      o[i] = (nx * 0.5 + 0.5) * 255;
      o[i + 1] = (ny * 0.5 + 0.5) * 255;
      o[i + 2] = (nz * 0.5 + 0.5) * 255;
      o[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  cache.set(img, t);
  return t;
}
