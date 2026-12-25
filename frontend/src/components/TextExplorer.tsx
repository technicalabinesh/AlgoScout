import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AlignLeft, Hash, Globe } from 'lucide-react';
import type { LanguageMode, TextProfile } from '../types/dataset';

interface TextExplorerProps {
  profile: TextProfile;
  lang: LanguageMode;
}

export function TextExplorer({ profile, lang }: TextExplorerProps) {
  return (
    <div className="space-y-6">
      <div className="editorial-card flex flex-wrap items-center gap-4 rounded-2xl p-4 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 font-semibold text-[#2563EB]">
          <Globe className="h-3.5 w-3.5" /> {profile.languageHint}
        </span>
        <span className="text-slate-600">
          Type-Token Ratio: <strong className="font-mono text-[#0A1120]">{profile.typeTokenRatio}</strong>
        </span>
        <span className="text-slate-600">
          Min / Max Words: <strong className="font-mono text-[#0A1120]">{profile.minWords} / {profile.maxWords}</strong>
        </span>
        <span className="text-slate-600">
          Avg Chars/Doc: <strong className="font-mono text-[#0A1120]">{profile.avgCharsPerDoc}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Hash className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#0A1120]">
              {lang === 'ta' ? 'அதிகம் வரும் வார்த்தைகள்' : 'Top Keywords (excl. stop words)'}
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profile.topWords.slice(0, 12)} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis type="category" dataKey="word" tick={{ fontSize: 11, fill: '#334155' }} width={80} />
                <Tooltip
                  contentStyle={{
                    background: '#0A1120',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlignLeft className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#0A1120]">Document Length Distribution</h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profile.lengthHistogram} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bin" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    background: '#0A1120',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#0A1120" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="editorial-card rounded-2xl p-5">
        <h3 className="mb-3 text-sm font-bold text-[#0A1120]">Sample Documents</h3>
        <div className="space-y-2">
          {profile.sampleTexts.map((txt, i) => (
            <div key={i} className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              {txt}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
