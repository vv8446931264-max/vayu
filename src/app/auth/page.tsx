'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SignInForm } from '@/components/auth/SignInForm';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { useAuth } from '@/components/auth/AuthProvider';

export default function AuthPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const { isAuthenticated, isLoading, continueAsGuest } = useAuth();
  const router = useRouter();

  function handleGuest() {
    continueAsGuest();
    router.push('/dashboard');
  }

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/setup');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-50 to-white dark:from-slate-900 dark:to-slate-950">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-50 to-white dark:from-slate-900 dark:to-slate-950 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-500 text-white text-2xl font-bold mb-3">
            V
          </div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Vayu</h1>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          {mode === 'signin' ? (
            <SignInForm onSwitchToSignUp={() => setMode('signup')} />
          ) : (
            <SignUpForm onSwitchToSignIn={() => setMode('signin')} />
          )}
        </div>

        <button
          onClick={handleGuest}
          className="mt-4 w-full rounded-xl border-2 border-dashed border-slate-300 py-3 text-sm font-medium text-slate-500 transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-slate-600 dark:text-slate-400 dark:hover:border-sky-500 dark:hover:text-sky-400"
        >
          Continue as Guest (no sign-up needed)
        </button>

        <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">
          Powered by AWS Amplify + Bedrock
        </p>
      </div>
    </div>
  );
}
