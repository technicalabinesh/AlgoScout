import type { DataWarning, PreprocessingStep, TextProfile } from '../types/dataset';

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
  'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'is', 'are', 'was', 'were', 'been',
  'has', 'had', 'can', 'could', 'should', 'may', 'might', 'must', 'shall', 'just', 'very', 'no',
  'than', 'then', 'into', 'also', 'our', 'your', 'its', 'more', 'some', 'such', 'only', 'over',
]);

function detectLanguageHint(text: string): string {
  const sample = text.slice(0, 3000);
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'Tamil / Multilingual (Indic Script)';
  if (/[\u0900-\u097F]/.test(sample)) return 'Hindi / Devanagari Script';
  if (/[\u0600-\u06FF]/.test(sample)) return 'Arabic Script';
  if (/[\u4E00-\u9FFF]/.test(sample)) return 'Chinese (CJK)';
  return 'English / Latin Script';
}

export async function analyzeTextFile(file: File): Promise<TextProfile> {
  const raw = await file.text();
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // If it's a single long document (e.g., few lines), split by paragraphs
  const docs =
    lines.length <= 3
      ? raw
          .split(/\n\s*\n/)
          .map((d) => d.trim())
          .filter(Boolean)
      : lines;

  const emptyDocs = Math.max(0, raw.split(/\r?\n/).length - lines.length);
  const wordFreq = new Map<string, number>();
  const vocab = new Set<string>();
  const docLengths: number[] = [];
  let totalWords = 0;
  let totalChars = 0;

  for (const doc of docs) {
    totalChars += doc.length;
    const tokens = doc
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s']/gu, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    docLengths.push(tokens.length);
    totalWords += tokens.length;
    for (const t of tokens) {
      vocab.add(t);
      if (!STOP_WORDS.has(t)) {
        wordFreq.set(t, (wordFreq.get(t) ?? 0) + 1);
      }
    }
  }

  const documentCount = Math.max(docs.length, 1);
  const avgWordsPerDoc = Number((totalWords / documentCount).toFixed(1));
  const avgCharsPerDoc = Math.round(totalChars / documentCount);
  const minWords = docLengths.length ? Math.min(...docLengths) : 0;
  const maxWords = docLengths.length ? Math.max(...docLengths) : 0;
  const vocabularySize = vocab.size;
  const typeTokenRatio = Number((vocabularySize / Math.max(totalWords, 1)).toFixed(3));

  const topWords = [...wordFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word, count]) => ({ word, count }));

  // Build length histogram
  const bins = 8;
  const step = Math.max(1, Math.ceil((maxWords - minWords) / bins));
  const lengthHistogram = new Array(bins).fill(0).map((_, i) => {
    const start = minWords + i * step;
    const end = start + step;
    const count = docLengths.filter((len) => len >= start && (i === bins - 1 ? len <= end : len < end)).length;
    return { bin: `${start}–${end}w`, count };
  });

  const languageHint = detectLanguageHint(raw);
  const warnings: DataWarning[] = [];
  const preprocessingSteps: PreprocessingStep[] = [];
  let healthScore = 100;

  if (documentCount < 50) {
    healthScore -= 15;
    warnings.push({
      severity: 'medium',
      title: `Small text corpus (${documentCount} documents)`,
      titleTa: `சிறிய Text டேட்டா (${documentCount} documents)`,
      detail: 'Use pretrained Embeddings (Sentence-BERT / OpenAI) or zero-shot Transformers instead of training word embeddings from scratch.',
      detailTa: 'புதுசா word embeddings train பண்ணாதீங்க. Pretrained Transformers / Sentence-BERT use பண்ணுங்க.',
    });
  }

  if (maxWords > 512) {
    healthScore -= 5;
    warnings.push({
      severity: 'low',
      title: `Long documents detected (max ${maxWords} words)`,
      titleTa: `பெரிய documents இருக்கு (max ${maxWords} words)`,
      detail: 'Standard BERT caps at 512 tokens. Consider chunking, Longformer/DeBERTa, or TF-IDF.',
      detailTa: 'BERT 512 tokens-க்கு மேல truncate பண்ணும். Chunking அல்லது TF-IDF/Longformer try பண்ணுங்க.',
    });
  }

  if (languageHint !== 'English / Latin Script') {
    warnings.push({
      severity: 'low',
      title: `Detected ${languageHint}`,
      titleTa: `${languageHint} detect ஆயிருக்கு`,
      detail: 'Use multilingual models like XLM-RoBERTa, mBERT, or IndicBERT instead of English-only BERT.',
      detailTa: 'English BERT-க்கு பதிலா XLM-RoBERTa, mBERT அல்லது IndicBERT use பண்ணுங்க.',
    });
  }

  preprocessingSteps.push(
    {
      step: 'Normalize text (remove URLs, HTML tags, extra whitespace; lowercase for TF-IDF)',
      stepTa: 'Text clean பண்ணுங்க (URLs, HTML tags, extra spaces நீக்குங்க)',
      reason: 'Reduces noisy vocabulary tokens',
      reasonTa: 'தேவையில்லாத noise words குறைக்கும்',
      priority: 'critical',
    },
    {
      step: 'Convert text to vectors (TF-IDF for classical ML, Tokenizer for Transformers)',
      stepTa: 'Text-ஐ vectors-ஆ மாத்துங்க (Classical ML: TF-IDF, DL: Tokenizer)',
      reason: 'Converts unstructured text into numeric tensors',
      reasonTa: 'மாடலுக்கு புரியிற மாதிரி numbers-ஆ மாத்தணும்',
      priority: 'critical',
    }
  );

  if (warnings.length === 0) {
    warnings.push({
      severity: 'good',
      title: 'Clean text corpus ready for NLP!',
      titleTa: 'NLP-க்கு செம clean text corpus!',
      detail: 'Good length distribution and vocabulary richness detected.',
      detailTa: 'Document length & vocabulary நல்லா balance-ஆ இருக்கு.',
    });
  }

  return {
    modality: 'text',
    fileName: file.name,
    fileSizeBytes: file.size,
    documentCount,
    totalWords,
    avgWordsPerDoc,
    minWords,
    maxWords,
    vocabularySize,
    typeTokenRatio,
    avgCharsPerDoc,
    emptyDocs,
    topWords,
    lengthHistogram,
    languageHint,
    detectedTask: 'nlp_generation_or_topic',
    sampleTexts: docs.slice(0, 5).map((d) => (d.length > 240 ? `${d.slice(0, 237)}…` : d)),
    healthScore: Math.max(35, Math.min(100, healthScore)),
    warnings,
    preprocessingSteps,
  };
}
