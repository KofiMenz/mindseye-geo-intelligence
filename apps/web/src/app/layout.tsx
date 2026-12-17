import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MindsEYE Geo Intelligence',
  description:
    'SEE SPACES. UNDERSTAND MOVEMENT. MANAGE INTELLIGENTLY. — Multi-tenant indoor & outdoor geofencing, navigation and location intelligence.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-cloud text-navy-950 antialiased">{children}</body>
    </html>
  );
}
