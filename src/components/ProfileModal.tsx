import { useEffect, useState } from 'react';
import { User, X } from 'lucide-react';
import type { UserProfile } from '../types';
import ProfileForm from './ProfileForm';

interface Props {
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
}

export default function ProfileModal({ profile, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const cancel = () => {
    setDraft(profile);
    setEditing(false);
  };

  const save = () => {
    onSave(draft);
    setEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Your Profile"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <User className="h-5 w-5 text-indigo-500" /> Your Profile
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <ProfileForm profile={draft} disabled={!editing} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />

        <div className="mt-5 flex justify-end gap-2">
          {editing ? (
            <>
              <button
                onClick={cancel}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button onClick={save} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
                Save
              </button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
