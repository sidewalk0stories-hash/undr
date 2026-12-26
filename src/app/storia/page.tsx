'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Lab } from '@/lib/lab';
import { loadMuseum } from '@/services/artworks';

/** I materiali di partenza: titolo, idea e colori della scena. I testi si cambiano nello Studio (laboratorio). */
const MATERIALS = [
  { name: 'Argilla', idea: 'Peso e forma. La materia si piega alla pressione e la trattiene.', bg: '#a4583a', ink: '#fff3e6' },
  { name: 'Gesso', idea: 'Luce e superficie. Il bianco non è mai uniforme: raccoglie ogni ombra.', bg: '#ece6dc', ink: '#1b1410' },
  { name: 'Carta', idea: 'Fragilità e strati. Si sovrappone, si strappa, diventa rilievo.', bg: '#cdbfa6', ink: '#1b1410' },
  { name: 'Juta', idea: 'Trama e tensione. La fibra grezza resta visibile, senza essere coperta.', bg: '#7d6646', ink: '#fff3e6' },
];

const WORD = 'Imperfettamente.';

/** Un caso fisso per ogni lettera e ogni tocco, così le lettere si storcono sempre in modo diverso. */
function rnd(i: number, seed: number) {
  const x = Math.sin((i + 1) * 12.9898 * seed) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * La storia di undr: una pagina a scene grandi, da scorrere, con qualcosa da toccare in ogni scena.
 * Da qui si entra nel museo.
 */
export default function StoriaPage() {
  const [lab, setLab] = useState<Lab | null>(null);
  const [seed, setSeed] = useState(0);
  const [mat, setMat] = useState(0);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    loadMuseum().then((m) => setLab(m.lab ?? null));
  }, []);

  // i testi dei materiali scritti nello Studio vincono su quelli di partenza
  const materials = useMemo(
    () =>
      MATERIALS.map((m, i) => {
        const s = lab?.steps[i];
        return { ...m, name: s?.title || m.name, idea: s?.text || m.idea };
      }),
    [lab],
  );
  const current = materials[mat];
  const instagram = lab?.instagram ?? '';

  return (
    <main className="storia">
      <section className="st-hero">
        <p className="st-kicker">La storia di undr</p>
        <h1 aria-label="undr" className="st-logo">
          <span>U</span>
          <span>N</span>
          <span className="st-flip">D</span>
          <span>R</span>
        </h1>
        <img className="st-rosa" src="/images/storia/rosa.webp" alt="La rosa nera di undr" width={190} height={190} />
        <p className="st-lead">Arte materica fatta a mano: argilla, gesso, carta e juta che diventano opere.</p>
        <p className="st-scroll" aria-hidden="true">Scorri ↓</p>
      </section>

      <section className="st-split st-gesso">
        <div className="st-text">
          <h2 className="st-big">Lenta&shy;mente.</h2>
          <p className="st-body">Ogni pezzo prende forma a mano, un passo alla volta. Il tempo resta dentro l’opera.</p>
        </div>
        <img className="st-work" src="/images/storia/busto.webp" alt="Il busto di carta e gesso di undr" loading="lazy" />
      </section>

      <section className="st-center st-dark">
        <h2 className="st-big st-letters" aria-label={WORD}>
          {WORD.split('').map((c, i) => (
            <span
              key={i}
              aria-hidden="true"
              style={{
                transform: seed
                  ? `rotate(${((rnd(i, seed) - 0.5) * 50).toFixed(0)}deg) translateY(${((rnd(i + 7, seed) - 0.5) * 40).toFixed(0)}px)`
                  : 'none',
              }}
            >
              {c}
            </span>
          ))}
        </h2>
        <button className="st-btn st-btn-line" onClick={() => setSeed((s) => s + 1)}>
          {seed ? 'Ancora più imperfetto' : 'Rendilo imperfetto'}
        </button>
        <p className="st-body st-muted">Le crepe, le pieghe, i segni delle mani non si nascondono: sono il bello.</p>
      </section>

      <section className="st-mat" style={{ background: current.bg, color: current.ink }}>
        <p className="st-kicker">Tocca un materiale</p>
        <div className="st-chips" role="group" aria-label="Materiali">
          {materials.map((m, i) => (
            <button
              key={m.name + i}
              aria-pressed={i === mat}
              onClick={() => setMat(i)}
              style={i === mat ? { background: current.ink, color: current.bg } : { color: current.ink }}
            >
              {m.name}
            </button>
          ))}
        </div>
        <p className="st-big">{current.name}</p>
        <p className="st-idea">{current.idea}</p>
      </section>

      <section className={`st-split st-candela${lit ? ' on' : ''}`}>
        <div className="st-candle">
          <div className="st-candle-in">
            {lit && <div className="st-glow" aria-hidden="true" />}
            <img src="/images/storia/portacandele.webp" alt="Il portacandele rosso di undr" loading="lazy" />
            {lit && (
              <svg className="st-flame" aria-hidden="true" viewBox="0 0 40 90">
                <path d="M20 2C24 24 36 40 34 62 33 78 27 88 20 88S7 78 6 62C4 40 16 24 20 2z" fill="#ffc45e" />
                <path d="M20 30c3 14 8 22 8 36 0 12-4 20-8 20s-8-8-8-20c0-14 5-22 8-36z" fill="#fff6dc" />
              </svg>
            )}
          </div>
        </div>
        <div className="st-text">
          <h2 className="st-big">Ma autentica&shy;mente.</h2>
          <p className="st-body">Ogni opera è unica. Nessuno stampo, nessuna copia uguale all’altra.</p>
          <button className="st-btn st-btn-red" onClick={() => setLit((v) => !v)}>
            {lit ? 'Spegni la candela' : 'Accendi la candela'}
          </button>
        </div>
      </section>

      {instagram && (
        <section className="st-insta">
          <p className="st-kicker">Nuove forme</p>
          <h2 className="st-mid">Su Instagram l’AI gioca con i miei progetti.</h2>
          <a className="st-btn st-btn-dark" href={instagram} target="_blank" rel="noopener noreferrer">
            Guarda su Instagram
          </a>
        </section>
      )}

      <section className="st-end">
        <img className="st-arco" src="/images/storia/arco.webp" alt="Il quadro con gli archi di undr, diventato un portale" loading="lazy" />
        <p className="st-idea">Adesso attraversa l’arco.</p>
        <Link href="/museum" className="st-btn st-btn-light">
          Entra nel museo
        </Link>
      </section>
    </main>
  );
}
