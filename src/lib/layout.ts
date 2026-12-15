import type { Artwork } from './types';

export const HALL_WIDTH = 14;
const WALL_SPACING = 4.2;
const CENTER_SPACING = 3.6;
const WALL_HEIGHT = 4;

export interface Slot {
  artwork: Artwork;
  index: number;
  kind: 'wall' | 'center';
  position: [number, number, number];
  rotationY: number;
  standing: [number, number];
  lookYaw: number;
  near: [number, number];
}

export interface Layout {
  length: number;
  slots: Slot[];
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const valid = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/**
 * Layout automatico con coordinate manuali opzionali.
 * Tutte le coordinate X/Z sono in metri; heightCm è in centimetri.
 * I dati precedenti senza coordinate continuano a usare l'allestimento automatico.
 */
export function computeLayout(list: Artwork[]): Layout {
  const hw = HALL_WIDTH / 2;
  const hangs = list.filter((a) => a.placement === 'hang');
  const centers = list.filter((a) => a.placement !== 'hang');
  const perWall = Math.ceil(hangs.length / 2);
  const automaticLength = Math.max(26, perWall * WALL_SPACING + 6, centers.length * CENTER_SPACING + 6);
  const start = -automaticLength / 2 + 4;
  const manualZ = list.flatMap((a) => [a.wallZ, a.floorZ]).filter(valid);
  const maxManualZ = manualZ.length ? Math.max(...manualZ.map(Math.abs)) + 5 : 0;
  const length = Math.max(automaticLength, maxManualZ * 2);
  const slots: Slot[] = [];

  hangs.forEach((artwork, i) => {
    const side = artwork.wallSide === 'left' ? -1 : artwork.wallSide === 'right' ? 1 : (i % 2 === 0 ? -1 : 1);
    const z = valid(artwork.wallZ) ? artwork.wallZ : start + Math.floor(i / 2) * WALL_SPACING;
    const y = clamp((valid(artwork.heightCm) ? artwork.heightCm : 170) / 100, 0.25, WALL_HEIGHT - 0.25);
    const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const stand: [number, number] = [side * (hw - 1.6), z];
    slots.push({
      artwork,
      index: list.indexOf(artwork),
      kind: 'wall',
      position: [side * (hw - 0.15), y, z],
      rotationY: yaw,
      standing: stand,
      lookYaw: yaw,
      near: stand,
    });
  });

  centers.forEach((artwork, i) => {
    const z = valid(artwork.floorZ) ? artwork.floorZ : start + i * CENTER_SPACING;
    const x = clamp(valid(artwork.floorX) ? artwork.floorX : 0, -hw + 1.2, hw - 1.2);
    slots.push({
      artwork,
      index: list.indexOf(artwork),
      kind: 'center',
      position: [x, 0, z],
      rotationY: 0,
      standing: [x, z + 1.8],
      lookYaw: 0,
      near: [x, z],
    });
  });

  return { length, slots };
}
