import type { Artwork } from './types';

/** Misure per la targhetta: "40 × 60 cm", senza i valori non ancora indicati. */
export function sizeLabel(a: Artwork): string {
  const parts = [a.size.widthCm, a.size.heightCm, a.size.depthCm].filter((n) => n > 0).map((n) => String(Math.round(n * 10) / 10).replace('.', ','));
  return parts.length ? `${parts.join(' × ')} cm` : '';
}

/** Le righe della targhetta: titolo, tecnica, misure. Vuota se l'opera non ha ancora un titolo. */
export function plaqueLines(a: Artwork): { title: string; details: string[] } | null {
  const title = a.title.trim();
  if (!title) return null;
  return { title, details: [a.technique.trim(), sizeLabel(a)].filter(Boolean) };
}
