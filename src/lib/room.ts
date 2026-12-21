import type { Room, WallId } from './types';

/** La sala di partenza: 14 m di larghezza, 4 m di altezza, lunghezza automatica. */
export const DEFAULT_ROOM: Room = {
  id: 'sala-1',
  name: 'Sala 1',
  widthCm: 1400,
  lengthCm: 0,
  heightCm: 400,
  mood: 'chiara',
};

export interface Wall {
  id: WallId;
  name: string;
  /** Quale lato della pianta occupa. */
  side: 'left' | 'right' | 'back' | 'front';
}

/**
 * Le quattro pareti di una sala rettangolare, numerate sempre allo stesso modo:
 * wall_01 sinistra, wall_02 destra, wall_03 fondo, wall_04 ingresso.
 */
export const WALLS: Wall[] = [
  { id: 'wall_01', name: 'Parete sinistra', side: 'left' },
  { id: 'wall_02', name: 'Parete destra', side: 'right' },
  { id: 'wall_03', name: 'Parete di fondo', side: 'back' },
  { id: 'wall_04', name: 'Parete d’ingresso', side: 'front' },
];

export function wallById(id: WallId | undefined): Wall | undefined {
  return WALLS.find((w) => w.id === id);
}
