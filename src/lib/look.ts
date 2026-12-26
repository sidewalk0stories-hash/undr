import type { Mood } from './types';

/** Come si vede una sala: pavimento, pareti, soffitto e luci. Si sceglie nello Studio. */
export type FloorKind = 'pietra' | 'piastrelle' | 'parquet' | 'marmo' | 'cemento';
export type WallFinish = 'intonaco' | 'liscio';
export type LightTone = 'calda' | 'neutra' | 'fredda';
/** Architettura: classico con cornici e nicchie ad arco, galleria contemporanea pulita e minimale. */
export type RoomStyle = 'classico' | 'galleria';

export interface RoomLook {
  style: RoomStyle;
  floor: FloorKind;
  floorColor: string;
  wallFinish: WallFinish;
  wallColor: string;
  ceilingColor: string;
  light: LightTone;
  /** Forza delle luci in percentuale: 50 tenue, 100 normale, 150 forte. */
  lightPower: number;
  /** Le luci tremolano come candele. */
  flicker: boolean;
  /** Due strisce di luce sul soffitto. */
  strips: boolean;
}

export const STYLES: { value: RoomStyle; label: string }[] = [
  { value: 'classico', label: 'Classico, con archi' },
  { value: 'galleria', label: 'Galleria contemporanea' },
];

/**
 * Aspetti pronti: toccando uno stile la sala prende tutti questi valori, poi si possono cambiare uno per uno.
 * Galleria: pareti bianche lisce, cemento chiaro, soffitto bianco, luce neutra e precisa su ogni opera.
 */
export const STYLE_PRESETS: Record<RoomStyle, Partial<RoomLook>> = {
  classico: {},
  galleria: { style: 'galleria', floor: 'cemento', floorColor: '#9e978d', wallFinish: 'liscio', wallColor: '#e8e3db', ceilingColor: '#2b2724', light: 'neutra', lightPower: 110, flicker: false, strips: true },
};

export const FLOORS: { value: FloorKind; label: string }[] = [
  { value: 'pietra', label: 'Pietra' },
  { value: 'piastrelle', label: 'Piastrelle' },
  { value: 'parquet', label: 'Parquet' },
  { value: 'marmo', label: 'Marmo' },
  { value: 'cemento', label: 'Cemento' },
];
export const FINISHES: { value: WallFinish; label: string }[] = [
  { value: 'intonaco', label: 'Intonaco a mano' },
  { value: 'liscio', label: 'Liscio' },
];
export const TONES: { value: LightTone; label: string }[] = [
  { value: 'calda', label: 'Calda' },
  { value: 'neutra', label: 'Neutra' },
  { value: 'fredda', label: 'Fredda' },
];

/** Colori pronti da toccare, oltre al colore libero. */
export const SWATCHES = {
  floor: ['#9e978d', '#c9b59c', '#8a6f55', '#e6ddd0', '#5b4636', '#9a9a94', '#2b2522'],
  wall: ['#e8e3db', '#c4b29e', '#efe9df', '#75604f', '#a7a49a', '#6e3b2c', '#26211d'],
  ceiling: ['#a99884', '#efe9df', '#2a1f18', '#5c5046'],
};

/** L'aspetto di partenza di ogni atmosfera. */
export const MOOD_LOOK: Record<Mood, RoomLook> = {
  chiara: { style: 'classico', floor: 'pietra', floorColor: '#c9b59c', wallFinish: 'intonaco', wallColor: '#c4b29e', ceilingColor: '#a99884', light: 'neutra', lightPower: 100, flicker: false, strips: true },
  candela: { style: 'classico', floor: 'pietra', floorColor: '#8a6f55', wallFinish: 'intonaco', wallColor: '#75604f', ceilingColor: '#2a1f18', light: 'calda', lightPower: 100, flicker: true, strips: false },
};

const HEX = /^#[0-9a-f]{6}$/i;
const pick = <T extends string>(v: unknown, list: { value: T }[]): T | undefined => list.find((o) => o.value === v)?.value;
const color = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : undefined);

/** Tiene solo i campi validi: quelli che mancano seguono l'atmosfera della sala. */
export function normalizeLook(raw: unknown): Partial<RoomLook> {
  if (!raw || typeof raw !== 'object') return {};
  const r = raw as Record<string, unknown>;
  const out: Partial<RoomLook> = {
    style: pick(r.style, STYLES),
    floor: pick(r.floor, FLOORS),
    floorColor: color(r.floorColor),
    wallFinish: pick(r.wallFinish, FINISHES),
    wallColor: color(r.wallColor),
    ceilingColor: color(r.ceilingColor),
    light: pick(r.light, TONES),
    lightPower: typeof r.lightPower === 'number' && Number.isFinite(r.lightPower) ? Math.min(150, Math.max(50, Math.round(r.lightPower))) : undefined,
    flicker: typeof r.flicker === 'boolean' ? r.flicker : undefined,
    strips: typeof r.strips === 'boolean' ? r.strips : undefined,
  };
  return JSON.parse(JSON.stringify(out));
}

/** L'aspetto completo: le scelte della sala sopra quello dell'atmosfera. */
export function resolveLook(mood: Mood, look?: Partial<RoomLook>): RoomLook {
  return { ...MOOD_LOOK[mood], ...(look ?? {}) };
}

/** Colore della luce sulle opere. */
export function toneColor(tone: LightTone, flicker: boolean): string {
  if (tone === 'calda') return flicker ? '#ffad5e' : '#ffcf96';
  if (tone === 'fredda') return '#e6eeff';
  return '#ffe3bd';
}
