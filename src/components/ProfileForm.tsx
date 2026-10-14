import { User } from 'lucide-react';
import type { Gender, Goal, UserProfile } from '../types';
import { ACTIVITY_LEVELS, GOALS } from '../utils/health';
import UnitInputs from './UnitInputs';

interface Props {
  profile: UserProfile;
  onChange: (patch: Partial<UserProfile>) => void;
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950';
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400';

export default function ProfileForm({ profile, onChange }: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
        <User className="h-5 w-5 text-indigo-500" /> Your Profile
      </h2>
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
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ gender: g })}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold capitalize transition ${
                    profile.gender === g
                      ? 'bg-white text-indigo-600 shadow dark:bg-slate-800 dark:text-indigo-400'
                      : 'text-slate-500 dark:text-slate-400'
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
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

