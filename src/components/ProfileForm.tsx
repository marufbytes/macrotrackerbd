import type { Gender, Goal, UserProfile } from '../types';
import { ACTIVITY_LEVELS, GOALS } from '../utils/health';
import UnitInputs from './UnitInputs';

interface Props {
  profile: UserProfile;
  disabled?: boolean;
  onChange: (patch: Partial<UserProfile>) => void;
}

const inputCls =
  'w-full rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-2.5 text-sm font-semibold text-[#0F1F1C] focus:border-[#059669] focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-100 dark:focus:border-emerald-500';
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase text-[#4A5D57] dark:text-slate-400';

export default function ProfileForm({ profile, disabled, onChange }: Props) {
  return (
    <fieldset disabled={disabled} className="min-w-0 border-0 p-0 disabled:opacity-70">
      <div className="space-y-4">
        <UnitInputs profile={profile} onChange={onChange} />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Age</label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={profile.age || ''}
              onChange={(e) => onChange({ age: e.target.value === '' ? 0 : Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Gender</label>
            <div className="flex rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] p-1 dark:border-[#1F2D35] dark:bg-[#0E1519]">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ gender: g })}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold capitalize transition ${
                    profile.gender === g
                      ? 'bg-white text-[#059669] shadow-sm dark:bg-[#1A262D] dark:text-emerald-400'
                      : 'text-[#4A5D57] dark:text-slate-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls}>Activity Level</label>
          <select
            value={profile.activityLevel}
            onChange={(e) => onChange({ activityLevel: Number(e.target.value) })}
            className={inputCls}
          >
            {ACTIVITY_LEVELS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label} - {a.desc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelCls}>Weight Goal</label>
          <div className="grid grid-cols-3 gap-2">
            {GOALS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => onChange({ goal: g.value as Goal })}
                className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                  profile.goal === g.value
                    ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-[#DCE7E2] bg-[#F4F8F6] text-[#4A5D57] hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-400 dark:hover:bg-[#1A262D]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </fieldset>
  );
}

