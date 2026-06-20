import type {Metadata} from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'Painel Digital - VW Polo GTS (Simulador Acadêmico)',
  description: 'Simulador acadêmico de painel veicular digital inspirado no Volkswagen Polo GTS com banco de dados local e assistente AI integrado.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body suppressHydrationWarning className="font-sans antialiased text-gray-100 bg-black min-h-screen">
        {children}
      </body>
    </html>
  );
}

