'use client';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Museum } from '@/lib/types';
import { TAGLINE } from '@/lib/config';
import { loadMuseum } from '@/services/artworks';
import { computeLayout } from '@/lib/layout';
import { input, walkTo } from '@/lib/input';
import { Ambient } from '@/lib/ambient';
import TopBar from '@/components/interface/TopBar';
import StartOverlay from '@/components/interface/StartOverlay';
import Hint from '@/components/interface/Hint';
import GuideButtons from '@/components/interface/GuideButtons';
import SoundButton from '@/components/interface/SoundButton';
import MoveButtons from '@/components/interface/MoveButtons';
import ArtworkPanel from '@/components/interface/ArtworkPanel';

// three.js usa il browser: la scena non si prepara sul server
const MuseumScene = dynamic(() => import('@/components/museum/MuseumScene'), { ssr: false });

export default function MuseumPage() {
  const [museum, setMuseum] = useState<Museum | null>(null);
  const [started, setStarted] = useState(false);
  const [near, setNear] = useState(-1);
  const [closed, setClosed] = useState(false);
  const [step, setStep] = useState(-1);
  const ambient = useRef<Ambient | null>(null);
  const [sound, setSound] = useState(true);

  useEffect(() => () => ambient.current?.dispose(), []);
  // il suono parte con il tocco su "Entra nel museo" (i browser lo chiedono); si ricorda se l'hai spento
  const enter = () => {
    setStarted(true);
    const off = localStorage.getItem('undr_suono') === 'no';
    setSound(!off);
    ambient.current ??= new Ambient();
    if (!off) ambient.current.start();
  };
  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    localStorage.setItem('undr_suono', next ? 'si' : 'no');
    ambient.current ??= new Ambient();
    if (next) ambient.current.start();
    else ambient.current.stop();
  };

  useEffect(() => {
    loadMuseum().then(setMuseum);
  }, []);

  // la scheda chiusa si riapre quando ci si avvicina a un'altra opera
  useEffect(() => setClosed(false), [near]);

  // per ora il museo mostra la prima sala; le altre arriveranno con il passaggio tra sale
  const room = museum?.rooms[0] ?? null;
  const artworks = useMemo(() => (museum && room ? museum.artworks.filter((a) => a.roomId === room.id) : null), [museum, room]);
  const current = artworks && near >= 0 ? (artworks[near] ?? null) : null;

  // percorso della visita guidata: le opere nell'ordine in cui sono nei dati
  const tour = useMemo(() => {
    if (!room || !artworks) return [];
    return [...computeLayout(room, artworks).slots].sort((a, b) => a.index - b.index);
  }, [room, artworks]);
  const here = near >= 0 ? tour.findIndex((s) => s.index === near) : -1;
  // se ti avvicini da sola a un'opera, la visita riparte da lì;
  // mentre il pulsante ti sta accompagnando, le opere incontrate per strada non contano
  useEffect(() => {
    if (here >= 0 && !input.target) setStep(here);
  }, [here]);
  const goStep = (i: number) => {
    const slot = tour[i];
    if (!slot) return;
    setStep(i);
    setClosed(false);
    walkTo(slot.standing[0], slot.standing[1], slot.lookYaw);
  };

  return (
    <main className="stage">
      {room && artworks && <MuseumScene room={room} artworks={artworks} started={started} onNear={setNear} />}
      <TopBar />
      {started && <MoveButtons />}
      {started && <Hint />}
      {started && <SoundButton on={sound} onToggle={toggleSound} />}
      {started && <GuideButtons current={step} total={tour.length} onGo={goStep} />}
      {started && <p className="tagline">{TAGLINE}</p>}
      {started && current && !closed && <ArtworkPanel artwork={current} onClose={() => setClosed(true)} />}
      {!started && <StartOverlay ready={!!artworks} onStart={enter} />}
    </main>
  );
}
