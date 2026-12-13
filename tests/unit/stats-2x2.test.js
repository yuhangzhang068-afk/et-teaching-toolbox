/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 四格表统计与统计量展示的特征测试（E8 拆分用）。
 *
 * core/stats.js 里的 fisherExactTwoSided / chiSquareTest2x2 / expectedCounts2x2 /
 * formatStatBadge / formatStatCompact 与控制器里原来的实现行为一致，控制器改为 import
 * 之后输出必须不变。快照值是改动前用 app-controller.js 里的实现跑出来的。
 *
 * 五组四格表取自合成数据夹具 tests/fixtures/synthetic-association-reference.json
 * （变量 × 胶图目标的 [高分组阳性, 高分组阴性, 低分组阳性, 低分组阴性]）。页面按课堂
 * 保守规则在 Fisher 与 Pearson 卡方之间二选一，这里两种方法都算一遍：选中的那种还要
 * 与 Python 生成器的参考值一致。
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  chiSquareTest2x2,
  expectedCounts2x2,
  fisherExactTwoSided,
  formatStatBadge,
  formatStatCompact,
} from "../../assets/js/core/stats.js";

const reference = JSON.parse(
  readFileSync(new URL("../fixtures/synthetic-association-reference.json", import.meta.url), "utf8")
);

const TABLES = [
  {
    label: "SAP × gel_Ss",
    variable: "SAP",
    gel: "gel_Ss",
    counts: [13, 13, 13, 12],
    fisher: 0.9999999999999988,
    chiSquareP: 0.8864255267994072,
    chiSquare: 0.02040000000000014,
    expected: [13.254901960784315, 12.745098039215685, 12.745098039215685, 12.254901960784315],
  },
  {
    label: "SAP × gel_Sm",
    variable: "SAP",
    gel: "gel_Sm",
    counts: [16, 10, 8, 17],
    fisher: 0.05047218260956454,
    chiSquareP: 0.03462453844662994,
    chiSquare: 4.463589743589745,
    expected: [12.235294117647058, 13.764705882352942, 11.764705882352942, 13.235294117647058],
  },
  {
    label: "BCI × gel_Pg",
    variable: "BCI",
    gel: "gel_Pg",
    counts: [4, 22, 7, 18],
    fisher: 0.3238374747927201,
    chiSquareP: 0.2735147286676862,
    chiSquare: 1.1990349650349652,
    expected: [5.607843137254902, 20.392156862745097, 5.392156862745098, 19.607843137254903],
  },
  {
    label: "GIP × gel_Pg",
    variable: "GIP",
    gel: "gel_Pg",
    counts: [9, 17, 2, 23],
    fisher: 0.0384516003333545,
    chiSquareP: 0.020877444865699868,
    chiSquare: 5.33698951048951,
    expected: [5.607843137254902, 20.392156862745097, 5.392156862745098, 19.607843137254903],
  },
  {
    label: "HSD × gel_Pg",
    variable: "HSD",
    gel: "gel_Pg",
    counts: [8, 18, 3, 22],
    fisher: 0.17294379404409008,
    chiSquareP: 0.1032805917396773,
    chiSquare: 2.6541398601398605,
    expected: [5.607843137254902, 20.392156862745097, 5.392156862745098, 19.607843137254903],
  },
];

function assertClose(actual, expected, label) {
  // Math.exp / Math.log 在不同平台的末位可能有差别，只要求相对误差小于 1e-12
  assert.ok(
    Math.abs(actual - expected) <= 1e-12 * Math.max(1, Math.abs(expected)),
    `${label}：实际 ${actual}，期望 ${expected}`
  );
}

for (const table of TABLES) {
  test(`${table.label}：Fisher、卡方、理论频数与快照一致`, () => {
    const [a, b, c, d] = table.counts;
    assertClose(fisherExactTwoSided(a, b, c, d), table.fisher, "Fisher P");

    const result = chiSquareTest2x2(a, b, c, d);
    assertClose(result.pValue, table.chiSquareP, "卡方 P");
    assertClose(result.chiSquare, table.chiSquare, "χ²");
    table.expected.forEach((value, index) => assertClose(result.expected[index], value, "理论频数"));

    const expected = expectedCounts2x2(a, b, c, d);
    table.expected.forEach((value, index) => assertClose(expected[index], value, "expectedCounts2x2"));
  });
}

test("页面实际选用的检验方法与 Python 生成器的参考值一致", () => {
  for (const table of TABLES) {
    const target = reference.variables[table.variable].targets[table.gel];
    assert.deepEqual(
      table.counts,
      [target.highPositive, target.highNegative, target.lowPositive, target.lowNegative],
      `${table.label}：四格表与夹具一致`
    );

    const [a, b, c, d] = table.counts;
    if (target.method === "Fisher 精确检验") {
      assertClose(fisherExactTwoSided(a, b, c, d), target.pValue, `${table.label}：Fisher P`);
      assert.equal(target.chiSquare, null, `${table.label}：Fisher 不带 χ²`);
    } else {
      const result = chiSquareTest2x2(a, b, c, d);
      assertClose(result.pValue, target.pValue, `${table.label}：卡方 P`);
      assertClose(result.chiSquare, target.chiSquare, `${table.label}：χ²`);
    }
    const expected = expectedCounts2x2(a, b, c, d);
    target.expected.forEach((value, index) => assertClose(expected[index], value, `${table.label}：理论频数`));
  }
});

test("formatStatBadge / formatStatCompact 的输出不变", () => {
  assert.equal(
    formatStatBadge({ pValue: 0.03462453844662994, chiSquare: 4.463589743589745, significant: true }),
    "<strong>P = 0.035 *</strong>&ensp;<strong>χ²(1) = 4.46</strong>"
  );
  assert.equal(
    formatStatBadge({ pValue: 0.32383747479272484, chiSquare: null, significant: false }),
    '<strong>P = 0.324</strong>&ensp;<span class="stat-method-note">Fisher</span>'
  );
  assert.equal(
    formatStatCompact({ pValue: 0.886425526799407, chiSquare: 0.02040000000000014, significant: false }),
    "<strong>P=0.886</strong> <strong>χ²=0.02</strong>"
  );
  assert.equal(
    formatStatCompact({ pValue: 0.03845160033335517, chiSquare: undefined, significant: true }),
    '<strong>P=0.038*</strong> <span class="stat-method-note">Fisher</span>'
  );
});
