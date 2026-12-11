import { useEffect } from 'react';
import { BarChart3, BookOpen, Droplets, ShieldCheck, UserRound, Utensils, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Props {
  onClose: () => void;
}

interface GuideStep {
  num: number;
  title: string;
  Icon: LucideIcon;
  color: string;
  points: { lead: string; text: string }[];
}

const STEPS: GuideStep[] = [
  {
    num: 1,
    title: 'Set Up Your Profile & Custom Photos',
    Icon: UserRound,
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    points: [
      {
        lead: 'Body metrics & goals:',
        text: 'Open Profile → Edit Profile to set your Height, Weight, Age, Gender, Activity Level, and Weight Goal (Lose Fat, Maintain, or Lean Bulk)—your BMI, BMR, TDEE, macro split, and water goal calculate automatically and stay saved permanently.',
      },
      {
        lead: 'Avatar & Cover Banner:',
        text: 'Tap the camera icons on your Profile Avatar or Cover Banner to upload a photo, drag/zoom to frame it, and save.',
      },
    ],
  },
  {
    num: 2,
    title: 'Log Meals in 3 Easy Ways',
    Icon: Utensils,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    points: [
      {
        lead: 'Local Bangladeshi Database:',
        text: 'Search local dishes, adjust portions (0.5x–2x or exact grams/ml), tap + to select multiple items, and tap Add to Meal (N).',
      },
      {
        lead: 'Quick Add with AI (Text & Photo):',
        text: 'Type what you ate in Banglish/English or snap/upload a photo of your plate for automatic macro detection.',
      },
      {
        lead: 'Custom Foods, Recipes & Shortcuts:',
        text: "Create your own foods in the + Custom Food tab, reuse saved dishes from My Recipes, or duplicate the previous day's log with Copy Yesterday.",
      },
    ],
  },
  {
    num: 3,
    title: 'Get AI Meal Suggestions & Track Hydration',
    Icon: Droplets,
    color: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    points: [
      {
        lead: 'Suggest Meal:',
        text: 'Tap "Suggest Meal" in the Meal Log to generate 3 Bangladeshi meal ideas matching your remaining daily calories and protein, and log any suggestion in one click.',
      },
      {
        lead: 'Daily water tracking:',
        text: 'Log water throughout the day using +250 ml and +500 ml buttons against your daily hydration target.',
      },
    ],
  },
  {
    num: 4,
    title: 'Track 30-Day Trends & Export Reports',
    Icon: BarChart3,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    points: [
      {
        lead: 'Progress analytics & streaks:',
        text: 'Open the Progress tab to inspect 30-day charts for Calories, Macros, Weight, BMI, and BMR (your profile weight syncs automatically on active days) and maintain your daily streak.',
      },
      {
        lead: 'CSV & PDF export:',
        text: 'Use Download CSV or Print / Save PDF to export your 30-day nutrition and weight report.',
      },
    ],
  },
  {
    num: 5,
    title: 'Account Security, Guest Demo Mode & App Install',
    Icon: ShieldCheck,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    points: [
      {
        lead: 'Security & data controls:',
        text: 'Update your password anytime from Profile → Change Password using email OTP verification, or manage your data under Data & Account (Reset All Logs / Delete Account).',
      },
      {
        lead: 'Guest Demo & PWA install:',
        text: 'Visitors without an account can tap "Explore with Demo Data" to preview full charts and logs immediately, or install MacroTracker BD as an app from the browser menu.',
      },
    ],
  },
];

export default function UserGuideModal({ onClose }: Props) {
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="User Guide"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight">Quick Start Guide</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Everything you need to get the most out of MacroTracker BD
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {STEPS.map(({ num, title, Icon, color, points }) => (
            <section
              key={num}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="mb-2.5 flex items-center gap-2.5">
                <div className={`rounded-xl p-2 ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold">
                  <span className="mr-1.5 text-indigo-600 dark:text-indigo-400">{num}.</span>
                  {title}
                </h3>
              </div>
              <ul className="space-y-1.5 pl-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {points.map((pt) => (
                  <li key={pt.lead} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>
                      <strong className="font-semibold text-slate-800 dark:text-slate-100">{pt.lead}</strong> {pt.text}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex items-center justify-end border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <button
            onClick={onClose}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
          >
            Got It, Let&apos;s Start
          </button>
        </div>
      </div>
    </div>
  );
}
