import type { Artwork } from './types';

export const HALL_WIDTH = 14;
const WALL_SPACING = 4.2;
const CENTER_SPACING = 3.6;

export interface Slot {
  artwork: Artwork;
  /** Posizione dell'opera nella lista originale. */
  index: number;
  kind: 'wall' | 'center';
  position: [number, number, number];
  rotationY: number;
  /** Dove si ferma il visitatore quando tocca l'opera: [x, z]. */
  standing: [number, number];
  /** Direzione in cui guarda arrivando. */
  lookYaw: number;
  /** Punto usato per mostrare la targhetta quando ci si avvicina: [x, z]. */
  near: [number, number];
}

export interface Layout {
  length: number;
  slots: Slot[];
}

/**
 * Dispone le opere in base alla categoria scelta nello Studio:
 * appese alternate sulle due pareti, vetrine e appoggi lungo il centro.
 * La sala si allunga da sola quando aggiungi opere.
 */
export function computeLayout(list: Artwork[]): Layout {
  const hw = HALL_WIDTH / 2;
  const hangs = list.filter((a) => a.placement === 'hang');
  const centers = list.filter((a) => a.placement !== 'hang');
  const perWall = Math.ceil(hangs.length / 2);
  const length = Math.max(26, perWall * WALL_SPACING + 6, centers.length * CENTER_SPACING + 6);
  const start = -length / 2 + 4;
  const slots: Slot[] = [];

  hangs.forEach((artwork, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const z = start + Math.floor(i / 2) * WALL_SPACING;
    const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const stand: [number, number] = [side * (hw - 1.6), z];
    slots.push({
      artwork,
      index: list.indexOf(artwork),
      kind: 'wall',
      position: [side * hw, 1.7, z],
      rotationY: yaw,
      standing: stand,
      lookYaw: yaw,
      near: stand,
    });
  });

  centers.forEach((artwork, i) => {
    const z = start + i * CENTER_SPACING;
    slots.push({
      artwork,
      index: list.indexOf(artwork),
      kind: 'center',
      position: [0, 0, z],
      rotationY: 0,
      standing: [0, z + 1.8],
      lookYaw: 0,
      near: [0, z],
    });
  });

  return { length, slots };
}
