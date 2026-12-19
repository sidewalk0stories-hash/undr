import type { Museum } from '@/lib/types';

const KEY = 'undr_museo_v3';
/** Chiave della versione precedente: si legge ancora, così una bozza vecchia non va persa. */
const OLD_KEY = 'undr_museo_v2';

/** Bozza salvata nel browser di chi usa lo Studio (in qualunque formato: la converte normalizeMuseum). */
export function loadDraft(): unknown | null {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function saveDraft(museum: Museum): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(museum));
    return true;
  } catch {
    return false; // memoria piena
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
  } catch {
    /* niente da fare */
  }
}

/** Scarica sale e opere come file, da mettere in public/data/artworks.json. */
export function downloadJson(museum: Museum, filename = 'artworks.json') {
  const blob = new Blob([JSON.stringify(museum, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}

/** Legge un file dati: va bene sia il formato nuovo (sale e opere) sia un vecchio elenco di opere. */
export function readJsonFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere il file'));
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(reader.result as string);
        const ok = Array.isArray(parsed) || (typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { artworks?: unknown }).artworks));
        if (!ok) throw new Error('Il file non contiene un elenco di opere');
        resolve(parsed);
      } catch (e) {
        reject(e instanceof Error ? e : new Error('File non valido'));
      }
    };
    reader.readAsText(file);
  });
}
