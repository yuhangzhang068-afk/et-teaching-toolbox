/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Week2 四项判定（靶向性、产物长度、靶点逻辑、理化参数）的单元测试。
 *
 * 判定逻辑在 app-controller.js 里，和页面绑定在一起，所以这里沿用 format-pvalue.test.js
 * 的做法：把需要的函数从源码里取出来，用真实阈值和真实案例数据求值。
 * 阈值来自 assets/js/data/week2-data.js 的 thresholds，不在测试里另写一份。
 *
 * 只覆盖典型值和每个阈值的边界，不穷举。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { WEEK2_DATA } from "../../assets/js/data/week2-data.js";

const controllerSource = readFileSync(new URL("../../assets/js/modules/app-controller.js", import.meta.url), "utf8");

function extractFunction(name) {
  const match = new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, "m").exec(controllerSource);
  assert.ok(match, `app-controller.js 里找不到函数 ${name}`);
  return match[0];
}

const { evaluateWeek2PairInput } = new Function(
  "WEEK2_DATA",
  `${extractFunction("createEmptyWeek2PairInput")}
   ${extractFunction("normalizeWeek2PairInput")}
   ${extractFunction("formatWeek2Decimal")}
   ${extractFunction("evaluateWeek2PairInput")}
   return { evaluateWeek2PairInput };`
)(WEEK2_DATA);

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
