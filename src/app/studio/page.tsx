'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Artwork, Museum } from '@/lib/types';
import { DISPLAYS } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { loadMuseum, newArtwork, normalizeMuseum, resetMuseum, saveMuseum } from '@/services/artworks';
import { currentUser, saveMuseumToDb, signIn, signOut } from '@/services/database';
import { downloadJson, readJsonFile } from '@/services/storage';
import ArtworkForm from '@/components/interface/ArtworkForm';

type Access = 'checking' | 'login' | 'not-owner' | 'ok';

/** Accesso allo Studio: email e password dell'unico account, quello della proprietaria. */
function LoginForm({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await signIn(email.trim(), password);
          onDone();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Accesso non riuscito');
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        <span>Email</span>
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn-solid" type="submit" disabled={busy}>
          {busy ? 'Accesso…' : 'Entra'}
        </button>
      </div>
    </form>
  );
}

export default function StudioPage() {
  const online = !!supabase();
  const [access, setAccess] = useState<Access>(online ? 'checking' : 'ok');
  const [email, setEmail] = useState('');
  const [museum, setMuseum] = useState<Museum | null>(null);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const check = useCallback(async () => {
    if (!online) return;
    const user = await currentUser();
    setEmail(user?.email ?? '');
    setAccess(!user ? 'login' : user.owner ? 'ok' : 'not-owner');
  }, [online]);

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    if (access === 'ok') loadMuseum(true).then(setMuseum);
  }, [access]);

  if (access === 'checking') return <main className="page studio"><p>Controllo l’accesso…</p></main>;

  if (access === 'login' || access === 'not-owner') {
    return (
      <main className="page studio">
        <h1>Studio</h1>
        {access === 'login' ? (
          <>
            <p className="lead">Entra con il tuo account per allestire il museo.</p>
            <LoginForm onDone={check} />
          </>
        ) : (
          <>
            <p className="lead">L’account {email} non può modificare il museo.</p>
            <button className="btn-ghost" onClick={async () => { await signOut(); check(); }}>Esci</button>
          </>
        )}
      </main>
    );
  }

  if (!museum) return <main className="page studio"><p>Carico le opere…</p></main>;

  // per ora si allestisce la prima sala
  const room = museum.rooms[0];
  const list = museum.artworks;
  const setList = (artworks: Artwork[]) => setMuseum({ ...museum, artworks });
  const update = (id: string, next: Artwork) => setList(list.map((a) => (a.id === id ? next : a)));

  async function save() {
    if (!museum) return;
    if (!online) {
      setStatus(saveMuseum(museum) ? 'Salvato su questo dispositivo. Apri il museo per vederlo.' : 'Memoria piena: usa meno foto caricate oppure metti le foto in public/images.');
      return;
    }
    setSaving(true);
    setStatus('Salvo…');
    try {
      await saveMuseumToDb(museum);
      setStatus('Salvato. Il museo mostra già le modifiche.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Salvataggio non riuscito');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page studio">
      <h1>Studio</h1>
      <p className="lead">
        Metti ogni opera nella sezione giusta: le appese vanno sul muro senza cornice, quelle in vetrina in una teca,
        le altre su un piedistallo o direttamente a terra. Le misure sono in centimetri.{' '}
        {online
          ? 'Quando tocchi Salva, le modifiche vanno subito nel museo.'
          : 'Supabase non è collegato: le modifiche salvate qui si vedono solo su questo dispositivo, finché non pubblichi il file dati.'}
      </p>

      {DISPLAYS.map((p) => (
        <section key={p.value}>
          <h2>{p.label}</h2>
          <p className="hint">{p.hint}</p>
          {list
            .filter((a) => a.display === p.value)
            .map((a) => (
              <ArtworkForm
                key={a.id}
                artwork={a}
                online={online}
                onChange={(next) => update(a.id, next)}
                onDelete={() => setList(list.filter((x) => x.id !== a.id))}
              />
            ))}
          <button className="btn-ghost" onClick={() => setList([...list, newArtwork(p.value, room.id)])}>
            Aggiungi un’opera qui
          </button>
        </section>
      ))}

      <p className="status" role="status">{status}</p>
      <div className="toolbar">
        <button className="btn-solid" disabled={saving} onClick={save}>
          Salva
        </button>
        <Link href="/museum" className="btn-ghost" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none', fontFamily: 'var(--sans)', fontSize: 15 }}>
          Vedi il museo
        </Link>
        <button className="btn-ghost" onClick={() => { downloadJson(museum); setStatus('File scaricato: è la copia di sicurezza. Mettilo in public/data/artworks.json e pubblica.'); }}>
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
            if (!confirm(online ? 'Annullare le modifiche non salvate e ricaricare il museo?' : 'Cancellare le modifiche salvate su questo dispositivo?')) return;
            if (!online) resetMuseum();
            setMuseum(await loadMuseum(true));
            setStatus(online ? 'Ricaricato dal database.' : 'Modifiche locali cancellate.');
          }}
        >
          {online ? 'Annulla le modifiche' : 'Ripristina'}
        </button>
        {online && (
          <button className="btn-ghost" onClick={async () => { await signOut(); check(); }}>
            Esci
          </button>
        )}
      </div>
    </main>
  );
}
