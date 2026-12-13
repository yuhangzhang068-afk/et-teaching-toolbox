/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 种子化随机的特征测试（E8 拆分用）。
 *
 * core/random.js 里的三个函数与控制器里原来的实现逐字相同，控制器改为 import 之后
 * 行为必须不变。这里把种子、输入和输出都钉死：抽签结果由种子决定，学生刷新页面后
 * 重新抽到的必须是同一个指标。
 *
 * getIndexAssignment 依赖 DATA，仍留在控制器里；这里把它从源码里取出来，
 * 配上 core/random.js 的 seededShuffle 和固定种子求值。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { WEEK4_DATA as DATA } from "../../assets/js/data/week4-data.js";
import { hashStringToInt, seededRandom, seededShuffle } from "../../assets/js/core/random.js";

const controllerSource = readFileSync(new URL("../../assets/js/modules/app-controller.js", import.meta.url), "utf8");

function extractFunction(name) {
  const match = new RegExp(`^function ${name}\\([\\s\\S]*?^\\}`, "m").exec(controllerSource);
  assert.ok(match, `app-controller.js 里找不到函数 ${name}`);
  return match[0];
}

function loadGetIndexAssignment(seedText) {
  return new Function(
    "DATA",
    "seededShuffle",
    "getLotterySeed",
    `${extractFunction("getIndexAssignment")}
     return getIndexAssignment();`
  )(DATA, seededShuffle, () => seedText);
}

test("hashStringToInt 对固定字符串的输出不变", () => {
  assert.equal(hashStringToInt("ET-WEEK4-示例班A-20260427-v1"), 3581333877);
  assert.equal(hashStringToInt("et"), 1192914684);
  assert.equal(hashStringToInt(""), 2166136261);
  assert.equal(hashStringToInt("第 1 组"), 879268588);
});

test("seededRandom 对 4 个种子的前 5 个输出不变", () => {
  const expected = [
    [0, [0.26642920868471265, 0.0003297457005828619, 0.2232720274478197, 0.1462021479383111, 0.46732782293111086]],
    [1, [0.6270739405881613, 0.002735721180215478, 0.5274470399599522, 0.9810509674716741, 0.9683778982143849]],
    [20261213, [0.5934305449482054, 0.19569805334322155, 0.6635150387883186, 0.08863595989532769, 0.3164462528657168]],
    [4294967295, [0.8964226141106337, 0.189478256739676, 0.7156526781618595, 0.9440599093213677, 0.8452364315744489]],
  ];
  for (const [seed, values] of expected) {
    const random = seededRandom(seed);
    assert.deepEqual([0, 1, 2, 3, 4].map(() => random()), values, `种子 ${seed}`);
  }
});

test("seededShuffle 对 3 个种子的输出不变，且不改动原数组", () => {
  const source = ["a", "b", "c", "d", "e", "f", "g"];
  assert.deepEqual(seededShuffle(source, "seed-a"), ["d", "f", "b", "g", "a", "e", "c"]);
  assert.deepEqual(seededShuffle(source, "seed-b"), ["g", "f", "b", "a", "e", "c", "d"]);
  assert.deepEqual(seededShuffle(source, "ET-WEEK4-示例班A-20260427-v1"), ["c", "a", "d", "e", "b", "f", "g"]);
  assert.deepEqual(source, ["a", "b", "c", "d", "e", "f", "g"]);
});

test("getIndexAssignment 对 3 个班级种子的抽签结果不变", () => {
  assert.deepEqual(loadGetIndexAssignment("ET-WEEK4-示例班A-20260427-v1"), {
    assignment: { 1: "PNE", 2: "BCI", 3: "SAP", 4: "GIP" },
    unused: ["HSD"],
  });
  assert.deepEqual(loadGetIndexAssignment("ET-WEEK4-示例班B-20260427-v1"), {
    assignment: { 1: "SAP", 2: "GIP", 3: "BCI", 4: "PNE" },
    unused: ["HSD"],
  });
  assert.deepEqual(loadGetIndexAssignment("ET-WEEK4-示例班C-20260427-v1"), {
    assignment: { 1: "PNE", 2: "SAP", 3: "BCI", 4: "GIP" },
    unused: ["HSD"],
  });
});
