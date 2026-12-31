'use client';

import { useState, useRef, useEffect } from 'react';

interface LocationOption {
  id: string;
  label: string;
  city: string;
  currentAqi: number;
}

interface LocationSelectorProps {
  locations: LocationOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

function aqiBadgeColor(aqi: number): string {
  if (aqi <= 50) return 'bg-green-500';
  if (aqi <= 100) return 'bg-yellow-500';
  if (aqi <= 150) return 'bg-orange-500';
  if (aqi <= 200) return 'bg-red-500';
  if (aqi <= 300) return 'bg-purple-500';
  return 'bg-rose-900';
}

export default function LocationSelector({
  locations,
  selectedId,
  onSelect,
}: LocationSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = locations.find((l) => l.id === selectedId) ?? locations[0];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left shadow-sm transition-all hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={`h-3 w-3 rounded-full ${aqiBadgeColor(selected.currentAqi)}`} />
        <div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {selected.label}
          </div>
          <div className="text-xs text-slate-400">{selected.city}</div>
        </div>
        <svg
          className={`ml-2 h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          className="absolute left-0 top-full z-50 mt-1 w-64 rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800"
          role="listbox"
        >
          {locations.map((loc) => (
            <button
              key={loc.id}
              role="option"
              aria-selected={loc.id === selectedId}
              onClick={() => {
                onSelect(loc.id);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50 ${
                loc.id === selectedId ? 'bg-sky-50 dark:bg-sky-950/20' : ''
              }`}
            >
              <span className={`h-3 w-3 rounded-full ${aqiBadgeColor(loc.currentAqi)}`} />
              <div className="flex-1">
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  {loc.label}
                </div>
                <div className="text-xs text-slate-400">{loc.city}</div>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {loc.currentAqi}
              </span>
            </button>
          ))}

          <div className="border-t border-slate-200 px-4 py-2 dark:border-slate-700">
            <a
              href="/setup"
              className="text-xs font-medium text-sky-500 hover:text-sky-600 dark:text-sky-400"
            >
              + Add location
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
