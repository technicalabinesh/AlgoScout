import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  FolderOpen,
  Loader2,
  Sparkles,
  FileSpreadsheet,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';
import { SAMPLE_CARDS } from '../utils/sampleDatasets';
import type { LanguageMode } from '../types/dataset';

interface UploadZoneProps {
  lang: LanguageMode;
  loading: boolean;
  error: string | null;
  backendOnline: boolean;
  onToggleLang: () => void;
  onFilesSelected: (files: File[]) => void;
  onSelectSample: (sampleId: (typeof SAMPLE_CARDS)[number]['id']) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

const CARD_MEDIA: Record<
  string,
  { img: string; imgClass: string; stat: string; tags: [string, string]; subtitle: string; scrim: string }
> = {
  churn: {
    img: '/images/hero-bg.png',
    imgClass: 'object-left scale-110 brightness-95 saturate-110',
    stat: '240 rows',
    tags: ['classification', 'tabular'],
    subtitle: 'Predict customer churn with mixed numeric & categorical signals and slight class imbalance.',
    scrim: 'linear-gradient(180deg, rgba(15,40,95,0.10) 0%, rgba(10,17,32,0.40) 45%, rgba(10,17,32,0.92) 86%, rgba(10,17,32,0.98) 100%)',
  },
  housing: {
    img: '/images/hero-bg.png',
    imgClass: 'object-right scale-110 hue-rotate-15 brightness-95',
    stat: '220 rows',
    tags: ['regression', 'numeric'],
    subtitle: 'Estimate property prices across cities with skewed targets, outliers, and key correlations.',
    scrim: 'linear-gradient(180deg, rgba(6,78,59,0.18) 0%, rgba(10,17,32,0.45) 48%, rgba(10,17,32,0.93) 86%, rgba(10,17,32,0.98) 100%)',
  },
  images: {
    img: '/images/card-clustering.png',
    imgClass: 'object-center scale-105 saturate-125',
    stat: '18 imgs',
    tags: ['vision', '3 classes'],
    subtitle: 'Analyze folder-grouped image datasets with resolution checks, RGB stats & CNN/ViT picks.',
    scrim: 'linear-gradient(180deg, rgba(15,23,42,0.06) 0%, rgba(10,17,32,0.34) 44%, rgba(10,17,32,0.88) 82%, rgba(10,17,32,0.98) 100%)',
  },
  nlp: {
    img: '/images/hero-bg.png',
    imgClass: 'object-center scale-125 -hue-rotate-15 contrast-105',
    stat: '90 docs',
    tags: ['nlp', 'sentiment'],
    subtitle: 'Profile product reviews for vocabulary richness, TF-IDF baselines & Transformer fine-tuning.',
    scrim: 'linear-gradient(180deg, rgba(49,46,129,0.20) 0%, rgba(10,17,32,0.42) 48%, rgba(10,17,32,0.92) 86%, rgba(10,17,32,0.98) 100%)',
  },
  sales: {
    img: '/images/card-clustering.png',
    imgClass: 'object-top scale-125 hue-rotate-30 brightness-95',
    stat: '72 mos',
    tags: ['forecast', 'seasonal'],
    subtitle: 'Spot trend and seasonal cycles instantly with Prophet, SARIMA & lag-feature XGBoost picks.',
    scrim: 'linear-gradient(180deg, rgba(146,64,14,0.18) 0%, rgba(10,17,32,0.45) 48%, rgba(10,17,32,0.93) 86%, rgba(10,17,32,0.98) 100%)',
  },
  segments: {
    img: '/images/card-clustering.png',
    imgClass: 'object-bottom scale-110 brightness-100 saturate-110',
    stat: '180 rows',
    tags: ['unlabeled', 'clusters'],
    subtitle: 'Discover natural customer segments automatically using K-Means, DBSCAN & Silhouette scoring.',
    scrim: 'linear-gradient(180deg, rgba(12,74,110,0.12) 0%, rgba(10,17,32,0.38) 45%, rgba(10,17,32,0.90) 84%, rgba(10,17,32,0.98) 100%)',
  },
};

export function UploadZone({
  lang,
  loading,
  error,
  backendOnline,
  onToggleLang,
  onFilesSelected,
  onSelectSample,
  fileInputRef,
}: UploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [activeIdx, setActiveIdx] = useState(2); // Center card: Shape Vision Pack
  const folderInputRef = useRef<HTMLInputElement>(null);

  const total = SAMPLE_CARDS.length;
  const mod = (n: number) => ((n % total) + total) % total;

  // Build 5 fanned positions: -2, -1, 0, +1, +2
  const fannedCards = [-2, -1, 0, 1, 2].map((offset) => ({
    offset,
    card: SAMPLE_CARDS[mod(activeIdx + offset)],
  }));

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) onFilesSelected(dropped);
  };

  return (
    <div id="top" className="bg-white text-[#0A1120]">
      {/* Hidden global file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        accept=".csv,.tsv,.xlsx,.xls,.json,.jsonl,.txt,.zip,.png,.jpg,.jpeg,.webp,.bmp,.gif"
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          if (list.length > 0) onFilesSelected(list);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        className="hidden"
        webkitdirectory=""
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          if (list.length > 0) onFilesSelected(list);
          e.target.value = '';
        }}
      />

      {/* ==================== 1. FULL-BLEED EDITORIAL HERO ==================== */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className="relative flex min-h-[82vh] flex-col items-center justify-between overflow-hidden px-5 pt-28 pb-16 text-center text-white sm:min-h-[88vh] sm:px-8 sm:pt-32 sm:pb-20"
      >
        {/* Background generated alpine image */}
        <img
          src="/images/hero-bg.png"
          alt="Serene blue alpine horizon"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Crisp atmospheric overlay for effortless text legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,58,122,0.52) 0%, rgba(16,58,122,0.18) 38%, rgba(7,14,32,0.45) 78%, rgba(5,10,24,0.88) 100%)',
          }}
        />
        {dragging && (
          <div className="absolute inset-4 z-30 flex items-center justify-center rounded-3xl border-2 border-dashed border-white bg-[#0A1120]/70 backdrop-blur-md">
            <div className="text-center">
              <UploadCloud className="mx-auto mb-3 h-12 w-12 text-white" />
              <p className="text-xl font-bold">Drop your dataset to analyze instantly</p>
            </div>
          </div>
        )}

        {/* Headline */}
        <div className="relative z-10 mx-auto max-w-4xl">
          <h1 className="text-4xl font-semibold tracking-tight text-white drop-shadow-sm sm:text-6xl lg:text-[66px] lg:leading-[1.08]">
            {lang === 'ta' ? (
              <>
                ML <span className="font-serif-italic font-normal">Without Limits.</span>
                <br />
                எந்த Dataset-க்கும் Best Model.
              </>
            ) : (
              <>
                Datasets <span className="font-serif-italic font-normal">Without Limits.</span>
                <br />
                Discover your best algorithm.
              </>
            )}
          </h1>
        </div>

        {/* Subtitle + Primary white pill CTA */}
        <div className="relative z-10 mx-auto mt-auto max-w-xl pt-28">
          <p className="text-xs leading-relaxed text-white/90 sm:text-sm">
            {lang === 'ta'
              ? 'CSV, Excel, JSON, TXT, Images அல்லது ZIP class folders — எதை வேணாலும் upload பண்ணுங்க. நாங்க analyze பண்ணி பெஸ்ட் ML algorithm, ready Python code & live scores உடனே கொடுப்போம்.'
              : 'Upload any CSV, Excel, JSON, Text, Image, or zipped folder dataset — we diagnose data health, rank the best ML algorithms, write your Python starter code, and run live benchmarks.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3.5 text-xs font-semibold text-[#0A1120] shadow-xl shadow-black/25 transition hover:scale-[1.02] hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 sm:text-sm"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4" />
              )}
              <span>
                {loading
                  ? lang === 'ta' ? 'Analyze ஆகுது...' : 'Analyzing...'
                  : lang === 'ta' ? 'என் Dataset-ஐ Upload பண்ணு' : 'Upload my dataset'}
              </span>
            </button>

            <button
              onClick={() => folderInputRef.current?.click()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 sm:text-sm"
            >
              <FolderOpen className="h-4 w-4" />
              <span>{lang === 'ta' ? 'Image Folder' : 'Image Folder'}</span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[11px] text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <FileSpreadsheet className="h-3.5 w-3.5" /> CSV · XLSX · JSON
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" /> PNG · JPG · ZIP
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" /> TXT · NLP
            </span>
          </div>

          {error && (
            <div className="mt-4 rounded-2xl border border-rose-300/40 bg-rose-950/70 px-4 py-2.5 text-xs text-rose-100 backdrop-blur-md">
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>
      </section>

      {/* ==================== 2. FANNED POPULAR DATASETS CAROUSEL ==================== */}
      <section id="samples" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="text-center">
          <span className="editorial-pill inline-block rounded-full px-4 py-1.5 text-[10px] font-semibold uppercase">
            {lang === 'ta' ? 'Instant Sample Packs' : 'Your Journey'}
          </span>
          <h2 className="mt-5 text-3xl font-semibold tracking-tight text-[#0A1120] sm:text-5xl sm:leading-[1.12]">
            {lang === 'ta' ? (
              <>
                Try <span className="font-serif-italic font-normal">Our Most</span>
                <br />
                Popular <span className="font-serif-italic font-normal">Datasets</span>
              </>
            ) : (
              <>
                Discover <span className="font-serif-italic font-normal">Our Most</span>
                <br />
                <span className="font-serif-italic font-normal">Popular</span> Datasets
              </>
            )}
          </h2>
        </div>

        {/* 5-Card Fanned Deck */}
        <div className="relative mx-auto mt-14 flex max-w-6xl items-center justify-center gap-2 sm:gap-3 lg:gap-4">
          {fannedCards.map(({ offset, card }) => {
            const media = CARD_MEDIA[card.id];
            const isCenter = offset === 0;
            const isInner = Math.abs(offset) === 1;

            const heightClass = isCenter
              ? 'h-[370px] sm:h-[420px] w-[240px] sm:w-[290px] z-30 shadow-2xl shadow-slate-900/25'
              : isInner
                ? 'hidden sm:block h-[310px] sm:h-[345px] w-[195px] sm:w-[225px] z-20 opacity-95 shadow-xl shadow-slate-900/15'
                : 'hidden lg:block h-[265px] w-[180px] z-10 opacity-85 shadow-lg shadow-slate-900/10';

            return (
              <div
                key={`${card.id}-${offset}`}
                onClick={() => (isCenter ? onSelectSample(card.id) : setActiveIdx(mod(activeIdx + offset)))}
                className={`group relative shrink-0 cursor-pointer overflow-hidden rounded-[22px] bg-[#0A1120] transition-all duration-500 ${heightClass}`}
              >
                <img
                  src={media.img}
                  alt={card.title}
                  className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 ${media.imgClass}`}
                />
                {/* Rich gradient scrim matching reference */}
                <div
                  className="absolute inset-0"
                  style={{ background: media.scrim }}
                />

                <div className="relative flex h-full flex-col justify-end p-4 text-left text-white sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`font-semibold tracking-tight ${isCenter ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'}`}>
                      {card.title}
                    </h3>
                    <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                      {media.stat}
                    </span>
                  </div>

                  <p className={`mt-1.5 line-clamp-2 text-white/75 ${isCenter ? 'text-[11px] sm:text-xs' : 'text-[10px]'}`}>
                    {media.subtitle}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {media.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium capitalize text-white/90 backdrop-blur-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <button
                    disabled={loading}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSample(card.id);
                    }}
                    className={`mt-3.5 w-full rounded-full bg-white py-2 text-center font-semibold text-[#0A1120] transition hover:bg-blue-50 ${
                      isCenter ? 'py-2.5 text-xs' : 'py-1.5 text-[11px]'
                    }`}
                  >
                    {lang === 'ta' ? 'Analyze பண்ணு' : 'Explore'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel arrows */}
        <div className="mt-9 flex items-center justify-center gap-6">
          <button
            onClick={() => setActiveIdx((i) => mod(i - 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-[#0A1120] hover:text-[#0A1120]"
            aria-label="Previous dataset"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-medium text-slate-700">
            {SAMPLE_CARDS[activeIdx].title} · {activeIdx + 1} / {total}
          </span>
          <button
            onClick={() => setActiveIdx((i) => mod(i + 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#0A1120] text-[#0A1120] transition hover:bg-[#0A1120] hover:text-white"
            aria-label="Next dataset"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* ==================== 3. ABOUT BENTO + DOT-MATRIX STATS ==================== */}
      <section id="about" className="mx-auto max-w-6xl px-5 pt-8 pb-24 sm:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
          <div>
            <span className="editorial-pill inline-block rounded-full px-4 py-1.5 text-[10px] font-semibold uppercase">
              About AlgoScout
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
            {lang === 'ta'
              ? 'AlgoScout ஒரு tool மட்டும் இல்ல — இது உங்க ML study buddy! Tabular data, images, text, time-series எதுவாக இருந்தாலும், ஒரு upload-ல proper diagnosis, algorithm choice, மற்றும் clean Python pipeline கொடுத்து confidence-ஆ project பண்ண help பண்ணும்.'
              : 'AlgoScout is more than an algorithm picker — it is your ML clarity engine. From tabular CSVs to zipped image folders and raw text corpora, every upload guides you straight to the right model, preprocessing checklist, and live benchmarks.'}
          </p>
        </div>

        {/* 3 Signature Bento Cards */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Card 1: Deep Navy Dark Card with interactive language toggle */}
          <div className="flex min-h-[270px] flex-col justify-between rounded-[22px] bg-[#0A1120] p-6 text-white shadow-lg shadow-slate-900/10">
            <div className="flex items-center justify-between">
              <Sparkles className="h-5 w-5 text-blue-400" />
              <button
                onClick={onToggleLang}
                className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-300"
                title="Toggle Tamil-friendly mode"
              >
                <span>{lang === 'ta' ? 'தமிழ் ON' : 'தமிழ் Mode'}</span>
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                    lang === 'ta' ? 'bg-blue-600' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                      lang === 'ta' ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>

            <p className="my-6 text-sm leading-relaxed text-slate-200">
              {lang === 'ta'
                ? 'Students புரியிற மாதிரி simple Tamil + English விளக்கம், real warnings, மற்றும் copy-paste Python code — எல்லாம் ஒரே இடத்துல!'
                : 'Built for students who get stuck staring at raw datasets. Instant diagnostics, clear reasoning, and copy-ready code — zero guesswork.'}
            </p>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-full bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Tailor-Made Pipeline
            </button>
          </div>

          {/* Card 2: Student Editorial Photo Card */}
          <div className="relative min-h-[270px] overflow-hidden rounded-[22px] bg-[#0A1120] shadow-lg shadow-slate-900/10">
            <img
              src="/images/hero-bg.png"
              alt="Calm horizon for learning ML"
              className="absolute inset-0 h-full w-full object-cover object-center brightness-95"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-[#0A1120]/65" />
            <div className="relative flex h-full flex-col justify-between p-5">
              <div className="rounded-full bg-white/25 px-4 py-2 text-center text-xs font-semibold text-white backdrop-blur-md">
                Made for ML Students
              </div>
              <p className="text-center font-serif-italic text-lg text-white/95 drop-shadow">
                Clarity over guesswork.
              </p>
            </div>
          </div>

          {/* Card 3: Crisp Off-White Dot-Matrix Stats Card */}
          <div className="editorial-card-soft flex min-h-[270px] flex-col justify-between rounded-[22px] p-6">
            <div>
              <p className="text-3xl font-bold tracking-tight text-[#0A1120]">15+</p>
              <p className="mt-0.5 text-xs font-semibold text-[#0A1120]">Ranked Algorithms</p>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                Smartly scored across classical ML, gradient boosting, forecasting, NLP, and vision backbones.
              </p>
            </div>

            <div className="mt-5 space-y-3 text-[11px]">
              {[
                { label: 'Tabular', filled: 9, val: '8 live' },
                { label: 'Vision', filled: 7, val: '5 picks' },
                { label: 'NLP / Text', filled: 6, val: '4 picks' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3">
                  <span className="w-16 font-medium text-slate-700">{row.label}</span>
                  <div className="flex flex-1 items-center gap-1.5">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2 rounded-full ${
                          i < row.filled ? 'bg-[#2563EB]' : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="w-11 text-right font-mono text-[10px] font-semibold text-slate-500">
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Column Editorial KPI Strip */}
        <div className="mt-16 grid grid-cols-2 gap-8 border-t border-slate-100 pt-10 text-center sm:grid-cols-4">
          {[
            { num: '15+', sub: 'ML & DL Algorithms' },
            { num: '3', sub: 'Data Modalities' },
            { num: '8', sub: backendOnline ? 'Live Arena Models' : 'Browser + Arena Ready' },
            { num: '100%', sub: 'Copy-Ready Code' },
          ].map((stat) => (
            <div key={stat.sub}>
              <p className="text-3xl font-semibold tracking-tight text-[#0A1120] sm:text-4xl">
                {stat.num}
              </p>
              <p className="mt-1 text-xs text-slate-500">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
