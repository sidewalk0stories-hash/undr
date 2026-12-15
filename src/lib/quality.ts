/**
 * Qualità grafica: su computer si attivano riflessi sul pavimento, ombre e occlusione ambientale;
 * sul telefono restano spenti per non scaricare la batteria.
 */
export function isHighQuality(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= 900 && !window.matchMedia('(pointer: coarse)').matches;
}
