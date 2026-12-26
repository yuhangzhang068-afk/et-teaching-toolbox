/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Week2 四项判定（靶向性、产物长度、靶点逻辑、理化参数）的单元测试。
 *
 * 判定逻辑在 assets/js/modules/week2/week2-evaluate.js。E8 拆分之前它在 app-controller.js
 * 里、和页面绑定在一起，当时用"把函数从源码里取出来"的办法测；搬走之后直接 import。
 * 阈值来自 assets/js/data/week2-data.js 的 thresholds，不在测试里另写一份。
 *
 * 只覆盖典型值和每个阈值的边界，不穷举。
 */

import assert from "node:assert/strict";
import test from "node:test";

import { WEEK2_DATA } from "../../assets/js/data/week2-data.js";
import {
  calculateWeek2TmDelta,
  evaluateWeek2PairInput,
  formatWeek2ExportDiff,
  formatWeek2Number,
  formatWeek2PrimerParams,
  formatWeek2ProductLengthDiff,
  hasMeaningfulWeek2PairInput,
  isWeek2PairInputComplete,
} from "../../assets/js/modules/week2/week2-evaluate.js";

const pairById = (id) => WEEK2_DATA.pairs.find((pair) => pair.id === id);
const PAIR_A = pairById("Pair A"); // 有预期长度（103 bp），没有 PCR Template
const PAIR_C = pairById("Pair C"); // 有预期长度（517 bp），有 PCR Template
const PAIR_E = pairById("Pair E"); // 预期长度 460 bp，10% 正好是 46 bp
const PAIR_G = pairById("Pair G"); // 不预设预期长度

const GOOD_PARAMS = { length: 20, tm: 60, gc: 50, self: 4, self3: 2 };

function makeInput(overrides = {}) {
  return {
    hit: "yes",
    productLength: PAIR_A.expectedProductLength,
    location: "",
    forwardParams: { ...GOOD_PARAMS },
    reverseParams: { ...GOOD_PARAMS },
    ...overrides,
  };
}

const withForward = (params) => makeInput({ forwardParams: { ...GOOD_PARAMS, ...params } });

test("典型值：命中、长度与预期一致、理化参数合格时，四项都不触发提醒", () => {
  const result = evaluateWeek2PairInput(makeInput(), PAIR_A);

  assert.equal(result.judgments.targeting.pass, true);
  assert.equal(result.judgments.length.pass, true);
  assert.equal(result.judgments.physical.pass, true);
  // Pair A 没有 PCR Template，靶点逻辑不考察：不通过也不失败，不进失败清单。
  assert.equal(result.judgments.logic.pass, null);
  assert.deepEqual(result.failureDetails, []);
  assert.equal(result.lengthDiffPercent, 0);
});

test("典型值：未命中时，靶向性和产物长度都不通过", () => {
  const result = evaluateWeek2PairInput(makeInput({ hit: "no", productLength: null }), PAIR_A);

  assert.equal(result.judgments.targeting.pass, false);
  assert.equal(result.judgments.length.pass, false);
  assert.equal(result.judgments.physical.pass, true);
});

test("典型值：命中但没填实际产物长度，靶向性同样不通过", () => {
  const result = evaluateWeek2PairInput(makeInput({ productLength: null }), PAIR_A);

  assert.equal(result.judgments.targeting.pass, false);
  assert.equal(result.judgments.length.pass, false);
});

test("靶点逻辑：有 PCR Template 的案例才考察，落位决定通过与否", () => {
  const input = (location) => makeInput({ productLength: PAIR_C.expectedProductLength, location });

  const inTarget = evaluateWeek2PairInput(input("inTarget"), PAIR_C);
  assert.equal(inTarget.judgments.logic.pass, true);

  const offTarget = evaluateWeek2PairInput(input("offTarget"), PAIR_C);
  assert.equal(offTarget.judgments.logic.pass, false);
  assert.ok(offTarget.failureDetails.some((detail) => detail.startsWith("靶点逻辑：")));

  const missing = evaluateWeek2PairInput(input(""), PAIR_C);
  assert.equal(missing.judgments.logic.pass, false);

  // 未命中时即使有 Template 也不能判落位。
  const noHit = evaluateWeek2PairInput({ ...input("inTarget"), hit: "no", productLength: null }, PAIR_C);
  assert.equal(noHit.judgments.logic.pass, false);
});

test("边界：产物长度与预期相差恰好 10% 仍算通过，超过就不通过", () => {
  const tolerance = WEEK2_DATA.thresholds.productLengthToleranceRatio;
  assert.equal(tolerance, 0.1);

  const exactly = evaluateWeek2PairInput(makeInput({ productLength: 506 }), PAIR_E); // 460 + 46
  assert.equal(exactly.judgments.length.pass, true);
  assert.ok(Math.abs(exactly.lengthDiffPercent - 10) < 1e-9);

  const over = evaluateWeek2PairInput(makeInput({ productLength: 507 }), PAIR_E);
  assert.equal(over.judgments.length.pass, false);
  assert.ok(over.lengthDiffPercent > 10);
});

test("边界：不预设预期长度的案例按 1500 bp 上限判断", () => {
  const limit = WEEK2_DATA.thresholds.maxProductLengthWithoutExpected;
  assert.equal(limit, 1500);

  const atLimit = evaluateWeek2PairInput(makeInput({ productLength: limit }), PAIR_G);
  assert.equal(atLimit.judgments.length.pass, true);
  assert.equal(atLimit.judgments.logic.pass, null);

  const overLimit = evaluateWeek2PairInput(makeInput({ productLength: limit + 1 }), PAIR_G);
  assert.equal(overLimit.judgments.length.pass, false);
});

test("边界：理化参数阈值都是闭区间，只有 Self 3′ complementarity 是达到即提醒", () => {
  const { thresholds } = WEEK2_DATA;
  const cases = [
    ["长度下限", withForward({ length: thresholds.primerLengthMin }), true],
    ["长度低于下限", withForward({ length: thresholds.primerLengthMin - 1 }), false],
    ["长度上限", withForward({ length: thresholds.primerLengthMax }), true],
    ["长度超过上限", withForward({ length: thresholds.primerLengthMax + 1 }), false],
    ["GC 下限", withForward({ gc: thresholds.gcMin }), true],
    ["GC 低于下限", withForward({ gc: thresholds.gcMin - 0.1 }), false],
    ["GC 上限", withForward({ gc: thresholds.gcMax }), true],
    ["GC 超过上限", withForward({ gc: thresholds.gcMax + 0.1 }), false],
    ["Self complementarity 上限", withForward({ self: thresholds.selfComplementarityMax }), true],
    ["Self complementarity 超过上限", withForward({ self: thresholds.selfComplementarityMax + 1 }), false],
    ["Self 3′ complementarity 低于阈值", withForward({ self3: thresholds.self3ComplementarityMaxExclusive - 1 }), true],
    ["Self 3′ complementarity 达到阈值", withForward({ self3: thresholds.self3ComplementarityMaxExclusive }), false],
  ];

  for (const [name, input, expected] of cases) {
    const result = evaluateWeek2PairInput(input, PAIR_A);
    assert.equal(result.judgments.physical.pass, expected, `${name}：${result.judgments.physical.reason}`);
  }
});

test("边界：正反引物 Tm 差恰好 5 °C 通过，超过就不通过（取绝对值）", () => {
  const { thresholds } = WEEK2_DATA;
  const withTm = (forwardTm, reverseTm) => makeInput({
    forwardParams: { ...GOOD_PARAMS, tm: forwardTm },
    reverseParams: { ...GOOD_PARAMS, tm: reverseTm },
  });

  assert.equal(evaluateWeek2PairInput(withTm(60, 60 - thresholds.tmDeltaMax), PAIR_A).judgments.physical.pass, true);
  assert.equal(evaluateWeek2PairInput(withTm(60 - thresholds.tmDeltaMax, 60), PAIR_A).judgments.physical.pass, true);
  assert.equal(evaluateWeek2PairInput(withTm(60, 60 - thresholds.tmDeltaMax - 0.1), PAIR_A).judgments.physical.pass, false);
});

test("理化参数没填完整时，只报这一条，不逐项报阈值", () => {
  const result = evaluateWeek2PairInput(withForward({ gc: null }), PAIR_A);

  assert.equal(result.judgments.physical.pass, false);
  assert.equal(result.judgments.physical.reason, "理化参数未填写完整");
});

test("多项同时不合格时，失败清单逐项列出", () => {
  const result = evaluateWeek2PairInput(makeInput({
    productLength: PAIR_A.expectedProductLength + 50,
    forwardParams: { ...GOOD_PARAMS, gc: 70 },
    reverseParams: { ...GOOD_PARAMS, length: 30 },
  }), PAIR_A);

  assert.deepEqual(
    result.failureDetails.map((detail) => detail.split("：")[0]),
    ["产物长度", "理化参数"]
  );
  assert.equal(result.systemHints.length, 2);
});

/* ---------------------------------------------------------------------------
 * 下面是 E8 拆分时补的特征测试：搬进 week2-evaluate.js 的输入规范化与展示格式化函数。
 * 期望值是拆分前用 app-controller.js 里的同一份实现跑出来的（函数体逐字未改）。
 * ------------------------------------------------------------------------- */

const COMPLETE_STUDENT = {
  targeting: "合格",
  productLength: "合格",
  targetLogic: "不考察",
  primerParams: "合格",
  overall: "适合",
  rationale: "理由",
};

function makeCompleteInput(overrides = {}) {
  return {
    hit: "yes",
    productLength: 103,
    location: "",
    forwardParams: { ...GOOD_PARAMS },
    reverseParams: { ...GOOD_PARAMS },
    studentJudgement: { ...COMPLETE_STUDENT },
    ...overrides,
  };
}

test("hasMeaningfulWeek2PairInput：任何一项填了就算有内容，全空则不算", () => {
  assert.equal(hasMeaningfulWeek2PairInput({}), false);
  assert.equal(hasMeaningfulWeek2PairInput({ forwardParams: { length: null } }), false);
  assert.equal(hasMeaningfulWeek2PairInput({ hit: "yes" }), true);
  assert.equal(hasMeaningfulWeek2PairInput({ location: "inTarget" }), true);
  assert.equal(hasMeaningfulWeek2PairInput({ productLength: 100 }), true);
  assert.equal(hasMeaningfulWeek2PairInput({ forwardParams: { length: 20 } }), true);
  assert.equal(hasMeaningfulWeek2PairInput({ studentJudgement: { rationale: "x" } }), true);
});

test("isWeek2PairInputComplete：无 PCR Template 时靶点逻辑必须选“不考察”，有 Template 时必须选落位", () => {
  const noTemplate = {};
  const withTemplate = { template: "x" };

  assert.equal(isWeek2PairInputComplete(makeCompleteInput(), noTemplate), true);
  // 有 Template：没选落位就不算完成
  assert.equal(isWeek2PairInputComplete(makeCompleteInput(), withTemplate), false);
  assert.equal(
    isWeek2PairInputComplete(
      makeCompleteInput({ location: "inTarget", studentJudgement: { ...COMPLETE_STUDENT, targetLogic: "合格" } }),
      withTemplate
    ),
    true
  );

  // 少一项就不算完成
  assert.equal(
    isWeek2PairInputComplete(makeCompleteInput({ studentJudgement: { ...COMPLETE_STUDENT, rationale: "  " } }), noTemplate),
    false
  );
  assert.equal(
    isWeek2PairInputComplete(makeCompleteInput({ forwardParams: { ...GOOD_PARAMS, gc: null } }), noTemplate),
    false
  );
  // 未命中时不需要填产物长度
  assert.equal(isWeek2PairInputComplete(makeCompleteInput({ hit: "no", productLength: null }), noTemplate), true);
});

test("formatWeek2Number / formatWeek2PrimerParams：没填的显示“未填写”", () => {
  assert.equal(formatWeek2Number(60, "℃"), "60 ℃");
  assert.equal(formatWeek2Number(50, ""), "50");
  assert.equal(formatWeek2Number(null, "℃"), "未填写");

  assert.equal(
    formatWeek2PrimerParams({ ...GOOD_PARAMS }),
    "长度 20 nt；Tm 60 ℃；GC 50 %；Self 4；Self 3′ 2"
  );
  assert.equal(
    formatWeek2PrimerParams(null),
    "长度 未填写；Tm 未填写；GC 未填写；Self 未填写；Self 3′ 未填写"
  );
});

test("calculateWeek2TmDelta：正反引物 Tm 都有值才给差值", () => {
  assert.equal(calculateWeek2TmDelta({ forwardParams: { tm: 60 }, reverseParams: { tm: 55 } }), 5);
  assert.equal(calculateWeek2TmDelta({ forwardParams: { tm: 55 }, reverseParams: { tm: 60 } }), 5);
  assert.equal(calculateWeek2TmDelta({ forwardParams: { tm: 60 }, reverseParams: {} }), null);
});

test("formatWeek2ProductLengthDiff / formatWeek2ExportDiff：不预设、已算、未算三种写法", () => {
  assert.equal(formatWeek2ProductLengthDiff({ lengthDiffPercent: 10 }, { expectedProductLength: 103 }), "10%");
  assert.equal(formatWeek2ProductLengthDiff({ lengthDiffPercent: 12.34 }, { expectedProductLength: 103 }), "12.3%");
  assert.equal(formatWeek2ProductLengthDiff({ lengthDiffPercent: null }, { expectedProductLength: 103 }), "未计算");
  assert.equal(formatWeek2ProductLengthDiff({ lengthDiffPercent: 10 }, {}), "不预设");

  assert.equal(formatWeek2ExportDiff({ productLengthDifferencePercent: 10 }), "10%");
  assert.equal(formatWeek2ExportDiff({ productLengthDifferencePercent: 12.34 }), "12.3%");
  assert.equal(formatWeek2ExportDiff({ productLengthDifferencePercent: null, expectedProductLength: 103 }), "未计算");
  assert.equal(formatWeek2ExportDiff({ productLengthDifferencePercent: null }), "不预设");
});

test("Tm 差不带浮点尾数", () => {
  const delta = calculateWeek2TmDelta({ forwardParams: { tm: 59.8 }, reverseParams: { tm: 60.2 } });
  assert.equal(delta, 0.4);
});
