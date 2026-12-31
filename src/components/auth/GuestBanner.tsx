'use client';

import { useAuth } from './AuthProvider';
import Link from 'next/link';

export function GuestBanner() {
  const { isGuest } = useAuth();

  if (!isGuest) return null;

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-center text-sm">
      <span className="text-amber-800 dark:text-amber-200">
        Guest mode — your data won&apos;t be saved.{' '}
        <Link
          href="/auth"
          className="font-medium underline hover:text-amber-900 dark:hover:text-amber-100"
        >
          Sign up to keep your dashboard
        </Link>
      </span>
    </div>
  );
}
