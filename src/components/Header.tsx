import { Flame, LogIn, LogOut, Moon, Sun, Target, RotateCcw } from 'lucide-react';
import type { AuthUser } from '../services/api';

interface Props {
  isDark: boolean;
  onToggleTheme: () => void;
  onResetDay: () => void;
  user: AuthUser | null;
  onLoginClick: () => void;
  onLogout: () => void;
  streak?: number;
}

const btn =
  'flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

export default function Header({ isDark, onToggleTheme, onResetDay, user, onLoginClick, onLogout, streak = 0 }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-2 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight tracking-tight sm:text-xl">MacroTracker BD</h1>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">Bangladeshi meal and macro tracker</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span
                title={streak > 0 ? `${streak}-day logging streak` : 'Log a meal today to start a streak'}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold ${
                  streak > 0
                    ? 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                }`}
              >
                <Flame className="h-4 w-4" /> {streak}
                <span className="hidden sm:inline">{streak === 1 ? 'day' : 'days'}</span>
              </span>
              <span className="hidden max-w-[10rem] truncate text-sm font-semibold text-slate-700 dark:text-slate-200 sm:inline">
                {user.name}
              </span>
              <button onClick={onLogout} className={`${btn} hover:bg-slate-200 dark:hover:bg-slate-700`}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <button
              onClick={onLoginClick}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Log In</span>
            </button>
          )}
          <button
            onClick={onResetDay}
            className={`${btn} hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400`}
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">{user ? 'Clear Day' : 'New Day'}</span>
          </button>
          <button
            onClick={onToggleTheme}
            aria-label="Toggle dark mode"
            className="rounded-xl border border-slate-200 bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
