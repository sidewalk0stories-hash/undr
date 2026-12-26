'use client';
import type { Room } from '@/lib/types';
import { FINISHES, FLOORS, STYLES, STYLE_PRESETS, SWATCHES, TONES, resolveLook, type RoomLook } from '@/lib/look';

interface Props {
  room: Room;
  onChange: (r: Room) => void;
}

/** Un colore: tocchi uno di quelli pronti oppure lo scegli libero. */
function ColorPick({ label, value, swatches, onPick }: { label: string; value: string; swatches: string[]; onPick: (c: string) => void }) {
  return (
    <div className="look-color">
      <span>{label}</span>
      <div className="look-swatches">
        {swatches.map((c) => (
          <button key={c} type="button" aria-label={`Colore ${c}`} aria-pressed={c === value} className={c === value ? 'on' : ''} style={{ background: c }} onClick={() => onPick(c)} />
        ))}
        <label className="look-free" title="Scegli un altro colore">
          <input type="color" value={value} onChange={(e) => onPick(e.target.value)} aria-label={`${label}: altro colore`} />
          <span aria-hidden="true">+</span>
        </label>
      </div>
    </div>
  );
}

/** Bottoni a scelta singola. */
function Choice<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: { value: T; label: string }[]; onPick: (v: T) => void }) {
  return (
    <div className="look-choice">
      <span>{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onPick(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Pavimento, pareti, soffitto e luci della sala. Ogni scelta si vede subito nel museo. */
export default function LookForm({ room, onChange }: Props) {
  const L = resolveLook(room.mood, room.look);
  const set = (patch: Partial<RoomLook>) => onChange({ ...room, look: { ...(room.look ?? {}), ...patch } });
  const custom = room.look && Object.keys(room.look).length > 0;

  return (
    <fieldset className="look">
      <legend>Aspetto della sala</legend>

      <Choice label="Stile (cambia tutto insieme, poi puoi ritoccare)" value={L.style} options={STYLES} onPick={(style) => onChange({ ...room, look: { ...STYLE_PRESETS[style], style } })} />

      <Choice label="Pavimento" value={L.floor} options={FLOORS} onPick={(floor) => set({ floor })} />
      <ColorPick label="Colore del pavimento" value={L.floorColor} swatches={SWATCHES.floor} onPick={(floorColor) => set({ floorColor })} />

      <Choice label="Pareti" value={L.wallFinish} options={FINISHES} onPick={(wallFinish) => set({ wallFinish })} />
      <ColorPick label="Colore delle pareti" value={L.wallColor} swatches={SWATCHES.wall} onPick={(wallColor) => set({ wallColor })} />
      <ColorPick label="Colore del soffitto" value={L.ceilingColor} swatches={SWATCHES.ceiling} onPick={(ceilingColor) => set({ ceilingColor })} />

      <Choice label="Luce sulle opere" value={L.light} options={TONES} onPick={(light) => set({ light })} />
      <label className="field look-range">
        <span>Forza delle luci: {L.lightPower < 85 ? 'tenue' : L.lightPower > 115 ? 'forte' : 'normale'}</span>
        <input type="range" min={50} max={150} step={10} value={L.lightPower} onChange={(e) => set({ lightPower: Number(e.target.value) })} />
      </label>
      <label className="look-check">
        <input type="checkbox" checked={L.flicker} onChange={(e) => set({ flicker: e.target.checked })} />
        Le luci tremolano come candele
      </label>
      <label className="look-check">
        <input type="checkbox" checked={L.strips} onChange={(e) => set({ strips: e.target.checked })} />
        Strisce di luce sul soffitto
      </label>

      {custom && (
        <button type="button" className="btn-ghost" onClick={() => onChange({ ...room, look: {} })}>
          Torna all’aspetto dell’atmosfera
        </button>
      )}
    </fieldset>
  );
}
