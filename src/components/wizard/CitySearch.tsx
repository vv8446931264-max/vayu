'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  admin1?: string;
}

interface Props {
  value: GeoResult | null;
  onChange: (result: GeoResult) => void;
  placeholder?: string;
}

export function CitySearch({ value, onChange, placeholder = 'Search any city...' }: Props) {
  const [query, setQuery] = useState(value ? `${value.name}, ${value.country}` : '');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en`,
      );
      if (!res.ok) throw new Error('Geocoding failed');
      const data = await res.json();
      setResults(
        (data.results ?? []).map((r: Record<string, unknown>) => ({
          name: r.name as string,
          latitude: r.latitude as number,
          longitude: r.longitude as number,
          country: r.country as string,
          country_code: r.country_code as string,
          admin1: r.admin1 as string | undefined,
        })),
      );
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  function handleInput(val: string) {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 300);
  }

  function handleSelect(result: GeoResult) {
    setQuery(`${result.name}, ${result.country}`);
    setOpen(false);
    onChange(result);
  }

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
        />
        {loading && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {/* Globe icon when not loading */}
        {!loading && (
          <svg
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z" />
          </svg>
        )}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {results.map((r, i) => (
            <li key={`${r.latitude}-${r.longitude}-${i}`}>
              <button
                type="button"
                onClick={() => handleSelect(r)}
                className="w-full text-left px-3 py-2.5 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors text-sm"
              >
                <span className="font-medium text-slate-900 dark:text-white">{r.name}</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {r.admin1 ? `, ${r.admin1}` : ''}, {r.country}
                </span>
                <span className="block text-xs text-slate-400 dark:text-slate-500">
                  {r.latitude.toFixed(2)}°, {r.longitude.toFixed(2)}°
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && results.length === 0 && query.length >= 2 && !loading && (
        <div className="absolute z-20 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg px-3 py-3 text-sm text-slate-500">
          No cities found for &ldquo;{query}&rdquo;
        </div>
      )}

      {value && (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {value.latitude.toFixed(4)}°N, {value.longitude.toFixed(4)}°E — {value.country}
        </p>
      )}
    </div>
  );
}
