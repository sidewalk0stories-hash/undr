'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Artwork, Museum } from '@/lib/types';
import { DISPLAYS } from '@/lib/types';
import { loadMuseum, newArtwork, normalizeMuseum, resetMuseum, saveMuseum } from '@/services/artworks';
import { downloadJson, readJsonFile } from '@/services/storage';
import ArtworkForm from '@/components/interface/ArtworkForm';

export default function StudioPage() {
  const [museum, setMuseum] = useState<Museum | null>(null);
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMuseum().then(setMuseum);
  }, []);

  if (!museum) return <main className="page studio"><p>Carico le opere…</p></main>;

  // per ora si allestisce la prima sala
  const room = museum.rooms[0];
  const list = museum.artworks;
  const setList = (artworks: Artwork[]) => setMuseum({ ...museum, artworks });
  const update = (id: string, next: Artwork) => setList(list.map((a) => (a.id === id ? next : a)));

  return (
    <main className="page studio">
      <h1>Studio</h1>
      <p className="lead">
        Metti ogni opera nella sezione giusta: le appese vanno sul muro senza cornice, quelle in vetrina in una teca,
        le altre su un piedistallo o direttamente a terra. Le misure sono in centimetri. Le modifiche salvate qui si vedono solo su questo dispositivo, finché non pubblichi il file dati.
      </p>

      {DISPLAYS.map((p) => (
        <section key={p.value}>
          <h2>{p.label}</h2>
          <p className="hint">{p.hint}</p>
          {list
            .filter((a) => a.display === p.value)
            .map((a) => (
              <ArtworkForm key={a.id} artwork={a} onChange={(next) => update(a.id, next)} onDelete={() => setList(list.filter((x) => x.id !== a.id))} />
            ))}
          <button className="btn-ghost" onClick={() => setList([...list, newArtwork(p.value, room.id)])}>
            Aggiungi un’opera qui
          </button>
        </section>
      ))}

      <p className="status" role="status">{status}</p>
      <div className="toolbar">
        <button
          className="btn-solid"
          onClick={() => setStatus(saveMuseum(museum) ? 'Salvato su questo dispositivo. Apri il museo per vederlo.' : 'Memoria piena: usa meno foto caricate oppure metti le foto in public/images.')}
        >
          Salva
        </button>
        <Link href="/museum" className="btn-ghost" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none', fontFamily: 'var(--sans)', fontSize: 15 }}>
          Vedi il museo
        </Link>
        <button className="btn-ghost" onClick={() => { downloadJson(museum); setStatus('File scaricato. Mettilo in public/data/artworks.json e pubblica.'); }}>
          Scarica il file dati
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const loaded = normalizeMuseum(await readJsonFile(file));
              if (!loaded) throw new Error('Il file non contiene opere');
              setMuseum(loaded);
              setStatus('File caricato. Tocca Salva per tenerlo.');
            } catch (err) {
              setStatus(err instanceof Error ? err.message : 'File non valido');
            }
            e.target.value = '';
          }}
        />
        <button className="btn-ghost" onClick={() => fileRef.current?.click()}>Carica un file dati</button>
        <button
          className="btn-ghost"
          onClick={async () => {
            if (!confirm('Cancellare le modifiche salvate su questo dispositivo?')) return;
            resetMuseum();
            setMuseum(await loadMuseum());
            setStatus('Modifiche locali cancellate.');
          }}
        >
          Ripristina
        </button>
      </div>
    </main>
  );
}
