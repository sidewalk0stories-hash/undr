'use client';
import { useState } from 'react';
import type { Artwork, Placement } from '@/lib/types';
import { PLACEMENTS } from '@/lib/types';
import { removeBackground, shrinkFile } from '@/lib/image';

interface Props {
  artwork: Artwork;
  onChange: (next: Artwork) => void;
  onDelete: () => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function ArtworkForm({ artwork, onChange, onDelete }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof Artwork>(key: K, value: Artwork[K]) => onChange({ ...artwork, [key]: value });
  const isData = artwork.image.startsWith('data:');

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setError('');
    try {
      set('image', await task());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Qualcosa è andato storto');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <Field label="Dove va?">
        <select value={artwork.placement} onChange={(e) => set('placement', e.target.value as Placement)}>
          {PLACEMENTS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Titolo">
        <input value={artwork.title} onChange={(e) => set('title', e.target.value)} />
      </Field>
      <Field label="Tecnica">
        <input value={artwork.technique} onChange={(e) => set('technique', e.target.value)} />
      </Field>
      <Field label="Storia, in due righe">
        <textarea rows={3} value={artwork.story} onChange={(e) => set('story', e.target.value)} />
      </Field>
      <Field label="Link Etsy">
        <input inputMode="url" value={artwork.link} onChange={(e) => set('link', e.target.value)} />
      </Field>

      {artwork.placement === 'hang' ? (
        <>
          <Field label="Larghezza reale (cm)">
            <input inputMode="decimal" value={artwork.widthCm || ''} onChange={(e) => set('widthCm', parseFloat(e.target.value.replace(',', '.')) || 0)} />
          </Field>
          <Field label="Parete">
            <select value={artwork.wallSide ?? 'auto'} onChange={(e) => set('wallSide', e.target.value === 'auto' ? undefined : e.target.value as 'left' | 'right')}>
              <option value="auto">Automatica (alternata)</option>
              <option value="left">Sinistra</option>
              <option value="right">Destra</option>
            </select>
          </Field>
          <Field label="Posizione lungo la parete Z (metri; vuoto = automatica)">
            <input inputMode="decimal" value={artwork.wallZ ?? ''} placeholder="es. -3.5" onChange={(e) => set('wallZ', e.target.value.trim() === '' ? undefined : parseFloat(e.target.value.replace(',', '.')))} />
          </Field>
          <Field label="Altezza centro opera dal pavimento (cm)">
            <input inputMode="decimal" value={artwork.heightCm ?? 170} onChange={(e) => set('heightCm', parseFloat(e.target.value.replace(',', '.')) || 170)} />
          </Field>
        </>
      ) : (
        <>
          <Field label="Modello 3D (es. /models/posacenere.glb; facoltativo)">
            <input value={artwork.model} onChange={(e) => set('model', e.target.value.trim())} />
          </Field>
          <Field label="Posizione X sul pavimento (metri; vuoto = centro)">
            <input inputMode="decimal" value={artwork.floorX ?? ''} placeholder="es. 1.2" onChange={(e) => set('floorX', e.target.value.trim() === '' ? undefined : parseFloat(e.target.value.replace(',', '.')))} />
          </Field>
          <Field label="Posizione Z nella sala (metri; vuoto = automatica)">
            <input inputMode="decimal" value={artwork.floorZ ?? ''} placeholder="es. 2.5" onChange={(e) => set('floorZ', e.target.value.trim() === '' ? undefined : parseFloat(e.target.value.replace(',', '.')))} />
          </Field>
        </>
      )}

      <Field label="Percorso della foto, per esempio /images/arco.png">
        <input value={isData ? '' : artwork.image} placeholder={isData ? 'Foto caricata da questo dispositivo' : ''} onChange={(e) => set('image', e.target.value.trim())} />
      </Field>
      <Field label="Oppure scegli una foto da questo dispositivo">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) run(() => shrinkFile(file));
          }}
        />
      </Field>

      {artwork.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="thumb" src={artwork.image} alt={`Anteprima di ${artwork.title}`} />
      )}
      {error && <p className="error">{error}</p>}

      <div className="row">
        <button className="btn-ghost" disabled={busy || !artwork.image} onClick={() => run(() => removeBackground(artwork.image))}>
          Togli sfondo
        </button>
        <button className="btn-ghost" disabled={!artwork.image} onClick={() => set('image', '')}>
          Togli foto
        </button>
        <button
          className="btn-ghost"
          onClick={() => {
            if (confirm(`Eliminare “${artwork.title}”?`)) onDelete();
          }}
        >
          Elimina opera
        </button>
      </div>
    </div>
  );
}
