import { useState } from 'react';
import { Copy, Check, Download, Terminal } from 'lucide-react';
import type { AlgorithmRecommendation, DatasetProfile, LanguageMode } from '../types/dataset';
import { generateStarterCode } from '../utils/codeGenerator';

interface CodeStudioProps {
  profile: DatasetProfile;
  recommendations: AlgorithmRecommendation[];
  selectedAlgoId: string;
  onSelectAlgoId: (id: string) => void;
  lang: LanguageMode;
}

export function CodeStudio({
  profile,
  recommendations,
  selectedAlgoId,
  onSelectAlgoId,
  lang,
}: CodeStudioProps) {
  const [copied, setCopied] = useState(false);
  const activeAlgo = recommendations.find((r) => r.id === selectedAlgoId) ?? recommendations[0];
  const code = generateStarterCode(profile, activeAlgo);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `algoscout_${activeAlgo.id}.py`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {recommendations.map((algo, idx) => (
          <button
            key={algo.id}
            onClick={() => onSelectAlgoId(algo.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              algo.id === activeAlgo.id
                ? 'border-[#0A1120] bg-[#0A1120] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-[#0A1120]'
            }`}
          >
            #{idx + 1} {algo.name}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-[#0A1120] shadow-xl shadow-slate-900/10">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-blue-400" />
            <span className="font-mono text-xs font-semibold text-white">
              algoscout_{activeAlgo.id}.py
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-slate-300">
              {lang === 'ta' ? 'Tailored for your dataset' : 'Customized'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#0A1120] transition hover:bg-blue-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .py</span>
            </button>
          </div>
        </div>

        <pre className="max-h-[560px] overflow-auto p-5 text-xs leading-6 text-slate-200 sm:text-[13px]">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
