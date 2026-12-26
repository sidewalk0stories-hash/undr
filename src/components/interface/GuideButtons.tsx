'use client';

interface Props {
  /** Numero dell'opera attuale (da 0), -1 se non sei ancora davanti a nessuna. */
  current: number;
  total: number;
  onGo: (index: number) => void;
  /** Se c'è una sala dopo: all'ultima opera il pulsante porta lì. */
  nextRoom?: { name: string; label?: string; go: () => void };
}

/** Visita guidata: un tocco e si cammina fino all'opera successiva (o precedente). */
export default function GuideButtons({ current, total, onGo, nextRoom }: Props) {
  if (total < 1 && !nextRoom) return null;
  const last = current >= 0 && current === total - 1;
  if (nextRoom && (last || total < 1)) {
    return (
      <div className="guide" aria-label="Visita guidata">
        {current > 0 && (
          <button className="guide-prev" onClick={() => onGo(current - 1)} aria-label="Opera precedente">
            ‹
          </button>
        )}
        <button className="guide-next" onClick={nextRoom.go}>
          {nextRoom.label ?? `Vai a ${nextRoom.name}`}
        </button>
      </div>
    );
  }
  const next = current < 0 ? 0 : (current + 1) % total;
  const prev = current < 0 ? total - 1 : (current - 1 + total) % total;
  return (
    <div className="guide" aria-label="Visita guidata">
      {current >= 0 && (
        <button className="guide-prev" onClick={() => onGo(prev)} aria-label="Opera precedente">
          ‹
        </button>
      )}
      <button className="guide-next" onClick={() => onGo(next)}>
        {current < 0 ? 'Inizia la visita' : 'Prossima opera'}
        {current >= 0 && <span className="guide-count">{current + 1} / {total}</span>}
      </button>
    </div>
  );
}
