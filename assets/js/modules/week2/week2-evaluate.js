/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Week2 引物验证的判定逻辑（E8 拆分：原 app-controller.js 段 17 里与判定有关的纯函数）。
 *
 * 这里只有"给定输入和案例，算出判定结果"的函数，不碰页面状态：pair 由调用方传入，
 * 阈值读 assets/js/data/week2-data.js 的 thresholds，不在代码里另写一份。
 */

import { WEEK2_DATA } from "../../data/week2-data.js";

export function createEmptyWeek2PairInput() {
  return {
    hit: "",
    productLength: null,
    location: "",
    forwardParams: { length: null, tm: null, gc: null, self: null, self3: null },
    reverseParams: { length: null, tm: null, gc: null, self: null, self3: null },
    studentJudgement: {
      targeting: "",
      productLength: "",
      targetLogic: "",
      primerParams: "",
      overall: "",
      rationale: "",
    },
  };
}

export function normalizeWeek2PairInput(input) {
  const empty = createEmptyWeek2PairInput();
  const source = input || {};
  const studentSource = source.studentJudgement || source.studentDecision || {};
  return {
    hit: source.hit || "",
    productLength: Number.isFinite(source.productLength) ? source.productLength : null,
    location: source.location || "",
    forwardParams: { ...empty.forwardParams, ...(source.forwardParams || source.forward || {}) },
    reverseParams: { ...empty.reverseParams, ...(source.reverseParams || source.reverse || {}) },
    studentJudgement: {
      ...empty.studentJudgement,
      targeting: studentSource.targeting || "",
      productLength: studentSource.productLength || "",
      targetLogic: studentSource.targetLogic || "",
      primerParams: studentSource.primerParams || "",
      overall: studentSource.overall || "",
      rationale: studentSource.rationale || "",
    },
  };
}

export function hasMeaningfulWeek2PairInput(input) {
  const normalized = normalizeWeek2PairInput(input);
  if (normalized.hit || normalized.location || Number.isFinite(normalized.productLength)) return true;
  if (Object.values(normalized.studentJudgement || {}).some(Boolean)) return true;
  return [...Object.values(normalized.forwardParams), ...Object.values(normalized.reverseParams)]
    .some((value) => Number.isFinite(value));
}

export function isWeek2PairInputComplete(input, pair) {
  const normalized = normalizeWeek2PairInput(input);
  const hitOk = normalized.hit === "yes" || normalized.hit === "no";
  const lengthOk = normalized.hit === "no" || (normalized.hit === "yes" && Number.isFinite(normalized.productLength) && normalized.productLength > 0);
  const locationOk = !pair?.template || Boolean(normalized.location);
  const params = [
    ...Object.values(normalized.forwardParams),
    ...Object.values(normalized.reverseParams),
  ];
  const student = normalized.studentJudgement || {};
  const targetLogicOk = pair?.template
    ? (student.targetLogic === "合格" || student.targetLogic === "不合格")
    : student.targetLogic === "不考察";
  const studentJudgementOk = (
    (student.targeting === "合格" || student.targeting === "不合格") &&
    (student.productLength === "合格" || student.productLength === "不合格") &&
    targetLogicOk &&
    (student.primerParams === "合格" || student.primerParams === "不合格") &&
    (student.overall === "适合" || student.overall === "不适合") &&
    Boolean(student.rationale?.trim())
  );
  return hitOk && lengthOk && locationOk && params.every((value) => Number.isFinite(value)) && studentJudgementOk;
}

export function formatWeek2Decimal(value, digits = 1) {
  if (!Number.isFinite(value)) return "未填写";
  const fixed = Number(value).toFixed(digits);
  return fixed.replace(/\.0$/, "");
}

export function formatWeek2Number(value, unit) {
  return Number.isFinite(value) ? `${value}${unit ? ` ${unit}` : ""}` : "未填写";
}

export function formatWeek2PrimerParams(params) {
  const normalized = { ...createEmptyWeek2PairInput().forwardParams, ...(params || {}) };
  return [
    `长度 ${formatWeek2Number(normalized.length, "nt")}`,
    `Tm ${formatWeek2Number(normalized.tm, "℃")}`,
    `GC ${formatWeek2Number(normalized.gc, "%")}`,
    `Self ${formatWeek2Number(normalized.self, "")}`,
    `Self 3′ ${formatWeek2Number(normalized.self3, "")}`,
  ].join("；");
}

export function calculateWeek2TmDelta(input) {
  const normalized = normalizeWeek2PairInput(input);
  const forwardTm = normalized.forwardParams.tm;
  const reverseTm = normalized.reverseParams.tm;
  return Number.isFinite(forwardTm) && Number.isFinite(reverseTm)
    // 四舍五入到 4 位小数，去掉二进制浮点尾数（60.2 - 59.8 应得 0.4）
    ? Number(Math.abs(forwardTm - reverseTm).toFixed(4))
    : null;
}

export function formatWeek2ProductLengthDiff(evaluation, pair) {
  if (!pair?.expectedProductLength) return "不预设";
  return Number.isFinite(evaluation?.lengthDiffPercent)
    ? `${formatWeek2Decimal(evaluation.lengthDiffPercent, 1)}%`
    : "未计算";
}

export function formatWeek2ExportDiff(item) {
  return Number.isFinite(item.productLengthDifferencePercent)
    ? `${formatWeek2Decimal(item.productLengthDifferencePercent, 1)}%`
    : (item.expectedProductLength ? "未计算" : "不预设");
}

export function evaluateWeek2PairInput(input, pair) {
  const normalized = normalizeWeek2PairInput(input);
  const thresholds = WEEK2_DATA?.thresholds || {};
  const hit = normalized.hit;
  const actualLength = normalized.productLength;
  const hasActualLength = Number.isFinite(actualLength) && actualLength > 0;
  const locationValue = normalized.location || "";
  const locationOption = WEEK2_DATA?.locationOptions?.find((option) => option.value === locationValue);
  const lengthToleranceRatio = thresholds.productLengthToleranceRatio ?? 0.1;
  const maxNoExpectedLength = thresholds.maxProductLengthWithoutExpected ?? 1500;

  const targetingPass = hit === "yes" && hasActualLength;
  let lengthPass = false;
  let lengthDiffPercent = null;
  let lengthReason = "未命中或未填写实际产物长度。";
  if (targetingPass && pair?.expectedProductLength == null) {
    lengthPass = actualLength <= maxNoExpectedLength;
    lengthReason = lengthPass
      ? `本 Pair 未设置固定预期长度，按课堂统一上限 ${maxNoExpectedLength} bp 判断；实际产物 ${formatWeek2Decimal(actualLength, 0)} bp，未超过上限。`
      : `本 Pair 未设置固定预期长度，但实际产物 ${formatWeek2Decimal(actualLength, 0)} bp，超过 ${maxNoExpectedLength} bp 上限。`;
  } else if (targetingPass && pair?.expectedProductLength) {
    const diffRatio = Math.abs(actualLength - pair.expectedProductLength) / pair.expectedProductLength;
    lengthDiffPercent = diffRatio * 100;
    lengthPass = diffRatio <= lengthToleranceRatio;
    const thresholdPercent = formatWeek2Decimal(lengthToleranceRatio * 100, 1);
    const diffText = formatWeek2Decimal(lengthDiffPercent, 1);
    lengthReason = lengthPass
      ? `实际产物 ${formatWeek2Decimal(actualLength, 0)} bp，与预期 ${pair.expectedProductLength} bp 相差 ${diffText}%，不超过 ${thresholdPercent}% 阈值。`
      : `实际产物 ${formatWeek2Decimal(actualLength, 0)} bp，与预期 ${pair.expectedProductLength} bp 相差 ${diffText}%，超过 ${thresholdPercent}% 阈值。`;
  }

  const hasTemplate = Boolean(pair?.template);
  let logicPass = null;
  let logicReason = "本案例不要求判断产物落位。";
  if (hasTemplate) {
    logicPass = false;
    logicReason = "未选择产物落位。";
    if (hit === "no") {
      logicReason = "未命中，无法判断落位。";
    } else if (locationOption) {
      logicPass = Boolean(locationOption.pass);
      logicReason = locationOption.pass ? "产物落位在目标区域，未触发靶点逻辑提醒。" : "产物落位不在目标区域，请注意靶点逻辑。";
    }
  }

  const forward = normalized.forwardParams || {};
  const reverse = normalized.reverseParams || {};
  const requiredPhysicalValues = [
    forward.length,
    forward.tm,
    forward.gc,
    forward.self,
    forward.self3,
    reverse.length,
    reverse.tm,
    reverse.gc,
    reverse.self,
    reverse.self3,
  ];
  const physicalIssues = [];

  if (requiredPhysicalValues.some((value) => !Number.isFinite(value))) {
    physicalIssues.push("理化参数未填写完整");
  } else {
    [
      ["Forward primer", forward],
      ["Reverse primer", reverse],
    ].forEach(([label, params]) => {
      if (params.length < thresholds.primerLengthMin || params.length > thresholds.primerLengthMax) {
        physicalIssues.push(params.length < thresholds.primerLengthMin
          ? `${label} 长度 ${formatWeek2Decimal(params.length, 0)} nt，低于 ${thresholds.primerLengthMin} nt`
          : `${label} 长度 ${formatWeek2Decimal(params.length, 0)} nt，超过 ${thresholds.primerLengthMax} nt`);
      }
      if (params.gc < thresholds.gcMin || params.gc > thresholds.gcMax) {
        physicalIssues.push(params.gc < thresholds.gcMin
          ? `${label} GC% ${formatWeek2Decimal(params.gc, 1)}%，低于 ${thresholds.gcMin}%`
          : `${label} GC% ${formatWeek2Decimal(params.gc, 1)}%，超过 ${thresholds.gcMax}%`);
      }
      if (params.self > thresholds.selfComplementarityMax) {
        physicalIssues.push(`${label} Self complementarity ${formatWeek2Decimal(params.self, 1)}，超过 ${thresholds.selfComplementarityMax}`);
      }
      if (params.self3 >= thresholds.self3ComplementarityMaxExclusive) {
        physicalIssues.push(`${label} Self 3′ complementarity ${formatWeek2Decimal(params.self3, 1)}，达到提醒阈值 ≥${thresholds.self3ComplementarityMaxExclusive}`);
      }
    });

    const tmDelta = Math.abs(forward.tm - reverse.tm);
    if (tmDelta > thresholds.tmDeltaMax) {
      physicalIssues.push(`正反引物 Tm 差 ${formatWeek2Decimal(tmDelta, 1)}°C，超过 ${thresholds.tmDeltaMax}°C`);
    }
  }

  const physicalPass = physicalIssues.length === 0;
  const judgments = {
    targeting: {
      label: "靶向性",
      pass: targetingPass,
      reason: targetingPass ? "命中目标产物，且已记录实际产物长度。" : "未命中目标产物，或未记录实际产物长度。",
    },
    length: {
      label: "产物长度",
      pass: lengthPass,
      reason: lengthReason,
    },
    logic: {
      label: "靶点逻辑",
      pass: logicPass,
      reason: logicReason,
    },
    physical: {
      label: "理化参数",
      pass: physicalPass,
      reason: physicalPass ? "长度、GC%、Tm 差和互补性均未触发课堂阈值提醒。" : physicalIssues.join("；"),
    },
  };
  const failedJudgments = Object.values(judgments).filter((item) => item.pass === false);
  const failureDetails = failedJudgments
    .map((item) => `${item.label}：${item.reason}`);
  const systemHints = failureDetails.length ? failureDetails : ["未触发课堂阈值提醒，请结合结果页面和实验背景完成自己的判断。"];

  return {
    pair,
    judgments,
    failureDetails,
    systemHints,
    lengthDiffPercent,
  };
}
