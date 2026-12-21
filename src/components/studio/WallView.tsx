'use client';
import { useEffect, useRef } from 'react';
import type { Layout, Slot } from '@/lib/layout';
import type { Position } from '@/lib/types';
import type { Wall } from '@/lib/room';
import { alongFromPlan, clamp, positionOnWall, slotCm, snap, wallLength, wallOf, wallSize } from '@/lib/studio';

interface Props {
  layout: Layout;
  wall: Wall;
  selectedId: string | null;
  /** Opere con un avviso: si vedono in rosso. */
  warned: Set<string>;
  step: number;
  onSelect: (id: string) => void;
  onMove: (id: string, position: Position, commit: boolean) => void;
}

const PAD = 60;
/** Altezza media degli occhi: una linea di riferimento per appendere i quadri. */
const EYE = 160;

/** Vista frontale di una parete, come la vedi stando dentro la sala. */
export default function WallView({ layout, wall, selectedId, warned, step, onSelect, onMove }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ slot: Slot; du: number; dh: number; last: Position | null } | null>(null);
  const len = wallLength(wall, layout);
  const H = layout.height * 100;
  const slots = layout.slots.filter((s) => s.kind === 'wall' && wallOf(s).id === wall.id);

  // l'opera scelta resta visibile anche su una parete lunga
  useEffect(() => {
    svg.current?.querySelector('.plan-item.selected')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [selectedId, wall.id]);

  const toWall = (e: React.PointerEvent) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { u: 0, h: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { u: p.x, h: -p.y };
  };

  const place = (slot: Slot) => {
    const c = slotCm(slot);
    return { u: alongFromPlan(wall, c.xCm, c.zCm), h: c.heightCm };
  };

  const start = (slot: Slot) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    onSelect(slot.artwork.id);
    const p = toWall(e);
    const c = place(slot);
    drag.current = { slot, du: p.u - c.u, dh: p.h - c.h, last: null };
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toWall(e);
    const [w, h] = wallSize(d.slot.artwork);
    const u = clamp(snap(p.u - d.du, step), -len / 2 + w / 2, len / 2 - w / 2);
    const height = clamp(snap(p.h - d.dh, step), Math.min(h / 2, H / 2), Math.max(H - h / 2, H / 2));
    d.last = positionOnWall(wall, u, height);
    onMove(d.slot.artwork.id, d.last, false);
  };

  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.last) onMove(d.slot.artwork.id, d.last, true);
  };

  // scala fissa (circa 2 cm per pixel): una parete lunga si scorre di lato invece di diventare minuscola
  return (
    <div className="wall-scroll">
    <svg
      ref={svg}
      className="plan wall"
      style={{ width: (len + PAD * 2) / 2, minWidth: '100%' }}
      viewBox={`${-len / 2 - PAD} ${-H - PAD} ${len + PAD * 2} ${H + PAD * 2 + 40}`}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      role="img"
      aria-label={`Vista frontale: ${wall.name}`}
    >
      <rect x={-len / 2} y={-H} width={len} height={H} className="plan-floor" />
      <line x1={-len / 2} x2={len / 2} y1={-EYE} y2={-EYE} className="plan-eye" />
      <text x={-len / 2 + 12} y={-EYE - 10} className="plan-hint">altezza degli occhi, {EYE} cm</text>
      <rect x={-len / 2} y={-H} width={len} height={H} className="plan-walls" />
      <text x={0} y={44} className="plan-label">
        {wall.name} · {wall.id} · {Math.round(len)} × {Math.round(H)} cm
      </text>
      {slots.map((slot) => {
        const a = slot.artwork;
        const [w, h] = wallSize(a);
        const c = place(slot);
        const selected = a.id === selectedId;
        return (
          <g key={a.id} className={`plan-item${selected ? ' selected' : ''}${warned.has(a.id) ? ' warn' : ''}`} onPointerDown={start(slot)}>
            {a.image ? (
              <image href={a.image} x={c.u - w / 2} y={-c.h - h / 2} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
            ) : null}
            <rect x={c.u - w / 2} y={-c.h - h / 2} width={w} height={h} className={a.image ? 'plan-frame' : undefined} />
            <text x={c.u} y={-c.h - h / 2 - 12} className="plan-name" textAnchor="middle">
              {a.title} · {Math.round(c.h)} cm
            </text>
          </g>
        );
      })}
      {slots.length === 0 && (
        <text x={0} y={-H / 2} className="plan-hint" textAnchor="middle">
          Nessun quadro su questa parete. Scegli la parete nella scheda dell’opera.
        </text>
      )}
    </svg>
    </div>
  );
}
