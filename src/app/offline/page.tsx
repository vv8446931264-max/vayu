'use client';

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-white">
      <div className="text-center">
        <div className="mb-4 text-6xl">🌬️</div>
        <h1 className="mb-2 text-2xl font-bold">You&apos;re Offline</h1>
        <p className="mb-6 text-slate-400">
          Vayu needs an internet connection to fetch live air quality data.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-sky-600 px-6 py-2 font-medium text-white hover:bg-sky-500"
        >
          Retry
        </button>
      </div>
    </main>
  );
}
