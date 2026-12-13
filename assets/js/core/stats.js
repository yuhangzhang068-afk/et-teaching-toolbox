/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

import { seededShuffle } from "./random.js";

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  if (!n) return NaN;
  if (n % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export function balancedMedianSplit({
  variableKey,
  samples,
  valueAccessor,
  sampleKeyAccessor,
  sampleSignature,
}) {
  const scoredSamples = samples
    .map((sample) => ({ sample, value: Number(valueAccessor(sample)) }))
    .filter((item) => Number.isFinite(item.value));
  const values = scoredSamples.map((item) => item.value);
  const medianValue = median(values);
  const targetLowN = Math.floor(scoredSamples.length / 2);
  const seedText = [
    "WEEK4_BALANCED_MEDIAN_SPLIT",
    variableKey,
    scoredSamples.length,
    sampleSignature,
  ].join("|");
  const keyOf = (item) => sampleKeyAccessor(item.sample);
  const stableSort = (items, direction = 1) => [...items].sort((a, b) => {
    const valueDelta = (a.value - b.value) * direction;
    if (valueDelta !== 0) return valueDelta;
    return keyOf(a).localeCompare(keyOf(b), "zh-Hans-CN");
  });
  const belowMedian = scoredSamples.filter((item) => item.value < medianValue);
  const atMedian = scoredSamples.filter((item) => item.value === medianValue);
  const lowItems = stableSort(belowMedian, 1)
    .concat(seededShuffle(atMedian, seedText))
    .slice(0, targetLowN);
  const lowKeys = new Set(lowItems.map(keyOf));
  const highItems = stableSort(scoredSamples.filter((item) => !lowKeys.has(keyOf(item))), -1);

  return {
    variableKey,
    medianValue,
    uniqueCount: new Set(values).size,
    tieAtMedianCount: atMedian.length,
    lowSamples: lowItems.map((item) => item.sample),
    highSamples: highItems.map((item) => item.sample),
    splitMethod: "balanced_median_seeded_tie_split",
  };
}

export function formatPValue(p) {
  if (p < 0.001) return "<0.001";
  // 三位小数有时会把 P 值四舍五入到 0.05 的另一侧（例如 0.0496 显示成 0.050），
  // 看起来就和图例“* 表示 P < 0.05”矛盾。这时多保留小数位，直到显示的数字与星号一致。
  // 只影响显示，不改变任何统计计算；显著性仍然按原始 P 值判定。
  for (let digits = 3; digits < 10; digits += 1) {
    const text = p.toFixed(digits);
    if (Number(text) < 0.05 === p < 0.05) return text;
  }
  return String(p);
}

// 返回用于展示的 P + χ² HTML，两者均加粗；Fisher 无 χ² 则仅标注方法
export function formatStatBadge(item) {
  const pStr = formatPValue(item.pValue);
  const sig = item.significant;
  const pHtml = `<strong>P = ${pStr}${sig ? " *" : ""}</strong>`;
  if (item.chiSquare !== null && item.chiSquare !== undefined) {
    return `${pHtml}&ensp;<strong>χ²(1) = ${item.chiSquare.toFixed(2)}</strong>`;
  }
  return `${pHtml}&ensp;<span class="stat-method-note">Fisher</span>`;
}

// 紧凑版：用于堆叠图行内 / 海报迷你表格（换行更小）
export function formatStatCompact(item) {
  const pStr = formatPValue(item.pValue);
  const sig = item.significant;
  if (item.chiSquare !== null && item.chiSquare !== undefined) {
    return `<strong>P=${pStr}${sig ? "*" : ""}</strong> <strong>χ²=${item.chiSquare.toFixed(2)}</strong>`;
  }
  return `<strong>P=${pStr}${sig ? "*" : ""}</strong> <span class="stat-method-note">Fisher</span>`;
}

function logFactorial(n) {
  let result = 0;
  for (let i = 2; i <= n; i += 1) result += Math.log(i);
  return result;
}

function logCombination(n, k) {
  if (k < 0 || k > n) return Number.NEGATIVE_INFINITY;
  const kk = Math.min(k, n - k);
  return logFactorial(n) - logFactorial(kk) - logFactorial(n - kk);
}

function hypergeometricProbability(a, row1, col1, total) {
  const col2 = total - col1;
  const logP =
    logCombination(col1, a) +
    logCombination(col2, row1 - a) -
    logCombination(total, row1);
  return Math.exp(logP);
}

export function fisherExactTwoSided(a, b, c, d) {
  const row1 = a + b;
  const row2 = c + d;
  const col1 = a + c;
  const total = row1 + row2;
  const minA = Math.max(0, row1 - (total - col1));
  const maxA = Math.min(row1, col1);
  const observedP = hypergeometricProbability(a, row1, col1, total);
  let pValue = 0;
  for (let possibleA = minA; possibleA <= maxA; possibleA += 1) {
    const p = hypergeometricProbability(possibleA, row1, col1, total);
    if (p <= observedP + 1e-12) pValue += p;
  }
  return Math.min(pValue, 1);
}

function normalCdf(x) {
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * absX);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf =
    sign *
    (1 -
      (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) *
        t *
        Math.exp(-absX * absX)));
  return 0.5 * (1 + erf);
}

export function chiSquarePValueDf1(chiSquare) {
  return 2 * (1 - normalCdf(Math.sqrt(chiSquare)));
}

export function expectedCounts2x2(a, b, c, d) {
  const total = a + b + c + d;
  const row1 = a + b;
  const row2 = c + d;
  const col1 = a + c;
  const col2 = b + d;
  return [
    (row1 * col1) / total,
    (row1 * col2) / total,
    (row2 * col1) / total,
    (row2 * col2) / total,
  ];
}

export function chiSquareTest2x2(a, b, c, d) {
  const expected = expectedCounts2x2(a, b, c, d);
  const observed = [a, b, c, d];
  const chiSquare = observed.reduce((sum, value, index) => {
    const exp = expected[index];
    if (exp === 0) return sum;
    return sum + ((value - exp) ** 2) / exp;
  }, 0);
  return {
    pValue: Math.max(0, Math.min(1, chiSquarePValueDf1(chiSquare))),
    chiSquare,
    expected,
  };
}
