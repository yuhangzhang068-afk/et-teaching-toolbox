/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Week4 胶图存储 key 的特征测试（E8 拆分用）。
 *
 * E8 之前这个函数在控制器里自己取当前班级与组号；搬进 week4/week4-gel-store.js 之后
 * 班级与组号由调用方传入，缺省值的规则不变：没有班级用 default，没有组号用 nogroup。
 */

import assert from "node:assert/strict";
import test from "node:test";

import { makeWeek4GelImageStorageKey } from "../../assets/js/modules/week4/week4-gel-store.js";

test("存储 key 与班级、组号绑定，不同组不会互相覆盖", () => {
  assert.equal(makeWeek4GelImageStorageKey("示例班A", "3"), "week4_gel_示例班A_3");
  assert.equal(makeWeek4GelImageStorageKey("示例班A", "4"), "week4_gel_示例班A_4");
  assert.equal(makeWeek4GelImageStorageKey("示例班B", "3"), "week4_gel_示例班B_3");
});

test("没有班级或组号时用默认值", () => {
  assert.equal(makeWeek4GelImageStorageKey(undefined, undefined), "week4_gel_default_nogroup");
  assert.equal(makeWeek4GelImageStorageKey("", ""), "week4_gel_default_nogroup");
  assert.equal(makeWeek4GelImageStorageKey("示例班A", ""), "week4_gel_示例班A_nogroup");
  assert.equal(makeWeek4GelImageStorageKey("", "3"), "week4_gel_default_3");
});
