export type DatasetModality = 'tabular' | 'image' | 'text';

export type MLTaskType =
  | 'classification_binary'
  | 'classification_multiclass'
  | 'regression'
  | 'time_series'
  | 'clustering'
  | 'nlp_classification'
  | 'nlp_generation_or_topic'
  | 'image_classification_binary'
  | 'image_classification_multiclass'
  | 'image_feature_or_detection';

export type ColumnType =
  | 'numeric'
  | 'categorical'
  | 'boolean'
  | 'datetime'
  | 'text'
  | 'id'
  | 'constant';

export type LanguageMode = 'en' | 'ta';

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  uniqueRatio: number;
  sampleValues: string[];
  // Numeric stats
  mean?: number;
  std?: number;
  min?: number;
  max?: number;
  median?: number;
  skewness?: number;
  outlierPct?: number;
  histogram?: { bin: string; count: number }[];
  // Categorical / Boolean stats
  topValues?: { label: string; count: number; pct: number }[];
  // Text stats
  avgLength?: number;
  avgWords?: number;
}

export interface CorrelationPair {
  a: string;
  b: string;
  value: number;
}

export interface TabularProfile {
  modality: 'tabular';
  fileName: string;
  fileSizeBytes: number;
  rowCount: number;
  colCount: number;
  duplicateRows: number;
  missingCellPct: number;
  columns: ColumnProfile[];
  rawRows: Record<string, unknown>[];
  headers: string[];
  suggestedTarget: string | null;
  detectedTask: MLTaskType;
  hasDatetimeColumn: boolean;
  datetimeColumn: string | null;
  dominantTextColumn: string | null;
  classImbalanceRatio: number | null;
  correlationMatrix: { labels: string[]; values: number[][] };
  highCorrelations: CorrelationPair[];
  healthScore: number;
  warnings: DataWarning[];
  preprocessingSteps: PreprocessingStep[];
}

export interface ImageSample {
  name: string;
  className: string;
  width: number;
  height: number;
  aspectRatio: number;
  fileSizeBytes: number;
  channels: 'RGB' | 'Grayscale' | 'RGBA';
  brightness: number; // 0..255
  contrast: number; // std dev
  avgR: number;
  avgG: number;
  avgB: number;
  previewUrl: string;
  corrupted?: boolean;
}

export interface ImageProfile {
  modality: 'image';
  fileName: string;
  totalImages: number;
  validImages: number;
  corruptedImages: number;
  totalSizeBytes: number;
  uniqueClasses: string[];
  classDistribution: { label: string; count: number; pct: number }[];
  classImbalanceRatio: number | null;
  avgWidth: number;
  avgHeight: number;
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  uniformResolution: boolean;
  avgBrightness: number;
  avgContrast: number;
  avgRGB: { r: number; g: number; b: number };
  grayscalePct: number;
  detectedTask: MLTaskType;
  samples: ImageSample[];
  healthScore: number;
  warnings: DataWarning[];
  preprocessingSteps: PreprocessingStep[];
}

export interface TextProfile {
  modality: 'text';
  fileName: string;
  fileSizeBytes: number;
  documentCount: number;
  totalWords: number;
  avgWordsPerDoc: number;
  minWords: number;
  maxWords: number;
  vocabularySize: number;
  typeTokenRatio: number;
  avgCharsPerDoc: number;
  emptyDocs: number;
  topWords: { word: string; count: number }[];
  lengthHistogram: { bin: string; count: number }[];
  languageHint: string;
  detectedTask: MLTaskType;
  sampleTexts: string[];
  healthScore: number;
  warnings: DataWarning[];
  preprocessingSteps: PreprocessingStep[];
}

export type DatasetProfile = TabularProfile | ImageProfile | TextProfile;

export interface DataWarning {
  severity: 'high' | 'medium' | 'low' | 'good';
  title: string;
  titleTa: string;
  detail: string;
  detailTa: string;
}

export interface PreprocessingStep {
  step: string;
  stepTa: string;
  reason: string;
  reasonTa: string;
  priority: 'critical' | 'recommended' | 'optional';
}

export interface AlgorithmRecommendation {
  id: string;
  name: string;
  family: string;
  fitScore: number; // 0..100
  badge?: 'Best Pick' | 'Great Baseline' | 'High Accuracy' | 'Fast & Light' | 'State of the Art';
  speed: 'Very Fast' | 'Fast' | 'Moderate' | 'Slow';
  interpretability: 'High' | 'Medium' | 'Low';
  dataSizeFit: string;
  summary: string;
  summaryTa: string;
  whyItFits: string[];
  whyItFitsTa: string[];
  pros: string[];
  cons: string[];
  keyHyperparams: { name: string; value: string; tip: string }[];
  library: 'scikit-learn' | 'xgboost' | 'lightgbm' | 'pytorch' | 'huggingface' | 'statsmodels';
  metricsToWatch: string[];
  sklearnKey?: string;
}

export interface TrainingResultRow {
  name: string;
  primaryMetric: number;
  primaryLabel: string;
  secondaryMetric: number;
  secondaryLabel: string;
  extraMetric?: number;
  extraLabel?: string;
  cvMean: number;
  cvStd: number;
  trainTimeMs: number;
}

export interface LiveTrainingResponse {
  task: string;
  rowsUsed: number;
  sampled: boolean;
  cvFolds: number;
  featuresUsed: string[];
  droppedColumns: string[];
  classLabels?: string[];
  bestModel: string;
  modelId: string;
  leaderboard: TrainingResultRow[];
  confusionMatrix?: number[][] | null;
  featureImportances: { feature: string; importance: number }[];
}
