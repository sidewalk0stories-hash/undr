/**
 * Modello dei dati del museo.
 * Tutte le misure sono in centimetri; le coordinate sulla pianta partono dal centro della sala
 * (x verso destra guardando il fondo della sala, z verso l'ingresso).
 */

/** Come è esposta un'opera. */
export type Display = 'wall' | 'floor' | 'case' | 'pedestal';

/** Identificativo di una parete: wall_01, wall_02, … */
export type WallId = string;

/** Atmosfera della sala: chiara (luce diffusa) o a lume di candela (scura, luci calde che tremolano). */
export type Mood = 'chiara' | 'candela';

export const MOODS: { value: Mood; label: string }[] = [
  { value: 'chiara', label: 'Chiara, luce diffusa' },
  { value: 'candela', label: 'A lume di candela, scura' },
];

export interface Room {
  id: string;
  name: string;
  /** Larghezza da parete a parete (asse x). */
  widthCm: number;
  /** Lunghezza dal fondo all'ingresso (asse z). 0 = si allunga da sola in base alle opere. */
  lengthCm: number;
  /** Altezza del soffitto. */
  heightCm: number;
  mood: Mood;
  /** Pavimento, pareti, soffitto e luci scelti nello Studio. Ciò che manca segue l'atmosfera. */
  look?: Partial<import('./look').RoomLook>;
}

/** Misure reali dell'opera. 0 = non ancora indicate. */
export interface Size {
  widthCm: number;
  heightCm: number;
  depthCm: number;
}

/**
 * Dove si trova l'opera. Ogni campo vuoto viene deciso dalla disposizione automatica.
 * - Appese: wallId, la coordinata lungo la parete (zCm sulle pareti laterali, xCm su fondo e ingresso)
 *   e heightCm, l'altezza del centro dell'opera dal pavimento.
 * - A terra, in teca, su piedistallo: xCm e zCm sulla pianta, rotationDeg attorno all'asse verticale.
 */
export interface Position {
  wallId?: WallId;
  xCm?: number;
  zCm?: number;
  heightCm?: number;
  rotationDeg?: number;
}

export interface Artwork {
  id: string;
  title: string;
  technique: string;
  story: string;
  /** Link alla scheda Etsy. Facoltativo: vuoto = "in arrivo". */
  link: string;
  /** Percorso (/images/arco.png) oppure data URL caricato dallo Studio. */
  image: string;
  /** Percorso del modello 3D (/models/posacenere.glb). Facoltativo. */
  model: string;
  display: Display;
  size: Size;
  /** Sala in cui si trova. */
  roomId: string;
  position: Position;
}

/** Il file dati completo: sale e opere. */
import type { Lab } from './lab';

export interface Museum {
  version: 2;
  rooms: Room[];
  artworks: Artwork[];
  /** La storia di undr all'ingresso. Facoltativo: i file vecchi non ce l'hanno. */
  lab?: Lab;
}

export const DISPLAYS: { value: Display; label: string; hint: string }[] = [
  { value: 'wall', label: 'Appesi alla parete', hint: 'Il pezzo si vede così com’è sul muro, senza cornice.' },
  { value: 'case', label: 'In vetrina', hint: 'Dentro una teca di vetro, su un piedistallo.' },
  { value: 'pedestal', label: 'Su piedistallo', hint: 'Su un piedistallo aperto, senza vetro.' },
  { value: 'floor', label: 'A terra', hint: 'Appoggiato direttamente sul pavimento.' },
];

export const DISPLAY_LABEL: Record<Display, string> = {
  wall: 'Appeso',
  case: 'In vetrina',
  pedestal: 'Su piedistallo',
  floor: 'A terra',
};
