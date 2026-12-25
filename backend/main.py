import io
import os
import pickle
import time
import uuid
import warnings
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd
import sklearn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    ExtraTreesClassifier,
    ExtraTreesRegressor,
    GradientBoostingClassifier,
    GradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Lasso, LogisticRegression, Ridge
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
    silhouette_score,
)
from sklearn.model_selection import (
    KFold,
    StratifiedKFold,
    cross_val_score,
    train_test_split,
)
from sklearn.naive_bayes import MultinomialNB
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler
from sklearn.svm import SVC, SVR, LinearSVC
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

warnings.filterwarnings("ignore")

app = FastAPI(title="AlgoScout AutoML Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory cache for trained model downloads (max 10 recent models)
MODEL_CACHE: Dict[str, Dict[str, Any]] = {}


def cache_model(model_obj: Any, metadata: Dict[str, Any]) -> str:
    if len(MODEL_CACHE) >= 10:
        oldest_key = next(iter(MODEL_CACHE))
        MODEL_CACHE.pop(oldest_key, None)
    model_id = str(uuid.uuid4())[:8]
    MODEL_CACHE[model_id] = {"model": model_obj, "meta": metadata}
    return model_id


def read_dataframe(filename: str, content: bytes) -> pd.DataFrame:
    ext = os.path.splitext(filename.lower())[1]
    buf = io.BytesIO(content)
    if ext in [".csv"]:
        return pd.read_csv(buf)
    if ext in [".tsv"]:
        return pd.read_csv(buf, sep="\t")
    if ext in [".xlsx", ".xls"]:
        return pd.read_excel(buf)
    if ext in [".json", ".jsonl"]:
        try:
            return pd.read_json(buf, lines=(ext == ".jsonl"))
        except ValueError:
            buf.seek(0)
            return pd.read_json(buf)
    raise HTTPException(
        status_code=400,
        detail=f"Unsupported file type '{ext}'. Upload CSV, TSV, XLSX, JSON, or JSONL.",
    )


def detect_task(df: pd.DataFrame, target: Optional[str], requested: str) -> str:
    if requested in ("classification", "regression", "clustering", "nlp_classification"):
        return requested
    if not target or target not in df.columns:
        return "clustering"
    y = df[target].dropna()
    if y.empty:
        return "clustering"
    if pd.api.types.is_bool_dtype(y) or pd.api.types.is_object_dtype(y) or pd.api.types.is_categorical_dtype(y):
        return "classification"
    if pd.api.types.is_numeric_dtype(y):
        unique_ratio = y.nunique() / max(len(y), 1)
        if y.nunique() <= 15 and (y.nunique() <= 10 or unique_ratio < 0.05):
            return "classification"
        return "regression"
    return "classification"


def build_feature_lists(X: pd.DataFrame):
    num_cols: List[str] = []
    cat_cols: List[str] = []
    text_cols: List[str] = []
    dropped_cols: List[str] = []

    n = len(X)
    for col in X.columns:
        series = X[col]
        if series.isna().all() or series.nunique(dropna=True) <= 1:
            dropped_cols.append(col)
            continue
        if pd.api.types.is_datetime64_any_dtype(series):
            dropped_cols.append(col)
            continue
        if pd.api.types.is_numeric_dtype(series):
            # Drop obvious ID columns only if strictly monotonic 1..n or unique int index
            if (
                pd.api.types.is_integer_dtype(series)
                and series.nunique(dropna=True) == n
                and col.lower() in ("id", "index", "row_id", "uuid", "unnamed: 0")
            ):
                dropped_cols.append(col)
                continue
            num_cols.append(col)
        else:
            non_null = series.dropna().astype(str)
            if non_null.empty:
                dropped_cols.append(col)
                continue
            avg_len = non_null.str.len().mean()
            unique_ratio = non_null.nunique() / max(len(non_null), 1)
            if avg_len > 35 and unique_ratio > 0.3:
                text_cols.append(col)
            elif non_null.nunique() <= 50 or unique_ratio < 0.5:
                cat_cols.append(col)
            else:
                dropped_cols.append(col)
    return num_cols, cat_cols, text_cols, dropped_cols


def extract_feature_importances(pipeline: Pipeline, feature_names: List[str]) -> List[Dict[str, Any]]:
    try:
        model = pipeline.named_steps["model"]
        importances = None
        if hasattr(model, "feature_importances_"):
            importances = np.asarray(model.feature_importances_, dtype=float)
        elif hasattr(model, "coef_"):
            coef = np.asarray(model.coef_, dtype=float)
            importances = np.mean(np.abs(coef), axis=0) if coef.ndim > 1 else np.abs(coef)
        if importances is None or len(importances) == 0:
            return []
        total = float(np.sum(importances)) or 1.0
        pairs = []
        for idx, val in enumerate(importances):
            name = feature_names[idx] if idx < len(feature_names) else f"feature_{idx}"
            name = name.replace("num__", "").replace("cat__", "")
            pairs.append({"feature": name, "importance": round(float(val / total) * 100, 2)})
        pairs.sort(key=lambda x: x["importance"], reverse=True)
        return pairs[:12]
    except Exception:
        return []


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "sklearn_version": sklearn.__version__,
        "pandas_version": pd.__version__,
        "message": "AlgoScout Live AutoML Backend is ready",
    }


@app.get("/api/download-model/{model_id}")
def download_model(model_id: str):
    if model_id not in MODEL_CACHE:
        raise HTTPException(status_code=404, detail="Model not found or expired.")
    payload = pickle.dumps(MODEL_CACHE[model_id]["model"])
    name = MODEL_CACHE[model_id]["meta"].get("best_model", "model").lower().replace(" ", "_")
    return Response(
        content=payload,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="algoscout_{name}.pkl"'},
    )


@app.post("/api/train")
async def train_models(
    file: UploadFile = File(...),
    target: Optional[str] = Form(default=None),
    task: str = Form(default="auto"),
    cv_folds: int = Form(default=5),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    df = read_dataframe(file.filename or "dataset.csv", content)
    if df.empty or len(df) < 10:
        raise HTTPException(status_code=400, detail="Dataset needs at least 10 rows for live training.")

    # Cap rows at 6000 for snappy student experience
    sampled = False
    if len(df) > 6000:
        df = df.sample(n=6000, random_state=42).reset_index(drop=True)
        sampled = True

    resolved_task = detect_task(df, target, task)

    # NLP classification shortcut if text column dominates and classification requested
    if target and target in df.columns and resolved_task in ("classification", "nlp_classification"):
        df_clean = df.dropna(subset=[target]).copy()
        X_raw = df_clean.drop(columns=[target])
        num_cols, cat_cols, text_cols, dropped_cols = build_feature_lists(X_raw)
        if resolved_task == "nlp_classification" or (len(text_cols) > 0 and len(num_cols) == 0 and len(cat_cols) == 0):
            text_col = text_cols[0] if text_cols else X_raw.columns[0]
            return run_text_classification(df_clean, text_col, target, dropped_cols, sampled, cv_folds)

    if resolved_task == "clustering" or not target or target not in df.columns:
        return run_clustering(df, sampled)

    df_clean = df.dropna(subset=[target]).copy()
    if len(df_clean) < 10:
        raise HTTPException(status_code=400, detail="Not enough non-null target rows to train.")

    X = df_clean.drop(columns=[target])
    y_raw = df_clean[target]

    num_cols, cat_cols, text_cols, dropped_cols = build_feature_lists(X)
    # Drop raw text columns in tabular mode (keep numeric & categorical)
    use_cols = num_cols + cat_cols
    if not use_cols:
        raise HTTPException(
            status_code=400,
            detail="No usable numeric or categorical feature columns found for tabular training.",
        )
    X = X[use_cols]

    transformers = []
    if num_cols:
        transformers.append(
            (
                "num",
                Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())]),
                num_cols,
            )
        )
    if cat_cols:
        transformers.append(
            (
                "cat",
                Pipeline(
                    [
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False, max_categories=15)),
                    ]
                ),
                cat_cols,
            )
        )
    preprocessor = ColumnTransformer(transformers=transformers, remainder="drop")

    if resolved_task == "classification":
        le = LabelEncoder()
        y = le.fit_transform(y_raw.astype(str))
        class_counts = pd.Series(y).value_counts()
        # Filter ultra-rare classes with <2 samples so stratified split works
        valid_classes = class_counts[class_counts >= 2].index
        mask = np.isin(y, valid_classes)
        if mask.sum() < 10:
            raise HTTPException(status_code=400, detail="Classes have too few samples (need >=2 per class).")
        X = X.iloc[mask].reset_index(drop=True)
        y = y[mask]
        le = LabelEncoder()
        y = le.fit_transform(y_raw.iloc[mask].astype(str))
        class_names = [str(c) for c in le.classes_]

        min_class_count = int(pd.Series(y).value_counts().min())
        actual_folds = max(2, min(cv_folds, min_class_count, 5))

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.25, random_state=42, stratify=y if min_class_count >= 2 else None
        )

        models = [
            ("Logistic Regression", LogisticRegression(max_iter=1000)),
            ("Random Forest", RandomForestClassifier(n_estimators=120, random_state=42, n_jobs=-1)),
            ("Extra Trees", ExtraTreesClassifier(n_estimators=120, random_state=42, n_jobs=-1)),
            ("Gradient Boosting", GradientBoostingClassifier(random_state=42)),
            ("Decision Tree", DecisionTreeClassifier(max_depth=8, random_state=42)),
            ("KNN", KNeighborsClassifier(n_neighbors=min(5, max(1, len(X_train) // 3)))),
        ]
        if len(X) <= 3000:
            models.append(("SVM (RBF)", SVC(probability=False, random_state=42)))

        results = []
        best_pipe = None
        best_score = -1.0
        best_name = ""
        best_cm = None
        best_features: List[Dict[str, Any]] = []

        cv = StratifiedKFold(n_splits=actual_folds, shuffle=True, random_state=42)
        for name, estimator in models:
            t0 = time.perf_counter()
            pipe = Pipeline([("prep", preprocessor), ("model", estimator)])
            try:
                cv_scores = cross_val_score(pipe, X, y, cv=cv, scoring="accuracy")
                pipe.fit(X_train, y_train)
                preds = pipe.predict(X_test)
                acc = float(accuracy_score(y_test, preds))
                f1 = float(f1_score(y_test, preds, average="weighted", zero_division=0))
                elapsed_ms = int((time.perf_counter() - t0) * 1000)

                results.append(
                    {
                        "name": name,
                        "primaryMetric": round(acc * 100, 2),
                        "primaryLabel": "Accuracy (%)",
                        "secondaryMetric": round(f1 * 100, 2),
                        "secondaryLabel": "F1 Score (%)",
                        "cvMean": round(float(cv_scores.mean()) * 100, 2),
                        "cvStd": round(float(cv_scores.std()) * 100, 2),
                        "trainTimeMs": elapsed_ms,
                    }
                )
                if acc > best_score:
                    best_score = acc
                    best_pipe = pipe
                    best_name = name
                    best_cm = confusion_matrix(y_test, preds).tolist()
                    try:
                        feat_names = list(pipe.named_steps["prep"].get_feature_names_out())
                    except Exception:
                        feat_names = use_cols
                    best_features = extract_feature_importances(pipe, feat_names)
            except Exception:
                continue

        if not results:
            raise HTTPException(status_code=500, detail="All classification models failed to train.")

        results.sort(key=lambda r: (r["primaryMetric"], r["cvMean"]), reverse=True)
        model_id = cache_model(best_pipe, {"best_model": best_name, "task": "classification"})

        return {
            "task": "classification",
            "rowsUsed": len(X),
            "sampled": sampled,
            "cvFolds": actual_folds,
            "featuresUsed": use_cols,
            "droppedColumns": dropped_cols + text_cols,
            "classLabels": class_names[:15],
            "bestModel": best_name,
            "modelId": model_id,
            "leaderboard": results,
            "confusionMatrix": best_cm[:15] if best_cm and len(class_names) <= 15 else None,
            "featureImportances": best_features,
        }

    # Regression
    y = pd.to_numeric(y_raw, errors="coerce")
    valid = y.notna()
    X = X.loc[valid].reset_index(drop=True)
    y = y.loc[valid].reset_index(drop=True)
    if len(y) < 10:
        raise HTTPException(status_code=400, detail="Target column is not numeric enough for regression.")

    actual_folds = max(2, min(cv_folds, len(y) // 3, 5))
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

    models = [
        ("Ridge Regression", Ridge(alpha=1.0)),
        ("Lasso Regression", Lasso(alpha=0.1, max_iter=3000)),
        ("Random Forest", RandomForestRegressor(n_estimators=120, random_state=42, n_jobs=-1)),
        ("Extra Trees", ExtraTreesRegressor(n_estimators=120, random_state=42, n_jobs=-1)),
        ("Gradient Boosting", GradientBoostingRegressor(random_state=42)),
        ("Decision Tree", DecisionTreeRegressor(max_depth=8, random_state=42)),
        ("KNN", KNeighborsRegressor(n_neighbors=min(5, max(1, len(X_train) // 3)))),
    ]
    if len(X) <= 3000:
        models.append(("SVR (RBF)", SVR()))

    results = []
    best_pipe = None
    best_score = -1e9
    best_name = ""
    best_features = []

    cv = KFold(n_splits=actual_folds, shuffle=True, random_state=42)
    for name, estimator in models:
        t0 = time.perf_counter()
        pipe = Pipeline([("prep", preprocessor), ("model", estimator)])
        try:
            cv_scores = cross_val_score(pipe, X, y, cv=cv, scoring="r2")
            pipe.fit(X_train, y_train)
            preds = pipe.predict(X_test)
            r2 = float(r2_score(y_test, preds))
            rmse = float(np.sqrt(mean_squared_error(y_test, preds)))
            mae = float(mean_absolute_error(y_test, preds))
            elapsed_ms = int((time.perf_counter() - t0) * 1000)
            results.append(
                {
                    "name": name,
                    "primaryMetric": round(r2, 4),
                    "primaryLabel": "R² Score",
                    "secondaryMetric": round(rmse, 4),
                    "secondaryLabel": "RMSE",
                    "extraMetric": round(mae, 4),
                    "extraLabel": "MAE",
                    "cvMean": round(float(cv_scores.mean()), 4),
                    "cvStd": round(float(cv_scores.std()), 4),
                    "trainTimeMs": elapsed_ms,
                }
            )
            if r2 > best_score:
                best_score = r2
                best_pipe = pipe
                best_name = name
                try:
                    feat_names = list(pipe.named_steps["prep"].get_feature_names_out())
                except Exception:
                    feat_names = use_cols
                best_features = extract_feature_importances(pipe, feat_names)
        except Exception:
            continue

    if not results:
        raise HTTPException(status_code=500, detail="All regression models failed to train.")

    results.sort(key=lambda r: (r["primaryMetric"], r["cvMean"]), reverse=True)
    model_id = cache_model(best_pipe, {"best_model": best_name, "task": "regression"})

    return {
        "task": "regression",
        "rowsUsed": len(X),
        "sampled": sampled,
        "cvFolds": actual_folds,
        "featuresUsed": use_cols,
        "droppedColumns": dropped_cols + text_cols,
        "bestModel": best_name,
        "modelId": model_id,
        "leaderboard": results,
        "featureImportances": best_features,
    }


def run_text_classification(
    df_clean: pd.DataFrame,
    text_col: str,
    target: str,
    dropped_cols: List[str],
    sampled: bool,
    cv_folds: int,
):
    texts = df_clean[text_col].fillna("").astype(str)
    le = LabelEncoder()
    y = le.fit_transform(df_clean[target].astype(str))
    min_class = int(pd.Series(y).value_counts().min())
    actual_folds = max(2, min(cv_folds, min_class, 5))

    X_train, X_test, y_train, y_test = train_test_split(
        texts, y, test_size=0.25, random_state=42, stratify=y if min_class >= 2 else None
    )

    models = [
        ("TF-IDF + Multinomial Naive Bayes", MultinomialNB()),
        ("TF-IDF + Logistic Regression", LogisticRegression(max_iter=1000)),
        ("TF-IDF + Linear SVM", LinearSVC(random_state=42)),
        ("TF-IDF + Random Forest", RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)),
    ]
    results = []
    best_pipe = None
    best_score = -1.0
    best_name = ""
    best_cm = None

    cv = StratifiedKFold(n_splits=actual_folds, shuffle=True, random_state=42)
    for name, est in models:
        t0 = time.perf_counter()
        pipe = Pipeline([("tfidf", TfidfVectorizer(max_features=3000, ngram_range=(1, 2))), ("model", est)])
        try:
            cv_scores = cross_val_score(pipe, texts, y, cv=cv, scoring="accuracy")
            pipe.fit(X_train, y_train)
            preds = pipe.predict(X_test)
            acc = float(accuracy_score(y_test, preds))
            f1 = float(f1_score(y_test, preds, average="weighted", zero_division=0))
            results.append(
                {
                    "name": name,
                    "primaryMetric": round(acc * 100, 2),
                    "primaryLabel": "Accuracy (%)",
                    "secondaryMetric": round(f1 * 100, 2),
                    "secondaryLabel": "F1 Score (%)",
                    "cvMean": round(float(cv_scores.mean()) * 100, 2),
                    "cvStd": round(float(cv_scores.std()) * 100, 2),
                    "trainTimeMs": int((time.perf_counter() - t0) * 1000),
                }
            )
            if acc > best_score:
                best_score = acc
                best_pipe = pipe
                best_name = name
                best_cm = confusion_matrix(y_test, preds).tolist()
        except Exception:
            continue

    results.sort(key=lambda r: (r["primaryMetric"], r["cvMean"]), reverse=True)
    model_id = cache_model(best_pipe, {"best_model": best_name, "task": "nlp_classification"})
    class_names = [str(c) for c in le.classes_]

    return {
        "task": "nlp_classification",
        "rowsUsed": len(df_clean),
        "sampled": sampled,
        "cvFolds": actual_folds,
        "featuresUsed": [text_col],
        "droppedColumns": dropped_cols,
        "classLabels": class_names[:15],
        "bestModel": best_name,
        "modelId": model_id,
        "leaderboard": results,
        "confusionMatrix": best_cm[:15] if best_cm and len(class_names) <= 15 else None,
        "featureImportances": [],
    }


def run_clustering(df: pd.DataFrame, sampled: bool):
    num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c]) and df[c].nunique(dropna=True) > 1]
    if len(num_cols) < 2:
        raise HTTPException(status_code=400, detail="Clustering needs at least 2 numeric columns.")

    X = df[num_cols].copy()
    prep = Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())])
    X_scaled = prep.fit_transform(X)

    results = []
    best_model = None
    best_score = -1.0
    best_name = ""

    for k in range(2, min(7, len(X))):
        t0 = time.perf_counter()
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(X_scaled)
        if len(set(labels)) < 2:
            continue
        sil = float(silhouette_score(X_scaled, labels))
        results.append(
            {
                "name": f"K-Means (k={k})",
                "primaryMetric": round(sil, 4),
                "primaryLabel": "Silhouette Score",
                "secondaryMetric": round(float(km.inertia_), 1),
                "secondaryLabel": "Inertia",
                "cvMean": round(sil, 4),
                "cvStd": 0.0,
                "trainTimeMs": int((time.perf_counter() - t0) * 1000),
            }
        )
        if sil > best_score:
            best_score = sil
            best_model = km
            best_name = f"K-Means (k={k})"

    if len(X) <= 1500:
        for k in (2, 3, 4):
            t0 = time.perf_counter()
            agg = AgglomerativeClustering(n_clusters=k)
            labels = agg.fit_predict(X_scaled)
            sil = float(silhouette_score(X_scaled, labels))
            results.append(
                {
                    "name": f"Agglomerative (k={k})",
                    "primaryMetric": round(sil, 4),
                    "primaryLabel": "Silhouette Score",
                    "secondaryMetric": k,
                    "secondaryLabel": "Clusters",
                    "cvMean": round(sil, 4),
                    "cvStd": 0.0,
                    "trainTimeMs": int((time.perf_counter() - t0) * 1000),
                }
            )
            if sil > best_score:
                best_score = sil
                best_model = agg
                best_name = f"Agglomerative (k={k})"

    results.sort(key=lambda r: r["primaryMetric"], reverse=True)
    model_id = cache_model({"scaler": prep, "model": best_model}, {"best_model": best_name, "task": "clustering"})
    return {
        "task": "clustering",
        "rowsUsed": len(X),
        "sampled": sampled,
        "cvFolds": 0,
        "featuresUsed": num_cols,
        "droppedColumns": [c for c in df.columns if c not in num_cols],
        "bestModel": best_name,
        "modelId": model_id,
        "leaderboard": results,
        "featureImportances": [],
    }
