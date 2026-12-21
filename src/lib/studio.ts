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

// ——— Controlli di precisione ———

export interface Issue {
  /** Opere coinvolte. */
  ids: string[];
  message: string;
}

interface Box {
  id: string;
  title: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Rettangolo di un oggetto sulla pianta, ruotato e poi racchiuso in un riquadro dritto. */
function floorBox(slot: Slot): Box {
  const a = slot.artwork;
  const [w, d] = footprint(a);
  const c = slotCm(slot);
  const r = ((a.position.rotationDeg ?? 0) * Math.PI) / 180;
  const hw = (Math.abs(Math.cos(r)) * w + Math.abs(Math.sin(r)) * d) / 2;
  const hd = (Math.abs(Math.sin(r)) * w + Math.abs(Math.cos(r)) * d) / 2;
  return { id: a.id, title: a.title, x0: c.xCm - hw, x1: c.xCm + hw, y0: c.zCm - hd, y1: c.zCm + hd };
}

/**
 * Controlla la sala e restituisce gli avvisi:
 * quadri che escono dalla parete o si sovrappongono, oggetti fuori dalla sala o uno sopra l'altro.
 * Le misure non indicate usano quelle provvisorie dello Studio (quadri 80 cm, oggetti 60 cm).
 */
export function checkLayout(layout: Layout): Issue[] {
  const issues: Issue[] = [];
  const W = layout.width * 100;
  const L = layout.length * 100;
  const H = layout.height * 100;
  const TOL = 1; // 1 cm di tolleranza per gli arrotondamenti

  // quadri, parete per parete
  for (const wall of WALLS) {
    const len = wallLength(wall, layout);
    const boxes: Box[] = [];
    for (const slot of layout.slots) {
      if (slot.kind !== 'wall' || wallOf(slot).id !== wall.id) continue;
      const a = slot.artwork;
      const [w, h] = wallSize(a);
      const c = slotCm(slot);
      const u = alongFromPlan(wall, c.xCm, c.zCm);
      const box = { id: a.id, title: a.title, x0: u - w / 2, x1: u + w / 2, y0: c.heightCm - h / 2, y1: c.heightCm + h / 2 };
      if (box.x0 < -len / 2 - TOL || box.x1 > len / 2 + TOL) issues.push({ ids: [a.id], message: `“${a.title}” esce di lato dalla ${wall.name.toLowerCase()}.` });
      if (box.y0 < -TOL) issues.push({ ids: [a.id], message: `“${a.title}” tocca il pavimento: alzalo.` });
      if (box.y1 > H + TOL) issues.push({ ids: [a.id], message: `“${a.title}” supera il soffitto: abbassalo.` });
      boxes.push(box);
    }
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        if (overlaps(boxes[i], boxes[j]))
          issues.push({ ids: [boxes[i].id, boxes[j].id], message: `“${boxes[i].title}” e “${boxes[j].title}” si sovrappongono sulla ${wall.name.toLowerCase()}.` });
  }

  // oggetti sulla pianta
  const floor = layout.slots.filter((s) => s.kind === 'center').map(floorBox);
  for (const b of floor) {
    if (b.x0 < -W / 2 - TOL || b.x1 > W / 2 + TOL || b.y0 < -L / 2 - TOL || b.y1 > L / 2 + TOL)
      issues.push({ ids: [b.id], message: `“${b.title}” esce dalla sala.` });
  }
  for (let i = 0; i < floor.length; i++)
    for (let j = i + 1; j < floor.length; j++)
      if (overlaps(floor[i], floor[j])) issues.push({ ids: [floor[i].id, floor[j].id], message: `“${floor[i].title}” e “${floor[j].title}” si sovrappongono sulla pianta.` });

  return issues;
}
