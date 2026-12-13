'use client';
import { input } from '@/lib/input';

function Pad({ side, label, children, onHold }: { side: 'left' | 'right'; label: string; children: string; onHold: (v: boolean) => void }) {
  return (
    <button
      className={`pad pad-${side}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.stopPropagation();
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerLeave={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
    >
      {children}
    </button>
  );
}

export default function MoveButtons() {
  return (
    <>
      <Pad side="left" label="Indietro" onHold={(v) => (input.back = v)}>▼</Pad>
      <Pad side="right" label="Avanti" onHold={(v) => (input.forward = v)}>▲</Pad>
    </>
  );
}
