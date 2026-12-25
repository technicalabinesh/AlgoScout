import JSZip from 'jszip';
import type { DataWarning, ImageProfile, ImageSample, MLTaskType, PreprocessingStep } from '../types/dataset';

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif']);

function isImageFileName(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower.includes('__macosx/') || lower.split('/').pop()?.startsWith('._')) return false;
  const ext = lower.split('.').pop() ?? '';
  return IMAGE_EXTS.has(ext);
}

function extractClassName(path: string, fallback = 'Unlabeled'): string {
  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 2];
  }
  return fallback;
}

async function analyzeImageBlob(
  blob: Blob,
  name: string,
  className: string
): Promise<ImageSample> {
  const previewUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = previewUrl;
    });

    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const aspectRatio = height > 0 ? Number((width / height).toFixed(2)) : 1;

    // Sample pixels on a compact offscreen canvas for fast RGB/brightness/contrast stats
    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    let avgR = 128;
    let avgG = 128;
    let avgB = 128;
    let brightness = 128;
    let contrast = 40;
    let channels: 'RGB' | 'Grayscale' | 'RGBA' = 'RGB';

    if (ctx) {
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      const pixels = size * size;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let hasAlpha = false;
      let colorDiffSum = 0;
      const lumas: number[] = [];

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        sumR += r;
        sumG += g;
        sumB += b;
        if (a < 250) hasAlpha = true;
        colorDiffSum += Math.abs(r - g) + Math.abs(g - b) + Math.abs(r - b);
        lumas.push(0.299 * r + 0.587 * g + 0.114 * b);
      }

      avgR = Math.round(sumR / pixels);
      avgG = Math.round(sumG / pixels);
      avgB = Math.round(sumB / pixels);
      brightness = Math.round(lumas.reduce((s, v) => s + v, 0) / pixels);
      const variance = lumas.reduce((s, v) => s + (v - brightness) ** 2, 0) / pixels;
      contrast = Math.round(Math.sqrt(variance));
      if (hasAlpha) channels = 'RGBA';
      else if (colorDiffSum / pixels < 4) channels = 'Grayscale';
      else channels = 'RGB';
    }

    return {
      name: name.split('/').pop() ?? name,
      className,
      width,
      height,
      aspectRatio,
      fileSizeBytes: blob.size,
      channels,
      brightness,
      contrast,
      avgR,
      avgG,
      avgB,
      previewUrl,
    };
  } catch {
    return {
      name: name.split('/').pop() ?? name,
      className,
      width: 0,
      height: 0,
      aspectRatio: 1,
      fileSizeBytes: blob.size,
      channels: 'RGB',
      brightness: 0,
      contrast: 0,
      avgR: 0,
      avgG: 0,
      avgB: 0,
      previewUrl: '',
      corrupted: true,
    };
  }
}

export async function analyzeImageFiles(files: File[], labelName?: string): Promise<ImageProfile> {
  const samples: ImageSample[] = [];
  let totalImages = 0;
  let totalSizeBytes = 0;
  const maxAnalyze = 60; // Cap decoded previews for snappy UX

  // Check if a ZIP archive was uploaded
  if (files.length === 1 && files[0].name.toLowerCase().endsWith('.zip')) {
    const zip = await JSZip.loadAsync(files[0]);
    const entries = Object.values(zip.files).filter((f) => !f.dir && isImageFileName(f.name));
    if (entries.length === 0) {
      throw new Error('No supported image files (PNG, JPG, WEBP, BMP, GIF) found inside the ZIP archive.');
    }
    totalImages = entries.length;
    const toProcess = entries.slice(0, maxAnalyze);
    for (const entry of toProcess) {
      const blob = await entry.async('blob');
      totalSizeBytes += blob.size;
      const cls = extractClassName(entry.name, 'Unlabeled');
      const sample = await analyzeImageBlob(blob, entry.name, cls);
      samples.push(sample);
    }
    // Count class totals across all entries (even beyond preview cap)
    const fullClassMap = new Map<string, number>();
    for (const entry of entries) {
      const cls = extractClassName(entry.name, 'Unlabeled');
      fullClassMap.set(cls, (fullClassMap.get(cls) ?? 0) + 1);
    }
    return buildImageProfile(labelName ?? files[0].name, totalImages, totalSizeBytes, samples, fullClassMap);
  }

  // Otherwise direct image file(s) or folder upload
  const imgFiles = files.filter((f) => isImageFileName(f.name));
  if (imgFiles.length === 0) {
    throw new Error('No supported image files found.');
  }
  totalImages = imgFiles.length;
  const fullClassMap = new Map<string, number>();
  for (const f of imgFiles) {
    const relPath = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const cls = extractClassName(relPath, 'Unlabeled');
    fullClassMap.set(cls, (fullClassMap.get(cls) ?? 0) + 1);
    totalSizeBytes += f.size;
  }

  for (const f of imgFiles.slice(0, maxAnalyze)) {
    const relPath = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const cls = extractClassName(relPath, 'Unlabeled');
    const sample = await analyzeImageBlob(f, f.name, cls);
    samples.push(sample);
  }

  const displayName =
    labelName ??
    (imgFiles.length === 1 ? imgFiles[0].name : `${imgFiles.length} image files`);

  return buildImageProfile(displayName, totalImages, totalSizeBytes, samples, fullClassMap);
}

function buildImageProfile(
  fileName: string,
  totalImages: number,
  totalSizeBytes: number,
  samples: ImageSample[],
  fullClassMap: Map<string, number>
): ImageProfile {
  const valid = samples.filter((s) => !s.corrupted);
  const corruptedImages = samples.length - valid.length;
  const uniqueClasses = [...fullClassMap.keys()];
  const totalClassCount = [...fullClassMap.values()].reduce((a, b) => a + b, 0) || 1;
  const classDistribution = [...fullClassMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({
      label,
      count,
      pct: Number(((count / totalClassCount) * 100).toFixed(1)),
    }));

  let classImbalanceRatio: number | null = null;
  if (classDistribution.length >= 2) {
    const maxC = classDistribution[0].count;
    const minC = classDistribution[classDistribution.length - 1].count;
    if (minC > 0) classImbalanceRatio = Number((maxC / minC).toFixed(2));
  }

  const widths = valid.map((s) => s.width);
  const heights = valid.map((s) => s.height);
  const avgWidth = widths.length ? Math.round(widths.reduce((a, b) => a + b, 0) / widths.length) : 0;
  const avgHeight = heights.length ? Math.round(heights.reduce((a, b) => a + b, 0) / heights.length) : 0;
  const minWidth = widths.length ? Math.min(...widths) : 0;
  const maxWidth = widths.length ? Math.max(...widths) : 0;
  const minHeight = heights.length ? Math.min(...heights) : 0;
  const maxHeight = heights.length ? Math.max(...heights) : 0;
  const uniformResolution = minWidth === maxWidth && minHeight === maxHeight;

  const avgBrightness = valid.length ? Math.round(valid.reduce((a, b) => a + b.brightness, 0) / valid.length) : 0;
  const avgContrast = valid.length ? Math.round(valid.reduce((a, b) => a + b.contrast, 0) / valid.length) : 0;
  const avgRGB = {
    r: valid.length ? Math.round(valid.reduce((a, b) => a + b.avgR, 0) / valid.length) : 0,
    g: valid.length ? Math.round(valid.reduce((a, b) => a + b.avgG, 0) / valid.length) : 0,
    b: valid.length ? Math.round(valid.reduce((a, b) => a + b.avgB, 0) / valid.length) : 0,
  };
  const grayscaleCount = valid.filter((s) => s.channels === 'Grayscale').length;
  const grayscalePct = valid.length ? Math.round((grayscaleCount / valid.length) * 100) : 0;

  let detectedTask: MLTaskType = 'image_feature_or_detection';
  const labeledClasses = uniqueClasses.filter((c) => c !== 'Unlabeled');
  if (labeledClasses.length === 2) detectedTask = 'image_classification_binary';
  else if (labeledClasses.length > 2) detectedTask = 'image_classification_multiclass';

  const warnings: DataWarning[] = [];
  const preprocessingSteps: PreprocessingStep[] = [];
  let healthScore = 100;

  if (!uniformResolution) {
    scoreDrop(8);
    warnings.push({
      severity: 'medium',
      title: `Mixed image resolutions (${minWidth}×${minHeight} to ${maxWidth}×${maxHeight})`,
      titleTa: `Images வேற வேற size-ல இருக்கு (${minWidth}×${minHeight} to ${maxWidth}×${maxHeight})`,
      detail: 'CNNs and Vision Transformers expect uniform input dimensions (e.g., 224×224).',
      detailTa: 'CNN / ViT மாடல்களுக்கு எல்லா image-ம் ஒரே size (224×224) ஆக resize பண்ணணும்.',
    });
    preprocessingSteps.push({
      step: 'Resize all images to 224×224 (or 384×384 for high-detail tasks)',
      stepTa: 'எல்லா images-ஐயும் 224×224 size-க்கு resize பண்ணுங்க',
      reason: 'Required for batch training in CNNs & Vision Transformers',
      reasonTa: 'Batch training-க்கு எல்லா image dimensions-ம் ஒரே மாதிரி இருக்கணும்',
      priority: 'critical',
    });
  }

  function scoreDrop(amount: number) {
    healthScore -= amount;
  }

  if (totalImages < 200) {
    scoreDrop(15);
    warnings.push({
      severity: 'medium',
      title: `Small image dataset (${totalImages} image${totalImages === 1 ? '' : 's'})`,
      titleTa: `குறைந்த எண்ணிக்கையிலான Images (${totalImages})`,
      detail: 'Do NOT train a CNN from scratch! Use Transfer Learning (MobileNetV2, EfficientNet, ResNet, or CLIP zero-shot).',
      detailTa: 'புதுசா CNN train பண்ணாதீங்க! Transfer Learning (MobileNetV2 / EfficientNet / ResNet / CLIP) use பண்ணுங்க.',
    });
    preprocessingSteps.push({
      step: 'Apply Data Augmentation (RandomHorizontalFlip, Rotation, ColorJitter)',
      stepTa: 'Data Augmentation போடுங்க (Flip, Rotation, ColorJitter)',
      reason: 'Artificially expands small image datasets and prevents overfitting',
      reasonTa: 'குறைவான images இருந்தாலும் overfitting குறைச்சு accuracy ஏத்தும்',
      priority: 'critical',
    });
  }

  if (corruptedImages > 0) {
    scoreDrop(15);
    warnings.push({
      severity: 'high',
      title: `${corruptedImages} corrupted/unreadable image(s)`,
      titleTa: `${corruptedImages} Corrupted images இருக்கு`,
      detail: 'Remove unreadable files before creating your PyTorch/Keras DataLoader.',
      detailTa: 'DataLoader error வராம இருக்க corrupted files-ஐ நீக்குங்க.',
    });
  }

  if (classImbalanceRatio && classImbalanceRatio >= 2.5) {
    scoreDrop(10);
    warnings.push({
      severity: 'medium',
      title: `Class imbalance (${classImbalanceRatio}:1 across folders)`,
      titleTa: `Folders-ல Class Imbalance (${classImbalanceRatio}:1)`,
      detail: 'Use WeightedRandomSampler, Focal Loss, or targeted augmentation on minority classes.',
      detailTa: 'குறைவா இருக்க class-க்கு extra augmentation அல்லது class weights போடுங்க.',
    });
  }

  preprocessingSteps.push({
    step: 'Normalize pixel values using ImageNet mean/std ([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])',
    stepTa: 'ImageNet mean/std வச்சு pixel values Normalize பண்ணுங்க',
    reason: 'Matches the scale pretrained backbones were trained on',
    reasonTa: 'Pretrained models எதிர்பார்க்கும் pixel scale-க்கு match பண்ணும்',
    priority: 'critical',
  });

  if (grayscalePct > 50) {
    preprocessingSteps.push({
      step: 'Convert 1-channel Grayscale to 3-channel RGB (or adjust first Conv layer)',
      stepTa: 'Grayscale images-ஐ 3-channel RGB ஆக convert பண்ணுங்க',
      reason: `${grayscalePct}% of images are grayscale while most pretrained models expect 3 channels`,
      reasonTa: `${grayscalePct}% images grayscale-ஆ இருக்கு, pretrained backbones 3 channels கேட்கும்`,
      priority: 'recommended',
    });
  }

  if (labeledClasses.length === 0) {
    warnings.push({
      severity: 'low',
      title: 'No class folders detected',
      titleTa: 'Class folders detect ஆகல',
      detail: 'For image classification, zip folders named after each class (e.g., cats/, dogs/). We still analyzed image quality & suggested Vision models!',
      detailTa: 'Classification-க்கு class பேர்ல folders போட்டு ZIP அப்லோட் பண்ணலாம் (உதா: cats/, dogs/). இப்போதைக்கு Vision models suggest பண்ணியிருக்கோம்!',
    });
  }

  return {
    modality: 'image',
    fileName,
    totalImages,
    validImages: valid.length,
    corruptedImages,
    totalSizeBytes,
    uniqueClasses,
    classDistribution,
    classImbalanceRatio,
    avgWidth,
    avgHeight,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    uniformResolution,
    avgBrightness,
    avgContrast,
    avgRGB,
    grayscalePct,
    detectedTask,
    samples,
    healthScore: Math.max(30, Math.min(100, healthScore)),
    warnings,
    preprocessingSteps,
  };
}
