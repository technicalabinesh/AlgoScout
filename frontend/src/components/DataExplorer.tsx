import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Table2, Grid3x3, BarChart2 } from 'lucide-react';
import type { LanguageMode, TabularProfile } from '../types/dataset';

interface DataExplorerProps {
  profile: TabularProfile;
  lang: LanguageMode;
}

const TYPE_BADGE: Record<string, string> = {
  numeric: 'bg-blue-50 text-blue-700 border-blue-200',
  categorical: 'bg-violet-50 text-violet-700 border-violet-200',
  boolean: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  datetime: 'bg-amber-50 text-amber-700 border-amber-200',
  text: 'bg-sky-50 text-sky-700 border-sky-200',
  id: 'bg-slate-100 text-slate-600 border-slate-200',
  constant: 'bg-rose-50 text-rose-700 border-rose-200',
};

function corrStyle(val: number): { bg: string; color: string } {
  const abs = Math.abs(val);
  if (val >= 0) {
    return {
      bg: `rgba(37, 99, 235, ${Math.max(0.06, abs * 0.85)})`,
      color: abs > 0.5 ? '#ffffff' : '#0a1120',
    };
  }
  return {
    bg: `rgba(225, 29, 72, ${Math.max(0.06, abs * 0.85)})`,
    color: abs > 0.5 ? '#ffffff' : '#0a1120',
  };
}

export function DataExplorer({ profile, lang }: DataExplorerProps) {
  const previewRows = profile.rawRows.slice(0, 12);

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center gap-2">
          <BarChart2 className="h-4 w-4 text-[#2563EB]" />
          <h3 className="text-sm font-bold text-[#0A1120]">
            {lang === 'ta' ? 'Column விவரங்கள் & Distributions' : 'Feature Profiles & Distributions'}
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {profile.columns.map((col) => (
            <div key={col.name} className="editorial-card flex flex-col justify-between rounded-2xl p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="truncate text-sm font-bold text-[#0A1120]" title={col.name}>
                    {col.name}
                    {profile.suggestedTarget === col.name && (
                      <span className="ml-1.5 rounded-full bg-[#0A1120] px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                        Target
                      </span>
                    )}
                  </h4>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${TYPE_BADGE[col.type]}`}>
                    {col.type}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span>Unique: <strong className="text-[#0A1120]">{col.uniqueCount}</strong></span>
                  <span>
                    Missing:{' '}
                    <strong className={col.missingPct > 0 ? 'text-amber-600' : 'text-emerald-600'}>
                      {col.missingPct}%
                    </strong>
                  </span>
                  {col.type === 'numeric' && col.mean !== undefined && (
                    <>
                      <span>Mean: <strong className="text-[#0A1120]">{col.mean}</strong></span>
                      <span>Outliers: <strong className={(col.outlierPct ?? 0) > 5 ? 'text-rose-600' : 'text-[#0A1120]'}>{col.outlierPct}%</strong></span>
                    </>
                  )}
                </div>
              </div>

              {col.type === 'numeric' && col.histogram && col.histogram.length > 0 && (
                <div className="mt-3 h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={col.histogram} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="bin" tick={{ fontSize: 9, fill: '#64748b' }} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 9, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{
                          background: '#0A1120',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '10px',
                          fontSize: '11px',
                        }}
                      />
                      <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {(col.type === 'categorical' || col.type === 'boolean') && col.topValues && col.topValues.length > 0 && (
                <div className="mt-3 space-y-2">
                  {col.topValues.slice(0, 5).map((tv) => (
                    <div key={tv.label} className="text-[11px]">
                      <div className="flex justify-between text-slate-700">
                        <span className="truncate font-medium">{tv.label}</span>
                        <span className="font-mono text-slate-500">{tv.pct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${tv.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {col.type === 'text' && (
                <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
                  <p>Avg length: <strong className="text-[#0A1120]">{col.avgLength} chars</strong> ({col.avgWords} words)</p>
                  <p className="mt-1 truncate italic text-slate-500">"{col.sampleValues[0]}"</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {profile.correlationMatrix.labels.length >= 2 && (
        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Grid3x3 className="h-4 w-4 text-[#2563EB]" />
              <h3 className="text-sm font-bold text-[#0A1120]">
                {lang === 'ta' ? 'Numeric Correlation Heatmap' : 'Pearson Correlation Matrix'}
              </h3>
            </div>
            <span className="text-[10px] text-slate-500">Blue = +1 · Rose = -1</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-separate border-spacing-1 text-[11px]">
              <thead>
                <tr>
                  <th />
                  {profile.correlationMatrix.labels.map((lbl) => (
                    <th key={lbl} className="max-w-[90px] truncate px-1 py-1 text-center font-medium text-slate-500" title={lbl}>
                      {lbl}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {profile.correlationMatrix.labels.map((rowLbl, i) => (
                  <tr key={rowLbl}>
                    <td className="max-w-[110px] truncate pr-2 text-right font-medium text-slate-700" title={rowLbl}>
                      {rowLbl}
                    </td>
                    {profile.correlationMatrix.values[i].map((val, j) => {
                      const s = corrStyle(val);
                      return (
                        <td
                          key={`${i}-${j}`}
                          className="rounded-lg px-2 py-2 text-center font-mono font-semibold"
                          style={{ backgroundColor: s.bg, color: s.color }}
                        >
                          {val.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="editorial-card rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <Table2 className="h-4 w-4 text-[#2563EB]" />
          <h3 className="text-sm font-bold text-[#0A1120]">
            {lang === 'ta' ? 'Dataset Preview (முதல் 12 rows)' : 'Dataset Preview (first 12 rows)'}
          </h3>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                {profile.headers.map((h) => (
                  <th key={h} className="whitespace-nowrap px-3.5 py-2.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {previewRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  {profile.headers.map((h) => (
                    <td key={h} className="max-w-[200px] truncate whitespace-nowrap px-3.5 py-2 text-slate-700">
                      {String(row[h] ?? '') === '' ? <span className="italic text-rose-500">missing</span> : String(row[h])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
