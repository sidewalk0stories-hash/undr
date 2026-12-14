import type { Artwork } from '@/lib/types';

interface Props {
  artwork: Artwork;
  onClose: () => void;
}

/** Scheda dell'opera: compare quando ci si avvicina, con il pulsante verso Etsy. */
export default function ArtworkPanel({ artwork, onClose }: Props) {
  return (
    <aside className="panel" onPointerDown={(e) => e.stopPropagation()}>
      <button className="panel-close" aria-label="Chiudi la scheda" onClick={onClose}>
        ✕
      </button>
      <div className="panel-body">
        {artwork.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="panel-img" src={artwork.image} alt={artwork.title} />
        )}
        <div>
          <h2 className="panel-title">{artwork.title}</h2>
          {artwork.technique && <p className="panel-tech">{artwork.technique}</p>}
          <p className="panel-story">{artwork.story || 'La storia di questo pezzo non è ancora stata scritta.'}</p>
        </div>
      </div>
      <ul className="panel-facts">
        {artwork.model && <li>3D interattivo</li>}
        {artwork.link && <li>Disponibile su Etsy</li>}
      </ul>
      {artwork.link && (
        <a className="panel-buy" href={artwork.link} target="_blank" rel="noopener noreferrer">
          Acquista su Etsy
        </a>
      )}
    </aside>
  );
}
