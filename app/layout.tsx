import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './api/auth/[...nextauth]/options';
import { SessionProvider } from '@/components/auth/SessionProvider';
import { ThemeProvider } from '@/components/layout/ThemeProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'CertCop - Certificate Management',
  description: 'Certificate monitoring and management system for busy system administrators',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="stylesheet" href="/custom-styles.css" />
        <script src="/clear-image-cache.js" async defer></script>
        <script dangerouslySetInnerHTML={{
          __html: `
            (function() {
              // Apply dark mode immediately to prevent flash
              document.documentElement.classList.add('dark');
              document.body.classList.add('dark:bg-gray-900');
              
              // Default to dark theme unless explicitly set to light
              const savedTheme = localStorage.getItem('theme');
              if (savedTheme === 'light') {
                document.documentElement.classList.remove('dark');
                document.body.classList.remove('dark:bg-gray-900');
              }
            })();
          `
        }} />
      </head>
      <body className={`${inter.className} dark:bg-gray-900`}>
        <SessionProvider session={session}>
          <ThemeProvider>
            <Toaster position="bottom-right" />
            {children}
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}