import Link from 'next/link';
import { SHOP_URL } from '@/lib/config';

export default function TopBar() {
  return (
    <header className="topbar">
      <Link href="/" className="topbar-logo">undr</Link>
      <nav className="topnav" aria-label="Principale">
        <span className="cur" aria-current="page">Museo</span>
        <a href={SHOP_URL || '#'} target={SHOP_URL ? '_blank' : undefined} rel="noopener noreferrer">Shop</a>
        <Link href="/studio">UNDR Studio</Link>
      </nav>
    </header>
  );
}
