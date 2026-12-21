import type { Artwork, Position } from './types';
import type { Layout, Slot } from './layout';
import { WALLS, wallById, type Wall } from './room';

/**
 * Geometria dello Studio: tutto in centimetri.
 * Pianta: x da sinistra a destra, z dal fondo (in alto) all'ingresso (in basso), origine al centro della sala.
 */

/** Arrotonda alla griglia scelta (1, 5 o 10 cm). */
export function snap(value: number, step: number): number {
  return step > 0 ? Math.round(value / step) * step : Math.round(value);
}

/** Ingombro sulla pianta di un oggetto a terra, in teca o su piedistallo (larghezza x profondità). */
export function footprint(a: Artwork): [number, number] {
  if (a.display === 'case' || a.display === 'pedestal') return [120, 120]; // la base nel museo è 1,2 m
  return [a.size.widthCm || 60, a.size.depthCm || a.size.widthCm || 60];
}

/** Misure di un quadro sulla vista della parete (larghezza x altezza). */
export function wallSize(a: Artwork): [number, number] {
  const w = a.size.widthCm || 80;
  return [w, a.size.heightCm || w];
}

/** Parete su cui sta un'opera appesa, anche quando è stata scelta in automatico. */
export function wallOf(slot: Slot): Wall {
  const chosen = wallById(slot.artwork.position.wallId);
  if (chosen) return chosen;
  return slot.position[0] < 0 ? WALLS[0] : WALLS[1];
}

/** Lunghezza di una parete in cm. */
export function wallLength(wall: Wall, layout: Layout): number {
  return (wall.side === 'left' || wall.side === 'right' ? layout.length : layout.width) * 100;
}

/**
 * Posizione lungo la parete, guardandola dall'interno della sala:
 * 0 al centro, negativa a sinistra, positiva a destra.
 */
export function alongFromPlan(wall: Wall, xCm: number, zCm: number): number {
  switch (wall.side) {
    case 'left':
      return -zCm;
    case 'right':
      return zCm;
    case 'back':
      return xCm;
    case 'front':
      return -xCm;
  }
}

/** Il contrario di alongFromPlan: dalla posizione lungo la parete ai campi da salvare. */
export function positionOnWall(wall: Wall, along: number, heightCm: number): Position {
  switch (wall.side) {
    case 'left':
      return { wallId: wall.id, zCm: -along, heightCm };
    case 'right':
      return { wallId: wall.id, zCm: along, heightCm };
    case 'back':
      return { wallId: wall.id, xCm: along, heightCm };
    case 'front':
      return { wallId: wall.id, xCm: -along, heightCm };
  }
}

/** Posizione attuale di un'opera in cm, come la vede il museo (anche se decisa in automatico). */
export function slotCm(slot: Slot): { xCm: number; zCm: number; heightCm: number } {
  return {
    xCm: Math.round(slot.position[0] * 100),
    zCm: Math.round(slot.position[2] * 100),
    heightCm: Math.round(slot.position[1] * 100),
  };
}

/** Limita un valore dentro un intervallo. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
