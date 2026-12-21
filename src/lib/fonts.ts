import { Libre_Caslon_Display, Libre_Caslon_Text } from 'next/font/google';

/**
 * Caratteri vicini a quelli del logo undr: un serif classico con forte contrasto
 * tra tratti sottili e spessi. "Display" per il logo e i titoli grandi, "Text" per il resto.
 */
export const caslonDisplay = Libre_Caslon_Display({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-logo',
});

export const caslonText = Libre_Caslon_Text({
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-serif',
});
