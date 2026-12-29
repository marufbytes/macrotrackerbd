import { LogIn, X } from 'lucide-react';

interface Props {
  onLogin: () => void;
  onClose: () => void;
}

export default function GuestPrompt({ onLogin, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1114]/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#D5E0DB] bg-white p-6 text-[#0F1F1C] shadow-xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">Login to save and track your health</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#4A5D57] transition hover:bg-[#F4F8F6] dark:text-slate-400 dark:hover:bg-[#1A262D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[#4A5D57] dark:text-slate-400">
          As a guest your meals are only kept until you close or refresh this page.
        </p>
        <button
          onClick={onLogin}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] py-2.5 text-sm font-bold text-white transition hover:bg-[#047857]"
        >
          <LogIn className="h-4 w-4" /> Login
        </button>
      </div>
    </div>
  );
}
