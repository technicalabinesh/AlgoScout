import { useState } from 'react';
import {
  Play,
  Loader2,
  Trophy,
  Download,
  ServerOff,
  BarChart3,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { LanguageMode, LiveTrainingResponse, TabularProfile } from '../types/dataset';

interface LiveArenaProps {
  profile: TabularProfile;
  sourceFile: File | null;
  backendOnline: boolean;
  lang: LanguageMode;
}

export function LiveArena({ profile, sourceFile, backendOnline, lang }: LiveArenaProps) {
  const [training, setTraining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LiveTrainingResponse | null>(null);

  const runLiveTraining = async () => {
    if (!sourceFile) return;
    setTraining(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', sourceFile);
      if (profile.suggestedTarget) {
        formData.append('target', profile.suggestedTarget);
      }
      const taskParam =
        profile.detectedTask === 'classification_binary' || profile.detectedTask === 'classification_multiclass'
          ? 'classification'
          : profile.detectedTask === 'nlp_classification'
            ? 'nlp_classification'
            : profile.detectedTask === 'regression'
              ? 'regression'
              : profile.detectedTask === 'clustering'
                ? 'clustering'
                : 'auto';
      formData.append('task', taskParam);
      formData.append('cv_folds', '5');

      const res = await fetch('/api/train', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? 'Live training failed');
      setResult(data as LiveTrainingResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach FastAPI backend.');
    } finally {
      setTraining(false);
    }
  };

  if (!backendOnline) {
    return (
      <div className="editorial-card rounded-[22px] p-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <ServerOff className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold text-[#0A1120]">
          {lang === 'ta' ? 'Live AutoML Backend இன்னும் ஸ்டார்ட் ஆகல' : 'Live Training Backend Not Running'}
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
          {lang === 'ta'
            ? 'Browser mode-ல எல்லா recommendations & code கிடைக்கும். Real scikit-learn models இங்கேயே train பண்ண:'
            : 'All analysis, recommendations, and Python starter code work in the browser. To train real scikit-learn models right here, run:'}
        </p>
        <div className="mx-auto mt-4 max-w-md rounded-xl bg-[#0A1120] px-4 py-3 font-mono text-xs text-blue-300">
          python -m uvicorn backend.main:app --reload --port 8000
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[22px] bg-[#0A1120] p-6 text-white shadow-xl shadow-slate-900/10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold">
            {lang === 'ta' ? 'Live AutoML Model Arena (Real scikit-learn)' : 'Live AutoML Model Arena'}
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            {lang === 'ta'
              ? 'உங்க டேட்டால 5–8 real ML algorithms-ஐ இப்பவே Cross-Validation போட்டு train பண்ணி Winner-ஐ காட்டும்!'
              : 'Trains & cross-validates up to 8 real scikit-learn models on your dataset and ranks live scores.'}
          </p>
        </div>

        <button
          onClick={runLiveTraining}
          disabled={training || !sourceFile}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-[#0A1120] transition hover:bg-blue-50 disabled:opacity-60"
        >
          {training ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
          <span>
            {training
              ? lang === 'ta' ? 'Training...' : 'Training Models...'
              : result
                ? 'Re-run Arena'
                : 'Train All Models'}
          </span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          <div className="editorial-card flex flex-col gap-3 rounded-2xl border-blue-200 bg-blue-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A1120] text-white">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                  {lang === 'ta' ? 'Live Arena Winner!' : 'Live Arena Champion'}
                </p>
                <h4 className="text-xl font-bold text-[#0A1120]">{result.bestModel}</h4>
                <p className="text-xs text-slate-600">
                  {result.leaderboard[0].primaryLabel}: <strong>{result.leaderboard[0].primaryMetric}</strong> ·{' '}
                  {result.rowsUsed} rows · {result.cvFolds > 0 ? `${result.cvFolds}-Fold CV` : 'Unsupervised'}
                </p>
              </div>
            </div>

            <a
              href={`/api/download-model/${result.modelId}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#0A1120] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2563EB]"
            >
              <Download className="h-4 w-4" />
              <span>Download .pkl</span>
            </a>
          </div>

          <div className="editorial-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Algorithm</th>
                    <th className="px-4 py-3">{result.leaderboard[0].primaryLabel}</th>
                    <th className="px-4 py-3">{result.leaderboard[0].secondaryLabel}</th>
                    {result.cvFolds > 0 && <th className="px-4 py-3">CV Mean ± Std</th>}
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.leaderboard.map((row, idx) => (
                    <tr key={row.name} className={idx === 0 ? 'bg-blue-50/40' : 'hover:bg-slate-50'}>
                      <td className="px-4 py-3 font-bold text-[#0A1120]">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#2563EB]">
                            <Trophy className="h-3.5 w-3.5" /> #1
                          </span>
                        ) : (
                          `#${idx + 1}`
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0A1120]">{row.name}</td>
                      <td className="px-4 py-3 font-mono font-bold text-[#2563EB]">{row.primaryMetric}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">{row.secondaryMetric}</td>
                      {result.cvFolds > 0 && (
                        <td className="px-4 py-3 font-mono text-slate-600">
                          {row.cvMean} ± {row.cvStd}
                        </td>
                      )}
                      <td className="px-4 py-3 font-mono text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {row.trainTimeMs} ms
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {result.featureImportances.length > 0 && (
              <div className="editorial-card rounded-2xl p-5">
                <div className="mb-3 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#2563EB]" />
                  <h4 className="text-sm font-bold text-[#0A1120]">Top Feature Importances (%)</h4>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.featureImportances} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis type="category" dataKey="feature" tick={{ fontSize: 10, fill: '#334155' }} width={110} />
                      <Tooltip
                        contentStyle={{
                          background: '#0A1120',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="importance" fill="#2563EB" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {result.confusionMatrix && result.classLabels && (
              <div className="editorial-card rounded-2xl p-5">
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2563EB]" />
                  <h4 className="text-sm font-bold text-[#0A1120]">Confusion Matrix (Test Set)</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-separate border-spacing-1 text-center text-xs">
                    <thead>
                      <tr>
                        <th className="text-[10px] text-slate-400">True \ Pred</th>
                        {result.classLabels.map((lbl) => (
                          <th key={lbl} className="max-w-[80px] truncate px-2 py-1 text-[11px] font-semibold text-slate-600">
                            {lbl}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.confusionMatrix.map((row, i) => (
                        <tr key={i}>
                          <td className="max-w-[80px] truncate pr-2 text-right text-[11px] font-semibold text-slate-600">
                            {result.classLabels![i]}
                          </td>
                          {row.map((val, j) => (
                            <td
                              key={j}
                              className={`rounded-lg px-3 py-3 font-mono font-bold ${
                                i === j
                                  ? 'bg-[#2563EB] text-white'
                                  : val > 0
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-slate-50 text-slate-400'
                              }`}
                            >
                              {val}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
