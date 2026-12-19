import type { Metadata } from 'next';

/** Lo Studio è privato: chiediamo ai motori di ricerca di non mostrarlo. */
export const metadata: Metadata = {
  title: 'Studio',
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
