import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Mark The Date — server',
  description: 'The server half of Mark The Date: sessions, an encrypted vault, reminders and the review console.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: '#FDF8F4',
          color: '#1D1613',
          font: '16px/1.65 Georgia, "Times New Roman", serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
