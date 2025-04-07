import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { SessionProvider } from '@/components/auth/SessionProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'CertCop - Certificate Management',
  description: 'Certificate monitoring and management system for busy system administrators',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <head>
        <meta name="Cache-Control" content="no-cache, no-store, must-revalidate" />
        <meta name="Pragma" content="no-cache" />
        <meta name="Expires" content="0" />
        <link rel="stylesheet" href="/custom-styles.css" />
        <script src="/clear-image-cache.js" async defer></script>
        <script src="/register-sw.js" async defer></script>
        <script dangerouslySetInnerHTML={{
          __html: `
            (function() {
              // Apply dark mode immediately to prevent flash
              document.documentElement.classList.add('dark');
              if (typeof document.body !== 'undefined') {
                document.body.classList.add('dark:bg-gray-900');
              }
              
              // Default to dark theme unless explicitly set to light
              try {
                const savedTheme = localStorage.getItem('theme');
                if (savedTheme === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.body.classList.remove('dark:bg-gray-900');
                }
                
                // Add listener for logout events to clear caches
                window.addEventListener('beforeunload', function(e) {
                  if (window.location.pathname.includes('/auth/logout')) {
                    // Clear caches on logout
                    if ('caches' in window) {
                      caches.keys().then(function(names) {
                        for (let name of names) {
                          caches.delete(name);
                        }
                      });
                    }
                    
                    // Clear storage
                    localStorage.removeItem('certcop_image_timestamp');
                    sessionStorage.setItem('certcop_logging_out', 'true');
                  }
                });
              } catch (e) {
                // Ignore localStorage errors during SSR
                console.log('Theme initialization error (safe to ignore):', e);
              }
            })();
          `
        }} />
      </head>
      <body className={`${inter.className} dark:bg-gray-900`} suppressHydrationWarning>
        <SessionProvider>
          <ThemeProvider>
            <Toaster position="bottom-right" />
            {children}
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}