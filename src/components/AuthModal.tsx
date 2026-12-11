import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { api } from '../services/api';
import type { AuthUser } from '../services/api';

interface Props {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onExploreDemo: () => void;
}

type Mode = 'login' | 'signup' | 'forgot';

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950';
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400';
const smallBtn =
  'shrink-0 rounded-xl border border-slate-200 bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';

export default function AuthModal({ open, onClose, onAuthenticated, onExploreDemo }: Props) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Always reopen with the password hidden
  useEffect(() => {
    if (!open) setShowPassword(false);
  }, [open]);

  if (!open) return null;

  const switchMode = (m: Mode) => {
    setMode(m);
    setShowPassword(false);
    setOtp('');
    setPassword('');
    setConfirmPassword('');
    setCodeSent(false);
    setError('');
    setInfo('');
  };

  /** Runs an async action with shared busy/error handling. */
  const run = async (action: () => Promise<void>) => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      if (mode === 'signup') await api.sendSignupOtp(email);
      else await api.forgotPassword(email);
      setCodeSent(true);
      setInfo(`We sent a 6-digit code to ${email}. It expires in 10 minutes.`);
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'forgot' && !codeSent) return sendCode();
    return run(async () => {
      if (mode === 'forgot') {
        if (password !== confirmPassword) { setError('Passwords do not match'); return; }
        await api.resetPassword(email, otp, password, confirmPassword);
        switchMode('login');
        setInfo('Password updated. You can log in now.');
        return;
      }
      if (mode === 'signup' && password !== confirmPassword) { setError('Passwords do not match'); return; }
      const res = mode === 'signup' ? await api.signup(name, email, password, otp, confirmPassword) : await api.login(email, password);
      setPassword('');
      onAuthenticated(res.token, res.user);
    });
  };

  const title = { login: 'Welcome back', signup: 'Create account', forgot: 'Reset password' }[mode];
  const submitLabel = { login: 'Log In', signup: 'Create Account', forgot: codeSent ? 'Reset Password' : 'Send Code' }[mode];
  const showOtp = mode === 'signup' || (mode === 'forgot' && codeSent);
  const showPasswordField = mode !== 'forgot' || codeSent;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {mode !== 'forgot' && (
          <div className="mb-4 flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${
                  mode === m
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {m === 'login' ? 'Log In' : 'Sign Up'}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className={labelCls}>Name</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </div>
          )}

          <div>
            <label className={labelCls}>Email</label>
            <div className="flex gap-2">
              <input
                type="email"
                className={inputCls}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={mode === 'forgot' && codeSent}
                required
              />
              {mode === 'signup' && (
                <button type="button" onClick={sendCode} disabled={busy || !email} className={smallBtn}>
                  {codeSent ? 'Resend' : 'Send Code'}
                </button>
              )}
            </div>
          </div>

          {showOtp && (
            <div>
              <label className={labelCls}>6-digit code</label>
              <input
                className={`${inputCls} tracking-[0.4em]`}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                pattern="\d{6}"
                required
              />
            </div>
          )}

          {showPasswordField && (
            <div>
              <label className={labelCls}>{mode === 'forgot' ? 'New password' : 'Password'}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`${inputCls} pr-10`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={mode === 'login' ? undefined : 6}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {(mode === 'signup' || (mode === 'forgot' && codeSent)) && <div><label className={labelCls}>{mode === 'forgot' ? 'Confirm new password' : 'Confirm password'}</label><div className="relative"><input type={showConfirmPassword ? 'text' : 'password'} className={`${inputCls} pr-10`} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={6} required/><button type="button" onClick={() => setShowConfirmPassword((s) => !s)} aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showConfirmPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</button></div></div>}

          {mode === 'login' && (
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Forgot password?
            </button>
          )}

          {info && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              {info}
            </p>
          )}
          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitLabel}
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:underline dark:text-slate-400"
            >
              Back to login
            </button>
          )}
        </form>

        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center dark:border-emerald-500/20 dark:bg-emerald-500/5">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Preview full charts &amp; meal logs without signing up</p>
          <button type="button" onClick={onExploreDemo} className="mt-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-500">Explore with Demo Data</button>
        </div>
        <p className="mt-3 text-center text-[11px] text-slate-500 dark:text-slate-400">Guest data stays on this device.</p>
      </div>
    </div>
  );
}
