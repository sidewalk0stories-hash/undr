'use client';

export default function StartOverlay({ ready, onStart }: { ready: boolean; onStart: () => void }) {
  return (
    <div className="start">
      <h1>Museo undr</h1>
      <p>
        Trascina per guardarti intorno. Tieni premuto ▲ per avanzare e ▼ per tornare indietro (da computer: frecce o WASD).
        Tocca un’opera o il pavimento per andarci subito. Avvicinati a un’opera per leggere la scheda.
      </p>
      <button className="btn-light" onClick={onStart} disabled={!ready}>
        {ready ? 'Entra nel museo' : 'Preparo le sale…'}
      </button>
    </div>
  );
}
