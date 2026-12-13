import type { Texture } from 'three';

/** Misure (in metri) di una foto che deve stare in un riquadro, oppure con larghezza reale. */
export function photoSize(tex: Texture, maxW: number, maxH: number, widthM = 0): [number, number] {
  const img = tex.image as { width: number; height: number };
  const aspect = img.width / img.height;
  if (widthM > 0) return [widthM, widthM / aspect];
  const h = Math.min(maxH, maxW / aspect);
  return [h * aspect, h];
}
