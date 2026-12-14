'use client';
import { input } from '@/lib/input';

type Key = 'forward' | 'back' | 'turnLeft' | 'turnRight';

function Btn({ k, label, cls, children }: { k: Key; label: string; cls: string; children: string }) {
  const hold = (v: boolean) => {
    input[k] = v;
  };
  return (
    <button
      className={`dpad-btn ${cls}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.stopPropagation();
        hold(true);
      }}
      onPointerUp={() => hold(false)}
      onPointerLeave={() => hold(false)}
      onPointerCancel={() => hold(false)}
    >
      {children}
    </button>
  );
}

/** Joystick a croce: avanti e indietro, gira a sinistra e a destra. */
export default function MoveButtons() {
  return (
    <div className="dpad" aria-label="Movimento">
      <Btn k="forward" label="Avanti" cls="up">▲</Btn>
      <Btn k="back" label="Indietro" cls="down">▼</Btn>
      <Btn k="turnLeft" label="Gira a sinistra" cls="left">◀</Btn>
      <Btn k="turnRight" label="Gira a destra" cls="right">▶</Btn>
      <span className="dpad-dot" aria-hidden />
    </div>
  );
}
