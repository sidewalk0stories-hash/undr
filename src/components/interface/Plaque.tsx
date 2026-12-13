import type { Artwork } from '@/lib/types';
import { PLACEMENT_LABEL } from '@/lib/types';

export default function Plaque({ artwork, number }: { artwork: Artwork | null; number: number }) {
  if (!artwork) return null;
  return (
    <aside className="plaque" onPointerDown={(e) => e.stopPropagation()}>
      <span className="plaque-meta">
        {PLACEMENT_LABEL[artwork.placement]}, opera {number}
      </span>
      <strong className="plaque-title">{artwork.title}</strong>
      {artwork.technique && <span>{artwork.technique}</span>}
      <em className="plaque-story">{artwork.story || 'La storia di questo pezzo non è ancora stata scritta.'}</em>
      {artwork.link && (
        <a href={artwork.link} target="_blank" rel="noopener noreferrer">
          Vedi su Etsy
        </a>
      )}
    </aside>
  );
}
