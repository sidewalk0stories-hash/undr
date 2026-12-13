import type { Artwork } from './types';

const base = { story: '', link: '', image: '', widthCm: 0, model: '' };

/** Opere di partenza: titoli provvisori da sostituire dallo Studio. */
export const seedArtworks: Artwork[] = [
  { ...base, id: 'arco-beige', title: 'Arco beige', technique: 'Gesso e pasta materica su tela', placement: 'hang' },
  { ...base, id: 'onda-corda', title: 'Onda con corda', technique: 'Texture a rilievo e corda di juta', placement: 'hang' },
  { ...base, id: 'peonia-grigia', title: 'Peonia grigia', technique: 'Argilla su tela, finitura argentata', placement: 'hang' },
  { ...base, id: 'labbra-pois', title: 'Labbra a pois', technique: 'Argilla e acrilico su tela nera', placement: 'hang' },
  { ...base, id: 'posacenere', title: 'Posacenere a conchiglia', technique: 'Argilla nera e corallo', placement: 'case' },
  { ...base, id: 'portacandele', title: 'Portacandele a nodo', technique: 'Argilla modellata a mano', placement: 'case' },
  { ...base, id: 'porta-accendino', title: 'Porta accendino a rosa', technique: 'Argilla bianca, petali uno a uno', placement: 'case' },
  { ...base, id: 'figura-in-piedi', title: 'Figura in piedi', technique: 'Frammenti di specchio su fondo nero', placement: 'hang' },
  { ...base, id: 'figura-seduta', title: 'Figura seduta', technique: 'Frammenti di specchio su fondo nero', placement: 'hang' },
];
