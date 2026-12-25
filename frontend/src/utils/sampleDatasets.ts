import { buildTabularProfileFromRows } from './tabularAnalyzer';
import { analyzeImageFiles } from './imageAnalyzer';
import { analyzeTextFile } from './textAnalyzer';
import type { DatasetProfile } from '../types/dataset';

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rowsToCsvFile(rows: Record<string, unknown>[], filename: string): File {
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = String(r[h] ?? '');
          return val.includes(',') || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
        })
        .join(',')
    ),
  ];
  return new File([lines.join('\n')], filename, { type: 'text/csv' });
}

export interface SampleDatasetResult {
  profile: DatasetProfile;
  sourceFile: File | null;
}

export const SAMPLE_CARDS = [
  {
    id: 'churn',
    title: 'Customer Churn',
    badge: 'Classification',
    desc: '240 rows · Mixed numeric & categorical · Slight imbalance',
    color: 'from-cyan-500/20 to-blue-500/20 border-cyan-500/30',
  },
  {
    id: 'housing',
    title: 'House Prices',
    badge: 'Regression',
    desc: '220 rows · Numeric prediction · Skewed price & outliers',
    color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30',
  },
  {
    id: 'images',
    title: 'Shape Vision Pack',
    badge: 'Image Dataset',
    desc: '18 images · 3 class folders (circle / square / triangle)',
    color: 'from-rose-500/20 to-orange-500/20 border-rose-500/30',
  },
  {
    id: 'nlp',
    title: 'Product Reviews',
    badge: 'NLP Text',
    desc: '90 reviews · Sentiment labels · TF-IDF & Transformer ready',
    color: 'from-sky-500/20 to-indigo-500/20 border-sky-500/30',
  },
  {
    id: 'sales',
    title: 'Monthly Sales',
    badge: 'Time-Series',
    desc: '72 months · Trend + Seasonality · Forecasting ready',
    color: 'from-amber-500/20 to-orange-500/20 border-amber-500/30',
  },
  {
    id: 'segments',
    title: 'Mall Customers',
    badge: 'Clustering',
    desc: '180 rows · Unlabeled · K-Means / DBSCAN ready',
    color: 'from-fuchsia-500/20 to-pink-500/20 border-fuchsia-500/30',
  },
] as const;

export async function loadSampleDataset(id: (typeof SAMPLE_CARDS)[number]['id']): Promise<SampleDatasetResult> {
  const rand = mulberry32(42);

  if (id === 'churn') {
    const contracts = ['Month-to-Month', 'One Year', 'Two Year'];
    const payments = ['UPI', 'Credit Card', 'Bank Transfer', 'Auto Debit'];
    const rows = Array.from({ length: 240 }, (_, i) => {
      const tenure = Math.round(1 + rand() * 70);
      const contract = contracts[rand() < 0.5 ? 0 : rand() < 0.78 ? 1 : 2];
      const monthly = Number((25 + rand() * 95).toFixed(2));
      const supportCalls = Math.floor(rand() * 6);
      const churnProb =
        (contract === 'Month-to-Month' ? 0.38 : 0.08) +
        (tenure < 14 ? 0.25 : 0) +
        supportCalls * 0.07 +
        (monthly > 85 ? 0.12 : 0) -
        0.15;
      const churn = rand() < churnProb ? 'Yes' : 'No';
      return {
        customer_id: `CUST-${1000 + i}`,
        tenure_months: tenure,
        monthly_charge: rand() < 0.04 ? '' : monthly,
        total_charges: Number((tenure * monthly * (0.95 + rand() * 0.1)).toFixed(2)),
        contract_type: contract,
        payment_method: payments[Math.floor(rand() * payments.length)],
        support_calls: supportCalls,
        churn,
      };
    });
    const file = rowsToCsvFile(rows, 'customer_churn_sample.csv');
    return { profile: buildTabularProfileFromRows(rows, file.name, file.size), sourceFile: file };
  }

  if (id === 'housing') {
    const cities = ['Chennai', 'Bengaluru', 'Coimbatore', 'Hyderabad'];
    const rows = Array.from({ length: 220 }, () => {
      const area = Math.round(600 + rand() * 2800);
      const bedrooms = Math.max(1, Math.min(5, Math.round(area / 650 + (rand() - 0.5))));
      const age = Math.round(rand() * 28);
      const city = cities[Math.floor(rand() * cities.length)];
      const mult = city === 'Bengaluru' ? 1.45 : city === 'Hyderabad' ? 1.2 : city === 'Chennai' ? 1.28 : 0.92;
      const noise = (rand() - 0.5) * 14;
      const outlier = rand() < 0.04 ? 45 : 0;
      const price = Number(Math.max(18, (area * 0.045 + bedrooms * 8 - age * 0.7) * mult + noise + outlier).toFixed(1));
      return {
        area_sqft: area,
        bedrooms,
        bathrooms: Math.max(1, bedrooms - (rand() < 0.3 ? 1 : 0)),
        house_age_yrs: age,
        distance_km: Number((1 + rand() * 18).toFixed(1)),
        city,
        price_lakhs: price,
      };
    });
    const file = rowsToCsvFile(rows, 'house_prices_sample.csv');
    return { profile: buildTabularProfileFromRows(rows, file.name, file.size), sourceFile: file };
  }

  if (id === 'sales') {
    const rows = Array.from({ length: 72 }, (_, i) => {
      const year = 2020 + Math.floor(i / 12);
      const month = (i % 12) + 1;
      const trend = 120 + i * 3.1;
      const seasonal = Math.sin((month / 12) * Math.PI * 2) * 32;
      const sales = Number((trend + seasonal + (rand() - 0.5) * 18).toFixed(1));
      return {
        date: `${year}-${String(month).padStart(2, '0')}-01`,
        sales,
      };
    });
    const file = rowsToCsvFile(rows, 'monthly_sales_sample.csv');
    return { profile: buildTabularProfileFromRows(rows, file.name, file.size), sourceFile: file };
  }

  if (id === 'segments') {
    const rows = Array.from({ length: 180 }, () => {
      const g = Math.floor(rand() * 3);
      const income = g === 0 ? 30 + rand() * 25 : g === 1 ? 65 + rand() * 30 : 100 + rand() * 35;
      const spend = g === 0 ? 70 + rand() * 25 : g === 1 ? 45 + rand() * 20 : 15 + rand() * 25;
      const age = Math.round(19 + rand() * 48);
      return {
        age,
        annual_income_k: Number(income.toFixed(1)),
        spending_score: Number(spend.toFixed(1)),
        visits_per_month: Math.round(1 + rand() * 14),
      };
    });
    const file = rowsToCsvFile(rows, 'mall_customers_unlabeled.csv');
    return { profile: buildTabularProfileFromRows(rows, file.name, file.size, null), sourceFile: file };
  }

  if (id === 'nlp') {
    const positives = [
      'Absolutely loved this phone battery lasts two full days and camera is crisp and sharp',
      'Fast delivery great packaging product works smoothly beyond my expectations',
      'Worth every rupee build quality feels premium and sound clarity is awesome',
      'Super happy with the purchase easy to set up and performs really well daily',
      'Best budget laptop for students handles coding and multitasking effortlessly',
      'Customer support was polite and resolved my query in minutes five stars',
    ];
    const negatives = [
      'Terrible battery drain heats up quickly while charging totally disappointed',
      'Stopped working after one week poor build quality waste of money do not buy',
      'Delivery was delayed and the box arrived damaged screen had dead pixels',
      'Audio cuts out constantly bluetooth connection is unreliable frustrating experience',
      'Very slow performance lags while opening simple apps regret buying this model',
      'Customer service ignored my refund request awful experience never ordering again',
    ];
    const rows = Array.from({ length: 90 }, (_, i) => {
      const pos = i % 2 === 0;
      const base = pos ? positives[i % positives.length] : negatives[i % negatives.length];
      return {
        review_text: `${base} (item #${(i % 9) + 1})`,
        sentiment: pos ? 'Positive' : 'Negative',
      };
    });
    const file = rowsToCsvFile(rows, 'product_reviews_nlp.csv');
    return { profile: buildTabularProfileFromRows(rows, file.name, file.size), sourceFile: file };
  }

  // Image dataset demo: generate 18 real PNG images across 3 classes using canvas
  const classes = ['circle', 'square', 'triangle'] as const;
  const palette: Record<(typeof classes)[number], string[]> = {
    circle: ['#06b6d4', '#3b82f6', '#22d3ee'],
    square: ['#f43f5e', '#fb923c', '#ec4899'],
    triangle: ['#10b981', '#a855f7', '#eab308'],
  };
  const files: File[] = [];

  for (const cls of classes) {
    for (let i = 0; i < 6; i++) {
      const canvas = document.createElement('canvas');
      const size = i % 2 === 0 ? 128 : 160; // Intentionally mixed resolutions to showcase detection!
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = palette[cls][i % palette[cls].length];
      ctx.beginPath();
      const pad = size * 0.22;
      if (cls === 'circle') {
        ctx.arc(size / 2, size / 2, size * 0.28, 0, Math.PI * 2);
      } else if (cls === 'square') {
        ctx.rect(pad, pad, size - pad * 2, size - pad * 2);
      } else {
        ctx.moveTo(size / 2, pad);
        ctx.lineTo(size - pad, size - pad);
        ctx.lineTo(pad, size - pad);
        ctx.closePath();
      }
      ctx.fill();

      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
      const file = new File([blob], `${cls}_${i + 1}.png`, { type: 'image/png' });
      Object.defineProperty(file, 'webkitRelativePath', {
        value: `shapes_dataset/${cls}/${cls}_${i + 1}.png`,
      });
      files.push(file);
    }
  }

  const profile = await analyzeImageFiles(files, 'shapes_vision_dataset (3 classes)');
  return { profile, sourceFile: null };
}

export { analyzeTextFile };
