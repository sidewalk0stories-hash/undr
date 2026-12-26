import { normalizeLook } from '@/lib/look';
import { seedArtworks } from '@/lib/seed';
import { DEFAULT_ROOM, WALLS } from '@/lib/room';
import { normalizeLab } from '@/lib/lab';
import type { Artwork, Display, Museum, Position, Room } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { clearDraft, loadDraft, saveDraft } from './storage';
import { fetchLab, fetchMuseum } from './database';

const DISPLAYS: Display[] = ['wall', 'floor', 'case', 'pedestal'];
/** Nomi delle versioni precedenti: hang = appeso, stand = piedistallo. */
const OLD_DISPLAY: Record<string, Display> = { hang: 'wall', case: 'case', stand: 'pedestal' };

type Raw = Record<string, unknown>;

function obj(v: unknown): Raw {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : {};
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function num(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** Una misura in cm: positiva, altrimenti 0 (= non indicata). */
function cm(v: unknown): number {
  const n = num(v);
  return n !== undefined && n > 0 ? n : 0;
}

/** Converte metri in centimetri, se il valore esiste. */
function mToCm(v: unknown): number | undefined {
  const n = num(v);
  return n === undefined ? undefined : Math.round(n * 1000) / 10;
}

function display(r: Raw): Display {
  const d = str(r.display);
  if (DISPLAYS.includes(d as Display)) return d as Display;
  return OLD_DISPLAY[str(r.placement ?? r.type)] ?? 'wall';
}

function position(r: Raw, d: Display): Position {
  // formato nuovo: misure già in cm
  if (r.position !== undefined) {
    const p = obj(r.position);
    const wallId = str(p.wallId);
    return {
      wallId: WALLS.some((w) => w.id === wallId) ? wallId : undefined,
      xCm: num(p.xCm),
      zCm: num(p.zCm),
      heightCm: num(p.heightCm),
      rotationDeg: num(p.rotationDeg),
    };
  }
  // versione precedente: lato della parete e coordinate in metri
  if (d === 'wall') {
    return {
      wallId: r.wallSide === 'left' ? 'wall_01' : r.wallSide === 'right' ? 'wall_02' : undefined,
      zCm: mToCm(r.wallZ),
      heightCm: num(r.heightCm),
    };
  }
  return { xCm: mToCm(r.floorX), zCm: mToCm(r.floorZ) };
}

/**
 * Normalizza un'opera da qualunque versione del file dati:
 * il formato attuale, quello precedente (placement, wallSide, wallZ, floorX, floorZ in metri)
 * e il vecchio museo-dati.json (campi t, k, img, cm, glb, type).
 */
export function normalize(raw: unknown, i: number, roomId = DEFAULT_ROOM.id): Artwork {
  const r = obj(raw);
  const d = display(r);
  const size = obj(r.size);
  return {
    id: str(r.id) || `opera-${i + 1}-${Math.random().toString(36).slice(2, 7)}`,
    title: str(r.title ?? r.t) || 'Senza titolo',
    technique: str(r.technique ?? r.k),
    story: str(r.story),
    link: str(r.link),
    image: str(r.image ?? r.img),
    model: str(r.model ?? r.glb),
    display: d,
    size: {
      widthCm: cm(size.widthCm ?? r.widthCm ?? r.cm),
      heightCm: cm(size.heightCm),
      depthCm: cm(size.depthCm),
    },
    roomId: str(r.roomId) || roomId,
    position: position(r, d),
  };
}

function normalizeRoom(raw: unknown, i: number): Room {
  const r = obj(raw);
  return {
    id: str(r.id) || `sala-${i + 1}`,
    name: str(r.name) || `Sala ${i + 1}`,
    widthCm: cm(r.widthCm) || DEFAULT_ROOM.widthCm,
    lengthCm: cm(r.lengthCm),
    heightCm: cm(r.heightCm) || DEFAULT_ROOM.heightCm,
    mood: r.mood === 'candela' ? 'candela' : 'chiara',
    look: normalizeLook(r.look),
  };
}

/**
 * Converte qualunque file dati nel formato attuale.
 * Un vecchio elenco di sole opere diventa una sala con quelle opere dentro.
 * Restituisce null se il file non contiene opere.
 */
export function normalizeMuseum(raw: unknown): Museum | null {
  const list = Array.isArray(raw) ? raw : obj(raw).artworks;
  if (!Array.isArray(list) || list.length === 0) return null;
  const rawRooms = obj(raw).rooms;
  const rooms = Array.isArray(rawRooms) && rawRooms.length ? rawRooms.map(normalizeRoom) : [{ ...DEFAULT_ROOM }];
  const known = new Set(rooms.map((r) => r.id));
  const artworks = list.map((a, i) => {
    const art = normalize(a, i, rooms[0].id);
    return known.has(art.roomId) ? art : { ...art, roomId: rooms[0].id };
  });
  return { version: 2, rooms, artworks, lab: normalizeLab(obj(raw).lab) };
}

export function seedMuseum(): Museum {
  return { version: 2, rooms: [{ ...DEFAULT_ROOM }], artworks: seedArtworks.map((a) => ({ ...a, size: { ...a.size }, position: { ...a.position } })) };
}

export function newArtwork(d: Display, roomId: string): Artwork {
  return {
    id: `opera-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: 'Nuova opera',
    technique: '',
    story: '',
    link: '',
    image: '',
    model: '',
    display: d,
    size: { widthCm: 0, heightCm: 0, depthCm: 0 },
    roomId,
    position: d === 'wall' ? { heightCm: 170 } : { xCm: 0 },
  };
}

/** Il file pubblicato col sito: la copia di sicurezza se il database non risponde. */
async function fetchPublished(): Promise<Museum | null> {
  try {
    const res = await fetch('/data/artworks.json', { cache: 'no-store' });
    return res.ok ? normalizeMuseum(await res.json()) : null;
  } catch {
    return null;
  }
}

/**
 * Ordine di lettura:
 * 1. il database Supabase (quello che salva lo Studio),
 * 2. /data/artworks.json pubblicato col sito, se il database è in pausa o vuoto,
 * 3. le opere di partenza.
 * Senza Supabase collegato, lo Studio usa la bozza salvata in questo browser.
 */
export async function loadMuseum(forStudio = false): Promise<Museum> {
  const fromDb = await fetchMuseum();
  if (fromDb) return fromDb;
  if (forStudio && !supabase()) {
    const draft = normalizeMuseum(loadDraft());
    if (draft) return draft;
  }
  const museum = (await fetchPublished()) ?? seedMuseum();
  // sale e opere dalla copia di sicurezza, ma il laboratorio dal database se c'è
  const lab = await fetchLab();
  return lab ? { ...museum, lab: normalizeLab(lab) } : museum;
}

export function saveMuseum(museum: Museum): boolean {
  return saveDraft(museum);
}

export function resetMuseum() {
  clearDraft();
}
