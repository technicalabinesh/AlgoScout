import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  LayoutDashboard,
  BarChart2,
  Code2,
  Zap,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { UploadZone } from './components/UploadZone';
import { TargetSelector } from './components/TargetSelector';
import { OverviewPanel } from './components/OverviewPanel';
import { AlgorithmRankings } from './components/AlgorithmRankings';
import { DataExplorer } from './components/DataExplorer';
import { ImageExplorer } from './components/ImageExplorer';
import { TextExplorer } from './components/TextExplorer';
import { CodeStudio } from './components/CodeStudio';
import { LiveArena } from './components/LiveArena';
import { parseTabularFile, recomputeTargetAnalysis } from './utils/tabularAnalyzer';
import { analyzeImageFiles } from './utils/imageAnalyzer';
import { analyzeTextFile } from './utils/textAnalyzer';
import { recommendAlgorithms, TASK_LABELS } from './utils/recommender';
import { loadSampleDataset, SAMPLE_CARDS } from './utils/sampleDatasets';
import type { AlgorithmRecommendation, DatasetProfile, LanguageMode } from './types/dataset';

type TabKey = 'recommend' | 'overview' | 'explore' | 'arena' | 'code';

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif']);
const TABULAR_EXTS = new Set(['csv', 'tsv', 'xlsx', 'xls', 'json', 'jsonl']);

export function App() {
  const [lang, setLang] = useState<LanguageMode>('en');
  const [backendOnline, setBackendOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('recommend');
  const [selectedAlgoId, setSelectedAlgoId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.status === 'ok') setBackendOnline(true);
      })
      .catch(() => setBackendOnline(false));
  }, []);

  const recommendations = useMemo<AlgorithmRecommendation[]>(() => {
    if (!profile) return [];
    return recommendAlgorithms(profile);
  }, [profile]);

  useEffect(() => {
    if (recommendations.length > 0 && !recommendations.some((r) => r.id === selectedAlgoId)) {
      setSelectedAlgoId(recommendations[0].id);
    }
  }, [recommendations, selectedAlgoId]);

  const handleFilesSelected = async (files: File[]) => {
    setLoading(true);
    setError(null);
    try {
      const first = files[0];
      const ext = first.name.split('.').pop()?.toLowerCase() ?? '';

      if (ext === 'zip' || IMAGE_EXTS.has(ext) || files.some((f) => IMAGE_EXTS.has(f.name.split('.').pop()?.toLowerCase() ?? ''))) {
        const imgProfile = await analyzeImageFiles(files);
        setProfile(imgProfile);
        setSourceFile(null);
      } else if (TABULAR_EXTS.has(ext)) {
        const tabProfile = await parseTabularFile(first);
        setProfile(tabProfile);
        setSourceFile(first);
      } else if (ext === 'txt' || ext === 'md') {
        const txtProfile = await analyzeTextFile(first);
        setProfile(txtProfile);
        setSourceFile(null);
      } else {
        throw new Error(`Unsupported file type ".${ext}". Try CSV, XLSX, JSON, TXT, PNG/JPG, or a ZIP of image folders.`);
      }
      setActiveTab('recommend');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze dataset.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSample = async (sampleId: (typeof SAMPLE_CARDS)[number]['id']) => {
    setLoading(true);
    setError(null);
    try {
      const res = await loadSampleDataset(sampleId);
      setProfile(res.profile);
      setSourceFile(res.sourceFile);
      setActiveTab('recommend');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample dataset.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeTarget = (newTarget: string | null) => {
    if (!profile || profile.modality !== 'tabular') return;
    setProfile(recomputeTargetAnalysis(profile, newTarget));
  };

  const handleReset = () => {
    setProfile(null);
    setSourceFile(null);
    setError(null);
    setActiveTab('recommend');
  };

  const taskMeta = profile ? TASK_LABELS[profile.detectedTask] : null;

  const tabs: { key: TabKey; label: string; labelTa: string; icon: typeof Sparkles; show: boolean }[] = [
    { key: 'recommend', label: 'Algorithm Picks', labelTa: 'பெஸ்ட் Algorithms', icon: Sparkles, show: true },
    { key: 'overview', label: 'Health & Prep', labelTa: 'Data Health & Prep', icon: LayoutDashboard, show: true },
    {
      key: 'explore',
      label: profile?.modality === 'image' ? 'Image Explorer' : profile?.modality === 'text' ? 'Text Explorer' : 'Data Explorer',
      labelTa: profile?.modality === 'image' ? 'Images' : profile?.modality === 'text' ? 'Text' : 'Data Explorer',
      icon: profile?.modality === 'image' ? ImageIcon : profile?.modality === 'text' ? FileText : BarChart2,
      show: true,
    },
    { key: 'arena', label: 'Live Arena', labelTa: 'Live Train ⚡', icon: Zap, show: profile?.modality === 'tabular' },
    { key: 'code', label: 'Python Code', labelTa: 'Python Code', icon: Code2, show: true },
  ];

  return (
    <div className="min-h-screen bg-white text-[#0A1120]">
      <Navbar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ta' : 'en'))}
        backendOnline={backendOnline}
        hasDataset={Boolean(profile)}
        onReset={handleReset}
        onUploadClick={() => fileInputRef.current?.click()}
      />

      {!profile ? (
        <UploadZone
          lang={lang}
          loading={loading}
          error={error}
          backendOnline={backendOnline}
          onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ta' : 'en'))}
          onFilesSelected={handleFilesSelected}
          onSelectSample={handleSelectSample}
          fileInputRef={fileInputRef}
        />
      ) : (
        <main className="min-h-screen bg-[#F7F8FA] pb-20">
          <div className="mx-auto max-w-7xl space-y-5 px-4 pt-8 sm:px-6">
            {/* Editorial Dataset Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="editorial-pill rounded-full px-3 py-1 text-[10px] font-bold uppercase">
                    {profile.modality} dataset
                  </span>
                  {taskMeta && profile.modality !== 'tabular' && (
                    <span className={`rounded-full bg-gradient-to-r px-3 py-1 text-[10px] font-bold text-white ${taskMeta.color}`}>
                      {lang === 'ta' ? taskMeta.ta : taskMeta.en}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#0A1120]">
                  {profile.fileName}
                </h2>
              </div>

              {recommendations[0] && (
                <div className="flex items-center gap-3 rounded-2xl bg-[#0A1120] px-5 py-3 text-white shadow-lg shadow-slate-900/10">
                  <Sparkles className="h-5 w-5 text-blue-400" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {lang === 'ta' ? 'Top Pick' : '#1 Recommended'}
                    </p>
                    <p className="text-sm font-bold">
                      {recommendations[0].name}{' '}
                      <span className="text-blue-400">({recommendations[0].fitScore}%)</span>
                    </p>
                  </div>
                </div>
              )}
            </div>

            {profile.modality === 'tabular' && (
              <TargetSelector profile={profile} lang={lang} onChangeTarget={handleChangeTarget} />
            )}

            {/* Pill Tab Bar */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {tabs
                .filter((t) => t.show)
                .map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold transition ${
                        active
                          ? 'border-[#0A1120] bg-[#0A1120] text-white shadow-md shadow-slate-900/10'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0A1120]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{lang === 'ta' ? tab.labelTa : tab.label}</span>
                    </button>
                  );
                })}
            </div>

            {activeTab === 'recommend' && (
              <AlgorithmRankings
                recommendations={recommendations}
                lang={lang}
                selectedAlgoId={selectedAlgoId}
                onSelectForCode={(algo) => {
                  setSelectedAlgoId(algo.id);
                  setActiveTab('code');
                }}
              />
            )}

            {activeTab === 'overview' && <OverviewPanel profile={profile} lang={lang} />}

            {activeTab === 'explore' && profile.modality === 'tabular' && (
              <DataExplorer profile={profile} lang={lang} />
            )}
            {activeTab === 'explore' && profile.modality === 'image' && (
              <ImageExplorer profile={profile} lang={lang} />
            )}
            {activeTab === 'explore' && profile.modality === 'text' && (
              <TextExplorer profile={profile} lang={lang} />
            )}

            {activeTab === 'arena' && profile.modality === 'tabular' && (
              <LiveArena profile={profile} sourceFile={sourceFile} backendOnline={backendOnline} lang={lang} />
            )}

            {activeTab === 'code' && (
              <CodeStudio
                profile={profile}
                recommendations={recommendations}
                selectedAlgoId={selectedAlgoId}
                onSelectAlgoId={setSelectedAlgoId}
                lang={lang}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}

export default App;
