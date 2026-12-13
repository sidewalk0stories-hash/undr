'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { Artwork } from '@/lib/types';
import { loadArtworks } from '@/services/artworks';
import TopBar from '@/components/interface/TopBar';
import StartOverlay from '@/components/interface/StartOverlay';
import MoveButtons from '@/components/interface/MoveButtons';
import Plaque from '@/components/interface/Plaque';

// three.js usa il browser: la scena non si prepara sul server
const MuseumScene = dynamic(() => import('@/components/museum/MuseumScene'), { ssr: false });

export default function MuseumPage() {
  const [artworks, setArtworks] = useState<Artwork[] | null>(null);
  const [started, setStarted] = useState(false);
  const [near, setNear] = useState(-1);

  useEffect(() => {
    loadArtworks().then(setArtworks);
  }, []);

  return (
    <main className="stage">
      {artworks && <MuseumScene artworks={artworks} started={started} onNear={setNear} />}
      <TopBar />
      {started && <MoveButtons />}
      {started && artworks && near >= 0 && <Plaque artwork={artworks[near] ?? null} number={near + 1} />}
      {!started && <StartOverlay ready={!!artworks} onStart={() => setStarted(true)} />}
    </main>
  );
}
