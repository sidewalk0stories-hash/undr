'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import type { Mood } from '@/lib/types';
import { resolveLook, type FloorKind, type RoomLook } from '@/lib/look';

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Grana sparsa chiara e scura sopra un fondo quasi bianco: il colore lo dà il materiale. */
function grain(g: CanvasRenderingContext2D, s: number, n: number, max: number, alpha: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '40,40,40'},${Math.random() * alpha})`;
    g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * max, 1 + Math.random() * max);
  }
}

/**
 * Le trame del pavimento, disegnate in grigio chiaro così il colore scelto resta fedele.
 * `tile` = quanti metri copre una ripetizione.
 */
const FLOOR_TEX: Record<FloorKind, { tile: number; draw: (g: CanvasRenderingContext2D, s: number) => void }> = {
  // lastre grandi con fughe sottili
  pietra: {
    tile: 2.2,
    draw: (g, s) => {
      g.fillStyle = '#ececec';
      g.fillRect(0, 0, s, s);
      grain(g, s, 1800, 8, 0.07);
      g.strokeStyle = 'rgba(40,40,40,.5)';
      g.lineWidth = 3;
      g.strokeRect(0, 0, s, s);
    },
  },
  // piastrelle quadrate da 50 cm, leggermente diverse tra loro
  piastrelle: {
    tile: 1,
    draw: (g, s) => {
      const h = s / 2;
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const v = 228 + Math.floor(Math.random() * 22);
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(i * h, j * h, h, h);
        }
      grain(g, s, 900, 3, 0.05);
      g.strokeStyle = 'rgba(70,70,70,.75)';
      g.lineWidth = 5;
      for (let k = 0; k <= 2; k++) {
        g.beginPath(); g.moveTo(k * h, 0); g.lineTo(k * h, s); g.stroke();
        g.beginPath(); g.moveTo(0, k * h); g.lineTo(s, k * h); g.stroke();
      }
    },
  },
  // doghe di legno sfalsate con venature
  parquet: {
    tile: 2.4,
    draw: (g, s) => {
      // doghe da 20 cm di larghezza e 120 cm di lunghezza, con le giunte sfalsate
      const rows = 12, rh = s / rows, pw = s / 2;
      for (let r = 0; r < rows; r++) {
        const off = ((r * 0.37) % 1) * pw;
        for (let k = -1; k < 2; k++) {
          const v = 205 + Math.floor(Math.random() * 45);
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(off + k * pw, r * rh, pw, rh);
          g.fillStyle = 'rgba(40,40,40,.55)';
          g.fillRect(off + k * pw, r * rh, 2, rh);
        }
        for (let l = 0; l < 6; l++) {
          g.strokeStyle = `rgba(40,40,40,${0.05 + Math.random() * 0.07})`;
          g.lineWidth = 1;
          const y = r * rh + Math.random() * rh;
          g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + 3, s * 0.6, y - 3, s, y); g.stroke();
        }
        g.fillStyle = 'rgba(40,40,40,.55)';
        g.fillRect(0, r * rh, s, 2);
      }
    },
  },
  // marmo chiaro con venature morbide
  marmo: {
    tile: 3,
    draw: (g, s) => {
      g.fillStyle = '#f4f4f4';
      g.fillRect(0, 0, s, s);
      for (let v = 0; v < 14; v++) {
        g.strokeStyle = `rgba(60,60,60,${0.06 + Math.random() * 0.14})`;
        g.lineWidth = 0.6 + Math.random() * 2;
        let x = Math.random() * s, y = 0;
        g.beginPath(); g.moveTo(x, y);
        while (y < s) { x += (Math.random() - 0.5) * 40; y += 18 + Math.random() * 20; g.lineTo(x, y); }
        g.stroke();
      }
      grain(g, s, 600, 2, 0.04);
    },
  },
  // cemento liscio con macchie larghe
  cemento: {
    tile: 4,
    draw: (g, s) => {
      g.fillStyle = '#e2e2e2';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 120; i++) {
        const x = Math.random() * s, y = Math.random() * s, r = 30 + Math.random() * 90;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, `rgba(${Math.random() > 0.5 ? '255,255,255' : '60,60,60'},${0.04 + Math.random() * 0.05})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      grain(g, s, 4000, 2, 0.06);
    },
  },
};

/** Intonaco a mano: macchie larghe e grana fine, usato anche come rilievo. */
function plaster() {
  return canvasTexture(512, (g, s) => {
    g.fillStyle = '#efefef';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 20 + Math.random() * 70;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const light = Math.random() > 0.5;
      grad.addColorStop(0, `rgba(${light ? '255,255,255' : '70,70,70'},${0.05 + Math.random() * 0.07})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    grain(g, s, 5000, 3, 0.08);
  });
}

/**
 * Galleria: un taglio di luce lungo il soffitto, l'unica luce diffusa della sala.
 */
function Skylight({ length }: { length: number }) {
  return (
    <group>
      <mesh position={[0, 3.985, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.7, length - 2]} />
        <meshBasicMaterial color="#fffaf0" toneMapped={false} />
      </mesh>
    </group>
  );
}

function archShape(w: number, h: number) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(-r, 0);
  return s;
}

const TRIM = '#d6c7b2';

/** Colori che cambiano con l'atmosfera: la sala a lume di candela è più scura e calda. */
const NICHE = { chiara: '#c9a57e', candela: '#4a2e1a' };

interface Props {
  width: number;
  length: number;
  high: boolean;
  /** open = senza soffitto, per l'anteprima dall'alto dello Studio. */
  open?: boolean;
  mood?: Mood;
  /** La nicchia centrale sul fondo diventa una porta verso la sala successiva. */
  doorBack?: boolean;
  /** false = parete di fondo liscia, senza nicchie (il laboratorio all'ingresso). */
  niches?: boolean;
  /** Pavimento, pareti, soffitto e strisce di luce; se manca, quelli dell'atmosfera. */
  look?: Partial<RoomLook>;
}

export default function Room({ width: HALL_WIDTH, length, high, open = false, mood = 'chiara', doorBack = false, niches = true, look }: Props) {
  const L = resolveLook(mood, look);
  const pal = { wall: L.wallColor, ceiling: L.ceilingColor, niche: NICHE[mood], floor: L.floorColor, strips: L.strips };
  const rough = L.wallFinish === 'intonaco';
  const hw = HALL_WIDTH / 2;
  const hl = length / 2;

  const floorTex = useMemo(() => {
    const f = FLOOR_TEX[L.floor];
    const t = canvasTexture(f.tile >= 3 ? 512 : 256, f.draw);
    t.repeat.set(HALL_WIDTH / f.tile, length / f.tile);
    return t;
  }, [HALL_WIDTH, length, L.floor]);
  const polish = L.floor === 'marmo' ? 0.2 : L.floor === 'parquet' ? 0.45 : L.floor === 'cemento' ? 0.6 : 0.4;

  const side = useMemo(() => {
    const t = plaster();
    t.repeat.set(length / 5, 1);
    return t;
  }, [length]);
  const end = useMemo(() => {
    const t = plaster();
    t.repeat.set(HALL_WIDTH / 5, 1);
    return t;
  }, [HALL_WIDTH]);

  const frame = useMemo(() => new THREE.ShapeGeometry(archShape(2.9, 3.35)), []);
  const inner = useMemo(() => new THREE.ShapeGeometry(archShape(2.5, 3.0)), []);

  return (
    <group>
      {/* pavimento lucido */}
      <mesh key={L.floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[HALL_WIDTH, length]} />
        {high ? (
          <MeshReflectorMaterial
            map={floorTex}
            color={pal.floor}
            resolution={512}
            blur={[260, 80]}
            mixBlur={1}
            mixStrength={L.floor === 'marmo' ? 0.8 : 0.55}
            mirror={0}
            roughness={polish + 0.1}
            metalness={0.1}
          />
        ) : (
          <meshStandardMaterial map={floorTex} color={pal.floor} roughness={polish} metalness={0.08} />
        )}
      </mesh>

      {/* soffitto con due strisce di luce */}
      {!open && (
        <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[HALL_WIDTH, length]} />
          <meshStandardMaterial color={pal.ceiling} roughness={0.9} />
        </mesh>
      )}
      {!open && pal.strips && L.style === 'galleria' && <Skylight length={length} />}
      {!open && pal.strips && L.style === 'classico' && [-3.4, 3.4].map((x) => (
        <mesh key={x} position={[x, 3.97, 0]}>
          <boxGeometry args={[0.28, 0.03, length - 1.5]} />
          <meshBasicMaterial color="#fff1d8" toneMapped={false} />
        </mesh>
      ))}

      {/* pareti: intonaco con rilievo oppure lisce (la chiave rifà i materiali quando cambia la finitura) */}
      <group key={L.wallFinish}>
      <mesh position={[-hw, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial map={rough ? side : null} color={pal.wall} bumpMap={rough ? side : null} bumpScale={1.6} roughness={rough ? 0.95 : 0.8} />
      </mesh>
      <mesh position={[hw, 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial map={rough ? side : null} color={pal.wall} bumpMap={rough ? side : null} bumpScale={1.6} roughness={rough ? 0.95 : 0.8} />
      </mesh>
      <mesh position={[0, 2, -hl]} receiveShadow>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial map={rough ? end : null} color={pal.wall} bumpMap={rough ? end : null} bumpScale={1.6} roughness={rough ? 0.95 : 0.8} />
      </mesh>
      <mesh position={[0, 2, hl]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial map={rough ? end : null} color={pal.wall} bumpMap={rough ? end : null} bumpScale={1.6} roughness={rough ? 0.95 : 0.8} />
      </mesh>

      </group>

      {L.style === 'classico' ? (
        <>
      {/* cornice e zoccolo con spessore */}
          {[-1, 1].map((sd) => (
            <group key={sd}>
              <mesh position={[sd * (hw - 0.09), 3.9, 0]} castShadow>
                <boxGeometry args={[0.18, 0.2, length]} />
                <meshStandardMaterial color={TRIM} roughness={0.7} />
              </mesh>
              <mesh position={[sd * (hw - 0.05), 0.12, 0]} receiveShadow>
                <boxGeometry args={[0.1, 0.24, length]} />
                <meshStandardMaterial color={TRIM} roughness={0.6} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 3.9, -hl + 0.09]}>
            <boxGeometry args={[HALL_WIDTH, 0.2, 0.18]} />
            <meshStandardMaterial color={TRIM} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.12, -hl + 0.05]}>
            <boxGeometry args={[HALL_WIDTH, 0.24, 0.1]} />
            <meshStandardMaterial color={TRIM} roughness={0.6} />
          </mesh>
        </>
      ) : (
        // galleria: niente cornici, solo una fuga scura sottile dove la parete incontra il pavimento
        <>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * (hw - 0.005), 0.02, 0]}>
              <boxGeometry args={[0.01, 0.04, length]} />
              <meshBasicMaterial color="#3a3632" />
            </mesh>
          ))}
          <mesh position={[0, 0.02, -hl + 0.005]}>
            <boxGeometry args={[HALL_WIDTH, 0.04, 0.01]} />
            <meshBasicMaterial color="#3a3632" />
          </mesh>
        </>
      )}

      {/* nicchie ad arco con cornice chiara e fondo illuminato */}
      {niches && L.style === 'classico' && [-4, 0, 4].map((x) => (
        <group key={x} position={[x, 0, -hl]}>
          <mesh geometry={frame} position={[0, 0, 0.02]}>
            <meshStandardMaterial color={TRIM} roughness={0.8} />
          </mesh>
          {/* la nicchia centrale può essere la porta: lì il fondo lo disegna Door */}
          {!(doorBack && x === 0) && (
            <mesh geometry={inner} position={[0, 0, 0.04]}>
              <meshBasicMaterial color={pal.niche} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
