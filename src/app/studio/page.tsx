'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Artwork, Display, Mood, Museum, Position, Room } from '@/lib/types';
import { DISPLAYS, DISPLAY_LABEL, MOODS } from '@/lib/types';
import { DEFAULT_ROOM, WALLS } from '@/lib/room';
import { computeLayout } from '@/lib/layout';
import { checkLayout, wallOf } from '@/lib/studio';
import { supabase } from '@/lib/supabase';
import { walkTo } from '@/lib/input';
import { loadMuseum, newArtwork, normalizeMuseum, resetMuseum, saveMuseum } from '@/services/artworks';
import { currentUser, saveMuseumToDb, signIn, signOut } from '@/services/database';
import { downloadJson, readJsonFile } from '@/services/storage';
import ArtworkForm from '@/components/interface/ArtworkForm';
import PlanView from '@/components/studio/PlanView';
import WallView from '@/components/studio/WallView';
import { useHistory } from '@/components/studio/useHistory';
import LookForm from '@/components/studio/LookForm';
import LabForm from '@/components/studio/LabForm';
import { DEFAULT_LAB, labIsShown } from '@/lib/lab';
import StudioMuseum, { type Place } from '@/components/studio/StudioMuseum';

// three.js usa il browser: l'anteprima non si prepara sul server
const Preview3D = dynamic(() => import('@/components/studio/Preview3D'), { ssr: false, loading: () => <p className="hint">Preparo l’anteprima…</p> });

const LAB_ID = '__laboratorio';

type Access = 'checking' | 'login' | 'not-owner' | 'ok';
type View = 'museum' | 'plan' | 'wall' | '3d';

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

function num(text: string, fallback: number): number {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** Nome, atmosfera e misure della sala (in cm). */
function RoomForm({ room, onChange }: { room: Room; onChange: (r: Room) => void }) {
  return (
    <div className="row studio-room">
      <label className="field">
        <span>Nome della sala</span>
        <input value={room.name} onChange={(e) => onChange({ ...room, name: e.target.value })} />
      </label>
      <label className="field">
        <span>Atmosfera</span>
        <select value={room.mood} onChange={(e) => onChange({ ...room, mood: e.target.value as Mood })}>
          {MOODS.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Larghezza sala (cm)</span>
        <input inputMode="decimal" value={room.widthCm} onChange={(e) => onChange({ ...room, widthCm: Math.max(300, num(e.target.value, room.widthCm)) })} />
      </label>
      <label className="field">
        <span>Lunghezza (cm; 0 = automatica)</span>
        <input inputMode="decimal" value={room.lengthCm} onChange={(e) => onChange({ ...room, lengthCm: num(e.target.value, 0) })} />
      </label>
      <label className="field">
        <span>Altezza (cm)</span>
        <input inputMode="decimal" value={room.heightCm} onChange={(e) => onChange({ ...room, heightCm: Math.max(200, num(e.target.value, room.heightCm)) })} />
      </label>
    </div>
  );
}

interface EditorProps {
  initial: Museum;
  online: boolean;
  onReload: () => void;
  onSignOut: () => void;
}

function Editor({ initial, online, onReload, onSignOut }: EditorProps) {
  const history = useHistory<Museum>(initial);
  const museum = history.value;
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<View>('museum');
  const [inLab, setInLab] = useState(false);
  const [wallId, setWallId] = useState(WALLS[0].id);
  const [step, setStep] = useState(5);
  const [addAs, setAddAs] = useState<Display>('wall');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // la sala che stai allestendo
  const [roomId, setRoomId] = useState(initial.rooms[0].id);
  const room = museum.rooms.find((r) => r.id === roomId) ?? museum.rooms[0];
  const artworks = useMemo(() => museum.artworks.filter((a) => a.roomId === room.id), [museum.artworks, room.id]);
  const layout = useMemo(() => computeLayout(room, artworks), [room, artworks]);
  const issues = useMemo(() => checkLayout(layout), [layout]);
  const warned = useMemo(() => new Set(issues.flatMap((i) => i.ids)), [issues]);
  const wall = WALLS.find((w) => w.id === wallId) ?? WALLS[0];
  const current = museum.artworks.find((a) => a.id === selected) ?? null;
  const showLab = view === 'museum' && inLab && labIsShown(museum.lab);

  const updateArtwork = (id: string, next: Artwork, mode: 'commit' | 'live' | 'typing') =>
    history.change({ ...museum, artworks: museum.artworks.map((a) => (a.id === id ? next : a)) }, mode);

  const move = (id: string, position: Position, commit: boolean) => {
    const a = museum.artworks.find((x) => x.id === id);
    if (a) updateArtwork(id, { ...a, position }, commit ? 'commit' : 'live');
  };

  const select = useCallback(
    (id: string) => {
      setSelected(id);
      const slot = layout.slots.find((s) => s.artwork.id === id);
      if (slot?.kind === 'wall') setWallId(wallOf(slot).id);
      // nel museo dello Studio vai davanti all'opera scelta, anche se l'hai scelta dall'elenco
      if (slot && view === 'museum' && !inLab) walkTo(slot.standing[0], slot.standing[1], slot.lookYaw);
    },
    [layout, view, inLab],
  );

  // Ctrl+Z annulla, Ctrl+Maiusc+Z (o Ctrl+Y) ripristina, fuori dai campi di testo
  const { undo, redo } = history;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  async function save() {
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
    <main className="page studio studio-wide">
      <div className="studio-head">
        <h1>Studio</h1>
        {online && <button className="btn-ghost" onClick={onSignOut}>Esci</button>}
      </div>
      <p className="lead">
        Cammina nel tuo museo e tocca un’opera per modificarla. Per le misure precise usa la pianta o la parete, oppure scrivi i numeri nella scheda (in centimetri).{' '}
        {online ? 'Quando tocchi Salva, le modifiche vanno subito nel museo.' : 'Supabase non è collegato: le modifiche salvate restano su questo dispositivo.'}
      </p>

      <div className="studio-bar">
        <label className="inline">
          Sala
          <select
            value={showLab ? LAB_ID : room.id}
            onChange={(e) => {
              if (e.target.value === LAB_ID) setInLab(true);
              else {
                setInLab(false);
                setRoomId(e.target.value);
              }
              setSelected(null);
            }}
          >
            {view === 'museum' && labIsShown(museum.lab) && <option value={LAB_ID}>{museum.lab?.title || 'Laboratorio'}</option>}
            {museum.rooms.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={view === 'museum'} className={view === 'museum' ? 'on' : ''} onClick={() => setView('museum')}>Museo</button>
          <button role="tab" aria-selected={view === 'plan'} className={view === 'plan' ? 'on' : ''} onClick={() => setView('plan')}>Pianta</button>
          <button role="tab" aria-selected={view === 'wall'} className={view === 'wall' ? 'on' : ''} onClick={() => setView('wall')}>Parete</button>
          <button role="tab" aria-selected={view === '3d'} className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>Anteprima 3D</button>
        </div>
        {view === 'wall' && (
          <select aria-label="Parete da vedere" value={wallId} onChange={(e) => setWallId(e.target.value)}>
            {WALLS.map((w) => (
              <option key={w.id} value={w.id}>{w.name} ({w.id})</option>
            ))}
          </select>
        )}
        <label className="inline">
          Griglia
          <select value={step} onChange={(e) => setStep(Number(e.target.value))}>
            <option value={1}>1 cm</option>
            <option value={5}>5 cm</option>
            <option value={10}>10 cm</option>
          </select>
        </label>
        <button className="btn-ghost" onClick={history.undo} disabled={!history.canUndo} title="Ctrl+Z">Annulla</button>
        <button className="btn-ghost" onClick={history.redo} disabled={!history.canRedo} title="Ctrl+Maiusc+Z">Rifai</button>
        <button className="btn-solid" disabled={saving} onClick={save}>Salva</button>
      </div>
      <p className="status" role="status">{status}</p>

      <div className="studio-grid">
        <div className="studio-view">
          {view === 'museum' && (
            <StudioMuseum
              museum={museum}
              place={showLab ? { kind: 'lab' } : { kind: 'room', id: room.id }}
              onPlace={(p: Place) => {
                if (p.kind === 'lab') setInLab(true);
                else {
                  setInLab(false);
                  setRoomId(p.id);
                }
                if (current && (p.kind === 'lab' || current.roomId !== p.id)) setSelected(null);
              }}
              selectedId={selected}
              onPick={select}
              pickedTitle={current?.title}
              onMove={move}
              onDeselect={() => setSelected(null)}
            />
          )}
          {view === 'plan' && <PlanView layout={layout} selectedId={selected} warned={warned} step={step} onSelect={select} onMove={move} />}
          {view === 'wall' && <WallView layout={layout} wall={wall} selectedId={selected} warned={warned} step={step} onSelect={select} onMove={move} />}
          {view === '3d' && <Preview3D layout={layout} onSelect={select} />}
          <p className="hint">
            {view === 'museum' && 'Il tuo museo, uguale a quello dei visitatori. Cammina come nel museo e tocca un’opera per modificarla: le modifiche si vedono subito qui, e ai visitatori solo dopo Salva.'}
            {view === 'plan' && 'Il fondo della sala è in alto, l’ingresso in basso. I quadri scorrono lungo la loro parete; gli oggetti si spostano ovunque.'}
            {view === 'wall' && 'La parete come la vedi stando dentro la sala. Trascina un quadro per cambiare posizione e altezza.'}
            {view === '3d' && 'Trascina per girare, pizzica o usa la rotella per avvicinarti. Tocca un’opera per sceglierla.'}
          </p>
        </div>

        <aside className="studio-side">
          {/* gli avvisi stanno qui accanto: sopra la pianta la sposterebbero durante il trascinamento */}
          {issues.length > 0 ? (
            <div className="issues" role="alert">
              <strong>{issues.length === 1 ? '1 avviso' : `${issues.length} avvisi`}</strong>
              <ul>
                {issues.map((i) => (
                  <li key={i.message}>
                    <button onClick={() => select(i.ids[0])}>{i.message}</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="ok">Nessuna sovrapposizione: tutte le opere stanno al loro posto.</p>
          )}
          <h2>Opere</h2>
          <ul className="chips">
            {artworks.map((a) => (
              <li key={a.id}>
                <button className={a.id === selected ? 'on' : ''} onClick={() => select(a.id)}>
                  {a.title} <small>{DISPLAY_LABEL[a.display]}</small>
                </button>
              </li>
            ))}
          </ul>
          <div className="row">
            <select aria-label="Tipo di opera da aggiungere" value={addAs} onChange={(e) => setAddAs(e.target.value as Display)}>
              {DISPLAYS.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
            <button
              className="btn-ghost"
              onClick={() => {
                const a = newArtwork(addAs, room.id);
                history.change({ ...museum, artworks: [...museum.artworks, a] });
                setSelected(a.id);
              }}
            >
              Aggiungi un’opera
            </button>
          </div>

          {current ? (
            <div id="scheda">
            <ArtworkForm
              key={current.id}
              artwork={current}
              online={online}
              rooms={museum.rooms}
              onChange={(next) => {
                // spostata in un'altra sala: lo Studio ti porta lì, con l'opera ancora scelta
                if (next.roomId !== current.roomId) {
                  updateArtwork(current.id, next, 'commit');
                  setRoomId(next.roomId);
                } else updateArtwork(current.id, next, 'typing');
              }}
              onDelete={() => {
                history.change({ ...museum, artworks: museum.artworks.filter((x) => x.id !== current.id) });
                setSelected(null);
              }}
            />
            </div>
          ) : (
            <p className="hint">Tocca un’opera nel museo, sulla pianta o nell’elenco per modificarla.</p>
          )}

          <h2>Laboratorio all’ingresso</h2>
          <LabForm lab={museum.lab ?? DEFAULT_LAB} online={online} onChange={(lab) => history.change({ ...museum, lab }, 'typing')} />

          <h2>Sala</h2>
          <RoomForm room={room} onChange={(r) => history.change({ ...museum, rooms: museum.rooms.map((x) => (x.id === r.id ? r : x)) }, 'typing')} />
          <p className="hint">Nel museo, per ora, il soffitto resta a 4 metri qualunque altezza scrivi qui.</p>
          <LookForm room={room} onChange={(r) => history.change({ ...museum, rooms: museum.rooms.map((x) => (x.id === r.id ? r : x)) }, 'typing')} />
          <button
            className="btn-ghost"
            onClick={() => {
              let n = museum.rooms.length + 1;
              while (museum.rooms.some((r) => r.id === `sala-${n}`)) n++;
              const r: Room = { ...DEFAULT_ROOM, id: `sala-${n}`, name: `Sala ${n}` };
              history.change({ ...museum, rooms: [...museum.rooms, r] });
              setRoomId(r.id);
              setSelected(null);
            }}
          >
            Aggiungi una sala
          </button>
          {museum.rooms.length > 1 && room.id !== museum.rooms[0].id && artworks.length === 0 && (
            <button
              className="btn-ghost"
              onClick={() => {
                history.change({ ...museum, rooms: museum.rooms.filter((r) => r.id !== room.id) });
                setRoomId(museum.rooms[0].id);
              }}
            >
              Togli questa sala (è vuota)
            </button>
          )}
        </aside>
      </div>

      <div className="toolbar">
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
              history.change(loaded);
              setSelected(null);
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
          onClick={() => {
            if (!confirm(online ? 'Annullare tutte le modifiche non salvate e ricaricare il museo?' : 'Cancellare le modifiche salvate su questo dispositivo?')) return;
            if (!online) resetMuseum();
            onReload();
          }}
        >
          {online ? 'Ricarica dal database' : 'Cancella le modifiche locali'}
        </button>
      </div>
    </main>
  );
}

export default function StudioPage() {
  const online = !!supabase();
  const [access, setAccess] = useState<Access>(online ? 'checking' : 'ok');
  const [email, setEmail] = useState('');
  const [museum, setMuseum] = useState<Museum | null>(null);
  const [version, setVersion] = useState(0);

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
    if (access !== 'ok') return;
    setMuseum(null);
    loadMuseum(true).then(setMuseum);
  }, [access, version]);

  const out = async () => {
    await signOut();
    check();
  };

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
            <button className="btn-ghost" onClick={out}>Esci</button>
          </>
        )}
      </main>
    );
  }

  if (!museum) return <main className="page studio"><p>Carico le opere…</p></main>;

  return <Editor key={version} initial={museum} online={online} onReload={() => setVersion((v) => v + 1)} onSignOut={out} />;
}
