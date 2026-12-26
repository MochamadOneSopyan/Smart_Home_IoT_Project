import type { Metadata } from 'next';
import { Albert_Sans, Gabarito } from 'next/font/google';
import './globals.css';

const display = Gabarito({ variable: '--font-gabarito', subsets: ['latin'] });
const text = Albert_Sans({ variable: '--font-albert', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SmartSpace: lampu dan keamanan rumah',
  description: 'Atur lampu dan keamanan rumah dari satu ruangan yang ikut berganti siang dan malam.'
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className={`${display.variable} ${text.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
