/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * P 值显示格式的单元测试。
 *
 * 页面把 P 值保留三位小数，显著性却按原始 P < 0.05 判定。原始 P 落在 0.0495 到 0.05 之间时，
 * 三位小数会显示成“P = 0.050 *”，与图例“* 表示 P < 0.05”看起来矛盾。
 * 修复后这种情况多保留小数位（显示成 0.0496 *）。只改显示，不改任何统计计算。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const controllerSource = readFileSync(new URL("../../assets/js/modules/app-controller.js", import.meta.url), "utf8");

function extractFunction(name) {
  const match = new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, "m").exec(controllerSource);
  assert.ok(match, `app-controller.js 里找不到函数 ${name}`);
  return match[0];
}

const { formatPValue, formatStatBadge, formatStatCompact } = new Function(
  `${extractFunction("formatPValue")}
   ${extractFunction("formatStatBadge")}
   ${extractFunction("formatStatCompact")}
   return { formatPValue, formatStatBadge, formatStatCompact };`
)();

test("常规 P 值保持三位小数，很小的值显示为 <0.001", () => {
  assert.equal(formatPValue(0.8864255), "0.886");
  assert.equal(formatPValue(0.0017053), "0.002");
  assert.equal(formatPValue(0.0004), "<0.001");
  assert.equal(formatPValue(0), "<0.001");
  assert.equal(formatPValue(1), "1.000");
  assert.equal(formatPValue(0.0346246), "0.035");
});

test("0.0495 到 0.05 之间的 P 值多保留一位，与星号一致", () => {
  assert.equal(formatPValue(0.0496), "0.0496");
  assert.equal(formatPValue(0.0497), "0.0497");
  // 需要 5 位才不跨过 0.05 的情况
  assert.equal(formatPValue(0.04996), "0.04996");
});

test("不显著的 P 值仍然只显示三位小数", () => {
  assert.equal(formatPValue(0.0504), "0.050");
  assert.equal(formatPValue(0.05), "0.050");
  assert.equal(formatPValue(0.0500001), "0.050");
  assert.equal(formatPValue(0.0494), "0.049");
});

test("显示出来的数字与 P < 0.05 的判定始终一致", () => {
  const values = [];
  for (let step = 0; step <= 4000; step += 1) values.push(0.048 + step * 0.000001);
  // 线性同余伪随机数（常数与页面 seededRandom 一样写成十六进制），只需要“杂乱且可复现”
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

test("修复前的反例：0.0496 原本会显示成 0.050", () => {
  // 旧实现是 p.toFixed(3)
  assert.equal((0.0496).toFixed(3), "0.050");
  assert.equal(formatPValue(0.0496), "0.0496");
});

test("列联表卡片和堆叠图都带星号显示", () => {
  const item = { pValue: 0.0496, significant: 0.0496 < 0.05, chiSquare: 3.8 };
  assert.ok(formatStatBadge(item).includes("P = 0.0496 *"));
  assert.ok(formatStatCompact(item).includes("P=0.0496*"));

  const fisher = { pValue: 0.0496, significant: true, chiSquare: null };
  assert.ok(formatStatBadge(fisher).includes("P = 0.0496 *"));
  assert.ok(!formatStatCompact(fisher).includes("χ²"));
});
