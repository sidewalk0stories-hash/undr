'use client';
import { useState } from 'react';
import type { Artwork, Display, Position, Room, Size } from '@/lib/types';
import { DISPLAYS } from '@/lib/types';
import { WALLS, wallById } from '@/lib/room';
import { dataUrlToBlob, removeBackground, shrinkFile } from '@/lib/image';
import { uploadFile } from '@/services/database';

interface Props {
  artwork: Artwork;
  /** true = collegato a Supabase: foto e modelli vengono caricati online. */
  online: boolean;
  onChange: (next: Artwork) => void;
  onDelete: () => void;
  /** Le sale del museo: con più di una sala si sceglie dove va l'opera. */
  rooms?: Room[];
}

/** Legge un numero scritto a mano (accetta la virgola); vuoto o non valido = nessun valore. */
function toNumber(text: string): number | undefined {
  if (text.trim() === '') return undefined;
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function ArtworkForm({ artwork, online, onChange, onDelete, rooms = [] }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof Artwork>(key: K, value: Artwork[K]) => onChange({ ...artwork, [key]: value });
  const pos = artwork.position;
  const setPos = <K extends keyof Position>(key: K, value: Position[K]) => set('position', { ...pos, [key]: value });
  const setSize = (key: keyof Size, text: string) => set('size', { ...artwork.size, [key]: toNumber(text) ?? 0 });
  const side = wallById(pos.wallId)?.side;
  const endWall = side === 'back' || side === 'front';
  const isData = artwork.image.startsWith('data:');

  async function run(task: () => Promise<string>, field: 'image' | 'model' = 'image', name = artwork.title) {
    setBusy(true);
    setError('');
    try {
      let value = await task();
      // con Supabase la foto non resta dentro i dati: si carica e si tiene solo il suo indirizzo
      if (online && value.startsWith('data:')) value = await uploadFile('images', await dataUrlToBlob(value), `${name}.jpg`);
      set(field, value);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Qualcosa è andato storto');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      {rooms.length > 1 && (
        <Field label="Sala">
          {/* cambiando sala la posizione torna automatica: i numeri della sala vecchia non varrebbero più */}
          <select value={artwork.roomId} onChange={(e) => onChange({ ...artwork, roomId: e.target.value, position: {} })}>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Dove va?">
        <select value={artwork.display} onChange={(e) => set('display', e.target.value as Display)}>
          {DISPLAYS.map((p) => (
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

      <div className="row">
        <Field label="Larghezza (cm)">
          <input inputMode="decimal" value={artwork.size.widthCm || ''} onChange={(e) => setSize('widthCm', e.target.value)} />
        </Field>
        <Field label="Altezza (cm)">
          <input inputMode="decimal" value={artwork.size.heightCm || ''} onChange={(e) => setSize('heightCm', e.target.value)} />
        </Field>
        <Field label="Profondità (cm)">
          <input inputMode="decimal" value={artwork.size.depthCm || ''} onChange={(e) => setSize('depthCm', e.target.value)} />
        </Field>
      </div>

      {artwork.display === 'wall' ? (
        <>
          <Field label="Parete">
            <select value={pos.wallId ?? 'auto'} onChange={(e) => setPos('wallId', e.target.value === 'auto' ? undefined : e.target.value)}>
              <option value="auto">Automatica (alternata a sinistra e destra)</option>
              {WALLS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.id})
                </option>
              ))}
            </select>
          </Field>
          <Field label={`Posizione lungo la parete (cm dal centro; vuoto = automatica)`}>
            <input inputMode="decimal" value={(endWall ? pos.xCm : pos.zCm) ?? ''} placeholder="es. -350" onChange={(e) => setPos(endWall ? 'xCm' : 'zCm', toNumber(e.target.value))} />
          </Field>
          <Field label="Altezza del centro dell’opera dal pavimento (cm)">
            <input inputMode="decimal" value={pos.heightCm ?? 170} onChange={(e) => setPos('heightCm', toNumber(e.target.value) ?? 170)} />
          </Field>
        </>
      ) : (
        <>
          <Field label="Modello 3D .glb (facoltativo): indirizzo o percorso, es. /models/posacenere.glb">
            <input value={artwork.model} onChange={(e) => set('model', e.target.value.trim())} />
          </Field>
          {online && (
            <Field label="Oppure carica un modello .glb (massimo 20 MB; per il telefono meglio sotto i 5 MB)">
              <input
                type="file"
                accept=".glb,model/gltf-binary"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) run(() => uploadFile('models', file, file.name), 'model');
                  e.target.value = '';
                }}
              />
            </Field>
          )}
          <Field label="Posizione da sinistra a destra (cm dal centro; vuoto = centro)">
            <input inputMode="decimal" value={pos.xCm ?? ''} placeholder="es. 120" onChange={(e) => setPos('xCm', toNumber(e.target.value))} />
          </Field>
          <Field label="Posizione dal fondo all’ingresso (cm dal centro; vuoto = automatica)">
            <input inputMode="decimal" value={pos.zCm ?? ''} placeholder="es. 250" onChange={(e) => setPos('zCm', toNumber(e.target.value))} />
          </Field>
          <Field label="Rotazione (gradi)">
            <input inputMode="decimal" value={pos.rotationDeg ?? ''} placeholder="0" onChange={(e) => setPos('rotationDeg', toNumber(e.target.value))} />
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
            if (file) run(() => shrinkFile(file), 'image', file.name);
            e.target.value = '';
          }}
        />
      </Field>

      {artwork.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="thumb" src={artwork.image} alt={`Anteprima di ${artwork.title}`} />
      )}
      {busy && <p className="status">Un momento, sto preparando il file…</p>}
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
