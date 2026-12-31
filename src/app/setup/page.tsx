'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { WizardStep } from '@/components/wizard/WizardStep';
import { CitySearch } from '@/components/wizard/CitySearch';

// ── Types ───────────────────────────────────────────────────────────────
interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  admin1?: string;
}

interface MemberForm {
  name: string;
  age: string;
  conditions: string[];
}

type CookingFuel = 'LPG' | 'ELECTRIC' | 'BIOMASS' | 'KEROSENE' | 'COAL' | 'NONE';
type HeatingFuel = 'GAS' | 'ELECTRIC' | 'WOOD' | 'COAL' | 'KEROSENE' | 'NONE';

interface HouseholdData {
  name: string;
  city: GeoResult | null;
  members: MemberForm[];
  cookingFuel: CookingFuel;
  heatingFuel: HeatingFuel;
  hasAirPurifier: boolean;
  purifierCadr: string;
  roomSizeSqm: string;
  alertChannels: ('PUSH' | 'EMAIL' | 'SMS')[];
}

const INITIAL: HouseholdData = {
  name: '',
  city: null,
  members: [{ name: '', age: '', conditions: [] }],
  cookingFuel: 'LPG',
  heatingFuel: 'NONE',
  hasAirPurifier: false,
  purifierCadr: '',
  roomSizeSqm: '25',
  alertChannels: ['PUSH'],
};

const CONDITIONS = [
  'Asthma',
  'COPD',
  'Heart disease',
  'Pregnant',
  'Elderly (65+)',
  'Child (< 12)',
  'Infant (< 2)',
  'Allergies',
  'Diabetes',
];

const COOKING_FUELS: { value: CookingFuel; label: string }[] = [
  { value: 'LPG', label: 'LPG / Natural Gas' },
  { value: 'ELECTRIC', label: 'Electric / Induction' },
  { value: 'BIOMASS', label: 'Biomass / Wood / Dung' },
  { value: 'KEROSENE', label: 'Kerosene' },
  { value: 'COAL', label: 'Coal' },
  { value: 'NONE', label: 'No cooking at home' },
];

const HEATING_FUELS: { value: HeatingFuel; label: string }[] = [
  { value: 'NONE', label: 'No heating / Not needed' },
  { value: 'GAS', label: 'Gas' },
  { value: 'ELECTRIC', label: 'Electric' },
  { value: 'WOOD', label: 'Wood / Fireplace' },
  { value: 'COAL', label: 'Coal' },
  { value: 'KEROSENE', label: 'Kerosene' },
];

// ── Helpers ─────────────────────────────────────────────────────────────
function ChipSelect<T extends string>({
  options,
  selected,
  onChange,
  multi = false,
}: {
  options: { value: T; label: string }[];
  selected: T | T[];
  onChange: (val: T | T[]) => void;
  multi?: boolean;
}) {
  const isSelected = (v: T) =>
    multi ? (selected as T[]).includes(v) : selected === v;

  function toggle(v: T) {
    if (multi) {
      const arr = selected as T[];
      onChange(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
    } else {
      onChange(v);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => toggle(o.value)}
          className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
            isSelected(o.value)
              ? 'bg-sky-500 text-white border-sky-500'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-sky-400'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ── Main Setup Page ─────────────────────────────────────────────────────
export default function SetupPage() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<HouseholdData>(INITIAL);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const { user, isGuest, isLoading } = useAuth();

  // Redirect unauthenticated users
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/auth');
    }
  }, [isLoading, user, router]);

  // For guests, seed with demo defaults
  useEffect(() => {
    if (isGuest && !data.name) {
      setData((d) => ({
        ...d,
        name: 'Demo Family',
        city: {
          name: 'New Delhi',
          latitude: 28.6139,
          longitude: 77.209,
          country: 'India',
          country_code: 'IN',
          admin1: 'Delhi',
        },
        members: [
          { name: 'You', age: '30', conditions: [] },
          { name: 'Child', age: '5', conditions: ['Child (< 12)'] },
        ],
      }));
    }
  }, [isGuest, data.name]);

  const update = useCallback(
    <K extends keyof HouseholdData>(key: K, val: HouseholdData[K]) => {
      setData((d) => ({ ...d, [key]: val }));
    },
    [],
  );

  const addMember = useCallback(() => {
    setData((d) => ({
      ...d,
      members: [...d.members, { name: '', age: '', conditions: [] }],
    }));
  }, []);

  const updateMember = useCallback(
    (idx: number, field: keyof MemberForm, val: string | string[]) => {
      setData((d) => ({
        ...d,
        members: d.members.map((m, i) => (i === idx ? { ...m, [field]: val } : m)),
      }));
    },
    [],
  );

  const removeMember = useCallback((idx: number) => {
    setData((d) => ({
      ...d,
      members: d.members.filter((_, i) => i !== idx),
    }));
  }, []);

  async function handleFinish() {
    setSaving(true);
    try {
      // In production: save to DynamoDB via Amplify Data
      // For now: store in localStorage for demo
      localStorage.setItem('vayu-household', JSON.stringify(data));
      router.push('/dashboard');
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-50 to-white dark:from-slate-900 dark:to-slate-950">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  const TOTAL = 6;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white dark:from-slate-900 dark:to-slate-950 px-4 py-8">
      {/* Guest hint */}
      {isGuest && step === 1 && (
        <div className="max-w-lg mx-auto mb-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Guest mode — we&apos;ve filled in demo data for Delhi. Change it or just hit Next to explore.
        </div>
      )}

      {/* Step 1: Household name */}
      {step === 1 && (
        <WizardStep
          step={1}
          totalSteps={TOTAL}
          title="Name your household"
          subtitle="This is how your family appears on the dashboard"
          onNext={() => setStep(2)}
          nextDisabled={!data.name.trim()}
        >
          <input
            type="text"
            value={data.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="e.g. The Sharma Family"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
            autoFocus
          />
        </WizardStep>
      )}

      {/* Step 2: Location */}
      {step === 2 && (
        <WizardStep
          step={2}
          totalSteps={TOTAL}
          title="Where does your family live?"
          subtitle="We'll monitor air quality for this location 24/7"
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
          nextDisabled={!data.city}
        >
          <CitySearch
            value={data.city}
            onChange={(city) => update('city', city)}
            placeholder="Search any city worldwide..."
          />
        </WizardStep>
      )}

      {/* Step 3: Family members */}
      {step === 3 && (
        <WizardStep
          step={3}
          totalSteps={TOTAL}
          title="Who lives with you?"
          subtitle="We'll personalize health risks for each member"
          onBack={() => setStep(2)}
          onNext={() => setStep(4)}
          nextDisabled={data.members.length === 0 || !data.members[0].name.trim()}
        >
          <div className="space-y-4">
            {data.members.map((m, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Member {idx + 1}
                  </span>
                  {data.members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMember(idx)}
                      className="text-xs text-red-500 hover:text-red-700 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Name"
                    value={m.name}
                    onChange={(e) => updateMember(idx, 'name', e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                  <input
                    type="number"
                    placeholder="Age"
                    min={0}
                    max={120}
                    value={m.age}
                    onChange={(e) => updateMember(idx, 'age', e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Health conditions (optional)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CONDITIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          const conds = m.conditions.includes(c)
                            ? m.conditions.filter((x) => x !== c)
                            : [...m.conditions, c];
                          updateMember(idx, 'conditions', conds);
                        }}
                        className={`px-2 py-1 rounded-full text-xs font-medium border transition-all ${
                          m.conditions.includes(c)
                            ? 'bg-sky-500 text-white border-sky-500'
                            : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:border-sky-400'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addMember}
              className="w-full py-2.5 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 text-sm text-slate-500 dark:text-slate-400 hover:border-sky-400 hover:text-sky-600 transition-all"
            >
              + Add another member
            </button>
          </div>
        </WizardStep>
      )}

      {/* Step 4: Indoor environment */}
      {step === 4 && (
        <WizardStep
          step={4}
          totalSteps={TOTAL}
          title="Your indoor environment"
          subtitle="This helps our indoor air quality model calculate your exposure"
          onBack={() => setStep(3)}
          onNext={() => setStep(5)}
        >
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Cooking fuel
              </label>
              <ChipSelect
                options={COOKING_FUELS}
                selected={data.cookingFuel}
                onChange={(v) => update('cookingFuel', v as CookingFuel)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Heating fuel
              </label>
              <ChipSelect
                options={HEATING_FUELS}
                selected={data.heatingFuel}
                onChange={(v) => update('heatingFuel', v as HeatingFuel)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Room size (m²)
              </label>
              <input
                type="number"
                min={5}
                max={200}
                value={data.roomSizeSqm}
                onChange={(e) => update('roomSizeSqm', e.target.value)}
                className="w-32 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
              />
              <span className="ml-2 text-xs text-slate-400">avg room ≈ 15–30 m²</span>
            </div>
          </div>
        </WizardStep>
      )}

      {/* Step 5: Air purifier */}
      {step === 5 && (
        <WizardStep
          step={5}
          totalSteps={TOTAL}
          title="Do you have an air purifier?"
          subtitle="If yes, we'll factor it into your indoor air quality estimate"
          onBack={() => setStep(4)}
          onNext={() => setStep(6)}
        >
          <div className="space-y-4">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => update('hasAirPurifier', true)}
                className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                  data.hasAirPurifier
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-sky-300'
                }`}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => {
                  update('hasAirPurifier', false);
                  update('purifierCadr', '');
                }}
                className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                  !data.hasAirPurifier
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-sky-300'
                }`}
              >
                No
              </button>
            </div>

            {data.hasAirPurifier && (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  CADR (Clean Air Delivery Rate)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={50}
                    max={1000}
                    value={data.purifierCadr}
                    onChange={(e) => update('purifierCadr', e.target.value)}
                    placeholder="e.g. 300"
                    className="w-32 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                  <span className="text-sm text-slate-500">m³/hr</span>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Check your purifier&apos;s manual or box. Common: Mi Air 3 = 380, Coway = 303, Dyson = 290.
                  Leave blank if unsure — we&apos;ll estimate.
                </p>
              </div>
            )}
          </div>
        </WizardStep>
      )}

      {/* Step 6: Alerts */}
      {step === 6 && (
        <WizardStep
          step={6}
          totalSteps={TOTAL}
          title="How should we alert you?"
          subtitle="Get notified when air quality changes affect your family"
          onBack={() => setStep(5)}
          onNext={handleFinish}
          nextLabel="Finish Setup"
          loading={saving}
          nextDisabled={data.alertChannels.length === 0}
        >
          <div className="space-y-4">
            <ChipSelect
              options={[
                { value: 'PUSH' as const, label: 'Push notification' },
                { value: 'EMAIL' as const, label: 'Email' },
                { value: 'SMS' as const, label: 'SMS' },
              ]}
              selected={data.alertChannels}
              onChange={(v) => update('alertChannels', v as ('PUSH' | 'EMAIL' | 'SMS')[])}
              multi
            />

            {/* Summary preview */}
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 mt-6">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Setup summary
              </h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Household</dt>
                  <dd className="text-slate-900 dark:text-white font-medium">{data.name || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Location</dt>
                  <dd className="text-slate-900 dark:text-white font-medium">
                    {data.city ? `${data.city.name}, ${data.city.country}` : '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Members</dt>
                  <dd className="text-slate-900 dark:text-white font-medium">{data.members.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Cooking</dt>
                  <dd className="text-slate-900 dark:text-white font-medium">
                    {COOKING_FUELS.find((f) => f.value === data.cookingFuel)?.label}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Purifier</dt>
                  <dd className="text-slate-900 dark:text-white font-medium">
                    {data.hasAirPurifier
                      ? data.purifierCadr
                        ? `Yes, CADR ${data.purifierCadr}`
                        : 'Yes (auto-estimate)'
                      : 'No'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </WizardStep>
      )}
    </div>
  );
}
