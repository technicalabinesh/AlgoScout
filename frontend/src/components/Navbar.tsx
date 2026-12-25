import { Languages, RotateCcw, ArrowRight } from 'lucide-react';
import type { LanguageMode } from '../types/dataset';

interface NavbarProps {
  lang: LanguageMode;
  onToggleLang: () => void;
  backendOnline: boolean;
  hasDataset: boolean;
  onReset: () => void;
  onUploadClick?: () => void;
}

export function Navbar({
  lang,
  onToggleLang,
  backendOnline,
  hasDataset,
  onReset,
  onUploadClick,
}: NavbarProps) {
  const transparent = !hasDataset;

  return (
    <header
      className={`z-50 transition-all ${
        transparent
          ? 'absolute inset-x-0 top-0 bg-transparent text-white'
          : 'sticky top-0 border-b border-slate-200/80 bg-white/90 text-[#0A1120] backdrop-blur-xl'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        {/* Brand */}
        <button
          onClick={hasDataset ? onReset : undefined}
          className="flex items-center gap-2 text-left"
        >
          <span
            className={`text-lg font-bold tracking-tight ${
              transparent ? 'text-white' : 'text-[#0A1120]'
            }`}
          >
            AlgoScout
          </span>
        </button>

        {/* Centered nav links matching reference */}
        <nav className="hidden items-center gap-7 text-xs font-medium md:flex">
          <a
            href="#top"
            className={`transition ${
              transparent ? 'text-white/90 hover:text-white' : 'text-slate-600 hover:text-[#0A1120]'
            }`}
          >
            Home
          </a>
          <a
            href="#samples"
            className={`transition ${
              transparent ? 'text-white/85 hover:text-white' : 'text-slate-600 hover:text-[#0A1120]'
            }`}
          >
            Datasets
          </a>
          <a
            href="#samples"
            className={`inline-flex items-center gap-1.5 transition ${
              transparent ? 'text-white/85 hover:text-white' : 'text-slate-600 hover:text-[#0A1120]'
            }`}
          >
            <span>Algorithms</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                transparent ? 'bg-[#0A1120] text-white' : 'bg-[#0A1120] text-white'
              }`}
            >
              new
            </span>
          </a>
          <a
            href="#about"
            className={`transition ${
              transparent ? 'text-white/85 hover:text-white' : 'text-slate-600 hover:text-[#0A1120]'
            }`}
          >
            Live Arena
          </a>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
              backendOnline
                ? transparent ? 'text-emerald-200' : 'text-emerald-600'
                : transparent ? 'text-white/65' : 'text-slate-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                backendOnline ? 'bg-emerald-400' : transparent ? 'bg-white/50' : 'bg-slate-400'
              }`}
            />
            {backendOnline ? 'Arena Live' : 'Browser Mode'}
          </span>
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleLang}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
              transparent
                ? 'border border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{lang === 'ta' ? 'தமிழ்' : 'EN / தமிழ்'}</span>
          </button>

          {hasDataset ? (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1120] px-4 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{lang === 'ta' ? 'புது Dataset' : 'New Dataset'}</span>
            </button>
          ) : (
            <button
              onClick={onUploadClick}
              className="hidden items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/95 transition hover:text-white sm:inline-flex"
            >
              <span>{lang === 'ta' ? 'Upload' : 'Start Now'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
