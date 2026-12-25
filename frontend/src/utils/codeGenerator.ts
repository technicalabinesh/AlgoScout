import type { AlgorithmRecommendation, DatasetProfile } from '../types/dataset';

export function generateStarterCode(
  profile: DatasetProfile,
  algo: AlgorithmRecommendation
): string {
  if (profile.modality === 'image') {
    const numClasses = Math.max(2, profile.uniqueClasses.filter((c) => c !== 'Unlabeled').length);
    const backbone =
      algo.id === 'mobilenet_v3'
        ? 'models.mobilenet_v3_small(weights="DEFAULT")'
        : algo.id === 'resnet50'
          ? 'models.resnet50(weights="DEFAULT")'
          : 'models.efficientnet_b0(weights="DEFAULT")';

    if (algo.id === 'clip_zeroshot') {
      return `# AlgoScout Auto-Generated Script — CLIP Zero-Shot / Embeddings
# Dataset: ${profile.fileName} (${profile.totalImages} images, ${numClasses} classes)
# Install: pip install transformers torch pillow scikit-learn

import torch
from PIL import Image
from transformers import CLIPProcessor, CLIPModel

model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

labels = ${JSON.stringify(profile.uniqueClasses.filter((c) => c !== 'Unlabeled').length > 0 ? profile.uniqueClasses.filter((c) => c !== 'Unlabeled') : ['class_a', 'class_b'])}

image = Image.open("sample.jpg").convert("RGB")
inputs = processor(text=labels, images=image, return_tensors="pt", padding=True)

with torch.no_grad():
    outputs = model(**inputs)
    probs = outputs.logits_per_image.softmax(dim=1)[0]

for label, p in zip(labels, probs):
    print(f"{label}: {p.item()*100:.2f}%")
`;
    }

    if (algo.id === 'vit_base') {
      return `# AlgoScout Auto-Generated Script — Vision Transformer (ViT)
# Dataset: ${profile.fileName} (${profile.totalImages} images, avg ${profile.avgWidth}x${profile.avgHeight})
# Install: pip install transformers datasets torch accelerate

from transformers import AutoImageProcessor, AutoModelForImageClassification

model_name = "google/vit-base-patch16-224"
processor = AutoImageProcessor.from_pretrained(model_name)
model = AutoModelForImageClassification.from_pretrained(
    model_name,
    num_labels=${numClasses},
    ignore_mismatched_sizes=True
)

# Tip: Use ImageFolder structure: dataset/train/<class_name>/*.jpg
print("ViT model ready for fine-tuning on", ${numClasses}, "classes!")
`;
    }

    return `# AlgoScout Auto-Generated Script — ${algo.name}
# Dataset: ${profile.fileName} (${profile.totalImages} images, ${numClasses} classes)
# Install: pip install torch torchvision

import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, models, transforms

# 1. Recommended Transforms (Resize + Augmentation + ImageNet Normalization)
train_tfms = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(),
    transforms.RandomRotation(15),
    transforms.ColorJitter(brightness=0.2, contrast=0.2),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

val_tfms = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

# 2. Load folder-structured dataset: data/train/<class_name>/*.jpg
train_ds = datasets.ImageFolder("data/train", transform=train_tfms)
val_ds   = datasets.ImageFolder("data/val", transform=val_tfms)

train_loader = DataLoader(train_ds, batch_size=32, shuffle=True)
val_loader   = DataLoader(val_ds, batch_size=32, shuffle=False)

# 3. Load Pretrained Backbone & Replace Classifier Head
device = "cuda" if torch.cuda.is_available() else "cpu"
model = ${backbone}

# Freeze backbone first (Transfer Learning)
for param in model.parameters():
    param.requires_grad = False

num_classes = len(train_ds.classes)
if hasattr(model, "classifier"):
    in_features = model.classifier[-1].in_features
    model.classifier[-1] = nn.Linear(in_features, num_classes)
else:
    model.fc = nn.Linear(model.fc.in_features, num_classes)

model = model.to(device)
criterion = nn.CrossEntropyLoss()
optimizer = torch.optim.AdamW(filter(lambda p: p.requires_grad, model.parameters()), lr=1e-3)

# 4. Training Loop
for epoch in range(10):
    model.train()
    running_loss = 0.0
    for imgs, labels in train_loader:
        imgs, labels = imgs.to(device), labels.to(device)
        optimizer.zero_grad()
        loss = criterion(model(imgs), labels)
        loss.backward()
        optimizer.step()
        running_loss += loss.item()
    print(f"Epoch {epoch+1}/10 — Loss: {running_loss/len(train_loader):.4f}")
`;
  }

  if (profile.modality === 'text') {
    if (algo.id === 'tfidf_lda') {
      return `# AlgoScout Auto-Generated Script — TF-IDF + LDA Topic Modeling
# Dataset: ${profile.fileName} (${profile.documentCount} documents, ${profile.languageHint})
# Install: pip install scikit-learn

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import LatentDirichletAllocation

with open("${profile.fileName}", encoding="utf-8") as f:
    docs = [line.strip() for line in f if line.strip()]

vectorizer = TfidfVectorizer(max_features=3000, stop_words="english", ngram_range=(1, 2))
X = vectorizer.fit_transform(docs)

lda = LatentDirichletAllocation(n_components=5, random_state=42)
lda.fit(X)

words = vectorizer.get_feature_names_out()
for idx, topic in enumerate(lda.components_):
    top = [words[i] for i in topic.argsort()[-8:][::-1]]
    print(f"Topic {idx+1}: {', '.join(top)}")
`;
    }

    const embModel =
      profile.languageHint !== 'English / Latin Script'
        ? 'intfloat/multilingual-e5-base'
        : 'all-MiniLM-L6-v2';

    return `# AlgoScout Auto-Generated Script — ${algo.name}
# Dataset: ${profile.fileName} (${profile.documentCount} documents, ${profile.languageHint})
# Install: pip install sentence-transformers scikit-learn

from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans

with open("${profile.fileName}", encoding="utf-8") as f:
    docs = [line.strip() for line in f if line.strip()]

embedder = SentenceTransformer("${embModel}")
embeddings = embedder.encode(docs, show_progress_bar=True)

k = 5  # Tune with Silhouette Score
kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
clusters = kmeans.fit_predict(embeddings)

for c in range(k):
    sample = [docs[i][:80] for i in range(len(docs)) if clusters[i] == c][:2]
    print(f"\\nCluster {c} ({sum(clusters == c)} docs):", sample)
`;
  }

  // Tabular starter code
  const target = profile.suggestedTarget ?? 'target';
  const task = profile.detectedTask;
  const numCols = profile.columns.filter((c) => c.type === 'numeric' && c.name !== target).map((c) => c.name);
  const catCols = profile.columns
    .filter((c) => (c.type === 'categorical' || c.type === 'boolean') && c.name !== target)
    .map((c) => c.name);
  const textCol = profile.dominantTextColumn;
  const isClf = task === 'classification_binary' || task === 'classification_multiclass';
  const fileLoader = profile.fileName.endsWith('.xlsx')
    ? `pd.read_excel("${profile.fileName}")`
    : profile.fileName.endsWith('.json')
      ? `pd.read_json("${profile.fileName}")`
      : `pd.read_csv("${profile.fileName}")`;

  if (task === 'nlp_classification' && textCol) {
    const estimatorImport =
      algo.id === 'tfidf_svm'
        ? 'from sklearn.svm import LinearSVC\nmodel = LinearSVC(random_state=42)'
        : algo.id === 'tfidf_nb'
          ? 'from sklearn.naive_bayes import MultinomialNB\nmodel = MultinomialNB(alpha=0.5)'
          : 'from sklearn.linear_model import LogisticRegression\nmodel = LogisticRegression(max_iter=1000, class_weight="balanced")';

    return `# AlgoScout Auto-Generated Script — ${algo.name}
# Dataset: ${profile.fileName} (${profile.rowCount} rows) | Text column: "${textCol}" | Target: "${target}"

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score
${estimatorImport.split('\n')[0]}

df = ${fileLoader}.dropna(subset=["${textCol}", "${target}"])
X = df["${textCol}"].astype(str)
y = df["${target}"].astype(str)

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

pipeline = Pipeline([
    ("tfidf", TfidfVectorizer(max_features=5000, ngram_range=(1, 2))),
    ("model", ${estimatorImport.split('\n')[1].replace('model = ', '')}),
])

pipeline.fit(X_train, y_train)
preds = pipeline.predict(X_test)
print(f"Accuracy: {accuracy_score(y_test, preds):.4f}")
print(classification_report(y_test, preds))
`;
  }

  if (task === 'clustering') {
    return `# AlgoScout Auto-Generated Script — ${algo.name}
# Dataset: ${profile.fileName} (${profile.rowCount} rows)

import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

df = ${fileLoader}
num_cols = ${JSON.stringify(numCols)}
X = df[num_cols]

prep = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
])
X_scaled = prep.fit_transform(X)

# Find best K using Silhouette Score
for k in range(2, 7):
    km = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = km.fit_predict(X_scaled)
    print(f"k={k} -> Silhouette Score: {silhouette_score(X_scaled, labels):.4f}")

best_km = KMeans(n_clusters=3, random_state=42, n_init=10)
df["cluster"] = best_km.fit_predict(X_scaled)
print(df.groupby("cluster")[num_cols].mean().round(2))
`;
  }

  if (task === 'time_series') {
    const dtCol = profile.datetimeColumn ?? 'date';
    return `# AlgoScout Auto-Generated Script — ${algo.name}
# Dataset: ${profile.fileName} (${profile.rowCount} rows) | Date: "${dtCol}" | Target: "${target}"
# Install: pip install prophet pandas

import pandas as pd
from prophet import Prophet

df = ${fileLoader}
prophet_df = df[["${dtCol}", "${target}"]].rename(columns={"${dtCol}": "ds", "${target}": "y"})
prophet_df["ds"] = pd.to_datetime(prophet_df["ds"])
prophet_df = prophet_df.sort_values("ds").dropna()

model = Prophet(yearly_seasonality=True, weekly_seasonality=True)
model.fit(prophet_df)

future = model.make_future_dataframe(periods=30)
forecast = model.predict(future)
print(forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(10))
`;
  }

  // Standard tabular supervised script
  let modelImport = '';
  let modelInit = '';
  if (algo.id === 'xgboost') {
    modelImport = isClf ? 'from xgboost import XGBClassifier' : 'from xgboost import XGBRegressor';
    modelInit = isClf
      ? 'XGBClassifier(n_estimators=250, max_depth=5, learning_rate=0.05, random_state=42, eval_metric="logloss")'
      : 'XGBRegressor(n_estimators=250, max_depth=5, learning_rate=0.05, random_state=42)';
  } else if (algo.id === 'random_forest') {
    modelImport = isClf ? 'from sklearn.ensemble import RandomForestClassifier' : 'from sklearn.ensemble import RandomForestRegressor';
    modelInit = isClf
      ? `RandomForestClassifier(n_estimators=200, random_state=42${(profile.classImbalanceRatio ?? 1) >= 3 ? ', class_weight="balanced"' : ''})`
      : 'RandomForestRegressor(n_estimators=200, random_state=42)';
  } else if (algo.id === 'gradient_boosting') {
    modelImport = isClf ? 'from sklearn.ensemble import GradientBoostingClassifier' : 'from sklearn.ensemble import GradientBoostingRegressor';
    modelInit = isClf
      ? 'GradientBoostingClassifier(n_estimators=150, learning_rate=0.05, random_state=42)'
      : 'GradientBoostingRegressor(n_estimators=150, learning_rate=0.05, random_state=42)';
  } else if (algo.id === 'svm') {
    modelImport = isClf ? 'from sklearn.svm import SVC' : 'from sklearn.svm import SVR';
    modelInit = isClf ? 'SVC(C=1.0, probability=True, random_state=42)' : 'SVR(C=1.0)';
  } else if (algo.id === 'knn') {
    modelImport = isClf ? 'from sklearn.neighbors import KNeighborsClassifier' : 'from sklearn.neighbors import KNeighborsRegressor';
    modelInit = isClf ? 'KNeighborsClassifier(n_neighbors=5)' : 'KNeighborsRegressor(n_neighbors=5)';
  } else {
    modelImport = isClf ? 'from sklearn.linear_model import LogisticRegression' : 'from sklearn.linear_model import Ridge';
    modelInit = isClf
      ? `LogisticRegression(max_iter=1000${(profile.classImbalanceRatio ?? 1) >= 3 ? ', class_weight="balanced"' : ''})`
      : 'Ridge(alpha=1.0)';
  }

  return `# AlgoScout Auto-Generated Script — ${algo.name}
# Dataset: ${profile.fileName} (${profile.rowCount} rows × ${profile.colCount} cols)
# Task: ${task} | Target: "${target}"

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.metrics import ${isClf ? 'accuracy_score, f1_score, classification_report' : 'r2_score, mean_squared_error, mean_absolute_error'}
${modelImport}

# 1. Load dataset
df = ${fileLoader}.drop_duplicates().dropna(subset=["${target}"])

num_cols = ${JSON.stringify(numCols)}
cat_cols = ${JSON.stringify(catCols)}

X = df[num_cols + cat_cols]
y = df["${target}"]

# 2. Preprocessing pipeline (prevents data leakage!)
preprocessor = ColumnTransformer([
    ("num", Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ]), num_cols),
    ("cat", Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ]), cat_cols),
])

# 3. Full ML Pipeline
pipeline = Pipeline([
    ("prep", preprocessor),
    ("model", ${modelInit}),
])

# 4. Split & Evaluate
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42${isClf ? ', stratify=y' : ''}
)

cv_scores = cross_val_score(pipeline, X, y, cv=5, scoring="${isClf ? 'f1_weighted' : 'r2'}")
print(f"5-Fold CV ${isClf ? 'F1' : 'R²'}: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

pipeline.fit(X_train, y_train)
preds = pipeline.predict(X_test)
${
  isClf
    ? `print(f"Test Accuracy: {accuracy_score(y_test, preds):.4f}")
print(f"Test F1 Score: {f1_score(y_test, preds, average='weighted'):.4f}")
print(classification_report(y_test, preds))`
    : `rmse = np.sqrt(mean_squared_error(y_test, preds))
print(f"Test R²:   {r2_score(y_test, preds):.4f}")
print(f"Test RMSE: {rmse:.4f}")
print(f"Test MAE:  {mean_absolute_error(y_test, preds):.4f}")`
}
`;
}
