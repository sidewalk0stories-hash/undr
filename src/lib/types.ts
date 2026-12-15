export type Placement = 'hang' | 'case' | 'stand';

export interface Artwork {
  id: string;
  title: string;
  technique: string;
  story: string;
  /** Link alla scheda Etsy. */
  link: string;
  /** Percorso (/images/arco.png) oppure data URL caricato dallo Studio. */
  image: string;
  /** Larghezza reale in cm: serve solo per le opere appese. */
  widthCm: number;
  /** Percorso del modello 3D (/models/posacenere.glb): serve per vetrina e appoggio. */
  model: string;
  placement: Placement;
  /** Lato parete: left = sinistra, right = destra. */
  wallSide?: 'left' | 'right';
  /** Coordinata longitudinale Z in metri per opere appese. */
  wallZ?: number;
  /** Centro verticale dell'opera appesa, in centimetri dal pavimento. */
  heightCm?: number;
  /** Coordinate X/Z in metri per teche e piedistalli. */
  floorX?: number;
  floorZ?: number;
}

export const PLACEMENTS: { value: Placement; label: string; hint: string }[] = [
  { value: 'hang', label: 'Appesi alla parete', hint: 'Il pezzo si vede così com’è sul muro, senza cornice.' },
  { value: 'case', label: 'In vetrina', hint: 'Dentro una teca di vetro, in 3D.' },
  { value: 'stand', label: 'Da appoggio', hint: 'Su un piedistallo aperto, senza vetro.' },
];

export const PLACEMENT_LABEL: Record<Placement, string> = {
  hang: 'Appeso',
  case: 'In vetrina',
  stand: 'Da appoggio',
};
