"use client";

import { useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { checkAuth } = useAuth();
  // Only handle the callback once. Clearing the address below changes
  // searchParams, which would otherwise run this effect again.
  const handledRef = useRef(false);

  useEffect(() => {
    const handleCallback = async () => {
      if (handledRef.current) return;
      handledRef.current = true;

      const token = searchParams.get('token');
      const error = searchParams.get('error');

      // Take the token and error out of the address straight away,
      // so the token is never kept in the browser history.
      window.history.replaceState(null, '', window.location.pathname);

      // The sign-in page shows its own fixed message for this code;
      // the raw error text from the server is never passed on.
      const signInWithError = '/sign-in?error=google_login_failed';

      if (token) {
        try {
          localStorage.setItem('auth_token', token);
          await checkAuth();

          // Always redirect to home (simplest approach)
          setTimeout(() => {
            router.replace('/');
          }, 500);

        } catch (err) {
          console.error('Error during auth callback:', err);
          router.replace(signInWithError);
        }
      } else if (error) {
        console.error('Google sign-in failed');
        router.replace(signInWithError);
      } else {
        router.replace(signInWithError);
      }
    };

    const timer = setTimeout(handleCallback, 100);
    return () => clearTimeout(timer);
  }, [searchParams, router, checkAuth]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">Processing authentication...</h2>
        <p className="text-gray-600">Please wait while we sign you in.</p>
        <div className="mt-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        </div>
      </div>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Loading...</h2>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        </div>
      </div>
    }>
      <AuthCallbackContent />
    </Suspense>
  );
}