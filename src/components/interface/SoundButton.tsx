'use client';

/** Pulsante per accendere e spegnere il suono d'ambiente. */
export default function SoundButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button className="sound-btn" onClick={onToggle} aria-pressed={on} aria-label={on ? 'Spegni il suono' : 'Accendi il suono'}>
      <span aria-hidden>♪</span>
      {on ? 'Suono' : 'Senza suono'}
    </button>
  );
}
