import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'Sentinel OS — Network Intelligence Dashboard',
  icons: {
    icon: "/logo.png",
  },
  description:
    'A cybersecurity-grade IP intelligence dashboard. Geo-locate, threat-score, and footprint any IP or domain in real time.',
  keywords: ['IP tracker', 'OSINT', 'threat intelligence', 'network dashboard', 'cybersecurity'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="antialiased bg-[#060a0f]">{children}</body>
    </html>
  );
}
