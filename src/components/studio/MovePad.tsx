'use client';
import { useEffect, useRef } from 'react';
import type { Position } from '@/lib/types';
import type { Layout, Slot } from '@/lib/layout';
import { WALLS } from '@/lib/room';
import { alongFromPlan, clamp, footprint, positionOnWall, slotCm, wallLength, wallOf, wallSize } from '@/lib/studio';
import { input } from '@/lib/input';

interface Props {
  layout: Layout;
  slot: Slot;
  /** Di quanti cm si sposta a ogni tocco. */
  stepCm: number;
  onMove: (id: string, position: Position, commit: boolean) => void;
  onDone: () => void;
}

type Dir = 'left' | 'right' | 'up' | 'down';

/**
 * Frecce per spostare l'opera scelta, dentro il museo dello Studio.
 * Quadri: lungo la parete e più su o più giù, oppure su un'altra parete.
 * Oggetti a terra: avanti, indietro, a sinistra e a destra rispetto a dove guardi, e ruota.
 * Tieni premuto per spostarla di continuo; Annulla torna indietro.
 */
export default function MovePad({ layout, slot, stepCm, onMove, onDone }: Props) {
  const a = slot.artwork;
  const wallItem = slot.kind === 'wall';
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const last = useRef<Position | null>(null);
  const cur = useRef(slot);
  cur.current = slot;
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  // calcola la nuova posizione partendo da quella attuale (o dall'ultima mentre tieni premuto)
  const nextFrom = (dir: Dir, base: Position | null): Position => {
    const s = cur.current;
    const c = slotCm(s);
    if (s.kind === 'wall') {
      const wall = wallOf(s);
      const [w, h] = wallSize(a);
      const along0 = base ? alongFromPlan(wall, base.xCm ?? 0, base.zCm ?? 0) : alongFromPlan(wall, c.xCm, c.zCm);
      const height0 = base?.heightCm ?? c.heightCm;
      const half = wallLength(wall, layout) / 2 - w / 2 - 10;
      const along = clamp(along0 + (dir === 'left' ? -stepCm : dir === 'right' ? stepCm : 0), -half, half);
      const height = clamp(height0 + (dir === 'up' ? stepCm : dir === 'down' ? -stepCm : 0), h / 2 + 20, layout.height * 100 - h / 2 - 10);
      return positionOnWall(wall, Math.round(along), Math.round(height));
    }
    // a terra: le frecce seguono lo sguardo, arrotondato alla direzione della sala più vicina
    const yaw = Math.round(input.yaw / (Math.PI / 2)) * (Math.PI / 2);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const k = dir === 'up' ? [fx, fz] : dir === 'down' ? [-fx, -fz] : dir === 'right' ? [rx, rz] : [-rx, -rz];
    const [fw, fd] = footprint(a);
    const r = Math.max(fw, fd) / 2;
    const x0 = base?.xCm ?? c.xCm, z0 = base?.zCm ?? c.zCm;
    return {
      ...a.position,
      xCm: Math.round(clamp(x0 + k[0] * stepCm, -layout.width * 50 + r, layout.width * 50 - r)),
      zCm: Math.round(clamp(z0 + k[1] * stepCm, -layout.length * 50 + r, layout.length * 50 - r)),
    };
  };

  const start = (dir: Dir) => {
    stop();
    last.current = nextFrom(dir, null);
    onMove(a.id, last.current, false);
    timer.current = setInterval(() => {
      last.current = nextFrom(dir, last.current);
      onMove(a.id, last.current, false);
    }, 140);
  };
  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (last.current) onMove(a.id, last.current, true);
    last.current = null;
  }

  const btn = (dir: Dir, label: string, text: string) => (
    <button
      className={`movepad-btn ${dir}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        start(dir);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {text}
    </button>
  );

  const nextWall = () => {
    const wall = wallOf(slot);
    const i = WALLS.findIndex((w) => w.id === wall.id);
    const to = WALLS[(i + 1) % WALLS.length];
    onMove(a.id, positionOnWall(to, 0, slotCm(slot).heightCm), true);
  };

  return (
    <div className="movepad" onPointerDown={(e) => e.stopPropagation()}>
      <p className="movepad-title">Sposta «{a.title}»</p>
      <div className="movepad-cross">
        {btn('up', wallItem ? 'Più in alto' : 'Avanti', '▲')}
        {btn('left', 'A sinistra', '◀')}
        {btn('right', 'A destra', '▶')}
        {btn('down', wallItem ? 'Più in basso' : 'Indietro', '▼')}
      </div>
      <div className="movepad-row">
        {wallItem ? (
          <button onClick={nextWall}>Cambia parete</button>
        ) : (
          <button onClick={() => onMove(a.id, { ...a.position, ...(a.position.xCm === undefined ? { xCm: slotCm(slot).xCm, zCm: slotCm(slot).zCm } : {}), rotationDeg: ((a.position.rotationDeg ?? 0) + 15) % 360 }, true)}>Ruota</button>
        )}
        <button onClick={onDone}>Fatto</button>
      </div>
      <p className="movepad-hint">{wallItem ? `${wallOf(slot).name} · ${stepCm} cm a tocco` : `${stepCm} cm a tocco`}</p>
    </div>
  );
}
