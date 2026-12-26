'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { Museum } from '@/lib/types';
import { labIsShown } from '@/lib/lab';
import MoveButtons from '@/components/interface/MoveButtons';
import type { Position } from '@/lib/types';
import { computeLayout } from '@/lib/layout';
import MovePad from './MovePad';

// la stessa scena dei visitatori, caricata solo nel browser
const MuseumScene = dynamic(() => import('@/components/museum/MuseumScene'), { ssr: false, loading: () => <p className="hint">Preparo il museo…</p> });
const LabScene = dynamic(() => import('@/components/museum/LabScene'), { ssr: false });

/** Dove ti trovi nel museo dello Studio: una sala, oppure il laboratorio all'ingresso. */
export type Place = { kind: 'room'; id: string } | { kind: 'lab' };

interface Props {
  museum: Museum;
  place: Place;
  onPlace: (p: Place) => void;
  selectedId: string | null;
  onPick: (id: string) => void;
  /** Titolo dell'opera scelta, per il pulsante che porta alla sua scheda. */
  pickedTitle?: string;
  onMove: (id: string, position: Position, commit: boolean) => void;
  onDeselect: () => void;
}

/**
 * Il museo come lo vedono i visitatori, con le stesse sale, luci e porte,
 * ma dentro lo Studio: tocchi un'opera e si apre la sua scheda.
 */
export default function StudioMuseum({ museum, place, onPlace, selectedId, onPick, pickedTitle, onMove, onDeselect }: Props) {
  const [spawn, setSpawn] = useState<'front' | 'back'>('front');
  const rooms = museum.rooms;
  const hasLab = labIsShown(museum.lab);
  // il percorso dei visitatori: laboratorio (se acceso), poi le sale in ordine
  const stops: Place[] = [...(hasLab ? [{ kind: 'lab' } as Place] : []), ...rooms.map((r) => ({ kind: 'room', id: r.id }) as Place)];
  const index = Math.max(0, stops.findIndex((s) => (s.kind === 'lab' ? place.kind === 'lab' : place.kind === 'room' && place.id === s.id)));
  const go = (dir: 1 | -1) => {
    const target = stops[index + dir];
    if (!target) return;
    setSpawn(dir === 1 ? 'front' : 'back');
    onPlace(target);
  };
  const moodOf = (p: Place | undefined) => (!p ? undefined : p.kind === 'lab' ? 'candela' : rooms.find((r) => r.id === p.id)?.mood);
  const here = stops[index];
  const room = here?.kind === 'room' ? rooms.find((r) => r.id === here.id) : undefined;
  const layout = room ? computeLayout(room, museum.artworks.filter((a) => a.roomId === room.id)) : null;
  const slot = layout && selectedId ? layout.slots.find((s) => s.artwork.id === selectedId) : undefined;

  return (
    <div className="studio-museum">
      {here?.kind === 'lab' && museum.lab && rooms[0] && (
        <LabScene key="lab" lab={museum.lab} started next={rooms[0].mood} nextName={rooms[0].name} onDoor={() => go(1)} spawn={spawn} />
      )}
      {room && (
        <MuseumScene
          key={room.id}
          room={room}
          artworks={museum.artworks.filter((a) => a.roomId === room.id)}
          started
          onNear={() => undefined}
          next={moodOf(stops[index + 1])}
          prev={moodOf(stops[index - 1])}
          onDoor={go}
          spawn={spawn}
          onPick={onPick}
          selectedId={selectedId}
        />
      )}
      <MoveButtons />
      {layout && slot && <MovePad key={slot.artwork.id} layout={layout} slot={slot} stepCm={10} onMove={onMove} onDone={onDeselect} />}
      <p className="studio-museum-place">{here?.kind === 'lab' ? museum.lab?.title : room?.name}</p>
      {pickedTitle && (
        <button className="studio-museum-open" onClick={() => document.getElementById('scheda')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          {pickedTitle} · Apri la scheda ↓
        </button>
      )}
    </div>
  );
}
