import type { HeightUnit, UserProfile, WeightUnit } from '../types';
import { cmToFtIn, ftInToCm, kgToLbs, lbsToKg } from '../utils/conversions';

interface Props {
  profile: UserProfile;
  onChange: (patch: Partial<UserProfile>) => void;
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950';

function Toggle<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-950">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
            value === o.value
              ? 'bg-white text-indigo-600 shadow dark:bg-slate-800 dark:text-indigo-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const toNum = (s: string) => (s === '' ? 0 : Number(s));

export default function UnitInputs({ profile, onChange }: Props) {
  const switchHeight = (unit: HeightUnit) => {
    if (unit === profile.heightUnit) return;
    if (unit === 'ftin') {
      const { ft, inches } = cmToFtIn(profile.heightCm);
      onChange({ heightUnit: unit, heightFt: ft, heightIn: inches });
    } else {
      onChange({ heightUnit: unit, heightCm: Math.round(ftInToCm(profile.heightFt, profile.heightIn)) });
    }
  };

  const switchWeight = (unit: WeightUnit) => {
    if (unit === profile.weightUnit) return;
    const converted = unit === 'lbs' ? kgToLbs(profile.weightValue) : lbsToKg(profile.weightValue);
    onChange({ weightUnit: unit, weightValue: Math.round(converted * 10) / 10 });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Height</label>
          <Toggle
            value={profile.heightUnit}
            onChange={switchHeight}
            options={[
              { value: 'cm', label: 'cm' },
              { value: 'ftin', label: 'ft + in' },
            ]}
          />
        </div>
        {profile.heightUnit === 'cm' ? (
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={profile.heightCm || ''}
            onChange={(e) => onChange({ heightCm: toNum(e.target.value) })}
            className={inputCls}
            aria-label="Height in centimetres"
          />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={profile.heightFt || ''}
                onChange={(e) => onChange({ heightFt: toNum(e.target.value) })}
                className={`${inputCls} pr-8`}
                aria-label="Feet"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">ft</span>
            </div>
            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={11}
                value={profile.heightIn || ''}
                onChange={(e) => onChange({ heightIn: toNum(e.target.value) })}
                className={`${inputCls} pr-8`}
                aria-label="Inches"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">in</span>
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Weight</label>
          <Toggle
            value={profile.weightUnit}
            onChange={switchWeight}
            options={[
              { value: 'kg', label: 'kg' },
              { value: 'lbs', label: 'lbs' },
            ]}
          />
        </div>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.1"
          value={profile.weightValue || ''}
          onChange={(e) => onChange({ weightValue: toNum(e.target.value) })}
          className={inputCls}
          aria-label={`Weight in ${profile.weightUnit}`}
        />
      </div>
    </div>
  );
}
