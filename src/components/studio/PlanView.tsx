'use client';
import { useRef } from 'react';
import type { Layout, Slot } from '@/lib/layout';
import type { Position } from '@/lib/types';
import { WALLS } from '@/lib/room';
import { alongFromPlan, clamp, footprint, positionOnWall, slotCm, snap, wallLength, wallOf, wallSize } from '@/lib/studio';

interface Props {
  layout: Layout;
  selectedId: string | null;
  /** Opere con un avviso: si vedono in rosso. */
  warned: Set<string>;
  step: number;
  onSelect: (id: string) => void;
  /** commit = false durante il trascinamento, true quando si lascia l'opera (entra nella cronologia). */
  onMove: (id: string, position: Position, commit: boolean) => void;
}

const PAD = 90;
const WALL_DEPTH = 14;

/** Pianta dall'alto della sala, in centimetri: il fondo è in alto, l'ingresso in basso. */
export default function PlanView({ layout, selectedId, warned, step, onSelect, onMove }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ slot: Slot; dx: number; dz: number; last: Position | null } | null>(null);
  const W = layout.width * 100;
  const L = layout.length * 100;
  const hw = W / 2;
  const hl = L / 2;

  // da coordinate dello schermo a centimetri della pianta
  const toPlan = (e: React.PointerEvent) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { x: 0, z: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, z: p.y };
  };

  const start = (slot: Slot) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    onSelect(slot.artwork.id);
    const p = toPlan(e);
    const c = slotCm(slot);
    drag.current = { slot, dx: p.x - c.xCm, dz: p.z - c.zCm, last: null };
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toPlan(e);
    const x = p.x - d.dx;
    const z = p.z - d.dz;
    const a = d.slot.artwork;
    let next: Position;
    if (d.slot.kind === 'wall') {
      // un quadro scorre solo lungo la sua parete
      const wall = wallOf(d.slot);
      const [w] = wallSize(a);
      const half = wallLength(wall, layout) / 2 - w / 2;
      const along = clamp(snap(alongFromPlan(wall, x, z), step), -half, half);
      next = positionOnWall(wall, along, slotCm(d.slot).heightCm);
    } else {
      const [fw, fd] = footprint(a);
      next = {
        ...a.position,
        xCm: clamp(snap(x, step), -hw + fw / 2, hw - fw / 2),
        zCm: clamp(snap(z, step), -hl + fd / 2, hl - fd / 2),
      };
    }
    d.last = next;
    onMove(a.id, next, false);
  };

  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.last) onMove(d.slot.artwork.id, d.last, true);
  };

  const grid: number[] = [];
  for (let v = 0; v <= Math.max(W, L) / 2; v += 100) grid.push(v);

  return (
    <svg
      ref={svg}
      className="plan"
      viewBox={`${-hw - PAD} ${-hl - PAD} ${W + PAD * 2} ${L + PAD * 2}`}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      role="img"
      aria-label="Pianta della sala vista dall'alto"
    >
      {/* pavimento e griglia ogni metro */}
      <rect x={-hw} y={-hl} width={W} height={L} className="plan-floor" />
      {grid.map((v) => (
        <g key={v} className="plan-grid">
          {v <= hw && <line x1={v} x2={v} y1={-hl} y2={hl} />}
          {v <= hw && v > 0 && <line x1={-v} x2={-v} y1={-hl} y2={hl} />}
          {v <= hl && <line x1={-hw} x2={hw} y1={v} y2={v} />}
          {v <= hl && v > 0 && <line x1={-hw} x2={hw} y1={-v} y2={-v} />}
        </g>
      ))}
      <rect x={-hw} y={-hl} width={W} height={L} className="plan-walls" />
      <text x={0} y={-hl - 30} className="plan-label">{WALLS[2].name} · {WALLS[2].id}</text>
      <text x={0} y={hl + 52} className="plan-label">{WALLS[3].name} · {WALLS[3].id}</text>
      <text transform={`translate(${-hw - 36} 0) rotate(-90)`} className="plan-label">{WALLS[0].name} · {WALLS[0].id}</text>
      <text transform={`translate(${hw + 36} 0) rotate(90)`} className="plan-label">{WALLS[1].name} · {WALLS[1].id}</text>

      {layout.slots.map((slot) => {
        const a = slot.artwork;
        const c = slotCm(slot);
        const selected = a.id === selectedId;
        const cls = `plan-item${selected ? ' selected' : ''}${warned.has(a.id) ? ' warn' : ''}${slot.kind === 'wall' ? ' on-wall' : ''}`;
        if (slot.kind === 'wall') {
          const wall = wallOf(slot);
          const [w] = wallSize(a);
          const side = wall.side === 'left' || wall.side === 'right';
          const x = wall.side === 'left' ? -hw : wall.side === 'right' ? hw - WALL_DEPTH : c.xCm - w / 2;
          const y = wall.side === 'back' ? -hl : wall.side === 'front' ? hl - WALL_DEPTH : c.zCm - w / 2;
          return (
            <g key={a.id} className={cls} onPointerDown={start(slot)}>
              <rect x={x} y={y} width={side ? WALL_DEPTH : w} height={side ? w : WALL_DEPTH} />
              <text x={side ? x + (wall.side === 'left' ? 30 : -16) : c.xCm} y={side ? c.zCm : y + (wall.side === 'back' ? 44 : -20)} className="plan-name" textAnchor={side ? (wall.side === 'left' ? 'start' : 'end') : 'middle'}>
                {a.title}
              </text>
            </g>
          );
        }
        const [fw, fd] = footprint(a);
        const rot = -(a.position.rotationDeg ?? 0);
        return (
          <g key={a.id} className={cls} onPointerDown={start(slot)} transform={`translate(${c.xCm} ${c.zCm})`}>
            <rect x={-fw / 2} y={-fd / 2} width={fw} height={fd} transform={`rotate(${rot})`} rx={a.display === 'floor' ? 8 : 2} />
            {a.display === 'case' && <rect x={-fw / 2 + 10} y={-fd / 2 + 10} width={fw - 20} height={fd - 20} transform={`rotate(${rot})`} className="plan-glass" />}
            <text y={fd / 2 + 34} className="plan-name" textAnchor="middle">{a.title}</text>
          </g>
        );
      })}
    </svg>
  );
}
