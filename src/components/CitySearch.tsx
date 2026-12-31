"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { searchCity, countryFlag, type CityResult } from "@/lib/geocode";

interface CitySearchProps {
  onSelect: (city: CityResult) => void;
}

export default function CitySearch({ onSelect }: CitySearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ref = useRef<HTMLDivElement>(null);

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const r = await searchCity(q);
    setResults(r);
    setOpen(r.length > 0);
    setLoading(false);
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => doSearch(val), 300);
  };

  const handleSelect = (city: CityResult) => {
    setQuery(`${city.name}, ${city.country}`);
    setOpen(false);
    onSelect(city);
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Search any city..."
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:ring-blue-800"
      />
      {loading && (
        <div className="absolute right-3 top-3.5 h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      )}
      {open && results.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {results.map((city, i) => (
            <li key={`${city.lat}-${city.lng}-${i}`}>
              <button
                onClick={() => handleSelect(city)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <span className="text-lg">{countryFlag(city.countryCode)}</span>
                <div>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {city.name}
                  </span>
                  {city.admin1 && (
                    <span className="text-slate-400">, {city.admin1}</span>
                  )}
                  <span className="ml-1 text-slate-400">— {city.country}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
