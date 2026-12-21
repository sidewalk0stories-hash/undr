'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { Museum } from '@/lib/types';
import { TAGLINE } from '@/lib/config';
import { loadMuseum } from '@/services/artworks';
import TopBar from '@/components/interface/TopBar';
import StartOverlay from '@/components/interface/StartOverlay';
import Hint from '@/components/interface/Hint';
import MoveButtons from '@/components/interface/MoveButtons';
import ArtworkPanel from '@/components/interface/ArtworkPanel';

// three.js usa il browser: la scena non si prepara sul server
const MuseumScene = dynamic(() => import('@/components/museum/MuseumScene'), { ssr: false });

export default function MuseumPage() {
  const [museum, setMuseum] = useState<Museum | null>(null);
  const [started, setStarted] = useState(false);
  const [near, setNear] = useState(-1);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    loadMuseum().then(setMuseum);
  }, []);

  // la scheda chiusa si riapre quando ci si avvicina a un'altra opera
  useEffect(() => setClosed(false), [near]);

  // per ora il museo mostra la prima sala; le altre arriveranno con il passaggio tra sale
  const room = museum?.rooms[0] ?? null;
  const artworks = useMemo(() => (museum && room ? museum.artworks.filter((a) => a.roomId === room.id) : null), [museum, room]);
  const current = artworks && near >= 0 ? (artworks[near] ?? null) : null;

  return (
    <main className="stage">
      {room && artworks && <MuseumScene room={room} artworks={artworks} started={started} onNear={setNear} />}
      <TopBar />
      {started && <MoveButtons />}
      {started && <Hint />}
      {started && <p className="tagline">{TAGLINE}</p>}
      {started && current && !closed && <ArtworkPanel artwork={current} onClose={() => setClosed(true)} />}
      {!started && <StartOverlay ready={!!artworks} onStart={() => setStarted(true)} />}
    </main>
  );
}
