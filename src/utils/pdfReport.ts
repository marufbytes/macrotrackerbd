import type { ProgressData } from '../services/api';

export interface ReportProfile {
  name: string;
  age: number;
  gender: string;
  heightCm: number;
  weightKg: number;
  bmi: number;
  bmr: number;
  tdee: number;
  goal: string;
  targetCalories: number;
  macroTargets: { protein: number; carbs: number; fat: number };
}

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

/** Builds and downloads a clean 30-day PDF report. jsPDF is loaded on demand to keep the main bundle small. */
export async function exportReportPdf(data: ProgressData, profile: ReportProfile): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  let y = M;

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);

  const ensure = (h: number) => {
    if (y + h > H - M) {
      doc.addPage();
      y = M;
    }
  };
  const heading = (text: string) => {
    ensure(34);
    y += 10;
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(79, 70, 229);
    doc.text(text, M, y);
    y += 6;
    doc.setDrawColor(226, 232, 240).line(M, y, W - M, y);
    y += 16;
    doc.setTextColor(30, 41, 59);
  };
  const row = (label: string, value: string) => {
    ensure(18);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(100, 116, 139);
    doc.text(label, M, y);
    doc.setFont('helvetica', 'bold').setTextColor(15, 23, 42);
    doc.text(value, M + 170, y);
    y += 16;
  };

  // Title
  doc.setFont('helvetica', 'bold').setFontSize(20).setTextColor(15, 23, 42);
  doc.text('MacroTracker BD', M, y);
  y += 20;
  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(100, 116, 139);
  doc.text(`30-Day Nutrition Report  |  ${keyOf(start)} to ${keyOf(end)}`, M, y);
  y += 8;

  // Profile
  heading('Profile');
  row('Name', profile.name || '-');
  row('Age / Gender', `${profile.age} / ${profile.gender}`);
  row('Height / Weight', `${Math.round(profile.heightCm)} cm / ${Math.round(profile.weightKg * 10) / 10} kg`);
  row('Goal', profile.goal);
  row('Daily calorie target', `${Math.round(profile.targetCalories)} kcal`);

  // Averages (days with logged meals only)
  const logged = data.daily.filter((d) => d.calories > 0);
  heading('30-Day Averages (logged days only)');
  row('Days logged', `${logged.length} of 30`);
  if (logged.length > 0) {
    const t = profile.macroTargets;
    row('Calories', `${avg(logged.map((d) => d.calories))} kcal  (target ${Math.round(profile.targetCalories)})`);
    row('Protein', `${avg(logged.map((d) => d.protein))} g  (target ${Math.round(t.protein)})`);
    row('Carbs', `${avg(logged.map((d) => d.carbs))} g  (target ${Math.round(t.carbs)})`);
    row('Fat', `${avg(logged.map((d) => d.fat))} g  (target ${Math.round(t.fat)})`);
    const water = avg(logged.map((d) => d.waterMl));
    if (water > 0) row('Water', `${water} ml`);
  } else {
    row('Note', 'No meals logged in this period.');
  }

  // Weight
  heading('Weight Change');
  if (data.weights.length >= 1) {
    const first = data.weights[0];
    const last = data.weights[data.weights.length - 1];
    const diff = Math.round((last.weightKg - first.weightKg) * 10) / 10;
    row('Start', `${first.weightKg} kg (${first.date})`);
    row('Latest', `${last.weightKg} kg (${last.date})`);
    row('Change', data.weights.length > 1 ? `${diff > 0 ? '+' : ''}${diff} kg` : 'Only one entry');
  } else {
    row('Note', 'No weight entries in this period.');
  }

  // Daily table
  heading('Daily Log');
  const cols = [M, M + 110, M + 200, M + 280, M + 360, M + 440];
  const head = () => {
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(100, 116, 139);
    ['Date', 'Calories', 'Protein g', 'Carbs g', 'Fat g', 'Water ml'].forEach((h, i) => doc.text(h, cols[i], y));
    y += 14;
  };
  head();
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(30, 41, 59);
  if (data.daily.length === 0) {
    doc.text('No data', M, y);
  }
  for (const d of data.daily) {
    if (y + 14 > H - M) {
      doc.addPage();
      y = M;
      head();
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(30, 41, 59);
    }
    [d.date, String(d.calories), String(d.protein), String(d.carbs), String(d.fat), String(d.waterMl)].forEach((v, i) =>
      doc.text(v, cols[i], y),
    );
    y += 14;
  }

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(148, 163, 184);
    doc.text(`Generated ${keyOf(new Date())} - Estimates only, not medical advice.   Page ${p}/${pages}`, M, H - 24);
  }

  doc.save(`macrotracker-30day-report-${keyOf(end)}.pdf`);
}
