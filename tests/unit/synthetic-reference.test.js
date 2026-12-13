/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 合成数据的关联分析参考值 vs 网页真实代码。
 *
 * tests/fixtures/synthetic-association-reference.json 由 Python 生成器算出。这个测试把
 * 页面实际用的统计函数在 Node 里对合成数据跑一遍，逐项比对，证明“生成器预知的结果”
 * 就是页面实际显示的结果。
 *
 * E8 拆分后分工：依赖 DATA 与页面状态的函数（分组、样本签名、检验方法选择、关联分析）
 * 仍从 app-controller.js 源码里原样抽出来；纯函数（中位数、种子化随机、四格表统计）
 * 在 core/stats.js、core/random.js 里，由调用处传入。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { WEEK4_DATA as DATA } from "../../assets/js/data/week4-data.js";
import { computeIndex } from "../../assets/js/modules/admin/admin-calculator.js";
import { hashStringToInt, seededRandom, seededShuffle } from "../../assets/js/core/random.js";
import {
  chiSquareTest2x2,
  expectedCounts2x2,
  fisherExactTwoSided,
  median,
} from "../../assets/js/core/stats.js";

const reference = JSON.parse(
  readFileSync(new URL("../fixtures/synthetic-association-reference.json", import.meta.url), "utf8")
);
const controllerSource = readFileSync(new URL("../../assets/js/modules/app-controller.js", import.meta.url), "utf8");

// 这五个函数之间的依赖关系在控制器里是封闭的，只需替换掉读写页面状态的三处。
const FUNCTION_NAMES = [
  "getCombinedSampleSignature",
  "getSampleStableKey",
  "getAssociationMethod",
  "splitSamplesByVariable",
  "analyzeVariableGelAssociation",
];

function extractFunction(name) {
  const match = new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, "m").exec(controllerSource);
  assert.ok(match, `app-controller.js 里找不到函数 ${name}`);
  assert.ok(match[0].endsWith("\n}"), `${name} 的截取不完整`);
  return match[0];
}

function loadControllerStats(samples) {
  const source = `
    "use strict";
    ${FUNCTION_NAMES.map(extractFunction).join("\n\n")}
    const week4StatsCache = { association: new Map() };
    function getCombinedAssociationSamples() { return samples; }
    function getGelTargetKeys() { return Object.keys(DATA.gelTargets); }
    function getVariableConfig(variableKey) {
      return { type: variableKey in DATA.indexConfig ? "index" : "question" };
    }
    function getQuestionOptionText() { return ""; }
    return { analyzeVariableGelAssociation, splitSamplesByVariable, fisherExactTwoSided, chiSquareTest2x2, median };
  `;
  return new Function(
    "DATA",
    "samples",
    "hashStringToInt",
    "seededRandom",
    "seededShuffle",
    "median",
    "expectedCounts2x2",
    "fisherExactTwoSided",
    "chiSquareTest2x2",
    source
  )(
    DATA,
    samples,
    hashStringToInt,
    seededRandom,
    seededShuffle,
    median,
    expectedCounts2x2,
    fisherExactTwoSided,
    chiSquareTest2x2
  );
}

// 页面合并各班样本的顺序：按 availableClasses 依次取出
const samples = DATA.meta.availableClasses.flatMap((classId) => DATA.classes[classId].samples);
const stats = loadControllerStats(samples);

function assertClose(actual, expected, label) {
  if (expected === null || expected === undefined) {
    assert.equal(actual, expected, label);
    return;
  }
  // Node 与浏览器的数学库在末位可能有差别，只要求相对误差小于 1e-12
  assert.ok(
    Math.abs(actual - expected) <= 1e-12 * Math.max(1, Math.abs(expected)),
    `${label}：实际 ${actual}，参考值 ${expected}`
  );
}

test("参考值覆盖全部 27 个变量，每个变量 5 个检测对象", () => {
  const variables = [...Object.keys(DATA.indexConfig), ...Object.keys(DATA.questionLabels)];
  assert.deepEqual(Object.keys(reference.variables), variables);
  for (const result of Object.values(reference.variables)) {
    assert.deepEqual(Object.keys(result.targets), ["gel_Ss", "gel_N", "gel_R", "gel_Sm", "gel_Pg"]);
  }
  assert.equal(samples.length, reference.sampleCount);
});

for (const [variable, expected] of Object.entries(reference.variables)) {
  test(`关联分析 ${variable}：四格表、分组、方法、P 值与参考值一致`, () => {
    const split = stats.splitSamplesByVariable(variable, samples);
    assert.equal(split.medianValue, expected.medianValue, "中位数");
    assert.equal(split.lowN, expected.lowN, "低组人数");
    assert.equal(split.highN, expected.highN, "高组人数");
    assert.deepEqual(split.lowSamples.map((sample) => sample.id), expected.lowIds, "低组成员");
    assert.deepEqual(split.highSamples.map((sample) => sample.id), expected.highIds, "高组成员");
    assert.equal(split.uniqueCount, expected.uniqueCount, "取值个数");
    assert.equal(split.tieAtMedianCount, expected.tieAtMedianCount, "中位数并列数");
    assert.equal(split.isWeakGrouping, expected.isWeakGrouping, "是否弱分组");

    const results = stats.analyzeVariableGelAssociation(variable);
    assert.equal(results.length, 5);
    for (const item of results) {
      const target = expected.targets[item.gelKey];
      const label = `${variable} × ${item.gelKey}`;
      assert.deepEqual(
        [item.highPositive, item.highNegative, item.lowPositive, item.lowNegative],
        [target.highPositive, target.highNegative, target.lowPositive, target.lowNegative],
        `${label}：四格表`
      );
      assert.equal(item.method, target.method, `${label}：检验方法`);
      assert.equal(item.significant, target.significant, `${label}：显著性`);
      assertClose(item.pValue, target.pValue, `${label}：P 值`);
      assertClose(item.chiSquare, target.chiSquare, `${label}：χ²`);
      target.expected.forEach((value, index) => assertClose(item.expected[index], value, `${label}：理论频数`));
    }
  });
}

test("指数值等于教师端 computeIndex 从原始分算出的结果", () => {
  for (const sample of samples) {
    for (const [indexKey, config] of Object.entries(DATA.indexConfig)) {
      const result = computeIndex(
        sample,
        { indexKey, formulaType: "sum_scaled", sourceQuestions: config.questions, outputScale: 100 },
        {}
      );
      assert.equal(result.error, null);
      assert.equal(result.raw, sample[`${indexKey}_raw`], `${sample.id} ${indexKey}_raw`);
      assert.equal(result.scaled, sample[indexKey], `${sample.id} ${indexKey}`);
    }
  }
});

test("高低分组合起来恰好是全部样本，且没有重复", () => {
  for (const [variable, expected] of Object.entries(reference.variables)) {
    const ids = [...expected.lowIds, ...expected.highIds];
    assert.deepEqual([...ids].sort(), samples.map((sample) => sample.id).sort(), variable);
  }
});
