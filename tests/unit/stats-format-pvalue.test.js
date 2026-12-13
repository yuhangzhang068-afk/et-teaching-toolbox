/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * core/stats.js 里 formatPValue 的特征测试。
 *
 * 这个函数以前是 p.toFixed(3)，会把 0.0496 显示成 0.050，和图例“* 表示 P < 0.05”对不上。
 * 现在与控制器里已修复的版本一致：贴近 0.05 时多保留小数位，只改显示、不改统计计算。
 * tests/unit/format-pvalue.test.js 测的是控制器里那份；这里测 core/stats.js 导出的这份，
 * 并逐值核对两份实现输出一致。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { formatPValue } from "../../assets/js/core/stats.js";

const controllerSource = readFileSync(new URL("../../assets/js/modules/app-controller.js", import.meta.url), "utf8");

function extractControllerFunction(name) {
  const match = new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, "m").exec(controllerSource);
  assert.ok(match, `app-controller.js 里找不到函数 ${name}`);
  return match[0];
}

const controllerFormatPValue = new Function(`${extractControllerFunction("formatPValue")}
   return formatPValue;`)();

test("常规 P 值保持三位小数，很小的值显示为 <0.001", () => {
  assert.equal(formatPValue(0.8864255), "0.886");
  assert.equal(formatPValue(0.0346246), "0.035");
  assert.equal(formatPValue(1), "1.000");
  assert.equal(formatPValue(0.0017053), "0.002");
  assert.equal(formatPValue(0.0004), "<0.001");
  assert.equal(formatPValue(0), "<0.001");
});

test("0.0496 显示为 0.0496，不再四舍五入到 0.050", () => {
  assert.equal(formatPValue(0.0496), "0.0496");
  assert.equal(formatPValue(0.0497), "0.0497");
  assert.equal(formatPValue(0.04996), "0.04996");
  // 旧实现的结果，留作对照
  assert.equal((0.0496).toFixed(3), "0.050");
});

test("0.05 边界与不显著一侧仍然只显示三位小数", () => {
  assert.equal(formatPValue(0.05), "0.050");
  assert.equal(formatPValue(0.0500001), "0.050");
  assert.equal(formatPValue(0.0504), "0.050");
  assert.equal(formatPValue(0.0494), "0.049");
});

test("显示出来的数字与 P < 0.05 的判定始终一致", () => {
  const values = [];
  for (let step = 0; step <= 4000; step += 1) values.push(0.048 + step * 0.000001);
  let seed = 20261213;
  const nextRandom = () => {
    seed = (seed * 0x19660d + 0x3c6ef35f) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 20000; index += 1) values.push(nextRandom());

  for (const value of values) {
    const shown = formatPValue(value);
    if (shown === "<0.001") {
      assert.ok(value < 0.001);
      continue;
    }
    assert.equal(Number(shown) < 0.05, value < 0.05, `P = ${value} 显示为 ${shown}`);
  }
});

test("与控制器里已修复的版本逐值一致", () => {
  const values = [0, 0.0004, 0.0017053, 0.0346246, 0.0494, 0.0496, 0.0497, 0.04996, 0.05, 0.0500001, 0.0504, 0.8864255, 1];
  let seed = 20261213;
  const nextRandom = () => {
    seed = (seed * 0x19660d + 0x3c6ef35f) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 5000; index += 1) values.push(nextRandom());

  for (const value of values) {
    assert.equal(formatPValue(value), controllerFormatPValue(value), `P = ${value} 两份实现不一致`);
  }
});
