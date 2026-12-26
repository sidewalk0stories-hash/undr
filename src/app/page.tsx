import Link from 'next/link';
import Logo from '@/components/interface/Logo';
import { MOTTO } from '@/lib/config';

export default function Home() {
  return (
    <main className="start home">
      <Logo />
      <p className="motto">
        {MOTTO.map((riga) => (
          <span key={riga}>{riga}</span>
        ))}
      </p>
      {/* due scelte con lo stesso peso: la storia oppure subito il museo */}
      <nav className="home-choices" aria-label="Scegli da dove partire">
        <Link href="/storia" className="btn-entra pieno">
          Scopri undr
        </Link>
        <Link href="/museum" className="btn-entra">
          Scopri il museo virtuale
        </Link>
      </nav>
    </main>
  );
}
