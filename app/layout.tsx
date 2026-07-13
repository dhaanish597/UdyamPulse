import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'UdyamPulse — Financial Health Card for MSMEs',
  description:
    'Turn alternate data (GST, UPI, EPFO, TReDS) into an explainable 0–100 Financial Health Score for credit-invisible MSMEs. Built for IDBI Innovate 2026.',
  openGraph: {
    title: 'UdyamPulse — Financial Health Card for MSMEs',
    description: 'Explainable credit scoring for India\'s credit-invisible MSMEs.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans bg-neutral-50 text-neutral-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
