'use client';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { Lab, LabStep } from '@/lib/lab';
import type { Mood } from '@/lib/types';
import { isHighQuality } from '@/lib/quality';
import { input } from '@/lib/input';
import { useSiteFont } from '@/components/artwork/Plaque';
import SafeBoundary from './SafeBoundary';
import Room from './Room';
import Door from './Door';
import Player from './Player';

const WIDTH = 10;
const LENGTH = 8;
const HL = LENGTH / 2;
const PANEL_W = 1.0;
const PANEL_H = 1.2;
const GAP = 0.3;
const PANEL_Y = 1.75; // centro delle foto
const FIRST_X = -4.05 + PANEL_W / 2; // le quattro tappe a sinistra, l'arco a destra
const ARCH_X = 2.9;
const GLOW = { chiara: '#f2ddb6', candela: '#7a4520' } as const;

/** Disegna del testo su un'immagine con il carattere del sito. */
function textTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.textBaseline = 'top';
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Va a capo per stare nella larghezza, al massimo `max` righe. */
function wrap(g: CanvasRenderingContext2D, text: string, maxW: number, max: number) {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (g.measureText(next).width <= maxW || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) {
    lines.length = max;
    lines[max - 1] = lines[max - 1].replace(/\s*\S*$/, '…');
  }
  return lines;
}

function TextPlane({ texture, w, h, position }: { texture: THREE.Texture; w: number; h: number; position: [number, number, number] }) {
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} fog={false} />
    </mesh>
  );
}

/** Titolo e sottotitolo sopra le quattro tappe. */
function Heading({ lab, family }: { lab: Lab; family: string }) {
  const tex = useMemo(
    () =>
      textTexture(1600, 220, (g) => {
        g.fillStyle = '#f6eee2';
        g.font = `400 96px ${family}`;
        g.fillText(lab.title, 0, 10, 1600);
        g.fillStyle = '#cdbfaa';
        g.font = `500 38px system-ui, sans-serif`;
        if ('letterSpacing' in g) (g as unknown as { letterSpacing: string }).letterSpacing = '7px';
        g.fillText(lab.subtitle.toUpperCase(), 4, 140, 1600);
      }),
    [lab.title, lab.subtitle, family],
  );
  const w = 4.9;
  return <TextPlane texture={tex} w={w} h={(w * 220) / 1600} position={[FIRST_X - PANEL_W / 2 + w / 2, 3.15, -HL + 0.03]} />;
}

/** Numero, titolo e riga della tappa, sotto la foto. */
function Caption({ step, n, family, x }: { step: LabStep; n: number; family: string; x: number }) {
  const W = 500;
  const H = 300;
  const tex = useMemo(
    () =>
      textTexture(W, H, (g) => {
        g.fillStyle = '#b9a98f';
        g.font = `500 26px system-ui, sans-serif`;
        g.fillText(String(n), 0, 0);
        g.fillStyle = '#f6eee2';
        g.font = `400 48px ${family}`;
        g.fillText(step.title, 0, 38, W);
        g.fillStyle = '#d8cdbd';
        g.font = `400 33px system-ui, sans-serif`;
        wrap(g, step.text, W, 4).forEach((l, i) => g.fillText(l, 0, 108 + i * 44));
      }),
    [step.title, step.text, n, family],
  );
  const h = (PANEL_W * H) / W;
  return <TextPlane texture={tex} w={PANEL_W} h={h} position={[x, PANEL_Y - PANEL_H / 2 - 0.1 - h / 2, -HL + 0.03]} />;
}

function Photo({ url }: { url: string }) {
  const tex = useTexture(url);
  // la foto riempie la cornice senza deformarsi (si taglia ai lati se serve)
  const map = useMemo(() => {
    const t = tex.clone();
    const img = tex.image as { width: number; height: number };
    const a = img.width / img.height;
    const target = PANEL_W / PANEL_H;
    if (a > target) {
      t.repeat.set(target / a, 1);
      t.offset.set((1 - target / a) / 2, 0);
    } else {
      t.repeat.set(1, a / target);
      t.offset.set(0, (1 - a / target) / 2);
    }
    t.needsUpdate = true;
    return t;
  }, [tex]);
  return (
    <mesh position={[0, 0, 0.012]}>
      <planeGeometry args={[PANEL_W - 0.1, PANEL_H - 0.1]} />
      <meshStandardMaterial map={map} roughness={0.85} />
    </mesh>
  );
}

function Panel({ step, x }: { step: LabStep; x: number }) {
  const empty = (
    <mesh position={[0, 0, 0.012]}>
      <planeGeometry args={[PANEL_W - 0.1, PANEL_H - 0.1]} />
      <meshStandardMaterial color="#3a2b20" roughness={0.9} />
    </mesh>
  );
  return (
    <group position={[x, PANEL_Y, -HL + 0.02]}>
      {/* cornice chiara come nel bozzetto */}
      <mesh>
        <boxGeometry args={[PANEL_W, PANEL_H, 0.02]} />
        <meshStandardMaterial color="#cbbba3" roughness={0.7} />
      </mesh>
      {step.image ? (
        <SafeBoundary fallback={empty}>
          <Suspense fallback={empty}>
            <Photo url={step.image} />
          </Suspense>
        </SafeBoundary>
      ) : (
        empty
      )}
    </group>
  );
}

/** Luce di candela su ogni tappa: tremola piano, ognuna con un ritmo suo. */
function Candle({ x, seed }: { x: number; seed: number }) {
  const ref = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(x, PANEL_Y - 0.2, -HL);
    return o;
  }, [x]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed * 2.7;
    if (ref.current) ref.current.intensity = 1.6 * (0.86 + 0.07 * Math.sin(t * 6.1) + 0.05 * Math.sin(t * 14.3 + seed) + 0.03 * Math.sin(t * 22.7));
  });
  return (
    <>
      <primitive object={target} />
      <spotLight ref={ref} position={[x, 3.7, -HL + 1.6]} target={target} color="#ffad5e" intensity={1.6} distance={6} angle={0.42} penumbra={0.8} decay={1} />
    </>
  );
}

interface Props {
  lab: Lab;
  started: boolean;
  /** Atmosfera della prima sala, per il colore che si vede oltre l'arco. */
  next: Mood;
  nextName: string;
  onDoor: () => void;
  /** Da dove si entra: dall'ingresso del museo o tornando dalla prima sala. */
  spawn?: 'front' | 'back';
}

/**
 * Il laboratorio all'ingresso: sala a lume di candela con le quattro tappe della storia di undr
 * e l'arco luminoso che porta alla prima sala. Dal buio alla luce.
 */
export default function LabScene({ lab, started, next, nextName, onDoor, spawn = 'front' }: Props) {
  const family = useSiteFont();
  const high = useMemo(isHighQuality, []);
  const xs = lab.steps.map((_, i) => FIRST_X + i * (PANEL_W + GAP));

  return (
    <Canvas
      camera={{ fov: 70, near: 0.1, far: 40 }}
      dpr={[1, 2]}
      onCreated={({ gl }) => {
        (gl as unknown as { useLegacyLights: boolean }).useLegacyLights = true;
      }}
    >
      <color attach="background" args={['#120d0a']} />
      <fog attach="fog" args={['#120d0a', 5, 22]} />
      <hemisphereLight args={['#8a5a34', '#1c120b', 0.6]} />
      <Room width={WIDTH} length={LENGTH} high={high} mood="candela" niches={false} />
      {lab.steps.map((s, i) => (
        <Panel key={i} step={s} x={xs[i]} />
      ))}
      {family && (
        <>
          <Heading lab={lab} family={family} />
          {lab.steps.map((s, i) => (
            <Caption key={i} step={s} n={i + 1} family={family} x={xs[i]} />
          ))}
          <ArchLabel name={nextName} />
        </>
      )}
      {xs.map((x, i) => (
        <Candle key={i} x={x} seed={i} />
      ))}
      {/* l'arco verso le opere manda luce calda nel laboratorio */}
      <Door side="back" length={LENGTH} x={ARCH_X} glow={GLOW[next]} frame onEnter={onDoor} />
      <pointLight position={[ARCH_X, 1.6, -HL + 0.6]} color="#f4c88c" intensity={1.4} distance={6} decay={1.2} />
      <Player width={WIDTH} length={LENGTH} slots={[]} enabled={started} onNear={() => undefined} spawn={spawn} />
      <LookAtPanels spawn={spawn} />
    </Canvas>
  );
}

/** Scritta sotto l'arco: dove porta. */
function ArchLabel({ name }: { name: string }) {
  const tex = useMemo(
    () =>
      textTexture(600, 60, (g) => {
        g.fillStyle = '#d8cdbd';
        g.font = `500 34px system-ui, sans-serif`;
        g.textAlign = 'center';
        if ('letterSpacing' in g) (g as unknown as { letterSpacing: string }).letterSpacing = '6px';
        g.fillText(`${name} · Le opere`.toUpperCase(), 300, 10, 600);
      }),
    [name],
  );
  return <TextPlane texture={tex} w={2.4} h={0.24} position={[ARCH_X, 3.55, -HL + 0.03]} />;
}

/** Lo sguardo va subito alle quattro tappe: entrando dal museo l'arco resta in vista a destra. */
function LookAtPanels({ spawn }: { spawn: 'front' | 'back' }) {
  const done = useRef(false);
  useFrame(({ camera }) => {
    if (done.current) return;
    done.current = true;
    if (spawn === 'front') {
      camera.position.set(0, 1.6, 0.8);
      input.yaw = Math.atan2(1.6, HL + 0.8);
    } else {
      // tornando dalla prima sala: appena passato l'arco, girati verso le tappe
      camera.position.set(ARCH_X - 0.5, 1.6, -HL + 2.4);
      input.yaw = Math.atan2(ARCH_X - 0.5 + 2.1, 2.4);
    }
  });
  return null;
}
