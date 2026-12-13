import type { Artwork } from '@/lib/types';

const KEY = 'undr_museo_v2';

/** Bozza salvata nel browser di chi usa lo Studio. */
export function loadDraft(): unknown[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(list: Artwork[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false; // memoria piena
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* niente da fare */
  }
}

/** Scarica l'elenco come file, da mettere in public/data/artworks.json. */
export function downloadJson(list: Artwork[], filename = 'artworks.json') {
  const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}

export function readJsonFile(file: File): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere il file'));
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(reader.result as string);
        if (!Array.isArray(parsed)) throw new Error('Il file non contiene un elenco di opere');
        resolve(parsed);
      } catch (e) {
        reject(e instanceof Error ? e : new Error('File non valido'));
      }
    };
    reader.readAsText(file);
  });
}
