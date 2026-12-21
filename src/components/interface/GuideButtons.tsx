'use client';

interface Props {
  /** Numero dell'opera attuale (da 0), -1 se non sei ancora davanti a nessuna. */
  current: number;
  total: number;
  onGo: (index: number) => void;
}

/** Visita guidata: un tocco e si cammina fino all'opera successiva (o precedente). */
export default function GuideButtons({ current, total, onGo }: Props) {
  if (total < 1) return null;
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
