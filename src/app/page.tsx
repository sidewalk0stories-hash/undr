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
      <Link href="/museum" className="btn-entra">
        Entra nel museo
      </Link>
    </main>
  );
}
