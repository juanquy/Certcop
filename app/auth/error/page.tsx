'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function AuthErrorPage() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  // Map error codes to user-friendly messages
  const errorMessages: Record<string, string> = {
    default: 'An error occurred during authentication.',
    CredentialsSignin: 'Invalid email or password.',
    SessionRequired: 'You need to be signed in to access this page.',
    AccessDenied: 'You do not have permission to access this resource.',
  };

  const errorMessage = error ? (errorMessages[error] || errorMessages.default) : errorMessages.default;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
            Authentication Error
          </h2>
          <div className="mt-4 bg-red-100 dark:bg-red-900 p-4 rounded-md">
            <p className="text-center text-sm text-red-700 dark:text-red-200">
              {errorMessage}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-center mt-6">
          <Link
            href="/auth/login"
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors mb-4"
          >
            Return to Login
          </Link>
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}