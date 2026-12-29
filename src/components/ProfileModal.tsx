import { useEffect, useRef, useState } from 'react';
import { Activity, BadgeCheck, Cake, Camera, Flame, Mars, Ruler, Scale, Target, UserRound, Venus, X } from 'lucide-react';
import type { UserProfile } from '../types';
import { ACTIVITY_LEVELS, calcMetrics, getHeightCm, getWeightKg, GOALS } from '../utils/health';
import ProfileForm from './ProfileForm';
import PhotoCropModal from './PhotoCropModal';

const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface Props {
  profile: UserProfile;
  name: string;
  email?: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  onPhotoChange: (kind: 'avatarUrl' | 'coverUrl', value: string | null) => Promise<void>;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
  onChangePassword: () => void;
  onResetLogs: () => Promise<void>;
  onDeleteAccount: (currentPassword: string) => Promise<void>;
  onClearLocalData: () => Promise<void>;
}

export default function ProfileModal({ profile, name, email, avatarUrl, coverUrl, onPhotoChange, onSave, onClose, onChangePassword, onResetLogs, onDeleteAccount, onClearLocalData }: Props) {
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [avatar, setAvatar] = useState(avatarUrl);
  const [cover, setCover] = useState(coverUrl);
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ kind: 'avatarUrl' | 'coverUrl'; file: File } | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'delete' | 'clear-local' | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const avatarInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingPhoto) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose, pendingPhoto]);
  useEffect(() => setAvatar(avatarUrl), [avatarUrl]);
  useEffect(() => setCover(coverUrl), [coverUrl]);

  const metrics = calcMetrics(profile);
  const goal = GOALS.find((g) => g.value === profile.goal)?.label ?? 'Maintain';
  const activity = ACTIVITY_LEVELS.find((a) => a.value === profile.activityLevel)?.label ?? 'Moderate';
  const closeEdit = () => { setDraft(profile); setEditing(false); };
  const save = () => { onSave(draft); setEditing(false); };
  const choosePhoto = (kind: 'avatarUrl' | 'coverUrl', file?: File) => {
    if (!file) return;
    setPhotoError('');
    if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
      setPhotoError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    setPendingPhoto({ kind, file });
  };
  const saveCroppedPhoto = async (dataUrl: string) => {
    if (!pendingPhoto) return;
    const { kind } = pendingPhoto;
    setPhotoBusy(true);
    try {
      await onPhotoChange(kind, dataUrl);
      if (kind === 'avatarUrl') setAvatar(dataUrl); else setCover(dataUrl);
      setPendingPhoto(null);
    } finally {
      setPhotoBusy(false);
    }
  };
  const removePhoto = async (kind: 'avatarUrl' | 'coverUrl') => {
    setPhotoError('');
    if (kind === 'avatarUrl') setAvatar(null); else setCover(null);
    try { await onPhotoChange(kind, null); }
    catch (error) { setPhotoError(error instanceof Error ? error.message : 'Could not remove this photo.'); }
  };
  const runDataAction = async () => {
    setActionError('');
    setActionBusy(true);
    try {
      if (confirmAction === 'reset') await onResetLogs();
      else if (confirmAction === 'delete') await onDeleteAccount(confirmPassword);
      else if (confirmAction === 'clear-local') await onClearLocalData();
      setConfirmAction(null);
      setConfirmPassword('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not complete this action.');
    } finally { setActionBusy(false); }
  };
  const details = [
    { Icon: profile.gender === 'male' ? Mars : Venus, label: 'Gender', value: profile.gender === 'male' ? 'Male' : 'Female' },
    { Icon: Cake, label: 'Age', value: `${profile.age} years` },
    { Icon: Activity, label: 'Activity Level', value: activity },
    { Icon: Target, label: 'Weight Goal', value: goal },
    { Icon: Flame, label: 'Daily Target', value: `${metrics.targetCalories} kcal · P ${metrics.macros.protein}g · C ${metrics.macros.carbs}g · F ${metrics.macros.fat}g` },
  ];

  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1114]/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
    <div role="dialog" aria-label="Your Profile" onClick={(e) => e.stopPropagation()} className="w-full max-w-xl overflow-hidden rounded-t-2xl border border-[#D5E0DB] bg-white text-[#0F1F1C] shadow-2xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100 sm:rounded-2xl">
      <div className="max-h-[90vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      <div className={`relative h-32 bg-cover bg-center sm:h-40 ${cover ? '' : 'bg-gradient-to-br from-emerald-600 via-teal-600 to-[#0F1F1C]'}`} style={cover ? { backgroundImage: `url(${cover})` } : undefined}>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1114]/35 to-transparent" />
        <button onClick={() => coverInput.current?.click()} disabled={photoBusy} aria-label="Change cover photo" className="absolute bottom-3 right-3 rounded-full border border-white/40 bg-[#0B1114]/45 p-2 text-white shadow transition hover:bg-[#0B1114]/70 disabled:opacity-60"><Camera className="h-4 w-4" /></button>
        {cover && <button onClick={() => void removePhoto('coverUrl')} aria-label="Remove cover photo" className="absolute bottom-3 right-14 rounded-full bg-[#0B1114]/45 p-2 text-white hover:bg-[#0B1114]/70"><X className="h-4 w-4" /></button>}
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-lg bg-[#0B1114]/30 p-2 text-white hover:bg-[#0B1114]/50"><X className="h-5 w-5" /></button>
        <div className="absolute -bottom-10 left-6 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-white shadow-lg dark:border-[#131C21] dark:bg-[#0E1519]">
          {avatar ? <img src={avatar} alt="Profile avatar" className="h-full w-full rounded-full object-cover" /> : <UserRound className={`h-10 w-10 ${profile.gender === 'male' ? 'text-teal-600 dark:text-teal-400' : 'text-rose-500 dark:text-rose-400'}`} />}
          <button onClick={() => avatarInput.current?.click()} disabled={photoBusy} aria-label="Change avatar" className="absolute -bottom-1 -right-1 rounded-full border-2 border-white bg-[#059669] p-1.5 text-white shadow dark:border-[#131C21]"><Camera className="h-3 w-3" /></button>
          {avatar && <button onClick={() => void removePhoto('avatarUrl')} aria-label="Remove avatar" className="absolute -bottom-1 -left-1 rounded-full border-2 border-white bg-[#4A5D57] p-1.5 text-white shadow dark:border-[#131C21]"><X className="h-3 w-3" /></button>}
        </div>
        <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={(e) => { choosePhoto('avatarUrl', e.target.files?.[0]); e.target.value = ''; }} />
        <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(e) => { choosePhoto('coverUrl', e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <div className="px-5 pb-6 pt-14 sm:px-7">
        {photoError && <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{photoError}</p>}
        {editing ? <>
          <h2 className="mb-5 text-xl font-extrabold">Edit Profile</h2>
          <ProfileForm profile={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />
          <div className="mt-6 flex justify-end gap-2"><button onClick={closeEdit} className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-4 py-2.5 text-sm font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]">Cancel</button><button onClick={save} className="rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#047857]">Save Changes</button></div>
        </> : <>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-brand text-2xl font-extrabold tracking-tight">{name || 'Guest'}</h2>{email ? <p className="mt-1 text-sm text-[#4A5D57] dark:text-slate-400">{email}</p> : <span className="mt-2 inline-flex rounded-full bg-[#E2EBE7] px-2.5 py-1 text-xs font-bold text-[#4A5D57] dark:bg-[#1F2D35] dark:text-slate-300">Guest Mode</span>}</div><span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46] dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300"><BadgeCheck className="mr-1 inline h-3.5 w-3.5" />{goal}</span></div>
          <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => { setDraft(profile); setEditing(true); }} className="rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#047857]">Edit Profile</button>{email && <button onClick={onChangePassword} className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-4 py-2.5 text-sm font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300 dark:hover:bg-[#1A262D]">Change Password</button>}</div>
          <div className="mt-6 grid grid-cols-3 gap-2.5">{[{ label: 'Weight', value: `${getWeightKg(profile).toFixed(1)} kg`, Icon: Scale }, { label: 'Height', value: `${Math.round(getHeightCm(profile))} cm`, Icon: Ruler }, { label: 'BMI', value: metrics.bmi.toFixed(1), Icon: Activity, tag: metrics.bmiCategory }].map(({ label, value, Icon, tag }) => <div key={label} className="rounded-2xl border border-[#DCE7E2] bg-[#F4F8F6] p-3 dark:border-[#1F2D35] dark:bg-[#0E1519]"><Icon className="mb-2 h-4 w-4 text-[#059669] dark:text-emerald-400" /><p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5D57] dark:text-slate-400">{label}</p><p className="mt-1 text-base font-extrabold">{value}</p>{tag && <p className="text-[10px] font-semibold text-[#059669] dark:text-emerald-400">{tag}</p>}</div>)}</div>
          <section className="mt-5 rounded-2xl border border-[#DCE7E2] bg-[#F4F8F6]/60 p-4 dark:border-[#1F2D35] dark:bg-[#0E1519]/60"><h3 className="mb-3 font-bold">At a Glance</h3><div className="space-y-3">{details.map(({ Icon, label, value }) => <div key={label} className="flex items-center gap-3"><div className="rounded-lg bg-[#ECFDF5] p-2 text-[#059669] dark:bg-emerald-500/10 dark:text-emerald-400"><Icon className="h-4 w-4" /></div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5D57] dark:text-slate-400">{label}</p><p className="text-sm font-semibold">{value}</p></div></div>)}</div></section>
          <section className="mt-5 rounded-2xl border border-[#DCE7E2] bg-[#F4F8F6]/60 p-4 dark:border-[#1F2D35] dark:bg-[#0E1519]/60"><h3 className="font-bold">Data &amp; Account</h3>{email ? <><p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">Manage your saved logs or permanently remove this account.</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => { setActionError(''); setConfirmAction('reset'); }} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10">Reset All Logs</button><button onClick={() => { setActionError(''); setConfirmAction('delete'); }} className="rounded-lg border border-rose-300 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10">Delete Account</button></div></> : <><p className="mt-1 text-xs text-[#4A5D57] dark:text-slate-400">Clear guest profile, meal, demo, and custom-food data stored on this device.</p><button onClick={() => { setActionError(''); setConfirmAction('clear-local'); }} className="mt-3 rounded-lg border border-rose-300 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10">Clear Local Data</button></>}</section>
        </>}
      </div>
      </div>
    </div>
    {pendingPhoto && (
      <PhotoCropModal
        file={pendingPhoto.file}
        kind={pendingPhoto.kind}
        onSave={saveCroppedPhoto}
        onCancel={() => setPendingPhoto(null)}
      />
    )}
    {confirmAction && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0B1114]/65 p-4" onClick={(event) => { event.stopPropagation(); if (!actionBusy) setConfirmAction(null); }}><div role="alertdialog" aria-modal="true" onClick={(event) => event.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-[#D5E0DB] bg-white p-5 text-[#0F1F1C] shadow-2xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100"><h3 className="text-lg font-bold">{confirmAction === 'reset' ? 'Reset all logs?' : confirmAction === 'delete' ? 'Delete your account?' : 'Clear local data?'}</h3><p className="mt-2 text-sm text-[#4A5D57] dark:text-slate-400">{confirmAction === 'reset' ? 'This permanently removes all meal, water, and weight history. Your profile and custom foods stay.' : confirmAction === 'delete' ? 'This permanently deletes your account and all associated data. This cannot be undone.' : 'This clears guest profile, logs, demo data, photos, and custom foods from this device.'}</p>{confirmAction === 'delete' && <label className="mt-4 block text-xs font-semibold text-[#4A5D57] dark:text-slate-400">Current password<input type="password" autoComplete="current-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-2.5 text-sm text-[#0F1F1C] focus:border-rose-500 focus:outline-none dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-white"/></label>}{actionError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{actionError}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={() => { setConfirmAction(null); setConfirmPassword(''); }} disabled={actionBusy} className="rounded-xl border border-[#DCE7E2] bg-[#F4F8F6] px-3 py-2 text-sm font-semibold text-[#4A5D57] dark:border-[#1F2D35] dark:bg-[#0E1519] dark:text-slate-300">Cancel</button><button onClick={() => void runDataAction()} disabled={actionBusy || (confirmAction === 'delete' && !confirmPassword)} className={`rounded-xl px-3 py-2 text-sm font-bold text-white disabled:opacity-50 ${confirmAction === 'delete' || confirmAction === 'clear-local' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-amber-600 hover:bg-amber-500'}`}>{actionBusy ? 'Working…' : confirmAction === 'reset' ? 'Reset Logs' : confirmAction === 'delete' ? 'Delete Account' : 'Clear Local Data'}</button></div></div></div>}
  </div>;
}
