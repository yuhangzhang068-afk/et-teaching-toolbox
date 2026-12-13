/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 冒烟测试：Week4 主流程，以及页面显示的关联分析结果与合成数据参考值是否一致。
 */

import { expect, test } from "@playwright/test";

import { WEEK4_DATA as DATA } from "../../assets/js/data/week4-data.js";
import {
  allSamples,
  collectProblems,
  displayedPValue,
  downloadBytes,
  drawLottery,
  generatePoster,
  openWeek4,
  reference,
  reloadWeek4,
} from "./helpers.js";

test.setTimeout(120000);

const NOTICE = DATA.meta.dataNotice;

// ET_SERVE_DIR=dist 时服务的是构建产物：数据被打进带内容哈希的 chunk，源码 URL 拦不到。
const isDist = process.env.ET_SERVE_DIR === "dist";

test("Week4 数据检查全部正常，并标明数据是合成示例", async ({ page }) => {
  const problems = collectProblems(page);
  await openWeek4(page);

  const badges = page.locator("#dataCheckPanel .check-item .badge");
  await expect(badges).toHaveText(["正常", "正常", "正常", "正常", "正常", "正常", "正常", "正常"]);
  await expect(page.locator("#dataCheckPanel")).toContainText("数据性质");
  await expect(page.locator("#dataCheckPanel")).toContainText(NOTICE);

  const notice = page.locator("#dataNoticeBadge");
  await expect(notice).toBeVisible();
  await expect(notice).toHaveText(NOTICE);
  expect(problems.local).toEqual([]);
});

test("班级、组号、匿名编码三级联动，人数与合成数据一致", async ({ page }) => {
  await openWeek4(page);
  await expect(page.locator("#classSelect")).toHaveValue(DATA.meta.defaultClassName);

  for (const classId of DATA.meta.availableClasses) {
    await page.selectOption("#classSelect", classId);
    const entry = DATA.classes[classId];
    const groupOptions = Object.keys(entry.groups);
    const groupLabels = await page.locator("#groupSelect option").evaluateAll((list) => list.map((o) => `${o.value}=${o.textContent.trim()}`));
    expect(groupLabels).toEqual(["=请选择组号", ...groupOptions.map((groupId) => `${groupId}=第 ${groupId} 组`)]);

    for (const groupId of groupOptions) {
      await page.selectOption("#groupSelect", groupId);
      const memberIds = entry.groups[groupId];
      const sampleValues = await page.locator("#sampleSelect option").evaluateAll((list) => list.map((o) => o.value));
      expect(sampleValues).toEqual(["", ...memberIds]);

      await page.selectOption("#sampleSelect", memberIds[0]);
      await expect(page.locator("#memberRankLabel")).toBeVisible();
      const rankValues = await page.locator("#memberRankSelect option").evaluateAll((list) => list.map((o) => o.value));
      expect(rankValues).toEqual(["", ...Array.from({ length: memberIds.length }, (_value, index) => `S${index + 1}`)]);
      await page.selectOption("#sampleSelect", "");
    }
  }
});

test("抽签结果由固定种子决定：刷新后重新抽取得到同一个指标", async ({ page }) => {
  await openWeek4(page);
  await expect(page.locator("#lotteryPanel")).toContainText("请先选择当前样本所在的小组");

  await page.selectOption("#groupSelect", "1");
  const first = await drawLottery(page);
  expect(Object.keys(DATA.indexConfig)).toContain(first);
  await expect(page.locator("#lotteryPanel")).toContainText(DATA.indexConfig[first].name);
  // 没有选匿名编码时，分析变量下拉框要等抽签之后才有内容
  await expect(page.locator("#analysisVariableSelect")).toHaveValue(first);

  // 刷新后重新抽取：结果由固定种子决定，不会变
  await reloadWeek4(page);
  await page.selectOption("#groupSelect", "1");
  expect(await drawLottery(page)).toBe(first);

  // 四个组的指标互不重复
  const assigned = new Set([first]);
  for (const groupId of ["2", "3", "4"]) {
    await reloadWeek4(page);
    await page.selectOption("#groupSelect", groupId);
    assigned.add(await drawLottery(page));
  }
  expect(assigned.size).toBe(4);
});

test("单题分布图的人数等于合成数据里各选项的人数", async ({ page }) => {
  await openWeek4(page);
  await page.selectOption("#groupSelect", "1");
  const indexKey = await drawLottery(page);

  const samples = allSamples();
  const cards = page.locator("#questionChartPanel .question-card");
  const questions = DATA.indexConfig[indexKey].questions;
  await expect(cards).toHaveCount(questions.length);

  for (const [position, question] of questions.entries()) {
    const card = cards.nth(position);
    await expect(card.locator(".question-title")).toHaveText(`Q${question.slice(1)}：${DATA.questionLabels[question]}`);
    const counts = [0, 1, 2, 3, 4].map((score) => samples.filter((sample) => sample[question] === score).length);
    const labels = DATA.questionOptions[question];
    await expect(card.locator(".bar-count")).toHaveText(counts.map((count) => `${count}人`));
    await expect(card.locator(".bar-label")).toHaveText(
      ["A", "B", "C", "D", "E"].map((letter, score) => `${letter} / ${score}分：${labels[score]}`)
    );
  }
});

test("27 个变量的关联分析：页面显示的四格表、方法、P 值与参考值一致", async ({ page }) => {
  await openWeek4(page);
  await page.selectOption("#groupSelect", "1");
  await drawLottery(page);

  const options = await page.locator("#analysisVariableSelect option").evaluateAll((list) => list.map((o) => o.value));
  // 抽签之后下拉框里就是全部 27 个变量，默认选中本组抽中的指标
  expect(options).toEqual(Object.keys(reference.variables));

  for (const [variable, expected] of Object.entries(reference.variables)) {
    await page.selectOption("#analysisVariableSelect", variable);
    await expect(page.locator("#associationPanel .analysis-summary")).toContainText(
      `全部教学样本中位数：${expected.medianValue}`
    );

    const rows = page.locator("#associationPanel .stack-row");
    await expect(rows).toHaveCount(5);
    const shown = (await rows.allInnerTexts()).map((text) => text.replace(/\s+/g, " ").trim());
    const wanted = Object.entries(expected.targets).map(([gelKey, target]) => {
      const stat = target.chiSquare === null ? "Fisher" : `χ²=${target.chiSquare.toFixed(2)}`;
      return `${DATA.gelTargets[gelKey].displayName} ${target.highPositive} ${target.lowPositive} P=${displayedPValue(target.pValue)}${target.significant ? "*" : ""} ${stat}`;
    });
    expect(shown, variable).toEqual(wanted);
  }
});

test("列联表卡片：一张 Pearson、一张 Fisher，数字与参考值一致", async ({ page }) => {
  await openWeek4(page);
  await page.selectOption("#groupSelect", "1");
  await drawLottery(page);
  const cards = page.locator("#associationPanel .contingency-card");

  await page.selectOption("#analysisVariableSelect", "SAP");
  await expect(cards).toHaveCount(5);
  const mutans = reference.variables.SAP.targets.gel_Sm;
  const text = (await cards.nth(3).innerText()).replace(/\s+/g, " ");
  expect(text).toContain("统计方法：Pearson 卡方检验");
  expect(text).toContain(`P = ${displayedPValue(mutans.pValue)} *`);
  expect(text).toContain(`χ²(1) = ${mutans.chiSquare.toFixed(2)}`);
  expect(text).toContain(`高评分组 ${mutans.highPositive} ${mutans.highNegative} ${mutans.highPositive + mutans.highNegative}`);
  expect(text).toContain(`低评分组 ${mutans.lowPositive} ${mutans.lowNegative} ${mutans.lowPositive + mutans.lowNegative}`);
  expect(text).toContain(`理论频数（高+ / 高− / 低+ / 低−）： ${mutans.expected.map((value) => value.toFixed(2)).join(" / ")}。`);

  await page.selectOption("#analysisVariableSelect", "BCI");
  const gingivalis = reference.variables.BCI.targets.gel_Pg;
  const fisherText = (await cards.nth(4).innerText()).replace(/\s+/g, " ");
  expect(fisherText).toContain("统计方法：Fisher 精确检验");
  expect(fisherText).toContain(`P = ${displayedPValue(gingivalis.pValue)}`);
  expect(fisherText).not.toContain("χ²(1)");
  expect(fisherText).toContain(`高评分组 ${gingivalis.highPositive} ${gingivalis.highNegative}`);
});

test("矩阵填写与教师核实数据不一致时，逐项提示差异", async ({ page }) => {
  await openWeek4(page);
  await page.selectOption("#groupSelect", "1");
  await drawLottery(page);
  const selects = page.locator("#groupMatrixPanel select.matrix-select");
  await expect(selects).toHaveCount(30); // 阴性对照、阳性对照和 3 个样本，各 6 个检测对象
  for (const select of await selects.all()) await select.selectOption("1");
  await page.locator("#submitMatrixButton").click();

  const message = page.locator("#matrixValidationMessage");
  // 全部填 1：阴性对照 6 格都应为 0，样本行里教师数据为 0 的格子也不一致
  const gelKeys = Object.keys(DATA.gelTargets);
  const members = DATA.classes[DATA.meta.defaultClassName].samples.filter((sample) => sample.group === "1");
  const expectedDiffs = gelKeys.length + members.reduce((total, sample) => total + gelKeys.filter((gelKey) => sample[gelKey] === 0).length, 0);
  await expect(message).toContainText(`发现 ${expectedDiffs} 处与教师核实数据不一致`);
  await expect(message).toContainText("阴性对照 · 16S：学生填写 1，教师核实数据为 0");
  await expect(message).toContainText("可修改一次");
  await expect(page.locator("#groupMatrixPanel .matrix-select.diff-cell")).toHaveCount(expectedDiffs);
});

test("主流程：从抽签到生成海报，海报内容取自合成数据", async ({ page }) => {
  const problems = collectProblems(page);
  await openWeek4(page);
  const indexKey = await generatePoster(page);
  const poster = page.locator("#posterCanvas");

  const text = (await poster.innerText()).replace(/\s+/g, " ");
  expect(text).toContain("冒烟测试海报");
  expect(text).toContain("示例班C");
  expect(text).toContain("第 1 组");
  expect(text).toContain("小组成员：第 1 组成员");
  expect(text).toContain(DATA.indexConfig[indexKey].name);
  expect(text).toContain("NTC 未见条带，阳性对照均检出。");
  expect(text).toContain("本组结果仅作探索性分析。");

  // 矩阵表：对照行和 3 个样本行
  const members = DATA.classes["示例班C"].samples.filter((sample) => sample.group === "1");
  const gelKeys = Object.keys(DATA.gelTargets);
  expect(text).toContain("阴性对照 " + gelKeys.map(() => "0").join(" "));
  expect(text).toContain("阳性对照 " + gelKeys.map(() => "1").join(" "));
  for (const sample of members) {
    expect(text).toContain(`${sample.id} ${gelKeys.map((gelKey) => sample[gelKey]).join(" ")}`);
  }

  await expect(page.locator("#prePosterChecklistCount")).toHaveText("5 / 5");
  expect(problems.local).toEqual([]);
});

test("导出工作区数据：下载的 JSON 记录当前进度", async ({ page }) => {
  await openWeek4(page);
  const indexKey = await generatePoster(page);

  const { name, bytes } = await downloadBytes(page, () => page.locator("#exportWorkspaceBtn").click());
  expect(name).toMatch(/^ET_Week4_Workspace_G1_\d{8}_\d{4}\.json$/);
  const workspace = JSON.parse(bytes.toString("utf8"));
  expect(workspace.schemaVersion).toBe("4.4.0");
  expect(workspace.classId).toBe("示例班C");
  expect(workspace.groupId).toBe("1");
  expect(workspace.lotteryRevealed).toBe(true);
  expect(workspace.title).toBe("冒烟测试海报");
  expect(workspace.finalStudentMatrixGroupId).toBe("1");
  expect(workspace.finalStudentMatrix).toBeTruthy();
  expect(workspace.analysisVariable).toBe(indexKey);
  expect(workspace.dataNotice).toBe(NOTICE);
});

// 这两个测试最初是作为失败测试提交的（见 docs/case-studies/ 里的案例）。
//
// 当时的现象：点“导出 PDF”后没有下载文件，页面退回了浏览器打印兜底；“导出 PNG”提示失败。
// 根因：海报渲染在第 7 步卡片内部，页面装饰规则 .card[data-step] h2::before 的
// box-shadow: color-mix(...) 同时命中了海报标题 h2.poster-title::before。浏览器把它计算成
// color(srgb … / 0.18)，html2canvas 1.4.1 不认识 color()，于是整张海报的截图失败。
// 修复：把光晕改写成等价的 rgba 颜色变量，页面外观逐像素不变。
test("导出 PDF 应下载到 PDF 文件", async ({ page }) => {
  await openWeek4(page);
  await generatePoster(page);

  const { name, bytes } = await downloadBytes(page, () => page.locator("#exportPdfButton").click());
  expect(name).toMatch(/^ET_Week4_海报_示例班C_第1组_小组层面_\d{8}_\d{4}\.pdf$/);
  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(bytes.byteLength).toBeGreaterThan(10000);
  await expect(page.locator("#exportStatus")).toContainText(`已导出 PDF：${name}`);
});

test("导出 PNG 应下载到 PNG 文件", async ({ page }) => {
  await openWeek4(page);
  await generatePoster(page);

  const { name, bytes } = await downloadBytes(page, () => page.locator("#exportPngButton").click());
  expect(name).toMatch(/^ET_Week4_海报_示例班C_第1组_小组层面_\d{8}_\d{4}\.png$/);
  expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(bytes.byteLength).toBeGreaterThan(10000);
  await expect(page.locator("#exportStatus")).toContainText(`已导出 PNG：${name}`);
});

test("海报在 12 种排版下都不含导出库不认识的颜色写法", async ({ page }) => {
  // html2canvas 1.4.1 只认 rgb / rgba / hsl 和颜色名。页面的 color-mix() 会渗透进海报，
  // 被浏览器计算成 color()，导出就会整体失败。这里逐个排版检查，防止以后新增样式时再出现。
  await openWeek4(page);
  await generatePoster(page);
  const layouts = await page.locator("#posterLayoutSelect option").evaluateAll((options) => options.map((o) => o.value));
  expect(layouts).toHaveLength(12);

  for (const layout of layouts) {
    await page.selectOption("#posterLayoutSelect", layout);
    await page.locator("#generatePosterButton").click();
    await expect(page.locator("#posterCanvas")).toBeVisible({ timeout: 20000 });
    const offenders = await page.evaluate(() => {
      const root = document.getElementById("posterCanvas");
      const unsupported = /\bcolor\(|oklch\(|oklab\(|\blab\(|\blch\(|color-mix\(/;
      const found = [];
      const describe = (element) =>
        element.tagName.toLowerCase() + (element.className ? "." + String(element.className).trim().split(/\s+/).join(".") : "");
      for (const element of [root, ...root.querySelectorAll("*")]) {
        for (const pseudo of [null, "::before", "::after"]) {
          const style = getComputedStyle(element, pseudo);
          for (let index = 0; index < style.length; index += 1) {
            const value = style.getPropertyValue(style[index]);
            if (unsupported.test(value)) found.push(`${describe(element)}${pseudo || ""} {${style[index]}: ${value.slice(0, 40)}}`);
          }
        }
      }
      return found;
    });
    expect(offenders, layout).toEqual([]);
  }
});

test("导出库加载不了时，PDF 导出退回浏览器打印窗口并说明原因", async ({ page, context }) => {
  // 导出库自托管在 assets/vendor/。这里模拟文件没加载成功：海报预览照常可用，
  // PDF 导出走打印兜底，PNG 导出给出提示。
  await context.route("**/assets/vendor/html2canvas-1.4.1.min.js", (route) => route.abort());
  await openWeek4(page);
  await generatePoster(page);
  expect(await page.evaluate(() => typeof window.html2canvas)).toBe("undefined");

  const popupPromise = page.waitForEvent("popup");
  await page.locator("#exportPdfButton").click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  await expect(popup.locator("#printPage .poster-canvas")).toBeVisible();
  await expect(popup.locator("#printPage .poster-data-notice")).toHaveText(NOTICE);
  await expect(page.locator("#exportStatus")).toContainText("已打开浏览器打印兜底窗口");
  await popup.close();

  await page.locator("#exportPngButton").click();
  await expect(page.locator("#exportStatus")).toContainText("html2canvas 未加载成功");
});

test("海报页脚注明数据性质；数据文件没有说明时，海报里没有这一行", async ({ page, browser, baseURL }) => {
  await openWeek4(page);
  await generatePoster(page);
  await expect(page.locator("#posterCanvas .poster-data-notice")).toHaveText(NOTICE);
  await expect(page.locator("#posterCanvas .poster-data-notice")).toBeVisible();

  // 模拟真实数据部署：把数据文件里的 meta.dataNotice 去掉。海报和其他导出内容不应出现这一行。
  const realDataContext = await browser.newContext({ baseURL });
  const realData = await realDataContext.newPage();
  // 只去掉"dataNotice 键 + 字符串字面量"这一种写法（源码里是 "dataNotice": "…"，
  // 压缩后的产物里是 dataNotice:`…`）；代码里对 dataNotice 的引用不动。
  const stripNotice = (body) => body.replace(/,\s*"?dataNotice"?\s*:\s*("[^"]*"|`[^`]*`)/g, "");
  if (isDist) {
    // 产物里数据被打进带内容哈希的 chunk，源码 URL 拦不到：拦所有 assets/*.js，只改含 dataNotice 的
    await realData.route("**/assets/*.js", async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      await route.fulfill({ response, body: body.includes("dataNotice") ? stripNotice(body) : body });
    });
  } else {
    await realData.route("**/assets/js/data/week4-data.js*", async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: stripNotice(await response.text()) });
    });
  }
  await realData.goto("/index.html#week4");
  await expect(realData.locator("#dataCheckPanel .check-item")).toHaveCount(7);
  await expect(realData.locator("#dataNoticeBadge")).toBeHidden();
  await generatePoster(realData);
  await expect(realData.locator("#posterCanvas .poster-footer-note")).toBeVisible();
  await expect(realData.locator("#posterCanvas .poster-data-notice")).toHaveCount(0);
  const exported = JSON.parse(
    (await downloadBytes(realData, () => realData.locator("#exportWorkspaceBtn").click())).bytes.toString("utf8")
  );
  expect(exported.dataNotice).toBe("");
  await realDataContext.close();
});

test("课程提交包：zip 里的工作区数据、元数据和摘要都注明数据性质", async ({ page }) => {
  await openWeek4(page);
  const indexKey = await generatePoster(page);

  // 没有选匿名编码时先提示信息不完整，确认后继续导出
  const { name, bytes } = await downloadBytes(page, async () => {
    await page.locator("#exportSubmissionPkgBtn").click();
    const modal = page.locator("#confirmModalOverlay");
    await expect(modal).toContainText("提交包信息不完整");
    await page.locator("#confirmModalOkBtn").click();
  });
  expect(name).toMatch(/^ET_Week4_submission_示例班C_G1_noCode_\d{8}_\d{4}\.zip$/);

  // 页面里已经加载了 JSZip，用它来读这个 zip
  const files = await page.evaluate(async (base64) => {
    const data = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const zip = await window.JSZip.loadAsync(data);
    const entries = {};
    for (const [fileName, entry] of Object.entries(zip.files)) entries[fileName] = await entry.async("string");
    return entries;
  }, bytes.toString("base64"));
  expect(Object.keys(files).sort()).toEqual(
    ["README_SUBMISSION.txt", "matrix.csv", "metadata.json", "student_summary.txt", "workspace.json"].sort()
  );

  const workspace = JSON.parse(files["workspace.json"]);
  expect(workspace.schemaVersion).toBe("4.4.0");
  expect(workspace.dataVersion).toBe("4.4.0-synthetic");
  expect(workspace.dataMeta.dataNotice).toBe(NOTICE);
  expect(workspace.selectedIndex).toBe(indexKey);
  expect(files["matrix.csv"].trim().split("\n")).toHaveLength(1 + 5); // 表头 + 阴性对照、阳性对照和 3 个样本

  const metadata = JSON.parse(files["metadata.json"]);
  expect(metadata.dataNotice).toBe(NOTICE);
  expect(metadata.missingAnonymousCode).toBe(true);
  expect(files["student_summary.txt"]).toContain(`数据性质：${NOTICE}`);
});

test("维护者预览页同样标明合成数据，主流程可用", async ({ page }) => {
  await openWeek4(page, "/student-preview.html");
  await expect(page.locator("#dataNoticeBadge")).toBeVisible();
  await generatePoster(page);
  await expect(page.locator("#posterCanvas")).toBeVisible();
});
