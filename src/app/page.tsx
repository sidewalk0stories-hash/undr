import Link from 'next/link';

export default function Home() {
  return (
    <main className="home">
      <h1>undr</h1>
      <p>Quadri materici, oggetti in argilla e cristalli, fatti a mano. Entra nel museo e guardali da vicino.</p>
      <Link href="/museum" className="btn-light">
        Entra nel museo
      </Link>
      <Link href="/studio" className="small">
        Studio per modificare le opere
      </Link>
    </main>
  );
}
