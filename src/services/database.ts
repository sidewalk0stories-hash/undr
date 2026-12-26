import { FILE_LIMITS, supabase } from '@/lib/supabase';
import type { Artwork, Museum, Room } from '@/lib/types';
import { normalizeMuseum } from './artworks';

/** Righe come stanno nel database (nomi con il trattino basso). */
interface RoomRow {
  id: string;
  name: string;
  width_cm: number;
  length_cm: number;
  height_cm: number;
  mood: string;
  look: unknown;
  sort: number;
}

interface ArtworkRow {
  id: string;
  room_id: string;
  title: string;
  technique: string;
  story: string;
  link: string;
  image: string;
  model: string;
  display: string;
  size: unknown;
  position: unknown;
  sort: number;
}

const toRoomRow = (r: Room, sort: number): RoomRow => ({
  id: r.id,
  name: r.name,
  width_cm: r.widthCm,
  length_cm: r.lengthCm,
  height_cm: r.heightCm,
  mood: r.mood,
  look: JSON.parse(JSON.stringify(r.look ?? {})),
  sort,
});

const toArtworkRow = (a: Artwork, sort: number): ArtworkRow => ({
  id: a.id,
  room_id: a.roomId,
  title: a.title,
  technique: a.technique,
  story: a.story,
  link: a.link,
  image: a.image,
  model: a.model,
  display: a.display,
  size: a.size,
  // JSON non conserva i campi vuoti: la posizione automatica resta automatica
  position: JSON.parse(JSON.stringify(a.position)),
  sort,
});

/** Aspetta al massimo `ms`: se il database è in pausa il museo non resta bloccato. */
function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([Promise.resolve(p), new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Il database non risponde')), ms))]);
}

/**
 * Legge sale e opere dal database.
 * Restituisce null se Supabase non è configurato, non risponde o non contiene ancora opere.
 */
export async function fetchMuseum(timeoutMs = 5000): Promise<Museum | null> {
  const db = supabase();
  if (!db) return null;
  try {
    const [rooms, artworks, lab] = await withTimeout(
      Promise.all([
        db.from('rooms').select('*').order('sort'),
        db.from('artworks').select('*').order('sort'),
        db.from('lab').select('*').eq('id', 1).maybeSingle(),
      ]),
      timeoutMs,
    );
    if (rooms.error || artworks.error) return null;
    return normalizeMuseum({
      version: 2,
      rooms: (rooms.data as RoomRow[]).map((r) => ({ id: r.id, name: r.name, widthCm: r.width_cm, lengthCm: r.length_cm, heightCm: r.height_cm, mood: r.mood, look: r.look })),
      artworks: (artworks.data as ArtworkRow[]).map((a) => ({ ...a, roomId: a.room_id })),
      // se la tabella del laboratorio non risponde, il museo va avanti senza
      lab: lab.error ? undefined : lab.data,
    });
  } catch {
    return null;
  }
}

/**
 * Solo il laboratorio all'ingresso. Serve quando sale e opere non sono ancora nel database
 * e il museo legge la copia di sicurezza: il laboratorio acceso nello Studio si vede lo stesso.
 */
export async function fetchLab(timeoutMs = 4000): Promise<unknown | null> {
  const db = supabase();
  if (!db) return null;
  try {
    const res = await withTimeout(Promise.resolve(db.from('lab').select('*').eq('id', 1).maybeSingle()), timeoutMs);
    return res.error ? null : res.data;
  } catch {
    return null;
  }
}

/**
 * Salva tutto il museo: aggiorna sale e opere e toglie quelle cancellate nello Studio.
 * Funziona solo con il login della proprietaria: le regole del database rifiutano chiunque altro.
 */
export async function saveMuseumToDb(museum: Museum): Promise<void> {
  const db = supabase();
  if (!db) throw new Error('Supabase non è collegato');
  const rooms = await db.from('rooms').upsert(museum.rooms.map(toRoomRow));
  if (rooms.error) throw new Error(`Sale non salvate: ${rooms.error.message}`);
  const arts = await db.from('artworks').upsert(museum.artworks.map(toArtworkRow));
  if (arts.error) throw new Error(`Opere non salvate: ${arts.error.message}`);

  if (museum.lab) {
    const { visible, title, subtitle, statement, instagram, steps } = museum.lab;
    const lab = await db.from('lab').upsert({ id: 1, visible, title, subtitle, statement, instagram, steps });
    if (lab.error) throw new Error(`Laboratorio non salvato: ${lab.error.message}`);
  }

  const keep = museum.artworks.map((a) => a.id);
  const old = await db.from('artworks').select('id');
  if (old.error) throw new Error(`Controllo delle opere non riuscito: ${old.error.message}`);
  const gone = (old.data as { id: string }[]).map((r) => r.id).filter((id) => !keep.includes(id));
  if (gone.length) {
    const del = await db.from('artworks').delete().in('id', gone);
    if (del.error) throw new Error(`Opere cancellate non tolte: ${del.error.message}`);
  }
  const roomIds = museum.rooms.map((r) => r.id);
  const oldRooms = await db.from('rooms').select('id');
  const goneRooms = ((oldRooms.data ?? []) as { id: string }[]).map((r) => r.id).filter((id) => !roomIds.includes(id));
  if (goneRooms.length) await db.from('rooms').delete().in('id', goneRooms);
}

/** Nome di file sicuro e unico, per esempio posacenere-lq3k2.glb */
function fileName(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
  return `${base}-${Date.now().toString(36)}.${ext}`;
}

/**
 * Carica una foto (già rimpicciolita) o un modello .glb e restituisce il suo indirizzo pubblico.
 */
export async function uploadFile(kind: 'images' | 'models', file: Blob, originalName: string): Promise<string> {
  const db = supabase();
  if (!db) throw new Error('Supabase non è collegato: metti il file in public/ e scrivi il percorso');
  if (file.size > FILE_LIMITS[kind]) {
    const mb = Math.round(FILE_LIMITS[kind] / 1024 / 1024);
    throw new Error(`Il file pesa ${(file.size / 1024 / 1024).toFixed(1)} MB: il massimo è ${mb} MB`);
  }
  const isModel = kind === 'models';
  if (isModel && !/\.glb$/i.test(originalName)) throw new Error('Il modello deve essere un file .glb');
  const ext = isModel ? 'glb' : file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = fileName(originalName, ext);
  const { error } = await db.storage.from(kind).upload(path, file, {
    contentType: isModel ? 'model/gltf-binary' : file.type,
    cacheControl: '31536000',
  });
  if (error) throw new Error(`Caricamento non riuscito: ${error.message}`);
  return db.storage.from(kind).getPublicUrl(path).data.publicUrl;
}

// ——— Login dello Studio ———

export async function currentUser(): Promise<{ email: string; owner: boolean } | null> {
  const db = supabase();
  if (!db) return null;
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  // la tabella owners mostra a ciascuno solo la propria riga: se c'è, è la proprietaria
  const owner = await db.from('owners').select('user_id').eq('user_id', data.user.id).maybeSingle();
  return { email: data.user.email ?? '', owner: !!owner.data };
}

export async function signIn(email: string, password: string): Promise<void> {
  const db = supabase();
  if (!db) throw new Error('Supabase non è collegato');
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Email o password non corretti');
}

export async function signOut(): Promise<void> {
  await supabase()?.auth.signOut();
}
