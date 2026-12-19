import type { Artwork, Room } from './types';
import { wallById } from './room';

const WALL_SPACING = 4.2;
const CENTER_SPACING = 3.6;
const MIN_LENGTH = 26;

type Vec3 = [number, number, number];

export interface Slot {
  artwork: Artwork;
  index: number;
  kind: 'wall' | 'center';
  position: Vec3;
  rotationY: number;
  /** Dove si ferma il visitatore quando tocca l'opera, e dove guarda. */
  standing: [number, number];
  lookYaw: number;
  /** Punto usato per capire se il visitatore è vicino. */
  near: [number, number];
  /** Faretto: da dove parte e dove punta. */
  light: { from: Vec3; to: Vec3 };
}

/** Misure della sala in metri, pronte per la scena 3D. */
export interface Layout {
  width: number;
  length: number;
  height: number;
  slots: Slot[];
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const valid = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);
const m = (cm: number | undefined) => (valid(cm) ? cm / 100 : undefined);

/**
 * Trasforma i dati (in cm) in posizioni nella scena (in metri).
 * Ogni coordinata mancante viene decisa in automatico, come nella prima versione:
 * le opere appese si alternano sulle pareti laterali, le altre stanno al centro in fila.
 */
export function computeLayout(room: Room, list: Artwork[]): Layout {
  const width = room.widthCm / 100;
  const height = room.heightCm / 100;
  const hw = width / 2;
  const hangs = list.filter((a) => a.display === 'wall');
  const centers = list.filter((a) => a.display !== 'wall');
  const isEndWall = (a: Artwork) => {
    const side = wallById(a.position.wallId)?.side;
    return side === 'back' || side === 'front';
  };

  const perWall = Math.ceil(hangs.length / 2);
  const automaticLength = Math.max(MIN_LENGTH, perWall * WALL_SPACING + 6, centers.length * CENTER_SPACING + 6);
  const start = -automaticLength / 2 + 4;
  const manualZ = list.filter((a) => !(a.display === 'wall' && isEndWall(a))).map((a) => m(a.position.zCm)).filter(valid);
  const maxManualZ = manualZ.length ? Math.max(...manualZ.map(Math.abs)) + 5 : 0;
  const length = room.lengthCm > 0 ? room.lengthCm / 100 : Math.max(automaticLength, maxManualZ * 2);
  const hl = length / 2;
  const slots: Slot[] = [];

  hangs.forEach((artwork, i) => {
    const p = artwork.position;
    const y = clamp(m(p.heightCm) ?? 1.7, 0.25, height - 0.25);
    const side = wallById(p.wallId)?.side ?? (i % 2 === 0 ? 'left' : 'right');
    const index = list.indexOf(artwork);

    if (side === 'left' || side === 'right') {
      const s = side === 'left' ? -1 : 1;
      const z = m(p.zCm) ?? start + Math.floor(i / 2) * WALL_SPACING;
      const yaw = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      const stand: [number, number] = [s * (hw - 1.6), z];
      slots.push({
        artwork,
        index,
        kind: 'wall',
        position: [s * (hw - 0.15), y, z],
        rotationY: yaw,
        standing: stand,
        lookYaw: yaw,
        near: stand,
        light: { from: [s * (hw - 2.2), height - 0.1, z], to: [s * hw, 1.7, z] },
      });
      return;
    }

    // parete di fondo (guarda verso l'ingresso) o d'ingresso (guarda verso il fondo)
    const s = side === 'back' ? -1 : 1;
    const x = clamp(m(p.xCm) ?? 0, -hw + 0.5, hw - 0.5);
    const yaw = s < 0 ? 0 : Math.PI;
    const stand: [number, number] = [x, s * (hl - 1.6)];
    slots.push({
      artwork,
      index,
      kind: 'wall',
      position: [x, y, s * (hl - 0.15)],
      rotationY: yaw,
      standing: stand,
      lookYaw: yaw,
      near: stand,
      light: { from: [x, height - 0.1, s * (hl - 2.2)], to: [x, 1.7, s * hl] },
    });
  });

  centers.forEach((artwork, i) => {
    const p = artwork.position;
    const z = m(p.zCm) ?? start + i * CENTER_SPACING;
    const x = clamp(m(p.xCm) ?? 0, -hw + 1.2, hw - 1.2);
    slots.push({
      artwork,
      index: list.indexOf(artwork),
      kind: 'center',
      position: [x, 0, z],
      rotationY: ((p.rotationDeg ?? 0) * Math.PI) / 180,
      standing: [x, z + 1.8],
      lookYaw: 0,
      near: [x, z],
      light: { from: [x, height - 0.1, z], to: [x, 1.4, z] },
    });
  });

  return { width, length, height, slots };
}
