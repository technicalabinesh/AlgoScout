import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Database,
  Rows3,
  Columns3,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { DatasetProfile, LanguageMode } from '../types/dataset';

interface OverviewPanelProps {
  profile: DatasetProfile;
  lang: LanguageMode;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function OverviewPanel({ profile, lang }: OverviewPanelProps) {
  const healthColor =
    profile.healthScore >= 85
      ? 'text-emerald-600 stroke-emerald-500'
      : profile.healthScore >= 65
        ? 'text-amber-600 stroke-amber-500'
        : 'text-rose-600 stroke-rose-500';

  const kpis =
    profile.modality === 'tabular'
      ? [
          { label: lang === 'ta' ? 'மொத்த Rows' : 'Rows', value: profile.rowCount.toLocaleString(), icon: Rows3 },
          { label: lang === 'ta' ? 'Columns' : 'Columns', value: String(profile.colCount), icon: Columns3 },
          { label: lang === 'ta' ? 'Missing டேட்டா' : 'Missing Cells', value: `${profile.missingCellPct}%`, icon: Database },
          { label: lang === 'ta' ? 'Duplicates' : 'Duplicates', value: String(profile.duplicateRows), icon: Sparkles },
        ]
      : profile.modality === 'image'
        ? [
            { label: lang === 'ta' ? 'மொத்த Images' : 'Total Images', value: String(profile.totalImages), icon: ImageIcon },
            { label: lang === 'ta' ? 'Classes' : 'Classes', value: String(profile.uniqueClasses.filter((c) => c !== 'Unlabeled').length || 'Unlabeled'), icon: Columns3 },
            { label: lang === 'ta' ? 'சராசரி Size' : 'Avg Resolution', value: `${profile.avgWidth}×${profile.avgHeight}`, icon: Rows3 },
            { label: lang === 'ta' ? 'Dataset Size' : 'Total Size', value: formatBytes(profile.totalSizeBytes), icon: Database },
          ]
        : [
            { label: lang === 'ta' ? 'Documents' : 'Documents', value: profile.documentCount.toLocaleString(), icon: FileText },
            { label: lang === 'ta' ? 'மொத்த Words' : 'Total Words', value: profile.totalWords.toLocaleString(), icon: Rows3 },
            { label: lang === 'ta' ? 'Vocabulary' : 'Vocabulary Size', value: profile.vocabularySize.toLocaleString(), icon: Columns3 },
            { label: lang === 'ta' ? 'Avg Length' : 'Avg Words/Doc', value: String(profile.avgWordsPerDoc), icon: Sparkles },
          ];

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (profile.healthScore / 100) * circumference;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="editorial-card rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <Icon className="h-4 w-4 text-[#2563EB]" />
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#0A1120]">{kpi.value}</p>
            </div>
          );
        })}

        <div className="editorial-card col-span-2 flex items-center justify-between rounded-2xl p-4 lg:col-span-1">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>{lang === 'ta' ? 'Data Health' : 'Health Score'}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {profile.healthScore >= 85
                ? lang === 'ta' ? 'சூப்பர் quality!' : 'Model-ready'
                : profile.healthScore >= 65
                  ? lang === 'ta' ? 'கொஞ்சம் clean பண்ணுங்க' : 'Light cleanup'
                  : lang === 'ta' ? 'Cleanup முக்கியம்' : 'Prep carefully'}
            </p>
          </div>
          <div className="relative flex h-20 w-20 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="7" />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className={`${healthColor} transition-all duration-700`}
              />
            </svg>
            <span className={`absolute text-lg font-extrabold ${healthColor.split(' ')[0]}`}>{profile.healthScore}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-[#0A1120]">
              {lang === 'ta' ? 'கண்டுபிடிக்கப்பட்ட Data Alerts' : 'Diagnostic Insights & Alerts'}
            </h3>
          </div>
          <div className="space-y-2.5">
            {profile.warnings.map((w, i) => {
              const cls =
                w.severity === 'high'
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : w.severity === 'medium'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : w.severity === 'good'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-blue-200 bg-blue-50 text-blue-900';
              return (
                <div key={i} className={`rounded-xl border p-3.5 ${cls}`}>
                  <p className="text-xs font-bold">{lang === 'ta' ? w.titleTa : w.title}</p>
                  <p className="mt-0.5 text-[11px] opacity-85">{lang === 'ta' ? w.detailTa : w.detail}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#0A1120]">
              {lang === 'ta' ? 'Train பண்றதுக்கு முன்னாடி செய்ய வேண்டியவை' : 'Recommended Preprocessing Checklist'}
            </h3>
          </div>
          <div className="space-y-2.5">
            {profile.preprocessingSteps.map((s, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    s.priority === 'critical'
                      ? 'text-rose-500'
                      : s.priority === 'recommended'
                        ? 'text-[#2563EB]'
                        : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-semibold text-[#0A1120]">{lang === 'ta' ? s.stepTa : s.step}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        s.priority === 'critical'
                          ? 'bg-rose-100 text-rose-700'
                          : s.priority === 'recommended'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {s.priority}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{lang === 'ta' ? s.reasonTa : s.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
