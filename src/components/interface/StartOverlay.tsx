'use client';
import Logo from './Logo';
import { MOTTO } from '@/lib/config';

export default function StartOverlay({ ready, onStart }: { ready: boolean; onStart: () => void }) {
  return (
    <div className="start">
      <Logo />
      <p className="motto">
        {MOTTO.map((riga) => (
          <span key={riga}>{riga}</span>
        ))}
      </p>
      <button className="btn-entra" onClick={onStart} disabled={!ready}>
        {ready ? 'Entra nel museo' : 'Preparo le sale…'}
      </button>
    </div>
  );
}
