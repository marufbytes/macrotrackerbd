import { useEffect } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ChefHat,
  FileDown,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
  Utensils,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Props {
  onClose: () => void;
}

interface FeatureItem {
  title: string;
  points: string[];
  Icon: LucideIcon;
  color: string;
}

const FEATURES: FeatureItem[] = [
  {
    title: 'Bangladeshi & Multilingual Food Database',
    Icon: Utensils,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    points: [
      'Curated everyday Bangladeshi dishes (Steamed Rice / ভাত, Ruti, Dal, Rui Mach, Biryani, Khichuri, etc.) with English & Bangla names and category filters.',
      'Dynamic gram/ml portion scaling, preset multipliers (0.5x, 1x, 1.5x, 2x), and multi-item batch logging (Add to Meal (N)).',
    ],
  },
  {
    title: 'Multi-Model AI Meal Logger (Text & Photo)',
    Icon: Sparkles,
    color: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400',
    points: [
      'Natural-language Banglish and English text parsing (e.g., "2 cup bhaat, 1 piece rui mach, r dal") and food plate photo recognition.',
      'Powered by a resilient Gemini → Groq → OpenRouter fallback pipeline with per-user rate limiting.',
    ],
  },
  {
    title: 'AI Remaining-Macro Meal Planner ("Suggest Meal")',
    Icon: ChefHat,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    points: [
      'Real-time Bangladeshi meal recommendations tailored to your remaining daily calories, protein, carbs, and fat.',
      'One-click + Log Meal insertion straight into your Meal Log.',
    ],
  },
  {
    title: 'Custom Food Builder, Saved Recipes & Daily Shortcuts',
    Icon: BookOpen,
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    points: [
      'Create and save custom homemade or packaged foods with exact nutrition values (stored in Neon PostgreSQL for users and localStorage for guests).',
      'Quick access to My Recipes, one-click Copy Yesterday, and Clear Day controls.',
    ],
  },
  {
    title: 'Automated Health, Macro & Hydration Calculators',
    Icon: Activity,
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    points: [
      'Real-time BMI, BMR (Mifflin-St Jeor), TDEE, and personalized daily calorie & macro targets for Lose Fat, Maintain, or Lean Bulk.',
      'Interactive Water Intake tracker (+250 ml, +500 ml, -, Reset) synced with a personalized daily hydration goal.',
    ],
  },
  {
    title: '30-Day Interactive Analytics & Auto Weight Sync',
    Icon: BarChart3,
    color: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400',
    points: [
      'Interactive Recharts dashboards tracking 30-Day Calories vs. Target, Average Macros (g/day), Weight Trend, BMI Trend, and BMR Trend.',
      'Automatic daily weight syncing from your profile across active days plus daily logging streak tracking',
    ],
  },
  {
    title: '30-Day Report Export (CSV & Print-Ready PDF)',
    Icon: FileDown,
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400',
    points: [
      'One-click Download CSV (macrotracker-bd-report.csv) for spreadsheet analysis.',
      'Print / Save PDF report featuring a branded header, personal health summary, and 30-day breakdown table.',
    ],
  },
  {
    title: 'Social-Style Profile & Interactive Photo Cropper',
    Icon: UserRound,
    color: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400',
    points: [
      'Dedicated Profile View ("At a Glance" health card, gender-based avatars, quick stats) separate from Edit Profile, persisting permanently across midnight.',
      'Custom Profile Avatar & Cover Photo upload with an interactive drag-to-reposition & zoom crop modal and HTML5 Canvas compression.',
    ],
  },
  {
    title: 'Secure Authentication & Account Management',
    Icon: ShieldCheck,
    color: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
    points: [
      'JWT authentication, 6-digit Email OTP verification, Forgot Password reset, and authenticated in-app Change Password.',
      'Complete Reset All Logs and password-verified Delete Account controls.',
    ],
  },
  {
    title: 'Instant Guest Demo Mode, User Guide & Dark/Light PWA',
    Icon: Smartphone,
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    points: [
      'One-click "Explore with Demo Data" mode loading 10 days of realistic Bangladeshi meals, water logs, and progressive weight/BMI/BMR trends without signing up.',
      'First-time login User Guide onboarding, persistent Dark/Light Mode, and installable offline-capable PWA.',
    ],
  },
];

export default function AboutModal({ onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B1114]/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="About MacroTracker BD"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#D5E0DB] bg-white text-[#0F1F1C] shadow-2xl dark:border-[#223139] dark:bg-[#131C21] dark:text-slate-100 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#D5E0DB] px-5 py-4 dark:border-[#223139]">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="MacroTracker BD"
              className="h-10 w-10 rounded-xl bg-white object-cover p-0.5 shadow-sm"
            />
            <div>
              <h2 className="text-lg font-bold leading-tight">About MacroTracker BD</h2>
              <p className="text-xs text-[#4A5D57] dark:text-slate-400">
                Bangladeshi nutrition, calorie &amp; macro tracker
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#4A5D57] transition hover:bg-[#F4F8F6] dark:text-slate-400 dark:hover:bg-[#1A262D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-5 py-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <p className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-sm leading-relaxed text-[#065F46] dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-slate-300">
            <strong className="font-semibold text-[#0F1F1C] dark:text-white">MacroTracker BD</strong> is a full-stack
            Bangladeshi nutrition, calorie, and macro tracking web application and installable PWA built for everyday
            local diets, AI-assisted logging, automated health analytics, and goal tracking.
          </p>

          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#4A5D57] dark:text-slate-400">
              Complete Feature Set
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FEATURES.map(({ title, points, Icon, color }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-[#DCE7E2] bg-[#F4F8F6] p-3.5 dark:border-[#1F2D35] dark:bg-[#0E1519]"
                >
                  <div className="mb-2 flex items-center gap-2.5">
                    <div className={`shrink-0 rounded-lg p-1.5 ${color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <h4 className="text-xs font-bold leading-snug text-[#0F1F1C] dark:text-slate-100">{title}</h4>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[#4A5D57] dark:text-slate-400">
                    {points.map((point) => (
                      <li key={point} className="flex gap-1.5">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#059669]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#D5E0DB] px-5 py-3.5 dark:border-[#223139]">
          <button
            onClick={onClose}
            className="rounded-xl bg-[#059669] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#047857]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
