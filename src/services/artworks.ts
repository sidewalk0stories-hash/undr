import { seedArtworks } from '@/lib/seed';
import type { Artwork, Placement } from '@/lib/types';
import { clearDraft, loadDraft, saveDraft } from './storage';

const PLACEMENTS: Placement[] = ['hang', 'case', 'stand'];

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function finiteOptional(v: unknown): number | undefined {
  if (v === null || v === undefined || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Normalizza un'opera da qualunque versione del file dati,
 * compreso il vecchio museo-dati.json (campi t, k, img, cm, glb, type).
 */
export function normalize(raw: unknown, i: number): Artwork {
  const r = (raw ?? {}) as Record<string, unknown>;
  const placement = (r.placement ?? r.type) as Placement;
  const width = Number(r.widthCm ?? r.cm);
  return {
    id: str(r.id) || `opera-${i + 1}-${Math.random().toString(36).slice(2, 7)}`,
    title: str(r.title ?? r.t) || 'Senza titolo',
    technique: str(r.technique ?? r.k),
    story: str(r.story),
    link: str(r.link),
    image: str(r.image ?? r.img),
    widthCm: Number.isFinite(width) && width > 0 ? width : 0,
    model: str(r.model ?? r.glb),
    placement: PLACEMENTS.includes(placement) ? placement : 'hang',
    wallSide: r.wallSide === 'left' || r.wallSide === 'right' ? r.wallSide : undefined,
    wallZ: finiteOptional(r.wallZ),
    heightCm: finiteOptional(r.heightCm),
    floorX: finiteOptional(r.floorX),
    floorZ: finiteOptional(r.floorZ),
  };
}

export function newArtwork(placement: Placement): Artwork {
  return {
    id: `opera-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: 'Nuova opera',
    technique: '',
    story: '',
    link: '',
    image: '',
    widthCm: 0,
    model: '',
    placement,
    wallSide: undefined,
    wallZ: undefined,
    heightCm: 170,
    floorX: 0,
    floorZ: undefined,
  };
}

/**
 * Ordine di lettura:
 * 1. la bozza salvata nel browser (solo chi usa lo Studio),
 * 2. /data/artworks.json pubblicato col sito (quello che vedono tutti),
 * 3. le opere di partenza.
 */
export async function loadArtworks(): Promise<Artwork[]> {
  const draft = loadDraft();
  if (draft && draft.length) return draft.map(normalize);
  try {
    const res = await fetch('/data/artworks.json', { cache: 'no-store' });
    if (res.ok) {
      const data: unknown = await res.json();
      if (Array.isArray(data) && data.length) return data.map(normalize);
    }
  } catch {
    /* si usa il seed */
  }
  return seedArtworks;
}

export function saveArtworks(list: Artwork[]): boolean {
  return saveDraft(list);
}

export function resetArtworks() {
  clearDraft();
}
