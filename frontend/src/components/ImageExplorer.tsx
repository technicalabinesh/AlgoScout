import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Image as ImageIcon, Palette, FolderTree } from 'lucide-react';
import type { ImageProfile, LanguageMode } from '../types/dataset';

interface ImageExplorerProps {
  profile: ImageProfile;
  lang: LanguageMode;
}

export function ImageExplorer({ profile, lang }: ImageExplorerProps) {
  const rgbData = [
    { channel: 'Red (R)', value: profile.avgRGB.r, fill: '#e11d48' },
    { channel: 'Green (G)', value: profile.avgRGB.g, fill: '#10b981' },
    { channel: 'Blue (B)', value: profile.avgRGB.b, fill: '#2563EB' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <FolderTree className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#0A1120]">
              {lang === 'ta' ? 'Class / Folder Balance' : 'Class Distribution'}
            </h3>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profile.classDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    background: '#0A1120',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="editorial-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#0A1120]">
              {lang === 'ta' ? 'சராசரி RGB Channels & Quality' : 'Color Profile & Exposure Stats'}
            </h3>
          </div>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rgbData} layout="vertical" margin={{ top: 4, right: 16, left: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 255]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="channel" tick={{ fontSize: 11, fill: '#475569' }} width={72} />
                <Tooltip
                  contentStyle={{
                    background: '#0A1120',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {rgbData.map((entry) => (
                    <Cell key={entry.channel} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-slate-50 p-2.5">
              <p className="text-slate-500">Brightness</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#0A1120]">{profile.avgBrightness}/255</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <p className="text-slate-500">Contrast</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#0A1120]">{profile.avgContrast}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <p className="text-slate-500">Grayscale</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#0A1120]">{profile.grayscalePct}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="editorial-card rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-[#0A1120]">
              {lang === 'ta' ? 'Image Samples Preview' : 'Analyzed Image Samples'} ({profile.samples.length} of {profile.totalImages})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            {profile.uniformResolution ? 'Uniform resolution ✓' : 'Mixed resolutions detected'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {profile.samples.map((img, i) => (
            <div key={i} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
                {img.corrupted || !img.previewUrl ? (
                  <div className="flex h-full items-center justify-center text-[11px] font-semibold text-rose-500">
                    Corrupted
                  </div>
                ) : (
                  <img
                    src={img.previewUrl}
                    alt={img.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <span className="absolute left-2 top-2 rounded-full bg-[#0A1120]/85 px-2 py-0.5 text-[9px] font-bold uppercase text-white backdrop-blur-sm">
                  {img.className}
                </span>
              </div>
              <div className="p-2.5 text-[10px]">
                <p className="truncate font-semibold text-[#0A1120]" title={img.name}>
                  {img.name}
                </p>
                <p className="mt-0.5 font-mono text-slate-500">
                  {img.width}×{img.height} · {img.channels}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
