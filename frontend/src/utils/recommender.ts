import type { AlgorithmRecommendation, DatasetProfile, MLTaskType } from '../types/dataset';

export const TASK_LABELS: Record<MLTaskType, { en: string; ta: string; color: string }> = {
  classification_binary: { en: 'Binary Classification', ta: 'இரு-வகை வகைப்பாடு (Binary Classification)', color: 'from-cyan-500 to-blue-500' },
  classification_multiclass: { en: 'Multi-Class Classification', ta: 'பல-வகை வகைப்பாடு (Multi-Class)', color: 'from-indigo-500 to-purple-500' },
  regression: { en: 'Regression (Numeric Prediction)', ta: 'எண் கணிப்பு (Regression)', color: 'from-emerald-500 to-teal-500' },
  time_series: { en: 'Time-Series Forecasting', ta: 'நேர-தொடர் கணிப்பு (Time-Series)', color: 'from-amber-500 to-orange-500' },
  clustering: { en: 'Unsupervised Clustering', ta: 'குழுவாக்கம் (Clustering)', color: 'from-fuchsia-500 to-pink-500' },
  nlp_classification: { en: 'NLP Text Classification', ta: 'உரை வகைப்பாடு (NLP Classification)', color: 'from-sky-500 to-indigo-500' },
  nlp_generation_or_topic: { en: 'NLP Topic / Semantic Analysis', ta: 'உரை பகுப்பாய்வு (NLP Topics & Embeddings)', color: 'from-violet-500 to-purple-500' },
  image_classification_binary: { en: 'Binary Image Classification', ta: 'பட வகைப்பாடு (2 Classes)', color: 'from-rose-500 to-orange-500' },
  image_classification_multiclass: { en: 'Multi-Class Image Classification', ta: 'பல-வகை பட வகைப்பாடு (Image CNN/ViT)', color: 'from-pink-500 to-rose-500' },
  image_feature_or_detection: { en: 'Computer Vision / Feature Extraction', ta: 'படப் பகுப்பாய்வு (Computer Vision)', color: 'from-orange-500 to-amber-500' },
};

function clampScore(s: number): number {
  return Math.max(40, Math.min(99, Math.round(s)));
}

export function recommendAlgorithms(profile: DatasetProfile): AlgorithmRecommendation[] {
  if (profile.modality === 'image') {
    const n = profile.totalImages;
    const isSmall = n < 300;
    const isGray = profile.grayscalePct > 60;
    const isImbalanced = (profile.classImbalanceRatio ?? 1) >= 2.5;
    const isMulti = profile.detectedTask === 'image_classification_multiclass';

    const recs: AlgorithmRecommendation[] = [
      {
        id: 'efficientnet_b0',
        name: 'EfficientNet-B0 (Transfer Learning)',
        family: 'Convolutional Neural Network',
        fitScore: clampScore(isSmall ? 95 : 93),
        badge: 'Best Pick',
        speed: 'Fast',
        interpretability: 'Low',
        dataSizeFit: 'Best for 100 – 50,000 images',
        summary: 'Compound-scaled pretrained CNN delivering top accuracy per parameter on almost any image dataset.',
        summaryTa: 'கம்மியான images இருந்தாலும் சூப்பர் accuracy தர்ற Transfer Learning CNN மாடல்.',
        whyItFits: [
          isSmall ? `With only ${n} images, freezing pretrained ImageNet weights avoids overfitting.` : `Scales cleanly to your ${n} images with strong accuracy.`,
          isGray ? 'First conv layer adapts easily after converting grayscale to 3-channel RGB.' : 'Leverages rich RGB textures from ImageNet pretraining.',
          isImbalanced ? 'Pairs smoothly with Focal Loss or WeightedRandomSampler for imbalanced classes.' : 'Converges quickly with AdamW and cosine LR schedule.',
        ],
        whyItFitsTa: [
          isSmall ? `${n} images தான் இருக்கு, அதனால pretrained weights use பண்ணா overfitting வராது.` : `${n} images-க்கு ரொம்ப strong-ஆ வேலை செய்யும்.`,
          'MobileNet விட accuracy அதிகம், பெரிய ResNet விட fast!',
        ],
        pros: ['High accuracy with small datasets', 'Lightweight (~5.3M params)', 'Works well on free Colab GPUs'],
        cons: ['Needs 224×224 resizing', 'Black-box predictions (use Grad-CAM for explanations)'],
        keyHyperparams: [
          { name: 'img_size', value: '224×224', tip: 'Standard pretrained input resolution' },
          { name: 'lr', value: '1e-4 (head: 1e-3)', tip: 'Lower LR when unfreezing backbone' },
          { name: 'epochs', value: '15–25', tip: 'Use EarlyStopping on val_loss' },
        ],
        library: 'pytorch',
        metricsToWatch: isMulti ? ['Macro F1', 'Top-1 Accuracy', 'Confusion Matrix'] : ['ROC-AUC', 'F1 Score', 'Accuracy'],
      },
      {
        id: 'mobilenet_v3',
        name: 'MobileNetV3 / MobileNetV2',
        family: 'Lightweight CNN',
        fitScore: clampScore(isSmall ? 90 : 84),
        badge: 'Fast & Light',
        speed: 'Very Fast',
        interpretability: 'Low',
        dataSizeFit: 'Best for CPU / Mobile / Web Deployment',
        summary: 'Ultra-fast pretrained CNN designed for real-time apps, mobile devices, and quick student baselines.',
        summaryTa: 'ரொம்ப fast-ஆ train ஆகும்! Laptop CPU / Mobile app-க்கு best சாய்ஸ்.',
        whyItFits: [
          'Trains in minutes even without a powerful GPU.',
          'Exports easily to ONNX or TensorFlow Lite for deployment.',
        ],
        whyItFitsTa: [
          'GPU இல்லாம கூட ரொம்ப வேகமா train பண்ணலாம்.',
          'App / Website-ல deploy பண்ண ரொம்ப ஈஸி.',
        ],
        pros: ['Very fast training & inference', 'Tiny model size (~10MB)', 'Great first baseline for vision'],
        cons: ['Slightly lower accuracy than EfficientNet or ViT on fine-grained tasks'],
        keyHyperparams: [
          { name: 'img_size', value: '224×224', tip: 'Matches ImageNet training' },
          { name: 'batch_size', value: '32', tip: 'Lower to 16 on small datasets' },
          { name: 'dropout', value: '0.2', tip: 'Regularizes classifier head' },
        ],
        library: 'pytorch',
        metricsToWatch: ['Accuracy', 'Inference ms', 'F1 Score'],
      },
      {
        id: 'vit_base',
        name: 'Vision Transformer (ViT / Swin)',
        family: 'Transformer (Attention)',
        fitScore: clampScore(isSmall ? 78 : 96),
        badge: isSmall ? undefined : 'State of the Art',
        speed: 'Slow',
        interpretability: 'Medium',
        dataSizeFit: 'Best for 1,000+ images (or fine-tuning)',
        summary: 'Self-attention over image patches captures global context better than pure convolutions.',
        summaryTa: 'Image-ஐ patches-ஆ பிரிச்சு attention போட்டு பார்க்கும். Modern SOTA model!',
        whyItFits: [
          'Captures global shape and long-range spatial relationships.',
          'Pretrained checkpoints from HuggingFace/timm give remarkable accuracy.',
        ],
        whyItFitsTa: [
          'Background + object relationship-ஐ நல்லா புரிஞ்சுக்கும்.',
          isSmall ? 'ஆனா சின்ன dataset-க்கு data augmentation கண்டிப்பா வேணும்.' : 'பெரிய image dataset-க்கு top accuracy தரும்.',
        ],
        pros: ['State-of-the-art accuracy', 'Attention maps help visualize focus', 'Rich HuggingFace ecosystem'],
        cons: ['Slower without GPU', 'Data-hungry if not strongly pretrained'],
        keyHyperparams: [
          { name: 'model_name', value: 'google/vit-base-patch16-224', tip: 'Great default backbone' },
          { name: 'lr', value: '3e-5', tip: 'Transformers need small learning rates' },
          { name: 'weight_decay', value: '0.01', tip: 'Prevents overfitting' },
        ],
        library: 'huggingface',
        metricsToWatch: ['Accuracy', 'Macro F1', 'Validation Loss'],
      },
      {
        id: 'resnet50',
        name: 'ResNet-50 (Pretrained)',
        family: 'Residual CNN',
        fitScore: clampScore(88),
        badge: 'Great Baseline',
        speed: 'Moderate',
        interpretability: 'Medium',
        dataSizeFit: 'Universal vision workhorse',
        summary: 'The classic skip-connection CNN backbone trusted across medical, industrial, and academic benchmarks.',
        summaryTa: 'ML உலகத்தோட evergreen classic model! Viva / project-க்கு ரொம்ப famous.',
        whyItFits: [
          'Skip connections stabilize gradient flow during fine-tuning.',
          'Huge community support for Grad-CAM explainability.',
        ],
        whyItFitsTa: [
          'Grad-CAM வச்சு model எங்க பாக்குதுனு காட்டலாம் (College project-க்கு super!).',
        ],
        pros: ['Rock-solid reliability', 'Easy Grad-CAM heatmaps', 'Tons of tutorials'],
        cons: ['Heavier than EfficientNet-B0 (~25M params)'],
        keyHyperparams: [
          { name: 'freeze_layers', value: 'layer1–layer3', tip: 'Fine-tune layer4 + fc first' },
          { name: 'lr', value: '1e-4', tip: 'Use AdamW or SGD with momentum' },
        ],
        library: 'pytorch',
        metricsToWatch: ['Accuracy', 'Precision / Recall', 'Grad-CAM maps'],
      },
      {
        id: 'clip_zeroshot',
        name: 'CLIP Embeddings + Linear Probe / Zero-Shot',
        family: 'Multimodal Foundation Model',
        fitScore: clampScore(n < 100 || profile.detectedTask === 'image_feature_or_detection' ? 94 : 83),
        speed: 'Fast',
        interpretability: 'Medium',
        dataSizeFit: 'Unbeatable for <100 images or unlabeled sets',
        summary: 'Use OpenAI CLIP to extract semantic embeddings—classify with zero training or a simple Logistic Regression.',
        summaryTa: 'Images ரொம்ப கம்மியா இருந்தா அல்லது labels இல்லனா CLIP embeddings + LogReg செம magic பண்ணும்!',
        whyItFits: [
          profile.detectedTask === 'image_feature_or_detection'
            ? 'Works even without class folders via zero-shot text prompts.'
            : 'Needs minimal labeled examples per class (few-shot learning).',
        ],
        whyItFitsTa: [
          '5–10 images per class இருந்தாலே போதும், செமையா classify பண்ணும்!',
        ],
        pros: ['Works with tiny/unlabeled datasets', 'No heavy GPU fine-tuning needed', 'Supports clustering & similarity search'],
        cons: ['Less specialized for medical/microscopy images'],
        keyHyperparams: [
          { name: 'backbone', value: 'ViT-B/32', tip: 'Fast embedding extraction' },
          { name: 'classifier', value: 'LogisticRegression(C=1.0)', tip: 'Fits in milliseconds on embeddings' },
        ],
        library: 'huggingface',
        metricsToWatch: ['Zero-shot Accuracy', 'Cosine Similarity', 'Macro F1'],
      },
    ];

    return recs.sort((a, b) => b.fitScore - a.fitScore);
  }

  if (profile.modality === 'text') {
    const n = profile.documentCount;
    const isMultilingual = profile.languageHint !== 'English / Latin Script';
    const isLong = profile.maxWords > 400;

    const textRecs: AlgorithmRecommendation[] = [
      {
        id: 'sentence_bert_cluster',
        name: isMultilingual ? 'Multilingual E5 / XLM-R Embeddings + UMAP/K-Means' : 'Sentence-BERT Embeddings + BERTopic / K-Means',
        family: 'Dense Transformer Embeddings',
        fitScore: clampScore(isMultilingual ? 95 : 94),
        badge: 'Best Pick',
        speed: 'Fast',
        interpretability: 'Medium',
        dataSizeFit: 'Ideal for unlabeled text discovery',
        summary: 'Converts sentences into semantic vectors so you can cluster topics, search similarity, or feed downstream models.',
        summaryTa: 'Text-ஓட அர்த்தத்தை (meaning) புரிஞ்சு vectors-ஆ மாத்தி topics/clusters கண்டுபிடிக்கும்.',
        whyItFits: [
          isMultilingual ? `Supports ${profile.languageHint} natively without English translation.` : 'Captures deep semantic meaning beyond exact keyword overlap.',
          `Works reliably on your ${n} document(s).`,
        ],
        whyItFitsTa: [
          isMultilingual ? `${profile.languageHint} text-க்கு multilingual model தான் best.` : 'Keywords மட்டும் இல்லாம context-ஐயும் புரிஞ்சுக்கும்.',
        ],
        pros: ['Works with small corpora', 'Rich semantic clusters', 'Plug-and-play with HuggingFace'],
        cons: ['Needs PyTorch / sentence-transformers'],
        keyHyperparams: [
          { name: 'model', value: isMultilingual ? 'intfloat/multilingual-e5-base' : 'all-MiniLM-L6-v2', tip: 'Fast and accurate encoder' },
          { name: 'min_topic_size', value: '5–15', tip: 'Tune for granular vs broad topics' },
        ],
        library: 'huggingface',
        metricsToWatch: ['Silhouette Score', 'Topic Coherence', 'Human Inspection'],
      },
      {
        id: 'tfidf_lda',
        name: 'TF-IDF + LDA / NMF Topic Modeling',
        family: 'Classical NLP',
        fitScore: clampScore(isLong ? 89 : 84),
        badge: 'Great Baseline',
        speed: 'Very Fast',
        interpretability: 'High',
        dataSizeFit: 'CPU-friendly baseline for any size',
        summary: 'Fast statistical topic modeling that surfaces interpretable top keywords per topic.',
        summaryTa: 'GPU தேவையில்ல! Simple-ஆ, வேகமா எந்த topic-ல என்ன words அதிகம் வருதுன்னு காட்டும்.',
        whyItFits: [
          'Handles long documents effortlessly with no 512-token cap.',
          'Produces transparent keyword lists great for presentations.',
        ],
        whyItFitsTa: [
          '512-token limit இல்ல, பெரிய paragraphs-க்கும் சூப்பரா வேலை செய்யும்.',
        ],
        pros: ['Instant on CPU', 'Very easy to explain to professors', 'No external model downloads'],
        cons: ['Ignores word order and deep context'],
        keyHyperparams: [
          { name: 'max_features', value: '3000–5000', tip: 'Drops rare noisy tokens' },
          { name: 'n_components', value: '5–10', tip: 'Number of topics to extract' },
        ],
        library: 'scikit-learn',
        metricsToWatch: ['Perplexity', 'Top Keyword Coherence'],
      },
      {
        id: 'llm_zeroshot_nlp',
        name: isMultilingual ? 'XLM-RoBERTa Zero-Shot / Fine-Tune' : 'DeBERTa-v3 / DistilBERT',
        family: 'Pretrained Transformer',
        fitScore: clampScore(n < 100 ? 90 : 88),
        badge: 'State of the Art',
        speed: 'Moderate',
        interpretability: 'Low',
        dataSizeFit: 'Best when you add class labels',
        summary: 'Top accuracy for sentiment, intent detection, NER, or zero-shot text categorization.',
        summaryTa: 'Sentiment analysis / categorization labels இருந்தா Transformer தான் king!',
        whyItFits: [
          n < 100 ? 'Zero-shot classification works even before you label thousands of rows.' : 'Fine-tunes strongly with just a few hundred labeled examples.',
        ],
        whyItFitsTa: [
          'கொஞ்சம் labels வச்சே high accuracy எடுக்கலாம்.',
        ],
        pros: ['Highest NLP accuracy', 'Zero-shot support', 'Handles slang & negation'],
        cons: ['Slower inference on CPU', '512-token context limit'],
        keyHyperparams: [
          { name: 'lr', value: '2e-5', tip: 'Standard Transformer fine-tune rate' },
          { name: 'max_length', value: '256', tip: 'Speeds up training if docs are short' },
        ],
        library: 'huggingface',
        metricsToWatch: ['Macro F1', 'Accuracy', 'Confusion Matrix'],
      },
    ];
    return textRecs.sort((a, b) => b.fitScore - a.fitScore);
  }

  // Tabular profile!
  const n = profile.rowCount;
  const numCols = profile.columns.filter((c) => c.type === 'numeric').length;
  const catCols = profile.columns.filter((c) => c.type === 'categorical' || c.type === 'boolean').length;
  const hasMissing = profile.missingCellPct > 0;
  const hasOutliers = profile.columns.some((c) => (c.outlierPct ?? 0) > 5);
  const isImbalanced = (profile.classImbalanceRatio ?? 1) >= 3;
  const isSmall = n < 500;
  const isLarge = n >= 5000;
  const task: MLTaskType = profile.detectedTask;

  if (task === 'nlp_classification') {
    const nlpRecs: AlgorithmRecommendation[] = [
      {
        id: 'tfidf_logreg',
        name: 'TF-IDF + Logistic Regression',
        family: 'Linear Text Model',
        fitScore: 93,
        badge: 'Best Pick',
        speed: 'Very Fast',
        interpretability: 'High',
        dataSizeFit: 'Best baseline for 100 – 1M texts',
        summary: 'Surprisingly tough-to-beat text classifier combining bigram TF-IDF features with L2-regularized Logistic Regression.',
        summaryTa: 'Text classification-க்கு முதல் சாய்ஸ்! ரொம்ப fast, accurate, explain பண்ணவும் ஈஸி.',
        whyItFits: [
          'Handles high-dimensional sparse text vectors cleanly.',
          'Lets you inspect which exact words push a prediction.',
          isImbalanced ? 'Supports class_weight="balanced" for skewed labels.' : 'Outputs well-calibrated class probabilities.',
        ],
        whyItFitsTa: ['எந்த word-ஆல model இந்த decision எடுத்துச்சுன்னு ஈஸியா பார்க்கலாம்.'],
        pros: ['Blazing fast', 'Strong accuracy baseline', 'Probability outputs'],
        cons: ['Does not capture deep word order or sarcasm'],
        keyHyperparams: [
          { name: 'ngram_range', value: '(1, 2)', tip: 'Captures phrases like "not good"' },
          { name: 'C', value: '1.0', tip: 'Inverse regularization strength' },
        ],
        library: 'scikit-learn',
        metricsToWatch: isImbalanced ? ['F1 Macro', 'ROC-AUC', 'PR-AUC'] : ['Accuracy', 'F1 Weighted'],
        sklearnKey: 'LogisticRegression',
      },
      {
        id: 'tfidf_svm',
        name: 'TF-IDF + Linear SVM',
        family: 'Support Vector Machine',
        fitScore: 91,
        badge: 'High Accuracy',
        speed: 'Fast',
        interpretability: 'Medium',
        dataSizeFit: 'Great for short/medium text datasets',
        summary: 'Maximizes the margin between text classes in high-dimensional TF-IDF space.',
        summaryTa: 'High-dimensional text data-க்கு ரொம்ப sharp-ஆ boundary பிரிக்கும்.',
        whyItFits: ['Historically one of the strongest classical NLP classifiers.'],
        whyItFitsTa: ['Spam / Sentiment datasets-ல செம accuracy தரும்.'],
        pros: ['Robust against overfitting in high dimensions', 'Fast on CPU'],
        cons: ['No native probabilities without calibration'],
        keyHyperparams: [{ name: 'C', value: '0.5–1.0', tip: 'Try tuning on log scale' }],
        library: 'scikit-learn',
        metricsToWatch: ['F1 Score', 'Accuracy'],
        sklearnKey: 'LinearSVC',
      },
      {
        id: 'tfidf_nb',
        name: 'TF-IDF + Multinomial Naive Bayes',
        family: 'Probabilistic Baseline',
        fitScore: clampScore(isSmall ? 89 : 82),
        badge: 'Fast & Light',
        speed: 'Very Fast',
        interpretability: 'High',
        dataSizeFit: 'Great for tiny datasets & spam detection',
        summary: 'Classic probabilistic model that shines on tiny text datasets and spam filtering.',
        summaryTa: 'Spam detection / small text dataset-க்கு legendary beginner-friendly model!',
        whyItFits: [isSmall ? 'Performs remarkably well with very little training data.' : 'Near-instant training for rapid iteration.'],
        whyItFitsTa: ['கொஞ்சம் rows இருந்தாலும் நல்லா வேலை செய்யும்.'],
        pros: ['Instantaneous', 'Simple math to explain'],
        cons: ['Independence assumption can hurt accuracy'],
        keyHyperparams: [{ name: 'alpha', value: '0.1–1.0', tip: 'Laplace smoothing' }],
        library: 'scikit-learn',
        metricsToWatch: ['Accuracy', 'Precision / Recall'],
        sklearnKey: 'MultinomialNB',
      },
      {
        id: 'distilbert',
        name: 'DistilBERT / DeBERTa Fine-Tuning',
        family: 'Pretrained Transformer',
        fitScore: 95,
        badge: 'State of the Art',
        speed: 'Slow',
        interpretability: 'Low',
        dataSizeFit: 'Best accuracy when GPU is available',
        summary: 'Understands nuance, context, negation, and complex phrasing far better than bag-of-words.',
        summaryTa: 'Sarcasm, context எல்லாம் புரிஞ்சு top accuracy கொடுக்கும் Deep Learning model!',
        whyItFits: ['Learns contextual meaning from pretraining on billions of words.'],
        whyItFitsTa: ['"Not bad at all" மாதிரி tricky sentences-ஐயும் சரியா புரிஞ்சுக்கும்.'],
        pros: ['SOTA accuracy', 'Handles complex grammar'],
        cons: ['Requires GPU for fast training'],
        keyHyperparams: [{ name: 'lr', value: '2e-5', tip: 'Small LR prevents forgetting' }],
        library: 'huggingface',
        metricsToWatch: ['Macro F1', 'Accuracy'],
      },
    ];
    return nlpRecs.sort((a, b) => b.fitScore - a.fitScore);
  }

  if (task === 'time_series') {
    const tsRecs: AlgorithmRecommendation[] = [
      {
        id: 'prophet',
        name: 'Facebook / Meta Prophet',
        family: 'Additive Forecasting',
        fitScore: 94,
        badge: 'Best Pick',
        speed: 'Fast',
        interpretability: 'High',
        dataSizeFit: 'Great for daily/weekly/monthly business data',
        summary: 'Automatically decomposes trend, seasonality, and holidays with minimal tuning.',
        summaryTa: 'Trend, seasonality, holidays எல்லாம் தானாவே புரிஞ்சு forecast பண்ணும்!',
        whyItFits: [
          `Detected datetime column "${profile.datetimeColumn}" for temporal ordering.`,
          'Handles missing dates and outliers gracefully.',
        ],
        whyItFitsTa: [`"${profile.datetimeColumn}" date column இருக்கு; business forecasting-க்கு super.`],
        pros: ['Easy to use', 'Handles seasonality & holidays', 'Built-in confidence intervals'],
        cons: ['Can underperform on complex multivariate signals'],
        keyHyperparams: [{ name: 'seasonality_mode', value: 'additive / multiplicative', tip: 'Multiplicative if variance grows over time' }],
        library: 'statsmodels',
        metricsToWatch: ['MAPE', 'RMSE', 'MAE'],
      },
      {
        id: 'sarima',
        name: 'SARIMAX / ARIMA',
        family: 'Classical Statistical',
        fitScore: clampScore(isSmall ? 91 : 85),
        badge: 'Great Baseline',
        speed: 'Fast',
        interpretability: 'High',
        dataSizeFit: 'Strong on clean univariate series (<5,000 points)',
        summary: 'Classic Box-Jenkins statistical forecasting using autoregression, differencing, and moving averages.',
        summaryTa: 'Statistics + ML classics! College project & clean single-series data-க்கு best.',
        whyItFits: [isSmall ? 'Excels on smaller, structured periodic series.' : 'Strong interpretable baseline to compare ML models against.'],
        whyItFitsTa: ['Seasonal pattern clear-ஆ இருந்தா ரொம்ப accurate-ஆ இருக்கும்.'],
        pros: ['Mathematically grounded', 'Interpretable coefficients'],
        cons: ['Needs stationarity check (ADF test)'],
        keyHyperparams: [{ name: 'order', value: '(1, 1, 1)', tip: 'Tune with auto_arima (pmdarima)' }],
        library: 'statsmodels',
        metricsToWatch: ['RMSE', 'MAE', 'AIC/BIC'],
      },
      {
        id: 'xgb_ts',
        name: 'XGBoost / LightGBM (with Lag Features)',
        family: 'Gradient Boosted Trees',
        fitScore: clampScore(isLarge ? 95 : 88),
        badge: 'High Accuracy',
        speed: 'Fast',
        interpretability: 'Medium',
        dataSizeFit: 'Best when extra features/exogenous columns exist',
        summary: 'Turns forecasting into supervised regression using lag features, rolling averages, and calendar attributes.',
        summaryTa: 'Extra columns (promotions, price, weather) இருந்தா lag features வச்சு XGBoost போட்டா செம mass!',
        whyItFits: ['Easily combines date features with other numeric/categorical columns.'],
        whyItFitsTa: ['TimeSeriesSplit வச்சு leak இல்லாம train பண்ணுங்க.'],
        pros: ['Handles non-linear interactions', 'Supports extra features'],
        cons: ['Cannot extrapolate linear trends beyond training range'],
        keyHyperparams: [{ name: 'lags', value: '1, 7, 14, 30', tip: 'Add rolling_mean_7 as well' }],
        library: 'xgboost',
        metricsToWatch: ['RMSE', 'MAE', 'MAPE'],
      },
    ];
    return tsRecs.sort((a, b) => b.fitScore - a.fitScore);
  }

  if (task === 'clustering') {
    const clusterRecs: AlgorithmRecommendation[] = [
      {
        id: 'kmeans',
        name: 'K-Means Clustering',
        family: 'Centroid-Based',
        fitScore: clampScore(hasOutliers ? 84 : 94),
        badge: 'Best Pick',
        speed: 'Very Fast',
        interpretability: 'High',
        dataSizeFit: 'Best for spherical clusters at any scale',
        summary: 'Fast, intuitive algorithm that partitions data into K distinct groups by distance to centroids.',
        summaryTa: 'Clustering-க்கு முதல் & easiest அல்காரிதம்! Elbow method வச்சு K கண்டுபிடிக்கலாம்.',
        whyItFits: [
          `Uses your ${numCols} numeric feature(s) after StandardScaler normalization.`,
          'Scales smoothly to thousands of rows.',
        ],
        whyItFitsTa: ['Customer segmentation மாதிரி projects-க்கு perfect fit!'],
        pros: ['Very fast', 'Easy to visualize & explain', 'Clear cluster centers'],
        cons: ['Must pick K manually', 'Sensitive to outliers & scaling'],
        keyHyperparams: [
          { name: 'n_clusters', value: '2–6 (check Silhouette)', tip: 'Use Elbow + Silhouette score' },
          { name: 'n_init', value: '10', tip: 'Avoids poor random initializations' },
        ],
        library: 'scikit-learn',
        metricsToWatch: ['Silhouette Score', 'Inertia (Elbow)'],
        sklearnKey: 'KMeans',
      },
      {
        id: 'hdbscan_dbscan',
        name: 'DBSCAN / HDBSCAN',
        family: 'Density-Based',
        fitScore: clampScore(hasOutliers ? 92 : 85),
        badge: hasOutliers ? 'High Accuracy' : undefined,
        speed: 'Fast',
        interpretability: 'Medium',
        dataSizeFit: 'Finds irregular shapes & outliers automatically',
        summary: 'Discovers clusters of arbitrary shape without specifying K and automatically flags noise/outliers.',
        summaryTa: 'K எத்தனைன்னு தெரியாதப்பவும், outliers இருக்கும்போதும் செமையா வேலை செய்யும்!',
        whyItFits: [
          hasOutliers ? 'Detected outliers—DBSCAN labels them as noise (-1) cleanly.' : 'No need to guess the number of clusters upfront.',
        ],
        whyItFitsTa: ['Outliers-ஐ தனியா (-1) பிரிச்சு காட்டிடும்!'],
        pros: ['No K required', 'Handles outliers natively', 'Arbitrary shapes'],
        cons: ['Sensitive to eps/min_samples tuning'],
        keyHyperparams: [
          { name: 'eps', value: '0.5 (tune via k-dist plot)', tip: 'Neighborhood radius' },
          { name: 'min_samples', value: '5', tip: 'Min points per dense region' },
        ],
        library: 'scikit-learn',
        metricsToWatch: ['Silhouette Score', 'Noise %'],
      },
      {
        id: 'agglomerative',
        name: 'Agglomerative (Hierarchical) Clustering',
        family: 'Hierarchical',
        fitScore: clampScore(isSmall ? 90 : 78),
        badge: isSmall ? 'Great Baseline' : undefined,
        speed: 'Moderate',
        interpretability: 'High',
        dataSizeFit: 'Best for <2,000 rows with dendrograms',
        summary: 'Builds a tree of nested clusters you can inspect visually using a dendrogram.',
        summaryTa: 'Dendrogram diagram போட்டு data எப்படி merge ஆகுதுன்னு சூப்பரா visualize பண்ணலாம்!',
        whyItFits: [isSmall ? 'Great fit for smaller datasets where dendrograms shine.' : 'Useful when clusters have hierarchical relationships.'],
        whyItFitsTa: ['Report / Presentation-க்கு Dendrogram visual செம impression தரும்.'],
        pros: ['Great visual dendrogram', 'No random initialization'],
        cons: ['O(n²) memory for very large datasets'],
        keyHyperparams: [{ name: 'linkage', value: 'ward', tip: 'Minimizes within-cluster variance' }],
        library: 'scikit-learn',
        metricsToWatch: ['Silhouette Score', 'Dendrogram Cut'],
        sklearnKey: 'AgglomerativeClustering',
      },
      {
        id: 'gmm',
        name: 'Gaussian Mixture Model (GMM)',
        family: 'Probabilistic Soft Clustering',
        fitScore: 86,
        speed: 'Fast',
        interpretability: 'Medium',
        dataSizeFit: 'Best for overlapping / elliptical clusters',
        summary: 'Assigns soft probabilities of belonging to each cluster instead of hard boundaries.',
        summaryTa: 'ஒரே data point ரெண்டு cluster-க்கு நடுவுல இருந்தா probability சதவீதம் கொடுக்கும்!',
        whyItFits: ['Models elliptical cluster shapes more flexibly than K-Means.'],
        whyItFitsTa: ['Hard cluster-க்கு பதிலா soft probability வேணும்னா GMM super.'],
        pros: ['Soft cluster probabilities', 'Elliptical shapes'],
        cons: ['Sensitive to initialization'],
        keyHyperparams: [{ name: 'covariance_type', value: 'full', tip: 'Allows elliptical clusters' }],
        library: 'scikit-learn',
        metricsToWatch: ['BIC / AIC', 'Silhouette Score'],
      },
    ];
    return clusterRecs.sort((a, b) => b.fitScore - a.fitScore);
  }

  // Supervised Tabular: Classification OR Regression
  const isClf = task === 'classification_binary' || task === 'classification_multiclass';
  const metricsClf = isImbalanced ? ['F1 Score (Macro)', 'ROC-AUC', 'PR-AUC'] : ['Accuracy', 'F1 Weighted', 'ROC-AUC'];
  const metricsReg = ['R² Score', 'RMSE', 'MAE'];

  const recs: AlgorithmRecommendation[] = [
    {
      id: 'xgboost',
      name: isClf ? 'XGBoost Classifier' : 'XGBoost Regressor',
      family: 'Gradient Boosted Trees',
      fitScore: clampScore(isSmall ? 87 : 96),
      badge: isSmall ? 'High Accuracy' : 'Best Pick',
      speed: 'Fast',
      interpretability: 'Medium',
      dataSizeFit: 'Gold standard for structured/tabular data',
      summary: 'Sequential decision-tree boosting that dominates Kaggle competitions on tabular datasets.',
      summaryTa: 'Tabular datasets-ஓட undisputed King! Kaggle winners அதிகமா use பண்ற அல்காரிதம்.',
      whyItFits: [
        hasMissing ? 'Handles missing values natively without forcing heavy imputation.' : 'Captures complex non-linear feature interactions automatically.',
        hasOutliers ? 'Tree splits are naturally robust to outliers & skewed features.' : 'Strong regularization (L1/L2) reduces overfitting.',
        catCols > 0 ? `Works seamlessly alongside your ${catCols} encoded categorical feature(s).` : `Excels on your ${numCols} numeric feature(s).`,
      ],
      whyItFitsTa: [
        'Non-linear patterns, outliers, missing values எல்லாத்தையும் அசால்ட்டா handle பண்ணும்!',
        'High accuracy வேணும்னா கண்டிப்பா try பண்ண வேண்டிய மாடல்.',
      ],
      pros: ['Top-tier tabular accuracy', 'Handles missing values & outliers', 'Fast with histogram mode'],
      cons: ['More hyperparameters to tune than Random Forest', 'Requires extra package (pip install xgboost)'],
      keyHyperparams: [
        { name: 'n_estimators', value: '200–500', tip: 'Use early_stopping_rounds' },
        { name: 'max_depth', value: '4–6', tip: 'Keep shallow to avoid overfitting' },
        { name: 'learning_rate', value: '0.05', tip: 'Lower LR + more trees = smoother fit' },
      ],
      library: 'xgboost',
      metricsToWatch: isClf ? metricsClf : metricsReg,
    },
    {
      id: 'random_forest',
      name: isClf ? 'Random Forest Classifier' : 'Random Forest Regressor',
      family: 'Bagged Tree Ensemble',
      fitScore: clampScore(isSmall ? 93 : 92),
      badge: isSmall ? 'Best Pick' : 'Great Baseline',
      speed: 'Fast',
      interpretability: 'Medium',
      dataSizeFit: 'Amazing out-of-the-box for almost any size',
      summary: 'Ensemble of diverse decision trees whose majority vote/average gives rock-solid accuracy with almost no tuning.',
      summaryTa: 'ரொம்ப tuning பண்ணாமலே செம accuracy தர்ற safe & powerful அல்காரிதம்!',
      whyItFits: [
        hasOutliers ? 'Very resistant to outliers without needing strict scaling.' : 'Works reliably even without feature scaling.',
        'Built-in feature_importances_ tells you which columns matter most.',
        isImbalanced ? 'Supports class_weight="balanced" right out of the box.' : 'Rarely overfits severely compared to a single Decision Tree.',
      ],
      whyItFitsTa: [
        'Scaling தேவையில்லை, overfitting கம்மி, feature importance ஈஸியா பார்க்கலாம்!',
        'Beginners-க்கு நம்பிக்கையா use பண்ணக்கூடிய best model.',
      ],
      pros: ['Minimal tuning needed', 'Robust to outliers & noise', 'Feature importances included'],
      cons: ['Can be memory-heavy for huge datasets', 'Slower inference than linear models'],
      keyHyperparams: [
        { name: 'n_estimators', value: '150–300', tip: 'More trees = steadier variance' },
        { name: 'max_depth', value: 'None / 12', tip: 'Restrict depth if overfitting' },
        ...(isClf && isImbalanced ? [{ name: 'class_weight', value: '"balanced"', tip: 'Crucial for your imbalanced target' }] : []),
      ],
      library: 'scikit-learn',
      metricsToWatch: isClf ? metricsClf : metricsReg,
      sklearnKey: 'RandomForest',
    },
    {
      id: 'gradient_boosting',
      name: isClf ? 'Gradient Boosting (sklearn)' : 'Gradient Boosting Regressor',
      family: 'Boosting Ensemble',
      fitScore: clampScore(isLarge ? 89 : 90),
      speed: 'Moderate',
      interpretability: 'Medium',
      dataSizeFit: 'Great built-in sklearn alternative to XGBoost',
      summary: 'Zero-extra-install boosting model inside scikit-learn that iteratively corrects previous tree errors.',
      summaryTa: 'XGBoost install பண்ணாமலே scikit-learn-க்குள்ள இருக்க strong boosting model!',
      whyItFits: [
        'Available directly in scikit-learn—no external packages required.',
        'Strong performance on mixed numeric + encoded categorical data.',
      ],
      whyItFitsTa: ['Extra install தேவையில்ல, ஆனா boosting power முழுசா கிடைக்கும்!'],
      pros: ['Built into scikit-learn', 'High accuracy', 'Handles non-linearities'],
      cons: ['Slower than LightGBM/XGBoost on >20k rows'],
      keyHyperparams: [
        { name: 'learning_rate', value: '0.05–0.1', tip: 'Smaller is smoother' },
        { name: 'n_estimators', value: '100–250', tip: 'Pair with learning_rate' },
      ],
      library: 'scikit-learn',
      metricsToWatch: isClf ? metricsClf : metricsReg,
      sklearnKey: 'GradientBoosting',
    },
    {
      id: 'linear_baseline',
      name: isClf ? 'Logistic Regression' : 'Ridge / Lasso Regression',
      family: 'Linear Model',
      fitScore: clampScore(isSmall && !hasOutliers ? 89 : 80),
      badge: 'Fast & Light',
      speed: 'Very Fast',
      interpretability: 'High',
      dataSizeFit: 'Best interpretable baseline & small datasets',
      summary: isClf
        ? 'Fast, interpretable linear classifier that outputs calibrated probabilities and clear feature coefficients.'
        : 'Regularized linear regression preventing overfitting when features are correlated.',
      summaryTa: 'Super fast & explain பண்ண ஈஸியான baseline! Coefficients வச்சு ஒவ்வொரு feature-ஓட impact தெரியும்.',
      whyItFits: [
        isSmall ? `Great low-variance choice for your compact ${n}-row dataset.` : 'Instant benchmark to verify whether complex trees actually add value.',
        profile.highCorrelations.length > 0 ? 'L2 regularization (Ridge/C) handles correlated features gracefully.' : 'Clear mathematical interpretability for reports & interviews.',
      ],
      whyItFitsTa: ['Interview & viva-ல explain பண்ண ரொம்ப ஈஸி! எப்போதும் first baseline-ஆ போடுங்க.'],
      pros: ['Blazing fast', 'High interpretability', 'Great probability calibration'],
      cons: ['Assumes linear relationships', 'Needs StandardScaler & outlier care'],
      keyHyperparams: isClf
        ? [{ name: 'C', value: '1.0', tip: 'Smaller C = stronger regularization' }]
        : [{ name: 'alpha', value: '1.0', tip: 'Higher alpha = stronger shrinkage' }],
      library: 'scikit-learn',
      metricsToWatch: isClf ? metricsClf : metricsReg,
      sklearnKey: isClf ? 'LogisticRegression' : 'Ridge',
    },
    {
      id: 'svm',
      name: isClf ? 'SVM (RBF Kernel)' : 'SVR (RBF Kernel)',
      family: 'Kernel / Margin Model',
      fitScore: clampScore(n <= 2500 ? 84 : 68),
      speed: n <= 2000 ? 'Moderate' : 'Slow',
      interpretability: 'Low',
      dataSizeFit: 'Best for <3,000 rows & high-dimensional data',
      summary: 'Finds the optimal separating margin in high-dimensional space using non-linear kernel tricks.',
      summaryTa: 'Medium/small datasets-ல complex curved boundary போட சூப்பரா இருக்கும்.',
      whyItFits: [n <= 2500 ? `Dataset size (${n} rows) fits SVM's sweet spot.` : 'Included for completeness, though trees will train much faster here.'],
      whyItFitsTa: [n <= 2500 ? 'Scaling போட்டா இந்த size data-ல நல்லா வேலை செய்யும்.' : 'Rows அதிகம், அதனால slow ஆகும்.'],
      pros: ['Effective in high dimensions', 'Smooth non-linear boundaries'],
      cons: ['Requires StandardScaler', 'Slow on >5,000 rows'],
      keyHyperparams: [
        { name: 'C', value: '1.0', tip: 'Margin softness penalty' },
        { name: 'gamma', value: '"scale"', tip: 'RBF kernel width' },
      ],
      library: 'scikit-learn',
      metricsToWatch: isClf ? metricsClf : metricsReg,
      sklearnKey: isClf ? 'SVC' : 'SVR',
    },
    {
      id: 'knn',
      name: isClf ? 'K-Nearest Neighbors (KNN)' : 'KNN Regressor',
      family: 'Instance-Based',
      fitScore: clampScore(isSmall && numCols <= 12 ? 80 : 68),
      speed: 'Very Fast',
      interpretability: 'Medium',
      dataSizeFit: 'Best for small datasets (<1,500 rows) & low dimensions',
      summary: 'Predicts by looking at the K closest training samples—simple, intuitive, and zero training phase.',
      summaryTa: 'பக்கத்துல இருக்க K points வச்சு guess பண்ணும்! Simple & easy to understand.',
      whyItFits: ['Simple non-parametric baseline for local similarity patterns.'],
      whyItFitsTa: ['Feature scaling கண்டிப்பா போடணும், அப்போதான் distance correct-ஆ இருக்கும்.'],
      pros: ['Very intuitive concept', 'No training time'],
      cons: ['Needs scaling', 'Slow predictions on big datasets', 'Sensitive to irrelevant features'],
      keyHyperparams: [{ name: 'n_neighbors', value: '5', tip: 'Use odd numbers for binary classification' }],
      library: 'scikit-learn',
      metricsToWatch: isClf ? metricsClf : metricsReg,
      sklearnKey: 'KNN',
    },
  ];

  return recs.sort((a, b) => b.fitScore - a.fitScore);
}
