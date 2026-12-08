import { solve } from './driver-model';

export const DRIVER_METHODS = {
  spearman: { name: 'Spearman correlation', score: 'Strength |ρ|', detail: 'Spearman ρ', help: 'Rank drivers by how consistently their ratings rise or fall with the outcome. Tied ratings receive average ranks.' },
  pearson: { name: 'Pearson correlation', score: 'Strength |r|', detail: 'Pearson r', help: 'Rank drivers by the strength of their linear relationship with the outcome. The signed correlation shows direction.' },
  beta: { name: 'Standardized regression', score: 'Magnitude |β|', detail: 'Signed β', help: 'Compare the change in the outcome for a one-standard-deviation increase in each driver, holding the other drivers fixed. Both measures use standard-deviation units.' },
  shapley: { name: 'Shapley relative importance', score: 'Share of R²', detail: '', help: 'Split the explained variation across drivers by averaging the extra model fit each driver adds in every possible ordering.' },
  johnson: { name: 'Johnson’s relative weights', score: 'Share of R²', detail: '', help: 'Split the explained variation across drivers using uncorrelated versions of their scores. The shares sum to 100% of the explained variation.' },
  contrast: { name: 'Penalty–reward analysis', score: 'Largest contrast', detail: '', help: 'Compare low and high driver ratings with middle ratings in one regression, holding the other included drivers fixed. Rank by the larger absolute difference in outcome points.' },
} as const;
export type DriverMethod = keyof typeof DRIVER_METHODS;
export function savedDriverMethod(value: unknown): DriverMethod {
  return typeof value === 'string' && Object.hasOwn(DRIVER_METHODS, value) ? value as DriverMethod : 'spearman';
}

type DriverResult = { index: number; mean: number; importance: number | null; signed: number | null; low: number | null; high: number | null };
type Diagnosis = { drivers: DriverResult[]; notice?: string; explained?: number };
type PairwiseDriver = { index: number; mean: number; correlation: number | null; importance: number | null };
const tolerance = 1e-10;
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);
function centered(values: number[]) {
  const mean = values.reduce((sum, x) => sum + x, 0) / values.length;
  return values.map(x => x - mean);
}
function unitVector(values: number[]) {
  const vector = centered(values);
  const length = Math.sqrt(dot(vector, vector));
  return length ? vector.map(x => x / length) : vector;
}

// Average marginal R² over all subsets, including redundant driver combinations.
function shapleyShares(gram: number[][], rhs: number[]) {
  const n = rhs.length;
  const fits = [0];
  const shares = Array<number>(n).fill(0);
  const combinations = [1];
  for (let k = 1; k < n; k++) combinations[k] = combinations[k - 1] * (n - k) / k;
  for (let mask = 1; mask < 1 << n; mask++) {
    const indices = rhs.map((_, i) => i).filter(i => mask & (1 << i));
    const slopes = solve(gram, rhs, indices);
    // A linearly dependent subset has the same span as at least one of its immediate subsets.
    fits[mask] = slopes ? dot(slopes, indices.map(i => rhs[i])) : Math.max(...indices.map(i => fits[mask ^ (1 << i)]));
    for (const i of indices) shares[i] += Math.max(0, fits[mask] - fits[mask ^ (1 << i)]) / (n * combinations[indices.length - 1]);
  }
  return shares;
}

// Symmetric Jacobi eigendecomposition of the (at most 10 by 10) predictor correlation matrix.
function johnsonWeights(gram: number[][], rhs: number[]) {
  const n = rhs.length;
  const matrix = gram.map(row => [...row]);
  const vectors: number[][] = gram.map((row, i) => row.map((_, j) => Number(i === j)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let largest = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const cross = matrix[p][q];
      largest = Math.max(largest, Math.abs(cross));
      if (Math.abs(cross) < 1e-13) continue;
      const angle = Math.atan2(2 * cross, matrix[q][q] - matrix[p][p]) / 2;
      const c = Math.cos(angle), s = Math.sin(angle);
      const pp = matrix[p][p], qq = matrix[q][q];
      matrix[p][p] = c*c*pp - 2*s*c*cross + s*s*qq;
      matrix[q][q] = s*s*pp + 2*s*c*cross + c*c*qq;
      matrix[p][q] = matrix[q][p] = 0;
      for (let k = 0; k < n; k++) {
        if (k !== p && k !== q) {
          const kp = matrix[k][p], kq = matrix[k][q];
          matrix[k][p] = matrix[p][k] = c*kp - s*kq;
          matrix[k][q] = matrix[q][k] = s*kp + c*kq;
        }
        const vp = vectors[k][p], vq = vectors[k][q];
        vectors[k][p] = c*vp - s*vq;
        vectors[k][q] = s*vp + c*vq;
      }
    }
    if (largest < 1e-13) break;
  }
  const roots = matrix.map((row, i) => Math.sqrt(Math.max(0, row[i])));
  const loadings = vectors.map(row => vectors.map(other => row.reduce((sum, x, k) => sum + x*roots[k]*other[k], 0)));
  const components = roots.map((root, k) => root*root > tolerance ? dot(vectors.map(row => row[k]), rhs) / root : 0);
  const effects = vectors.map(row => dot(row, components));
  return loadings.map(row => row.reduce((sum, value, k) => sum + value*value*effects[k]*effects[k], 0));
}

function penaltyReward(rows: number[][], ranges: readonly (readonly number[])[], drivers: DriverResult[]): Diagnosis {
  const columns: number[][] = [];
  const included: DriverResult[] = [];
  for (const driver of drivers) {
    const [min, max] = ranges[driver.index];
    const third = (max - min) / 3;
    const low = rows.map(row => Number(row[driver.index + 1] < min + third));
    const high = rows.map(row => Number(row[driver.index + 1] > max - third));
    if (!low.includes(1) || !high.includes(1) || !low.some((value, i) => !value && !high[i])) continue;
    included.push(driver);
    columns.push(centered(low), centered(high));
  }
  if (!included.length) return { drivers, notice: 'Each driver needs observed low, middle and high ratings to estimate its contrasts.' };
  const outcome = centered(rows.map(row => row[0]));
  const coefficients = rows.length > columns.length + 1
    ? solve(columns.map(x => columns.map(y => dot(x, y))), columns.map(x => dot(x, outcome)), columns.map((_, i) => i))
    : null;
  if (!coefficients) return { drivers, notice: 'Too few independent observations or overlapping rating groups. Reduce the number of drivers.' };
  included.forEach((driver, i) => {
    driver.low = coefficients[2*i];
    driver.high = coefficients[2*i+1];
    driver.importance = Math.max(Math.abs(driver.low), Math.abs(driver.high));
  });
  return { drivers, notice: included.length < drivers.length ? 'Drivers missing a low, middle or high group are omitted from the fit.' : undefined };
}

export function diagnoseByMethod(method: DriverMethod, rows: number[][], ranges: readonly (readonly number[])[], pairwise: readonly PairwiseDriver[]): Diagnosis {
  const drivers: DriverResult[] = pairwise.map(d => ({ index: d.index, mean: d.mean, signed: null, importance: null, low: null, high: null }));
  if (method === 'spearman') return { drivers: drivers.map((d, i) => ({ ...d, signed: pairwise[i].correlation, importance: pairwise[i].importance })) };
  if (method === 'contrast') return penaltyReward(rows, ranges, drivers);
  const varying = drivers.filter(d => pairwise[d.index].correlation !== null);
  const y = unitVector(rows.map(row => row[0]));
  const x = varying.map(d => unitVector(rows.map(row => row[d.index + 1])));
  const rhs = x.map(col => dot(col, y));
  if (method === 'pearson') {
    varying.forEach((d, i) => { d.signed = Math.max(-1, Math.min(1, rhs[i])); d.importance = Math.abs(d.signed); });
    return { drivers };
  }
  if (!varying.length || rows.length <= varying.length + 1) return { drivers, notice: 'Too few complete responses or varying drivers to fit this model.' };
  const gram = x.map(col => x.map(other => dot(col, other)));
  if (method === 'beta') {
    const slopes = solve(gram, rhs, x.map((_, i) => i));
    if (!slopes) return { drivers, notice: 'Overlapping drivers have no unique regression coefficients. Remove a redundant driver or choose relative importance.' };
    varying.forEach((d, i) => { d.signed = slopes[i]; d.importance = Math.abs(slopes[i]); });
    return { drivers };
  }
  const weights = method === 'shapley' ? shapleyShares(gram, rhs) : johnsonWeights(gram, rhs);
  const explained = weights.reduce((sum, w) => sum + w, 0);
  if (explained < tolerance) return { drivers, explained: 0, notice: 'The model explains no measurable variation in the outcome.' };
  varying.forEach((d, i) => { d.importance = 100 * weights[i] / explained; });
  return { drivers, explained };
}
