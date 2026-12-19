import type { Artwork, Display } from './types';
import { DEFAULT_ROOM } from './room';

const art = (id: string, title: string, technique: string, display: Display): Artwork => ({
  id,
  title,
  technique,
  story: '',
  link: '',
  image: '',
  model: '',
  display,
  size: { widthCm: 0, heightCm: 0, depthCm: 0 },
  roomId: DEFAULT_ROOM.id,
  position: {},
});

/** Opere di partenza: titoli provvisori da sostituire dallo Studio. */
export const seedArtworks: Artwork[] = [
  art('arco-beige', 'Arco beige', 'Gesso e pasta materica su tela', 'wall'),
  art('onda-corda', 'Onda con corda', 'Texture a rilievo e corda di juta', 'wall'),
  art('peonia-grigia', 'Peonia grigia', 'Argilla su tela, finitura argentata', 'wall'),
  art('labbra-pois', 'Labbra a pois', 'Argilla e acrilico su tela nera', 'wall'),
  art('posacenere', 'Posacenere a conchiglia', 'Argilla nera e corallo', 'case'),
  art('portacandele', 'Portacandele a nodo', 'Argilla modellata a mano', 'case'),
  art('porta-accendino', 'Porta accendino a rosa', 'Argilla bianca, petali uno a uno', 'case'),
  art('figura-in-piedi', 'Figura in piedi', 'Frammenti di specchio su fondo nero', 'wall'),
  art('figura-seduta', 'Figura seduta', 'Frammenti di specchio su fondo nero', 'wall'),
];
