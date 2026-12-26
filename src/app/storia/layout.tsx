import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'La storia di undr',
  description: 'Arte materica fatta a mano: argilla, gesso, carta e juta che diventano opere.',
};

export default function StoriaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
