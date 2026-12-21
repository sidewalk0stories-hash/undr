import type { Metadata, Viewport } from 'next';
import './globals.css';
import { caslonDisplay, caslonText } from '@/lib/fonts';

export const metadata: Metadata = {
  title: 'undr, museo virtuale',
  description: 'Oggetti e quadri fatti a mano, esposti in un museo da visitare in 3D.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#14110f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${caslonDisplay.variable} ${caslonText.variable}`}>
      <body>{children}</body>
    </html>
  );
}
