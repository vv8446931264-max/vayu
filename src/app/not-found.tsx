import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-white">
      <div className="text-center">
        <div className="mb-4 text-6xl">🌬️</div>
        <h1 className="mb-2 text-3xl font-bold">Page Not Found</h1>
        <p className="mb-6 text-slate-400">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link
          href="/dashboard"
          className="rounded-lg bg-sky-600 px-6 py-2 font-medium text-white hover:bg-sky-500"
        >
          Go to Dashboard
        </Link>
      </div>
    </main>
  );
}
