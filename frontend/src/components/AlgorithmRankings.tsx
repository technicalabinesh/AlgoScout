import { Trophy, Code2, Zap, Eye, Check, X, SlidersHorizontal, BarChart3 } from 'lucide-react';
import type { AlgorithmRecommendation, LanguageMode } from '../types/dataset';

interface AlgorithmRankingsProps {
  recommendations: AlgorithmRecommendation[];
  lang: LanguageMode;
  selectedAlgoId: string;
  onSelectForCode: (algo: AlgorithmRecommendation) => void;
}

const BADGE_STYLES: Record<string, string> = {
  'Best Pick': 'bg-[#0A1120] text-white',
  'State of the Art': 'bg-[#2563EB] text-white',
  'High Accuracy': 'bg-blue-50 text-blue-700 border border-blue-200',
  'Great Baseline': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Fast & Light': 'bg-slate-100 text-slate-700 border border-slate-200',
};

export function AlgorithmRankings({
  recommendations,
  lang,
  selectedAlgoId,
  onSelectForCode,
}: AlgorithmRankingsProps) {
  return (
    <div className="space-y-4">
      {recommendations.map((algo, idx) => {
        const isTop = idx === 0;
        const isSelected = algo.id === selectedAlgoId;
        const filledDots = Math.round((algo.fitScore / 100) * 10);

        return (
          <div
            key={algo.id}
            className={`relative overflow-hidden rounded-[22px] p-5 transition-all sm:p-6 ${
              isTop
                ? 'bg-[#0A1120] text-white shadow-xl shadow-slate-900/15'
                : isSelected
                  ? 'editorial-card border-[#2563EB]/50'
                  : 'editorial-card hover:border-slate-300'
            }`}
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      isTop ? 'bg-white text-[#0A1120]' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <h3 className={`text-lg font-bold tracking-tight ${isTop ? 'text-white' : 'text-[#0A1120]'}`}>
                    {algo.name}
                  </h3>
                  {algo.badge && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        isTop ? 'bg-[#2563EB] text-white' : BADGE_STYLES[algo.badge] ?? 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {algo.badge === 'Best Pick' && <Trophy className="h-3 w-3" />}
                      {algo.badge}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                      isTop ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {algo.library}
                  </span>
                </div>

                <p className={`mt-1 text-xs font-medium ${isTop ? 'text-slate-400' : 'text-slate-500'}`}>
                  {algo.family} · {algo.dataSizeFit}
                </p>

                <p className={`mt-3 text-sm leading-relaxed ${isTop ? 'text-slate-200' : 'text-slate-700'}`}>
                  {lang === 'ta' ? algo.summaryTa : algo.summary}
                </p>

                {/* Why it fits */}
                <div
                  className={`mt-4 rounded-2xl p-4 ${
                    isTop ? 'border border-white/10 bg-white/5' : 'border border-slate-200/80 bg-[#F6F7F9]'
                  }`}
                >
                  <p className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${isTop ? 'text-blue-300' : 'text-[#2563EB]'}`}>
                    {lang === 'ta' ? 'ஏன் இந்த அல்காரிதம் உங்க டேட்டாக்கு செட் ஆகும்?' : 'Why this algorithm fits your dataset'}
                  </p>
                  <ul className="space-y-1.5">
                    {(lang === 'ta' ? algo.whyItFitsTa : algo.whyItFits).map((reason, i) => (
                      <li key={i} className={`flex items-start gap-2 text-xs ${isTop ? 'text-slate-200' : 'text-slate-700'}`}>
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${isTop ? 'bg-blue-400' : 'bg-[#2563EB]'}`} />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Pros / Cons */}
                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    {algo.pros.map((p, i) => (
                      <div key={i} className={`flex items-center gap-1.5 text-xs ${isTop ? 'text-emerald-300' : 'text-emerald-700'}`}>
                        <Check className="h-3.5 w-3.5 shrink-0" />
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {algo.cons.map((c, i) => (
                      <div key={i} className={`flex items-center gap-1.5 text-xs ${isTop ? 'text-rose-300/90' : 'text-rose-600'}`}>
                        <X className="h-3.5 w-3.5 shrink-0" />
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hyperparams & Metrics */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${isTop ? 'text-slate-400' : 'text-slate-500'}`}>
                    <SlidersHorizontal className="h-3 w-3" /> Tune:
                  </span>
                  {algo.keyHyperparams.map((hp) => (
                    <span
                      key={hp.name}
                      title={hp.tip}
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                        isTop
                          ? 'border border-white/15 bg-white/10 text-blue-200'
                          : 'border border-slate-200 bg-slate-50 text-[#0A1120]'
                      }`}
                    >
                      {hp.name}={hp.value}
                    </span>
                  ))}
                  <span className={`ml-auto inline-flex items-center gap-1 text-[11px] font-semibold ${isTop ? 'text-slate-300' : 'text-slate-500'}`}>
                    <BarChart3 className={`h-3 w-3 ${isTop ? 'text-blue-400' : 'text-[#2563EB]'}`} />
                    {algo.metricsToWatch.join(' · ')}
                  </span>
                </div>
              </div>

              {/* Right Fit Score with signature dot-matrix bar */}
              <div
                className={`flex shrink-0 flex-row items-center justify-between gap-4 border-t pt-4 lg:w-48 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0 ${
                  isTop ? 'border-white/10' : 'border-slate-200'
                }`}
              >
                <div className="lg:text-right">
                  <p className={`text-[10px] font-bold uppercase tracking-wider ${isTop ? 'text-slate-400' : 'text-slate-400'}`}>
                    {lang === 'ta' ? 'Match Score' : 'Fit Score'}
                  </p>
                  <p className={`text-4xl font-bold tracking-tight ${isTop ? 'text-white' : 'text-[#0A1120]'}`}>
                    {algo.fitScore}%
                  </p>
                  {/* Signature blue dot-matrix indicator */}
                  <div className="mt-2 flex items-center gap-1 lg:justify-end">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-full ${
                          i < filledDots
                            ? 'bg-[#2563EB]'
                            : isTop
                              ? 'bg-white/15'
                              : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className={`flex flex-col gap-1 text-[11px] lg:items-end ${isTop ? 'text-slate-300' : 'text-slate-500'}`}>
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3 w-3 text-[#2563EB]" /> {algo.speed}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3 text-emerald-500" /> {algo.interpretability} interpret.
                  </span>
                </div>

                <button
                  onClick={() => onSelectForCode(algo)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                    isTop
                      ? 'bg-white text-[#0A1120] hover:bg-blue-50'
                      : 'bg-[#0A1120] text-white hover:bg-[#2563EB]'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>{lang === 'ta' ? 'Python Code' : 'Get Code'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
