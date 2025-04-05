import Link from 'next/link';
import { redirect } from 'next/navigation';
 
export default function NotFound() {
  // Redirect to static landing page to avoid errors
  redirect('/static-landing.html');
  
  // This code will never execute due to the redirect,
  // but is kept as a fallback in case the redirect fails
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-md text-center">
        <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">404</h2>
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Page Not Found</h3>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/"
            className="px-6 py-3 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors"
          >
            Return Home
          </Link>
          <Link
            href="/contact"
            className="px-6 py-3 rounded-md border border-gray-300 text-gray-700 dark:text-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}