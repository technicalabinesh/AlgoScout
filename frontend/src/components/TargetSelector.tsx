import { Target, Layers } from 'lucide-react';
import { TASK_LABELS } from '../utils/recommender';
import type { LanguageMode, TabularProfile } from '../types/dataset';

interface TargetSelectorProps {
  profile: TabularProfile;
  lang: LanguageMode;
  onChangeTarget: (newTarget: string | null) => void;
}

export function TargetSelector({ profile, lang, onChangeTarget }: TargetSelectorProps) {
  const taskMeta = TASK_LABELS[profile.detectedTask];

  return (
    <div className="editorial-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${taskMeta.color} shadow-sm`}>
          <Layers className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {lang === 'ta' ? 'கண்டுபிடிக்கப்பட்ட ML டாஸ்க்' : 'Detected ML Task'}
          </p>
          <p className="text-base font-bold text-[#0A1120]">{lang === 'ta' ? taskMeta.ta : taskMeta.en}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Target className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>{lang === 'ta' ? 'Target Column:' : 'Target Column:'}</span>
        </label>
        <select
          value={profile.suggestedTarget ?? '__none__'}
          onChange={(e) => onChangeTarget(e.target.value === '__none__' ? null : e.target.value)}
          className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0A1120] outline-none transition focus:border-[#2563EB]"
        >
          <option value="__none__">None (Unsupervised Clustering)</option>
          {profile.columns.map((col) => (
            <option key={col.name} value={col.name}>
              {col.name} ({col.type})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
