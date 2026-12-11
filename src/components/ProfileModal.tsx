import { useEffect, useState } from 'react';
import { Activity, BadgeCheck, Cake, Flame, Mars, Ruler, Scale, Target, User, Venus, X } from 'lucide-react';
import type { UserProfile } from '../types';
import { ACTIVITY_LEVELS, calcMetrics, getHeightCm, getWeightKg, GOALS } from '../utils/health';
import ProfileForm from './ProfileForm';

interface Props {
  profile: UserProfile;
  name: string;
  email?: string;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
  onChangePassword: () => void;
}

export default function ProfileModal({ profile, name, email, onSave, onClose, onChangePassword }: Props) {
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  const metrics = calcMetrics(profile);
  const goal = GOALS.find((g) => g.value === profile.goal)?.label ?? 'Maintain';
  const activity = ACTIVITY_LEVELS.find((a) => a.value === profile.activityLevel)?.label ?? 'Moderate';
  const closeEdit = () => { setDraft(profile); setEditing(false); };
  const save = () => { onSave(draft); setEditing(false); };
  const details = [
    { Icon: profile.gender === 'male' ? Mars : Venus, label: 'Gender', value: profile.gender === 'male' ? 'Male' : 'Female' },
    { Icon: Cake, label: 'Age', value: `${profile.age} years` },
    { Icon: Activity, label: 'Activity Level', value: activity },
    { Icon: Target, label: 'Weight Goal', value: goal },
    { Icon: Flame, label: 'Daily Target', value: `${metrics.targetCalories} kcal · P ${metrics.macros.protein}g · C ${metrics.macros.carbs}g · F ${metrics.macros.fat}g` },
  ];
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
    <div role="dialog" aria-label="Your Profile" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
      <div className="relative h-32 bg-gradient-to-br from-emerald-500 via-sky-500 to-slate-800 sm:h-40"><div className="absolute inset-0 bg-gradient-to-t from-slate-950/30 to-transparent"/><button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-lg bg-slate-950/20 p-2 text-white hover:bg-slate-950/40"><X className="h-5 w-5"/></button>
        <div className="absolute -bottom-10 left-6 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white text-4xl shadow-lg dark:border-slate-900 dark:bg-slate-800">{email ? (profile.gender === 'male' ? '👨🏻' : '👩🏻') : <User className="h-10 w-10 text-slate-500"/>}</div>
      </div>
      <div className="px-5 pb-6 pt-14 sm:px-7">
        {editing ? <><h2 className="mb-5 text-xl font-extrabold">Edit Profile</h2><ProfileForm profile={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}/><div className="mt-6 flex justify-end gap-2"><button onClick={closeEdit} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700">Cancel</button><button onClick={save} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500">Save Changes</button></div></> : <>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-brand text-2xl font-extrabold tracking-tight">{name || 'Guest'}</h2>{email ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{email}</p> : <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Guest Mode</span>}</div><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><BadgeCheck className="mr-1 inline h-3.5 w-3.5"/>{goal}</span></div>
          <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => { setDraft(profile); setEditing(true); }} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500">Edit Profile</button>{email && <button onClick={onChangePassword} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700">Change Password</button>}</div>
          <div className="mt-6 grid grid-cols-3 gap-2.5">{[{ label: 'Weight', value: `${getWeightKg(profile).toFixed(1)} kg`, Icon: Scale }, { label: 'Height', value: `${Math.round(getHeightCm(profile))} cm`, Icon: Ruler }, { label: 'BMI', value: metrics.bmi.toFixed(1), Icon: Activity, tag: metrics.bmiCategory }].map(({ label, value, Icon, tag }) => <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"><Icon className="mb-2 h-4 w-4 text-emerald-500"/><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-base font-extrabold">{value}</p>{tag && <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">{tag}</p>}</div>)}</div>
          <section className="mt-5 rounded-2xl border border-slate-200 p-4 dark:border-slate-800"><h3 className="mb-3 font-bold">At a Glance</h3><div className="space-y-3">{details.map(({ Icon, label, value }) => <div key={label} className="flex items-center gap-3"><div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"><Icon className="h-4 w-4"/></div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="text-sm font-semibold">{value}</p></div></div>)}</div></section>
        </>}
      </div>
    </div>
  </div>;
}
