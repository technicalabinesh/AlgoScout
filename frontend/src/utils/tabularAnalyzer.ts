import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnProfile,
  ColumnType,
  CorrelationPair,
  DataWarning,
  MLTaskType,
  PreprocessingStep,
  TabularProfile,
} from '../types/dataset';

const TARGET_NAME_HINTS = [
  'target',
  'label',
  'class',
  'y',
  'outcome',
  'result',
  'price',
  'salary',
  'sales',
  'revenue',
  'churn',
  'survived',
  'diagnosis',
  'species',
  'category',
  'sentiment',
  'score',
  'status',
  'default',
  'fraud',
  'spam',
  'rating',
  'demand',
  'value',
];

const ID_NAME_HINTS = ['id', 'uuid', 'guid', 'index', 'row_id', 'unnamed: 0', 'serial', 'sno', 'pk'];

const DATE_REGEX =
  /^\d{4}[-/]\d{1,2}[-/]\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?)?$|^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/;

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return trimmed === '' || trimmed === 'null' || trimmed === 'nan' || trimmed === 'none' || trimmed === 'na' || trimmed === 'n/a';
  }
  return false;
}

function toNumber(val: unknown): number | null {
  if (isMissing(val)) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/,/g, '');
    if (cleaned === '') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function inferColumnType(name: string, values: unknown[]): ColumnType {
  const nonMissing = values.filter((v) => !isMissing(v));
  if (nonMissing.length === 0) return 'constant';

  const uniqueSet = new Set(nonMissing.map((v) => String(v).trim()));
  const uniqueCount = uniqueSet.size;
  const uniqueRatio = uniqueCount / nonMissing.length;
  const lowerName = name.trim().toLowerCase();

  if (uniqueCount <= 1) return 'constant';

  // Boolean check
  const boolTokens = new Set(['true', 'false', 'yes', 'no', '0', '1', 'y', 'n', 't', 'f']);
  if (uniqueCount === 2 && [...uniqueSet].every((s) => boolTokens.has(s.toLowerCase()))) {
    return 'boolean';
  }

  // Datetime check
  const sample = nonMissing.slice(0, 60);
  const dateHits = sample.filter((v) => {
    const s = String(v).trim();
    return DATE_REGEX.test(s) || (s.length >= 8 && lowerName.includes('date') && !Number.isNaN(Date.parse(s)));
  }).length;
  if (dateHits / sample.length >= 0.8) {
    return 'datetime';
  }

  // Numeric check
  const numValues = nonMissing.map(toNumber).filter((n): n is number => n !== null);
  if (numValues.length / nonMissing.length >= 0.85) {
    const isIdHint = ID_NAME_HINTS.some((h) => lowerName === h || lowerName.endsWith(`_${h}`));
    if (isIdHint && uniqueRatio > 0.95) return 'id';
    if (lowerName === 'id' && uniqueCount === nonMissing.length) return 'id';
    return 'numeric';
  }

  // String length check for free text vs categorical
  const avgLen = nonMissing.reduce<number>((sum, v) => sum + String(v).trim().length, 0) / nonMissing.length;
  const avgWords =
    nonMissing.reduce<number>((sum, v) => sum + String(v).trim().split(/\s+/).filter(Boolean).length, 0) /
    nonMissing.length;

  if ((ID_NAME_HINTS.some((h) => lowerName === h || lowerName.endsWith(`_${h}`))) && uniqueRatio > 0.9) {
    return 'id';
  }

  if (avgLen >= 35 || avgWords >= 6) {
    return 'text';
  }

  if (uniqueRatio > 0.95 && nonMissing.length > 30 && avgLen > 12) {
    return 'id';
  }

  return 'categorical';
}

function buildNumericHistogram(nums: number[], bins = 10): { bin: string; count: number }[] {
  if (nums.length === 0) return [];
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  if (min === max) return [{ bin: min.toFixed(1), count: nums.length }];
  const step = (max - min) / bins;
  const counts = new Array(bins).fill(0);
  for (const n of nums) {
    let idx = Math.floor((n - min) / step);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    counts[idx] += 1;
  }
  return counts.map((count, i) => {
    const start = min + i * step;
    const end = start + step;
    const fmt = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1));
    return { bin: `${fmt(start)}–${fmt(end)}`, count };
  });
}

function computeNumericStats(nums: number[]) {
  const n = nums.length;
  if (n === 0) return {};
  const sorted = [...nums].sort((a, b) => a - b);
  const mean = nums.reduce((a, b) => a + b, 0) / n;
  const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(n - 1, 1);
  const std = Math.sqrt(variance);
  const min = sorted[0];
  const max = sorted[n - 1];
  const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
  const q1 = sorted[Math.floor(n * 0.25)];
  const q3 = sorted[Math.floor(n * 0.75)];
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;
  const outliers = iqr > 0 ? nums.filter((v) => v < lowFence || v > highFence).length : 0;
  const skewness =
    std > 0 && n > 2 ? nums.reduce((sum, v) => sum + ((v - mean) / std) ** 3, 0) / n : 0;

  return {
    mean: Number(mean.toFixed(3)),
    std: Number(std.toFixed(3)),
    min: Number(min.toFixed(3)),
    max: Number(max.toFixed(3)),
    median: Number(median.toFixed(3)),
    skewness: Number(skewness.toFixed(2)),
    outlierPct: Number(((outliers / n) * 100).toFixed(1)),
    histogram: buildNumericHistogram(nums, 10),
  };
}

function pearsonCorrelation(x: (number | null)[], y: (number | null)[]): number {
  const pairs: [number, number][] = [];
  for (let i = 0; i < x.length; i++) {
    if (x[i] !== null && y[i] !== null) pairs.push([x[i]!, y[i]!]);
  }
  if (pairs.length < 3) return 0;
  const mx = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
  const my = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (const [a, b] of pairs) {
    const da = a - mx;
    const db = b - my;
    num += da * db;
    dx += da * da;
    dy += db * db;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : Number((num / denom).toFixed(2));
}

export function detectSuggestedTarget(columns: ColumnProfile[]): string | null {
  const usable = columns.filter((c) => c.type !== 'id' && c.type !== 'constant' && c.type !== 'datetime');
  if (usable.length === 0) return null;

  // Priority 1: exact name hint match
  for (const hint of TARGET_NAME_HINTS) {
    const exact = usable.find((c) => c.name.trim().toLowerCase() === hint);
    if (exact) return exact.name;
  }
  // Priority 2: partial hint match
  for (const hint of TARGET_NAME_HINTS) {
    const partial = usable.find((c) => c.name.trim().toLowerCase().includes(hint));
    if (partial) return partial.name;
  }
  // Priority 3: last column if not free text
  const last = usable[usable.length - 1];
  if (last && (last.type === 'categorical' || last.type === 'boolean' || last.type === 'numeric')) {
    return last.name;
  }
  return null;
}

export function inferTaskForTarget(
  columns: ColumnProfile[],
  targetName: string | null,
  hasDatetime: boolean,
  dominantTextCol: string | null,
  rowCount: number
): MLTaskType {
  if (!targetName) {
    return 'clustering';
  }
  const col = columns.find((c) => c.name === targetName);
  if (!col) return 'clustering';

  // Check NLP classification: text feature dominates and target is categorical/boolean
  if (dominantTextCol && dominantTextCol !== targetName) {
    const nonMeta = columns.filter((c) => c.name !== targetName && c.type !== 'id' && c.type !== 'constant');
    const textCols = nonMeta.filter((c) => c.type === 'text');
    if (textCols.length >= nonMeta.length * 0.5 && (col.type === 'categorical' || col.type === 'boolean')) {
      return 'nlp_classification';
    }
  }

  // Time series detection: has datetime + numeric target + enough ordered rows
  if (hasDatetime && col.type === 'numeric' && rowCount >= 20) {
    const otherNumeric = columns.filter((c) => c.name !== targetName && c.type === 'numeric').length;
    if (otherNumeric <= 2) return 'time_series';
  }

  if (col.type === 'boolean' || (col.type === 'categorical' && col.uniqueCount === 2)) {
    return 'classification_binary';
  }
  if (col.type === 'categorical') {
    return 'classification_multiclass';
  }
  if (col.type === 'numeric') {
    if (col.uniqueCount === 2) return 'classification_binary';
    if (col.uniqueCount <= 10 && col.uniqueRatio < 0.05) return 'classification_multiclass';
    return 'regression';
  }
  return 'clustering';
}

export function computeWarningsAndHealth(profile: {
  rowCount: number;
  missingCellPct: number;
  duplicateRows: number;
  columns: ColumnProfile[];
  classImbalanceRatio: number | null;
  highCorrelations: CorrelationPair[];
  detectedTask: MLTaskType;
}): { healthScore: number; warnings: DataWarning[]; preprocessingSteps: PreprocessingStep[] } {
  const warnings: DataWarning[] = [];
  const preprocessingSteps: PreprocessingStep[] = [];
  let score = 100;

  if (profile.rowCount < 100) {
    score -= 12;
    warnings.push({
      severity: 'medium',
      title: `Small dataset (${profile.rowCount} rows)`,
      titleTa: `சிறிய டேட்டா செட் (${profile.rowCount} rows)`,
      detail: 'Complex deep models may overfit. Prefer simpler models with cross-validation.',
      detailTa: 'Deep models overfitting ஆகலாம். Simple models + Cross-Validation use பண்ணுங்க.',
    });
  }

  if (profile.missingCellPct > 20) {
    score -= 22;
    warnings.push({
      severity: 'high',
      title: `High missing values (${profile.missingCellPct.toFixed(1)}%)`,
      titleTa: `அதிக Missing Values (${profile.missingCellPct.toFixed(1)}%)`,
      detail: 'Over 20% of cells are empty. Use imputation or drop heavily missing columns.',
      detailTa: '20%-க்கு மேல டேட்டா missing. Imputation (Median/Mode) அல்லது column drop பண்ணுங்க.',
    });
    preprocessingSteps.push({
      step: 'Impute missing values (Median for numeric, Mode for categorical)',
      stepTa: 'Missing values-ஐ நிரப்புங்க (Numeric: Median, Categorical: Mode)',
      reason: `${profile.missingCellPct.toFixed(1)}% missing cells detected`,
      reasonTa: `${profile.missingCellPct.toFixed(1)}% cells காலியாக உள்ளது`,
      priority: 'critical',
    });
  } else if (profile.missingCellPct > 0) {
    score -= Math.min(12, Math.round(profile.missingCellPct * 0.8));
    warnings.push({
      severity: 'low',
      title: `Some missing values (${profile.missingCellPct.toFixed(1)}%)`,
      titleTa: `கொஞ்சம் Missing Values (${profile.missingCellPct.toFixed(1)}%)`,
      detail: 'Impute missing entries inside a pipeline to prevent data leakage.',
      detailTa: 'Data leakage வராம இருக்க Pipeline-க்குள்ள Imputation use பண்ணுங்க.',
    });
    preprocessingSteps.push({
      step: 'Handle missing values using SimpleImputer',
      stepTa: 'SimpleImputer வச்சு missing values handle பண்ணுங்க',
      reason: `${profile.missingCellPct.toFixed(1)}% missing cells detected`,
      reasonTa: `${profile.missingCellPct.toFixed(1)}% காலியான values இருக்கு`,
      priority: 'recommended',
    });
  }

  if (profile.duplicateRows > 0) {
    const dupPct = (profile.duplicateRows / Math.max(profile.rowCount, 1)) * 100;
    if (dupPct > 5) score -= 10;
    else score -= 4;
    warnings.push({
      severity: dupPct > 5 ? 'medium' : 'low',
      title: `${profile.duplicateRows} duplicate rows (${dupPct.toFixed(1)}%)`,
      titleTa: `${profile.duplicateRows} Duplicate Rows (${dupPct.toFixed(1)}%)`,
      detail: 'Duplicate rows can leak between train and test splits and inflate metrics.',
      detailTa: 'Duplicate rows இருந்தா accuracy பொய்யா அதிகமா காட்டும். Remove பண்றது safe.',
    });
    preprocessingSteps.push({
      step: 'Drop exact duplicate rows before train/test split',
      stepTa: 'Train/Test split பண்றதுக்கு முன்னாடி duplicate rows-ஐ remove பண்ணுங்க',
      reason: `${profile.duplicateRows} duplicates found`,
      reasonTa: `${profile.duplicateRows} duplicate rows இருக்கு`,
      priority: dupPct > 5 ? 'critical' : 'recommended',
    });
  }

  const idCols = profile.columns.filter((c) => c.type === 'id' || c.type === 'constant');
  if (idCols.length > 0) {
    preprocessingSteps.push({
      step: `Drop ID / constant columns (${idCols.map((c) => c.name).slice(0, 4).join(', ')})`,
      stepTa: `ID / Constant columns-ஐ drop பண்ணுங்க (${idCols.map((c) => c.name).slice(0, 4).join(', ')})`,
      reason: 'They add noise or cause overfitting without predictive signal',
      reasonTa: 'இதால மாடல் கற்றுக்கொள்ள ஒன்னுமே இல்ல, noise தான் அதிகமாகும்',
      priority: 'critical',
    });
  }

  const catCols = profile.columns.filter((c) => c.type === 'categorical' || c.type === 'boolean');
  if (catCols.length > 0) {
    preprocessingSteps.push({
      step: `Encode ${catCols.length} categorical column(s) (One-Hot / Target Encoding)`,
      stepTa: `${catCols.length} Categorical columns-ஐ Encode பண்ணுங்க (One-Hot / Ordinal)`,
      reason: 'Most ML algorithms require numerical input arrays',
      reasonTa: 'ML அல்காரிதம்களுக்கு numbers தான் புரியும், text categories புரியாது',
      priority: 'critical',
    });
  }

  const numCols = profile.columns.filter((c) => c.type === 'numeric');
  if (numCols.length >= 2) {
    preprocessingSteps.push({
      step: 'Scale numeric features (StandardScaler / RobustScaler)',
      stepTa: 'Numeric features-ஐ Scale பண்ணுங்க (StandardScaler)',
      reason: 'Essential for KNN, SVM, Logistic/Linear Regression, K-Means & Neural Nets',
      reasonTa: 'KNN, SVM, Logistic Regression, K-Means மாடல்களுக்கு scaling ரொம்ப முக்கியம்',
      priority: 'recommended',
    });
  }

  const skewedCols = numCols.filter((c) => Math.abs(c.skewness ?? 0) > 1.5);
  if (skewedCols.length > 0) {
    score -= 5;
    preprocessingSteps.push({
      step: `Apply log1p/PowerTransformer to skewed features (${skewedCols.map((c) => c.name).slice(0, 3).join(', ')})`,
      stepTa: `Skewed columns-க்கு log transform போடுங்க (${skewedCols.map((c) => c.name).slice(0, 3).join(', ')})`,
      reason: 'Reduces extreme skew for linear and distance-based models',
      reasonTa: 'Extreme values balance ஆகி linear models நல்லா வேலை செய்யும்',
      priority: 'optional',
    });
  }

  const highOutliers = numCols.filter((c) => (c.outlierPct ?? 0) > 5);
  if (highOutliers.length > 0) {
    score -= 6;
    warnings.push({
      severity: 'medium',
      title: `Outliers detected in ${highOutliers.length} column(s)`,
      titleTa: `${highOutliers.length} Column(s)-ல Outliers இருக்கு`,
      detail: `Columns like ${highOutliers.slice(0, 3).map((c) => c.name).join(', ')} have >5% IQR outliers. Tree models handle them well.`,
      detailTa: `${highOutliers.slice(0, 3).map((c) => c.name).join(', ')} போன்ற columns-ல outliers அதிகம். Tree models நல்லா handle பண்ணும்.`,
    });
  }

  if (profile.classImbalanceRatio && profile.classImbalanceRatio >= 3) {
    score -= 10;
    warnings.push({
      severity: profile.classImbalanceRatio >= 6 ? 'high' : 'medium',
      title: `Class imbalance (${profile.classImbalanceRatio.toFixed(1)}:1 ratio)`,
      titleTa: `Class Imbalance இருக்கு (${profile.classImbalanceRatio.toFixed(1)}:1 ratio)`,
      detail: 'Use F1-score / ROC-AUC instead of raw Accuracy, and apply class_weight="balanced" or SMOTE.',
      detailTa: 'Accuracy மட்டும் நம்பாதீங்க! F1-score, ROC-AUC பாருங்க + class_weight="balanced" போடுங்க.',
    });
    preprocessingSteps.push({
      step: 'Use stratified split + class_weight="balanced" or SMOTE',
      stepTa: 'Stratified split + class_weight="balanced" அல்லது SMOTE use பண்ணுங்க',
      reason: `Majority class is ${profile.classImbalanceRatio.toFixed(1)}x larger than minority class`,
      reasonTa: 'ஒரு class அதிகமாகவும் இன்னொன்னு குறைவாகவும் இருக்கு',
      priority: 'critical',
    });
  }

  if (profile.highCorrelations.length > 0) {
    score -= 4;
    warnings.push({
      severity: 'low',
      title: `Multicollinearity (${profile.highCorrelations.length} strongly correlated pair(s))`,
      titleTa: `அதிக Correlation உள்ள ஜோடிகள் (${profile.highCorrelations.length})`,
      detail: `e.g., ${profile.highCorrelations[0].a} ↔ ${profile.highCorrelations[0].b} (r=${profile.highCorrelations[0].value}). Use Ridge/Lasso or tree ensembles.`,
      detailTa: `உதாரணம்: ${profile.highCorrelations[0].a} ↔ ${profile.highCorrelations[0].b} (r=${profile.highCorrelations[0].value}). Ridge/Lasso அல்லது Tree models சிறந்தது.`,
    });
  }

  if (profile.detectedTask === 'nlp_classification') {
    preprocessingSteps.push({
      step: 'Clean text & vectorize with TF-IDF (1–2 n-grams) or Transformer embeddings',
      stepTa: 'Text clean பண்ணி TF-IDF (1-2 n-grams) அல்லது Transformer embeddings use பண்ணுங்க',
      reason: 'Transforms raw text into numerical vectors for ML/DL models',
      reasonTa: 'Raw text-ஐ numbers-ஆ மாத்துனா தான் ML models train ஆகும்',
      priority: 'critical',
    });
  }

  if (warnings.length === 0) {
    warnings.push({
      severity: 'good',
      title: 'Clean dataset ready for modeling!',
      titleTa: 'செம clean டேட்டா செட்! மாடல் போட ரெடி!',
      detail: 'No major quality issues detected. You can jump straight into benchmarking.',
      detailTa: 'பெரிய பிரச்சனை எதுவும் இல்ல. நேரா அல்காரிதம் try பண்ணலாம்!',
    });
  }

  return {
    healthScore: Math.max(25, Math.min(100, Math.round(score))),
    warnings,
    preprocessingSteps,
  };
}

export function buildTabularProfileFromRows(
  rows: Record<string, unknown>[],
  fileName: string,
  fileSizeBytes: number,
  overrideTarget?: string | null
): TabularProfile {
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const rowCount = rows.length;
  const colCount = headers.length;

  // Duplicate detection (sample cap for speed)
  const seen = new Set<string>();
  let duplicateRows = 0;
  const dupCheckLimit = Math.min(rows.length, 5000);
  for (let i = 0; i < dupCheckLimit; i++) {
    const sig = JSON.stringify(rows[i]);
    if (seen.has(sig)) duplicateRows++;
    else seen.add(sig);
  }

  let totalMissing = 0;
  const numericVectors: Record<string, (number | null)[]> = {};

  const columns: ColumnProfile[] = headers.map((header) => {
    const colValues = rows.map((r) => r[header]);
    const missingCount = colValues.filter(isMissing).length;
    totalMissing += missingCount;
    const nonMissing = colValues.filter((v) => !isMissing(v));
    const uniqueCount = new Set(nonMissing.map((v) => String(v).trim())).size;
    const uniqueRatio = nonMissing.length > 0 ? Number((uniqueCount / nonMissing.length).toFixed(3)) : 0;
    const type = inferColumnType(header, colValues);

    const profile: ColumnProfile = {
      name: header,
      type,
      missingCount,
      missingPct: Number(((missingCount / Math.max(rowCount, 1)) * 100).toFixed(1)),
      uniqueCount,
      uniqueRatio,
      sampleValues: nonMissing.slice(0, 4).map((v) => String(v).slice(0, 40)),
    };

    if (type === 'numeric') {
      const vec = colValues.map(toNumber);
      numericVectors[header] = vec;
      const validNums = vec.filter((n): n is number => n !== null);
      Object.assign(profile, computeNumericStats(validNums));
    } else if (type === 'categorical' || type === 'boolean') {
      const counts = new Map<string, number>();
      for (const v of nonMissing) {
        const key = String(v).trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      profile.topValues = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([label, count]) => ({
          label: label.length > 24 ? `${label.slice(0, 22)}…` : label,
          count,
          pct: Number(((count / Math.max(nonMissing.length, 1)) * 100).toFixed(1)),
        }));
    } else if (type === 'text') {
      const avgLength =
        nonMissing.reduce<number>((sum, v) => sum + String(v).trim().length, 0) / Math.max(nonMissing.length, 1);
      const avgWords =
        nonMissing.reduce<number>((sum, v) => sum + String(v).trim().split(/\s+/).filter(Boolean).length, 0) /
        Math.max(nonMissing.length, 1);
      profile.avgLength = Math.round(avgLength);
      profile.avgWords = Number(avgWords.toFixed(1));
    }

    return profile;
  });

  const missingCellPct = Number(((totalMissing / Math.max(rowCount * colCount, 1)) * 100).toFixed(1));

  // Correlation matrix (limit to top 10 numeric columns)
  const corrLabels = Object.keys(numericVectors).slice(0, 10);
  const corrValues: number[][] = [];
  const highCorrelations: CorrelationPair[] = [];
  for (let i = 0; i < corrLabels.length; i++) {
    const row: number[] = [];
    for (let j = 0; j < corrLabels.length; j++) {
      if (i === j) {
        row.push(1);
      } else {
        const val = pearsonCorrelation(numericVectors[corrLabels[i]], numericVectors[corrLabels[j]]);
        row.push(val);
        if (i < j && Math.abs(val) >= 0.8) {
          highCorrelations.push({ a: corrLabels[i], b: corrLabels[j], value: val });
        }
      }
    }
    corrValues.push(row);
  }

  const datetimeCol = columns.find((c) => c.type === 'datetime')?.name ?? null;
  const textCol = columns.find((c) => c.type === 'text')?.name ?? null;
  const suggestedTarget = overrideTarget !== undefined ? overrideTarget : detectSuggestedTarget(columns);
  const detectedTask = inferTaskForTarget(columns, suggestedTarget, Boolean(datetimeCol), textCol, rowCount);

  let classImbalanceRatio: number | null = null;
  if (
    suggestedTarget &&
    (detectedTask === 'classification_binary' ||
      detectedTask === 'classification_multiclass' ||
      detectedTask === 'nlp_classification')
  ) {
    const tCol = columns.find((c) => c.name === suggestedTarget);
    if (tCol?.topValues && tCol.topValues.length >= 2) {
      const maxC = tCol.topValues[0].count;
      const minC = tCol.topValues[tCol.topValues.length - 1].count;
      if (minC > 0) classImbalanceRatio = Number((maxC / minC).toFixed(2));
    }
  }

  const { healthScore, warnings, preprocessingSteps } = computeWarningsAndHealth({
    rowCount,
    missingCellPct,
    duplicateRows,
    columns,
    classImbalanceRatio,
    highCorrelations,
    detectedTask,
  });

  return {
    modality: 'tabular',
    fileName,
    fileSizeBytes,
    rowCount,
    colCount,
    duplicateRows,
    missingCellPct,
    columns,
    rawRows: rows,
    headers,
    suggestedTarget,
    detectedTask,
    hasDatetimeColumn: Boolean(datetimeCol),
    datetimeColumn: datetimeCol,
    dominantTextColumn: textCol,
    classImbalanceRatio,
    correlationMatrix: { labels: corrLabels, values: corrValues },
    highCorrelations,
    healthScore,
    warnings,
    preprocessingSteps,
  };
}

export async function parseTabularFile(file: File): Promise<TabularProfile> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'csv' || ext === 'tsv') {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      delimiter: ext === 'tsv' ? '\t' : '',
    });
    if (!parsed.data || parsed.data.length === 0) {
      throw new Error('The uploaded CSV/TSV file contains no rows.');
    }
    return buildTabularProfileFromRows(parsed.data, file.name, file.size);
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
    if (!rows.length) throw new Error('The uploaded Excel file is empty.');
    return buildTabularProfileFromRows(rows, file.name, file.size);
  }

  if (ext === 'json' || ext === 'jsonl') {
    const text = await file.text();
    let rows: Record<string, unknown>[] = [];
    if (ext === 'jsonl') {
      rows = text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => JSON.parse(l) as Record<string, unknown>);
    } else {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) rows = parsed;
      else if (parsed && typeof parsed === 'object') {
        const firstArray = Object.values(parsed).find((v) => Array.isArray(v)) as Record<string, unknown>[] | undefined;
        rows = firstArray ?? [parsed as Record<string, unknown>];
      }
    }
    if (!rows.length) throw new Error('The uploaded JSON file contains no records.');
    return buildTabularProfileFromRows(rows, file.name, file.size);
  }

  throw new Error(`Unsupported tabular file format: .${ext}`);
}

export function recomputeTargetAnalysis(profile: TabularProfile, newTarget: string | null): TabularProfile {
  const detectedTask = inferTaskForTarget(
    profile.columns,
    newTarget,
    profile.hasDatetimeColumn,
    profile.dominantTextColumn,
    profile.rowCount
  );

  let classImbalanceRatio: number | null = null;
  if (
    newTarget &&
    (detectedTask === 'classification_binary' ||
      detectedTask === 'classification_multiclass' ||
      detectedTask === 'nlp_classification')
  ) {
    const tCol = profile.columns.find((c) => c.name === newTarget);
    if (tCol?.topValues && tCol.topValues.length >= 2) {
      const maxC = tCol.topValues[0].count;
      const minC = tCol.topValues[tCol.topValues.length - 1].count;
      if (minC > 0) classImbalanceRatio = Number((maxC / minC).toFixed(2));
    }
  }

  const { healthScore, warnings, preprocessingSteps } = computeWarningsAndHealth({
    rowCount: profile.rowCount,
    missingCellPct: profile.missingCellPct,
    duplicateRows: profile.duplicateRows,
    columns: profile.columns,
    classImbalanceRatio,
    highCorrelations: profile.highCorrelations,
    detectedTask,
  });

  return {
    ...profile,
    suggestedTarget: newTarget,
    detectedTask,
    classImbalanceRatio,
    healthScore,
    warnings,
    preprocessingSteps,
  };
}
