import { Flame, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import type { AuthUser } from '../services/api';

interface Props {
  isDark: boolean;
  onToggleTheme: () => void;
  user: AuthUser | null;
  onLoginClick: () => void;
  onLogout: () => void;
  streak?: number;
  demoMode?: boolean;
}

const btn =
  'flex items-center gap-1.5 rounded-xl border border-[#CFDCD6] bg-[#F4F8F6] px-3 py-2 text-xs font-semibold text-[#4A5D57] transition hover:bg-[#E2EBE7] hover:text-[#0F1F1C] dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-300 dark:hover:bg-[#1A262D]';

export default function Header({ isDark, onToggleTheme, user, onLoginClick, onLogout, streak = 0, demoMode = false }: Props) {
  return (
    <header className="print-hidden sticky top-0 z-30 border-b border-[#D6E2DD] bg-white/90 backdrop-blur-md transition-colors duration-300 dark:border-[#223139] dark:bg-[#0B1114]/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <img
            src="/pwa-192x192.png"
            alt="MacroTracker BD"
            className="h-10 w-10 rounded-xl bg-white object-cover p-0.5 shadow-sm"
          />
          <div>
            <h1 className="text-lg font-bold leading-tight tracking-tight sm:text-xl">MacroTracker BD</h1>
            <p className="hidden text-xs text-[#4A5D57] dark:text-slate-400 sm:block">Bangladeshi meal and macro tracker</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(user || demoMode) && <span title={`${streak}-day logging streak${demoMode ? ' in demo data' : ''}`} className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold ${streak > 0 ? 'border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400' : 'border-transparent bg-[#E2EBE7] text-[#4A5D57] dark:bg-[#131C21] dark:text-slate-500'}`}><Flame className="h-4 w-4" /> {streak}<span className="hidden sm:inline">{streak === 1 ? 'day' : 'days'}</span></span>}
          {user ? (
            <>
              <span className="hidden max-w-[10rem] truncate text-sm font-semibold text-[#0F1F1C] dark:text-slate-200 sm:inline">
                {user.name}
              </span>
              <button onClick={onLogout} className={btn}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <button
              onClick={onLoginClick}
              className="flex items-center gap-1.5 rounded-xl bg-[#059669] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#047857]"
            >
              <LogIn className="h-4 w-4" />
              <span>Log In</span>
            </button>
          )}
          <button
            onClick={onToggleTheme}
            aria-label="Toggle dark mode"
            className="rounded-xl border border-[#CFDCD6] bg-[#F4F8F6] p-2 text-[#4A5D57] transition hover:bg-[#E2EBE7] hover:text-[#0F1F1C] dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-300 dark:hover:bg-[#1A262D]"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
