'use client';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { Artwork } from '@/lib/types';
import { plaqueLines } from '@/lib/plaque';

/** Larghezza e altezza della targhetta in metri (come una vera targhetta da museo). */
export const PLAQUE_W = 0.3;
export const PLAQUE_H = 0.18;
const PX = 1200; // pixel per metro: testo nitido anche da vicino
const CW = Math.round(PLAQUE_W * PX);
const CH = Math.round(PLAQUE_H * PX);

/** Il carattere del sito (Libre Caslon), letto dalla variabile CSS impostata da next/font. */
function siteSerif() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--font-serif').trim();
  return v ? `${v}, Georgia, serif` : 'Georgia, serif';
}

/** Il carattere del sito, pronto per disegnare su un'immagine (null finché non è caricato). */
export function useSiteFont() {
  const [family, setFamily] = useState<string | null>(null);
  useEffect(() => {
    const f = siteSerif();
    // aspetta il carattere del sito, altrimenti il testo uscirebbe in Georgia
    Promise.all([document.fonts.load(`400 40px ${f}`), document.fonts.load(`italic 400 24px ${f}`)])
      .catch(() => undefined)
      .then(() => setFamily(f));
  }, []);
  return family;
}

/** Spezza il titolo su al massimo due righe, rimpicciolendolo se serve. */
function fitTitle(g: CanvasRenderingContext2D, text: string, family: string, maxW: number) {
  for (let size = 40; size >= 24; size -= 2) {
    g.font = `400 ${size}px ${family}`;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (g.measureText(next).width <= maxW || !cur) cur = next;
      else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length <= 2 && lines.every((l) => g.measureText(l).width <= maxW)) return { size, lines };
  }
  return { size: 24, lines: [text] };
}

const THEMES = {
  light: { bg: '#f3eee6', title: '#1f1915', line: '#c9bfb2', text: '#4a3f37', edge: '#d9d1c5' },
  dark: { bg: '#2e2622', title: '#f3ece2', line: '#7d6e62', text: '#d2c6b8', edge: '#1f1916' },
};
type Theme = keyof typeof THEMES;

function draw(artwork: Artwork, family: string, theme: Theme): THREE.CanvasTexture | null {
  const col = THEMES[theme];
  const info = plaqueLines(artwork);
  if (!info) return null;
  const c = document.createElement('canvas');
  c.width = CW;
  c.height = CH;
  const g = c.getContext('2d')!;
  g.fillStyle = col.bg;
  g.fillRect(0, 0, CW, CH);
  const pad = 26;
  const maxW = CW - pad * 2;
  const { size, lines } = fitTitle(g, info.title, family, maxW);
  g.fillStyle = col.title;
  g.textBaseline = 'top';
  let y = pad;
  for (const l of lines) {
    g.fillText(l, pad, y, maxW);
    y += size * 1.12;
  }
  g.fillStyle = col.line;
  g.fillRect(pad, y + 6, 48, 2);
  y += 22;
  g.fillStyle = col.text;
  g.font = `italic 400 24px ${family}`;
  for (const d of info.details) {
    if (y + 26 > CH - 8) break;
    g.fillText(d, pad, y, maxW);
    y += 31;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Targhetta con titolo, tecnica e misure, come quelle accanto alle opere nei musei.
 * Il testo viene disegnato una volta in un'immagine: nessun file in più da scaricare.
 */
export default function Plaque({
  artwork,
  theme = 'light',
  ...props
}: { artwork: Artwork; theme?: Theme } & JSX.IntrinsicElements['group']) {
  const family = useSiteFont();

  const { title, technique, size } = artwork;
  const tex = useMemo(() => (family ? draw(artwork, family, theme) : null), [family, theme, title, technique, size.widthCm, size.heightCm, size.depthCm]);
  useEffect(() => () => tex?.dispose(), [tex]);

  if (!tex) return null;
  return (
    <group {...props}>
      <mesh position={[0, 0, -0.004]}>
        <boxGeometry args={[PLAQUE_W + 0.008, PLAQUE_H + 0.008, 0.008]} />
        <meshStandardMaterial color={THEMES[theme].edge} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[PLAQUE_W, PLAQUE_H]} />
        {/* senza luci né filtri: il testo resta nitido e leggibile */}
        <meshBasicMaterial map={tex} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}
