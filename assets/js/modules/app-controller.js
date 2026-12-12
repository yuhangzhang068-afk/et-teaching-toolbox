"use strict";

/* ============================================================================
 *  《ET创新实验》教学工具箱 · app.js
 *  Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *  - 首页：周次选择（Week2 / Week4）
 *  - Week2：NCBI Primer-BLAST 引物验证练习（9 对引物 + 辅助提示）
 *  - Week4：人体口腔菌群特征探究海报生成器
 *  说明：维护变更记录请见同目录的 README_CHANGELOG.md，不要写进页面正文。
 * ============================================================================ */

const DATA = window.ET_WEEK4_DATA;

const dataCheckPanel = document.getElementById("dataCheckPanel");
const groupSelect = document.getElementById("groupSelect");
const sampleSelect = document.getElementById("sampleSelect");
const samplePreview = document.getElementById("samplePreview");
const lotteryPanel = document.getElementById("lotteryPanel");
const chartModeSelect = document.getElementById("chartModeSelect");
const questionChartPanel = document.getElementById("questionChartPanel");
const associationPanel = document.getElementById("associationPanel");
const gelImageInput = document.getElementById("gelImageInput");
const gelPreviewPanel = document.getElementById("gelPreviewPanel");
const gelInterpretation = document.getElementById("gelInterpretation");
const gelInterpretationCounter = document.getElementById("gelInterpretationCounter");
const groupMatrixPanel = document.getElementById("groupMatrixPanel");
const matrixValidationMessage = document.getElementById("matrixValidationMessage");
const memberNamesInput = document.getElementById("memberNames");
const hideMemberNamesInput = document.getElementById("hideMemberNames");
const posterTitleInput = document.getElementById("posterTitle");
const posterLayoutSelect = document.getElementById("posterLayoutSelect");
const generatePosterButton = document.getElementById("generatePosterButton");
const posterPreviewPanel = document.getElementById("posterPreviewPanel");
const exportPdfButton = document.getElementById("exportPdfButton");
const exportPngButton = document.getElementById("exportPngButton");
const analysisVariableSelect = document.getElementById("analysisVariableSelect");
const exportWorkspaceBtn = document.getElementById("exportWorkspaceBtn");
const importWorkspaceInput = document.getElementById("importWorkspaceInput");
const analysisLockBox = document.getElementById("analysisLockBox");
const lockPosterVariableBtn = document.getElementById("lockPosterVariableBtn");
const lockedPosterVariableStatus = document.getElementById("lockedPosterVariableStatus");
const viewRawDataBtn = document.getElementById("viewRawDataBtn");
const rawDataModalOverlay = document.getElementById("rawDataModalOverlay");
const rawDataModalTitle = document.getElementById("rawDataModalTitle");
const rawDataModalBody = document.getElementById("rawDataModalBody");
const rawDataModalCloseBtn = document.getElementById("rawDataModalCloseBtn");
const exportStatus = document.getElementById("exportStatus");
const exportSubmissionPkgBtn = document.getElementById("exportSubmissionPkgBtn");
const memberRankSelect = document.getElementById("memberRankSelect");
const memberRankLabel = document.getElementById("memberRankLabel");
const studentConclusion = document.getElementById("studentConclusion");
const studentConclusionCounter = document.getElementById("studentConclusionCounter");
const draftRestoreBanner = document.getElementById("draftRestoreBanner");
const restoreDraftBtn = document.getElementById("restoreDraftBtn");
const discardDraftBtn = document.getElementById("discardDraftBtn");
const junjunGuideDock = document.getElementById("junjunGuideDock");
const junjunGuideToggle = document.getElementById("junjunGuideToggle");
const junjunGuideStep = document.getElementById("junjunGuideStep");
const junjunGuideMessage = document.getElementById("junjunGuideMessage");
const junjunGuideHint = document.getElementById("junjunGuideHint");
const junjunStoryProgress = document.getElementById("junjunStoryProgress");
const lotteryCinematicOverlay = document.getElementById("lotteryCinematicOverlay");
const lotteryCinematicClose = document.getElementById("lotteryCinematicClose");
const lotteryCinematicStatus = document.getElementById("lotteryCinematicStatus");
const lotteryCinematicSubstatus = document.getElementById("lotteryCinematicSubstatus");
const lotteryCinematicCard = document.getElementById("lotteryCinematicCard");
const lotteryCinematicFlash = document.getElementById("lotteryCinematicFlash");
const lotteryCinematicTitle = document.getElementById("lotteryCinematicTitle");
const lotteryCinematicCode = document.getElementById("lotteryCinematicCode");
const lotteryCinematicSymbol = document.getElementById("lotteryCinematicSymbol");
const lotteryCinematicName = document.getElementById("lotteryCinematicName");
const lotteryCinematicDesc = document.getElementById("lotteryCinematicDesc");
const lotteryCinematicFunline = document.getElementById("lotteryCinematicFunline");
const lotteryCinematicAgainBtn = document.getElementById("lotteryCinematicAgainBtn");
const lotteryCinematicOkBtn = document.getElementById("lotteryCinematicOkBtn");

let uploadedGelImageDataUrl = null;
let uploadedGelImageName = "";
let currentGelStorageKey = null; // IndexedDB key for current gel image
let matrixSubmitCount = 0;
let finalStudentMatrix = null;
let finalStudentMatrixGroupId = "";
let matrixPanelGroupId = "";
let draftBannerDismissedThisSession = false;
let lockedPosterVariableKey = null;
let currentLotteryCinematicState = null;
let lotteryCinematicTimers = [];
let lotteryRevealedForCurrentGroup = false;
let isJunjunGuideCollapsed = false;
let posterPreviewDebounceTimer = null;
const week4StatsCache = {
  questionCounts: new Map(),
  association: new Map(),
};

function getCurrentClassId() {
  const classSelectEl = document.getElementById("classSelect");
  return classSelectEl?.value || DATA?.meta?.className || getDefaultClassId();
}

function getDefaultClassId() {
  return (
    DATA?.__baseMeta?.defaultClassName ||
    DATA?.meta?.defaultClassName ||
    DATA?.meta?.className ||
    getAvailableClassIds()[0] ||
    ""
  );
}

function getBaseWeek4Meta() {
  if (!DATA) return {};
  if (!DATA.__baseMeta) {
    DATA.__baseMeta = { ...(DATA.meta || {}) };
  }
  return DATA.__baseMeta;
}

function getAvailableClassIds() {
  if (!DATA) return [];
  const fromMeta = getBaseWeek4Meta().availableClasses;
  const classIds = Array.isArray(fromMeta) && fromMeta.length
    ? fromMeta
    : Object.keys(DATA.classes || {});
  return [...classIds].sort((a, b) => {
    const aMatch = /^(\d+)班$/.exec(a);
    const bMatch = /^(\d+)班$/.exec(b);
    if (aMatch && bMatch) return Number(aMatch[1]) - Number(bMatch[1]);
    if (aMatch) return -1;
    if (bMatch) return 1;
    return a.localeCompare(b, "zh-Hans-CN");
  });
}

function getClassData(classId = getCurrentClassId()) {
  if (!DATA) return null;
  if (DATA.classes?.[classId]) return DATA.classes[classId];
  const fallbackClassId = getDefaultClassId();
  if (DATA.classes?.[fallbackClassId]) return DATA.classes[fallbackClassId];
  return {
    meta: DATA.meta || {},
    groups: DATA.groups || {},
    samples: DATA.samples || [],
  };
}

function syncCurrentClassData(classId = getCurrentClassId()) {
  if (!DATA) return null;
  const classData = getClassData(classId);
  if (!classData) return null;
  const baseMeta = getBaseWeek4Meta();
  const classMeta = classData.meta || {};
  DATA.meta = {
    ...baseMeta,
    ...classMeta,
    className: classMeta.className || classId,
    defaultClassName: baseMeta.defaultClassName || classMeta.className || classId,
    availableClasses: getAvailableClassIds(),
    version: baseMeta.version || classMeta.version || CURRENT_SCHEMA_VERSION,
    project: baseMeta.project || classMeta.project,
    sampleCount: Array.isArray(classData.samples) ? classData.samples.length : 0,
  };
  DATA.groups = classData.groups || {};
  DATA.samples = classData.samples || [];
  return classData;
}

function getCurrentClassData() {
  return getClassData(getCurrentClassId());
}

function currentClassHasGelMatrix() {
  return !!getCurrentClassData()?.meta?.hasGelMatrix;
}

function getMissingGelMatrixMessage() {
  return "当前班级暂未导入胶图 0/1 矩阵数据，请后续导入后再完成胶图关联分析。";
}

function getGelTargetKeys() {
  return Object.keys(DATA?.gelTargets || {});
}

function getAllClassSamples() {
  if (!DATA?.classes) return DATA?.samples || [];
  return getAvailableClassIds().flatMap((classId) => {
    const samples = DATA.classes[classId]?.samples;
    return Array.isArray(samples) ? samples : [];
  });
}

function getCombinedQuestionnaireSamples() {
  return getAllClassSamples().filter((sample) => sample && sample.id);
}

function hasCompleteGelFields(sample) {
  if (!sample) return false;
  return getGelTargetKeys().every((key) => {
    const value = Number(sample[key]);
    return value === 0 || value === 1;
  });
}

function getCombinedAssociationSamples() {
  return getCombinedQuestionnaireSamples().filter(hasCompleteGelFields);
}

function getCombinedSampleSignature(samples) {
  return samples.map((sample) => `${sample.className || ""}:${sample.id}`).join("|");
}

function getSampleStableKey(sample) {
  return `${sample?.className || ""}:${sample?.group || ""}:${sample?.memberRank || ""}:${sample?.id || ""}`;
}

function clearWeek4StatsCache() {
  week4StatsCache.questionCounts.clear();
  week4StatsCache.association.clear();
}

function renderPosterPreviewDebounced(delay = 180) {
  clearTimeout(posterPreviewDebounceTimer);
  posterPreviewDebounceTimer = setTimeout(() => {
    renderPosterPreview();
  }, delay);
}

function getAssociationMethod(totalSampleCount, expectedCounts, observedCounts) {
  const usePearson =
    totalSampleCount >= 40 &&
    expectedCounts.every((value) => value >= 5) &&
    observedCounts.every((value) => value >= 5);
  return usePearson ? "Pearson 卡方检验" : "Fisher 精确检验";
}

function getAssociationMethodNote() {
  return "课堂保守规则：总样本量 ≥ 40、所有理论频数 ≥ 5 且所有观察频数 ≥ 5 时使用 Pearson 卡方检验；否则使用 Fisher 精确检验。";
}

function initClassSelect() {
  const classSelectEl = document.getElementById("classSelect");
  if (!classSelectEl || !DATA) return;

  const classIds = getAvailableClassIds();
  const previousValue = classSelectEl.value || getDefaultClassId();
  classSelectEl.innerHTML = "";
  classIds.forEach((classId) => {
    const option = document.createElement("option");
    option.value = classId;
    option.textContent = classId;
    classSelectEl.appendChild(option);
  });
  classSelectEl.value = classIds.includes(previousValue) ? previousValue : getDefaultClassId();
  syncCurrentClassData(classSelectEl.value);
}

// v3.8：抽签种子动态依赖班级名。教师每年更换班级名时，
// 各班自动获得互不相同的指标分配，无需手动改种子字符串。
function getLotterySeed() {
  const className = getCurrentClassId() || "default";
  return `ET-WEEK4-${className}-20260427-v1`;
}

const STABLE_STORAGE_KEY = "et_week4_workspace_data";
const CURRENT_SCHEMA_VERSION = "4.4.0";
const LEGACY_STORAGE_KEYS = ["et_week4_draft_v2_4", "et_week4_draft_v3_0"];

/* ============================================================================
 *  Week4 胶图 IndexedDB 存储辅助函数
 *  只在此模块内部使用，学生页面不显示任何技术细节。
 * ============================================================================ */
const _GEL_DB_NAME = "ET_Week4_GelImages";
const _GEL_DB_VER  = 1;
const _GEL_STORE   = "gelImages";

function openWeek4ImageDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error("no-idb")); return; }
    const req = indexedDB.open(_GEL_DB_NAME, _GEL_DB_VER);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(_GEL_STORE)) {
        db.createObjectStore(_GEL_STORE);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror  = (e) => reject(e.target.error);
  });
}

function saveWeek4GelImageToDB(key, dataUrl) {
  return openWeek4ImageDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(_GEL_STORE, "readwrite");
    tx.objectStore(_GEL_STORE).put(dataUrl, key);
    tx.oncomplete = () => resolve();
    tx.onerror    = (e) => reject(e.target.error);
  }));
}

function loadWeek4GelImageFromDB(key) {
  return openWeek4ImageDB().then((db) => new Promise((resolve, reject) => {
    const req = db.transaction(_GEL_STORE, "readonly")
                  .objectStore(_GEL_STORE).get(key);
    req.onsuccess = (e) => resolve(e.target.result || null);
    req.onerror   = (e) => reject(e.target.error);
  }));
}

/** 生成与当前班级/组号绑定的稳定 key，避免不同组覆盖 */
function makeWeek4GelImageStorageKey() {
  const cls   = getCurrentClassId() || "default";
  const grp   = getCurrentGroupId() || "nogroup";
  return `week4_gel_${cls}_${grp}`;
}

const PIE_COLORS = {
  0: "#dbeafe",
  1: "#93c5fd",
  2: "#60a5fa",
  3: "#2563eb",
  4: "#1e3a8a",
};

/* ============================================================================
 *  工具函数
 * ============================================================================ */

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[ch];
  });
}

function isLotteryUnlocked() {
  return Boolean(getCurrentGroupId() && lotteryRevealedForCurrentGroup);
}

function formatDateStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    "_" +
    pad(d.getHours()) +
    pad(d.getMinutes())
  );
}

function setExportStatus(text, type) {
  if (!exportStatus) return;
  if (!text) {
    exportStatus.innerHTML = "";
    exportStatus.removeAttribute("data-type");
    return;
  }
  exportStatus.dataset.type = type || "info";
  exportStatus.textContent = text;
}



const STORY_CONTEXT_ORDER = ["welcome", "groupSelected", "lotteryReady", "charts", "association", "matrix", "poster"];

function getStoryProgressIndex(context) {
  const map = {
    welcome: 0,
    groupSelected: 1,
    sampleSelected: 1,
    lotteryReady: 2,
    lotteryRevealed: 2,
    charts: 3,
    association: 4,
    matrix: 5,
    poster: 6,
  };
  return map[context] ?? 0;
}

function updateJunjunStoryProgress(context) {
  if (!junjunStoryProgress) return;
  const labels = ["数据", "身份", "主题", "线索", "关联", "证据", "表达"];
  const active = getStoryProgressIndex(context);
  junjunStoryProgress.innerHTML = labels
    .map((label, index) => `<span class="${index <= active ? "done" : ""}${index === active ? " active" : ""}">${label}</span>`)
    .join("");
}

function getLotteryCardSymbol(indexKey) {
  const symbols = {
    SAP: "糖酸",
    PNE: "NO₃⁻",
    BCI: "洁净",
    GIP: "牙龈",
    HSD: "宿主",
  };
  return symbols[indexKey] || "探索";
}

function addStoryCallouts() {
  const callouts = [
    {
      selector: "#dataCheckPanel",
      title: "为什么先检查数据？",
      body: "科研分析的第一步不是画图，而是确认数据确实被正确读取。只有输入可信，后面的图表才有意义。",
    },
    {
      selector: "#samplePreview",
      title: "为什么要填组号和编码？",
      body: "组号决定本组研究主题，匿名编码决定是否显示个人位置。两者共同决定你看到的是“小组故事”还是“个人参与的小组故事”。",
    },
    {
      selector: "#lotteryPanel",
      title: "为什么要抽取研究主题？",
      body: "每组会从不同角度进入同一批口腔微生态数据。具体主题会在摸牌确认后揭晓，避免提前影响选择和讨论。",
    },
    {
      selector: "#questionChartPanel",
      title: "为什么看单题分布？",
      body: "综合指数不是凭空出现的，它来自一个个具体问卷题目。先看单题分布，才能知道指数背后的行为线索。",
    },
    {
      selector: "#associationPanel",
      title: "为什么做 2×2 关联？",
      body: "这里把“问卷线索”和“胶图检出结果”放到同一张表里，训练大家从现象中寻找可讨论的机制线索。",
    },
    {
      selector: "#gelPreviewPanel",
      title: "为什么要把胶图变成 0/1？",
      body: "胶图是实验图像，矩阵是可分析数据。把条带判读成 0/1，就是把湿实验结果转化为统计分析入口。",
    },
    {
      selector: "#posterPreviewPanel",
      title: "为什么最后做海报？",
      body: "海报不是排版作业，而是把“问题—证据—分析—解释边界”讲清楚。好的海报应该让别人看懂你们发现了什么，也看懂你们没有夸大什么。",
    },
  ];

  callouts.forEach(({ selector, title, body }) => {
    const anchor = document.querySelector(selector);
    const card = anchor?.closest(".card");
    if (!card || card.querySelector(".story-callout")) return;
    const box = document.createElement("div");
    box.className = "story-callout";
    box.innerHTML = `<strong>${title}</strong><span>${body}</span>`;
    const h2 = card.querySelector("h2");
    if (h2?.nextSibling) {
      card.insertBefore(box, h2.nextSibling);
    } else {
      card.prepend(box);
    }
  });
}


function updateJunjunGuide(context, payload = {}) {
  try {
    if (!junjunGuideStep || !junjunGuideMessage || !junjunGuideHint) return;
    const groupId = payload.groupId || getCurrentGroupId() || "";
    const sample = payload.sample || getCurrentSample();
    const assignedIndexKey = payload.indexKey || (groupId ? getAssignedIndexForGroup(groupId) : getAssignedIndexKeyForCurrentGroup());
    const assignedIndex = assignedIndexKey && DATA?.indexConfig?.[assignedIndexKey];
    const hasPoster = posterPreviewPanel && posterPreviewPanel.querySelector(".poster-canvas");
    const hasGel = Boolean(payload.hasGel ?? uploadedGelImageDataUrl);
    const matrixReady = Boolean(payload.matrixReady ?? finalStudentMatrix);

    const map = {
      welcome: {
        mood: "mood-calm",
        step: "序章 · 数据可信，故事才可信",
        message: "先确认 6 项数据检查均为正常。菌菌的第一条科研规则：不要急着画图，先确认数据真的被读进来了。",
        hint: "完成标准：第 1 步全部显示“正常”，再进入基础信息填写。",
      },
      groupSelected: {
        mood: "mood-ready",
        step: "第 1 章 · 给小组一个研究身份",
        message: groupId
          ? `第 ${groupId} 组已进入任务。现在补全标题和成员信息；匿名编码可按需选择，用来显示个人位置。`
          : "先选择组号。没有组号，后面的任务卡、单题图和默认海报主题都无法确定。",
        hint: sample ? `已识别 ${sample.id}，后续可显示个人位置。` : "匿名编码可不选；不选时只展示小组和全班层面的结果。",
      },
      sampleSelected: {
        mood: "mood-focus",
        step: "第 1 章 · 个人线索已接入",
        message: sample ? `匿名编码 ${sample.id} 已接入。你会在部分图表中看到自己的位置，但最终讨论仍要回到小组和全班证据。` : "未选择匿名编码，网站将保持小组层面的分析视角。",
        hint: "下一步：摸牌抽取本组研究主题。",
      },
      lotteryReady: {
        mood: "mood-ready",
        step: "第 2 章 · 抽取研究主题",
        message: groupId
          ? "点击“摸牌揭晓”。你们会得到一个研究任务卡，它会决定第 4 步单题分布和默认海报分析的主线。"
          : "请先回到第 2 步选择组号，再进行摸牌抽签。",
        hint: "这一章负责提出问题：我们今天从哪个角度理解口腔微生态？",
      },
      lotteryRevealed: {
        mood: "mood-success",
        step: "第 2 章完成 · 问题已经出现",
        message: assignedIndex ? `本组任务卡是 ${assignedIndexKey} · ${assignedIndex.name}。接下来要拆开它，看它由哪些具体题目组成。` : "研究主题已揭晓。继续看第 4 步。",
        hint: "下一步：看单题分布，把抽象指数还原成具体行为线索。",
      },
      charts: {
        mood: "mood-focus",
        step: "第 3 章 · 从指数回到行为",
        message: "单题分布会告诉你：这个综合指数背后，班里同学实际选择了什么。先看分布，再谈解释。",
        hint: sample ? "你已选择匿名编码，可以同时观察自己的选项位置。" : "未选择匿名编码时，只显示全部教学样本的合并总体分布。",
      },
      association: {
        mood: "mood-focus",
        step: "第 4 章 · 让行为线索遇到菌群证据",
        message: "现在把问卷变量和 6 个胶图结果放在一起，观察是否出现值得讨论的 2×2 关联线索。",
        hint: "注意边界：P 值是探索线索，不是因果证明。",
      },
      matrix: {
        mood: "mood-lab",
        step: "第 5 章 · 把胶图翻译成数据",
        message: hasGel
          ? "胶图已载入。请把每条泳道的判读结果转成 0/1 矩阵，让实验图像进入统计分析。"
          : "先上传已经标注好的胶图。没有清晰标注，别人就无法判断你的 0/1 从哪里来。",
        hint: matrixReady ? "矩阵已通过校验，可以进入最后的海报表达。" : "建议顺序：先看阴性/阳性对照，再填样本行，最后做矩阵校验。",
      },
      poster: {
        mood: "mood-success",
        step: "终章 · 把证据讲成海报",
        message: hasPoster
          ? "海报已经生成。请检查它是否讲清楚了：问题是什么，证据在哪里，分析怎么做，结论边界是什么。"
          : "先点击“生成 / 刷新海报预览”。海报是把前面所有线索串成一个科研故事。",
        hint: "好的讨论不是夸大结果，而是清楚说明发现、限制和下一步验证。",
      },
    };

    const info = map[context] || map.welcome;
    if (junjunGuideDock) {
      junjunGuideDock.classList.remove("mood-calm", "mood-ready", "mood-focus", "mood-lab", "mood-success");
      junjunGuideDock.classList.add(info.mood || "mood-calm");
    }
    junjunGuideStep.textContent = info.step;
    junjunGuideMessage.textContent = info.message;
    junjunGuideHint.textContent = info.hint;
    updateJunjunStoryProgress(context);
    updateActiveGuideZone(context);
  } catch (error) {
    console.warn("菌菌助手更新失败，已自动跳过，不影响网页主功能：", error);
  }
}

function setJunjunGuideCollapsed(collapsed) {
  if (!junjunGuideDock || !junjunGuideToggle) return;
  isJunjunGuideCollapsed = !!collapsed;
  junjunGuideDock.classList.toggle("is-collapsed", isJunjunGuideCollapsed);
  junjunGuideToggle.textContent = isJunjunGuideCollapsed ? "展开菌菌" : "收起菌菌";
  junjunGuideToggle.setAttribute("aria-expanded", String(!isJunjunGuideCollapsed));
}


function getLotteryCardMeta(indexKey) {
  const meta = {
    SAP: {
      tier: "SR",
      tierName: "甜酸雷达卡",
      aura: "aura-warm",
      theme: "Sugar-Acid Radar",
      flavor: "把日常糖酸暴露翻译成口腔微生态压力信号。",
    },
    PNE: {
      tier: "SR",
      tierName: "硝酸盐侦查卡",
      aura: "aura-green",
      theme: "Nitrate Explorer",
      flavor: "从植物性饮食线索出发，观察口腔菌群的代谢可能性。",
    },
    BCI: {
      tier: "SSR",
      tierName: "清洁防线卡",
      aura: "aura-blue",
      theme: "Biofilm Control",
      flavor: "把刷牙、牙线和漱口习惯转化为菌斑控制视角。",
    },
    GIP: {
      tier: "SR",
      tierName: "炎症信号卡",
      aura: "aura-violet",
      theme: "Gingival Signal",
      flavor: "观察牙龈出血、肿胀等线索与微生态状态的关系。",
    },
    HSD: {
      tier: "SSR",
      tierName: "宿主状态卡",
      aura: "aura-gold",
      theme: "Host State",
      flavor: "从睡眠、压力和口干等宿主状态理解菌群扰动。",
    },
  };
  return meta[indexKey] || {
    tier: "SR",
    tierName: "探索任务卡",
    aura: "aura-blue",
    theme: "Microbiome Explorer",
    flavor: "围绕本组抽中指标完成一次微生态探索。",
  };
}

function getLotteryFlavorText(indexKey, groupId) {
  const meta = getLotteryCardMeta(indexKey);
  const lines = {
    SAP: `菌菌：第 ${groupId} 组抽到“甜酸雷达卡”。今天的主线任务，是观察糖酸压力如何映射到口腔菌群线索。`,
    PNE: `菌菌：第 ${groupId} 组抽到“硝酸盐侦查卡”。从饮食线索进入口腔微生态，看看数据会讲出什么故事。`,
    BCI: `菌菌：第 ${groupId} 组抽到“清洁防线卡”。清洁行为不是口号，今天要把它变成可视化数据。`,
    GIP: `菌菌：第 ${groupId} 组抽到“炎症信号卡”。注意：这不是诊断，而是观察牙龈状态相关的探索性线索。`,
    HSD: `菌菌：第 ${groupId} 组抽到“宿主状态卡”。压力、睡眠和口干等因素，也可能是理解菌群扰动的入口。`,
  };
  return lines[indexKey] || `菌菌：第 ${groupId} 组抽到“${meta.tierName}”，后续图表和海报都会围绕它展开。`;
}


function clearLotteryCinematicTimers() {
  lotteryCinematicTimers.forEach((timer) => window.clearTimeout(timer));
  lotteryCinematicTimers = [];
}

function queueLotteryCinematicTimer(callback, delay) {
  const timer = window.setTimeout(() => {
    lotteryCinematicTimers = lotteryCinematicTimers.filter((item) => item !== timer);
    callback();
  }, delay);
  lotteryCinematicTimers.push(timer);
  return timer;
}

function resetBlockingOverlays() {
  if (lotteryCinematicOverlay?.hidden) {
    document.body.classList.remove("modal-open");
  }
}


function openLotteryCinematic(groupId, indexKey) {
  if (!lotteryCinematicOverlay || !lotteryCinematicCard) return;
  const cfg = DATA?.indexConfig?.[indexKey];
  if (!cfg) return;
  const meta = getLotteryCardMeta(indexKey);
  currentLotteryCinematicState = { groupId, indexKey };
  lotteryCinematicOverlay.hidden = false;
  document.body.classList.add("modal-open");

  lotteryCinematicOverlay.dataset.tier = meta.tier;
  lotteryCinematicOverlay.dataset.aura = meta.aura;
  lotteryCinematicOverlay.dataset.indexKey = indexKey;
  lotteryCinematicCard.dataset.tier = meta.tier;
  lotteryCinematicCard.dataset.aura = meta.aura;
  lotteryCinematicCard.dataset.indexKey = indexKey;

  lotteryCinematicTitle.textContent = `第 ${groupId} 组 · ${meta.tier} 研究任务卡`;
  if (lotteryCinematicSymbol) lotteryCinematicSymbol.textContent = getLotteryCardSymbol(indexKey);
  lotteryCinematicCode.textContent = indexKey;
  lotteryCinematicName.innerHTML = `${escapeHtml(meta.tierName)} · ${getIndexLabelHtml(indexKey, false)}`;
  lotteryCinematicDesc.innerHTML = `
    <div class="lottery-cinematic-meta-row">
      <span>${escapeHtml(meta.theme)}</span>
      <span>${escapeHtml(meta.flavor)}</span>
    </div>
    <strong>英文名称：</strong>${escapeHtml(cfg.fullName)}<br>
    <strong>包含题目：</strong>${cfg.questions.map((q) => `${q}（${DATA.questionLabels[q]}）`).join("、")}<br>
    <strong>解读重点：</strong>${escapeHtml(cfg.interpretation)}
  `;
  lotteryCinematicFunline.textContent = getLotteryFlavorText(indexKey, groupId);
  runLotteryCinematicSequence();
}

function runLotteryCinematicSequence() {
  if (!lotteryCinematicOverlay || !lotteryCinematicCard) return;
  const state = currentLotteryCinematicState;
  if (!state) return;
  const meta = getLotteryCardMeta(state.indexKey);

  clearLotteryCinematicTimers();

  lotteryCinematicOverlay.classList.remove("is-revealed", "phase-lock", "phase-flash");
  lotteryCinematicOverlay.classList.add("is-playing");
  lotteryCinematicCard.classList.remove("is-flipped", "is-radiant", "is-showing-front");
  lotteryCinematicCard.classList.add("is-shuffling");
  if (lotteryCinematicFlash) lotteryCinematicFlash.classList.remove("is-active");
  lotteryCinematicStatus.textContent = "菌菌正在洗牌：培养皿卡池启动";
  lotteryCinematicSubstatus.textContent = "任务卡池正在读取本组指标。";
  if (lotteryCinematicAgainBtn) lotteryCinematicAgainBtn.disabled = true;
  if (lotteryCinematicOkBtn) lotteryCinematicOkBtn.disabled = true;

  queueLotteryCinematicTimer(() => {
    if (lotteryCinematicOverlay?.hidden) return;
    lotteryCinematicOverlay.classList.add("phase-lock");
    lotteryCinematicStatus.textContent = `${meta.tier} 信号捕获中`;
    lotteryCinematicSubstatus.textContent = "卡面信息正在解析：指数、题目和后续海报默认变量即将同步。";
  }, 520);

  queueLotteryCinematicTimer(() => {
    if (lotteryCinematicOverlay?.hidden) return;
    lotteryCinematicOverlay.classList.add("phase-flash");
    lotteryCinematicStatus.textContent = "揭晓准备完成";
    lotteryCinematicSubstatus.textContent = "请接收本组本次实验的核心分析方向。";
  }, 980);

  queueLotteryCinematicTimer(() => {
    if (lotteryCinematicOverlay?.hidden) return;
    lotteryCinematicCard.classList.remove("is-shuffling");
    lotteryCinematicCard.classList.add("is-flipped", "is-showing-front", "is-radiant");
    lotteryCinematicOverlay.classList.add("is-revealed");
    if (lotteryCinematicFlash) lotteryCinematicFlash.classList.add("is-active");
    lotteryCinematicStatus.textContent = `揭晓完成：${meta.tierName}`;
    lotteryCinematicSubstatus.textContent = `第 ${state.groupId} 组后续网页分析与默认海报将围绕 ${state.indexKey} 展开。`;
    if (lotteryCinematicAgainBtn) lotteryCinematicAgainBtn.disabled = false;
    if (lotteryCinematicOkBtn) lotteryCinematicOkBtn.disabled = false;
    updateJunjunGuide("lotteryRevealed", { groupId: state.groupId, indexKey: state.indexKey });
    junjunGuideLastContext = "lotteryRevealed";
  }, 1450);
}

function closeLotteryCinematic() {
  if (!lotteryCinematicOverlay) return;
  clearLotteryCinematicTimers();
  lotteryCinematicOverlay.hidden = true;
  lotteryCinematicOverlay.classList.remove("is-playing", "is-revealed", "phase-lock", "phase-flash");
  if (lotteryCinematicCard) {
    lotteryCinematicCard.classList.remove("is-shuffling", "is-flipped", "is-radiant");
  }
  if (lotteryCinematicFlash) {
    lotteryCinematicFlash.classList.remove("is-active");
  }
  document.body.classList.remove("modal-open");
  if (lotteryCinematicAgainBtn) lotteryCinematicAgainBtn.disabled = false;
  if (lotteryCinematicOkBtn) lotteryCinematicOkBtn.disabled = false;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const EDU_TOOLTIPS = {
  index: {
    SAP: "糖酸压力指数：反映含糖与酸性饮品/食物的暴露压力。",
    PNE: "植物硝酸盐暴露指数：反映深绿色叶菜等植物来源硝酸盐摄入。",
    BCI: "菌斑控制指数：反映刷牙、牙线、漱口等日常清洁行为。",
    GIP: "牙龈炎症代理指数：反映近期牙龈出血、肿胀和口气等症状线索。",
    HSD: "宿主状态扰动指数：反映睡眠、压力、口干/口呼吸等宿主状态。"
  },
  gel: {
    gel_16S: "16S rRNA 内参：用于判断细菌 DNA 扩增和样本质量。",
    gel_Ss: "血链球菌：口腔常见早期定植菌，常见于牙面生物膜。",
    gel_N: "奈瑟菌属：口腔常见菌群成员，常与硝酸盐还原通路相关。",
    gel_R: "罗氏菌属：口腔常见菌群成员，常见于舌背与牙面群落。",
    gel_Sm: "变形链球菌：经典致龋相关菌，产酸能力较强。",
    gel_Pg: "牙龈卟啉单胞菌：牙周炎相关厌氧菌，常用于牙周微生态研究。"
  }
};

function getIndexTooltip(indexKey) {
  return EDU_TOOLTIPS.index[indexKey] || "课程自定义综合指数，用于教学场景下的探索性分析。";
}

function getGelTooltip(gelKey) {
  return EDU_TOOLTIPS.gel[gelKey] || "口腔菌群检测对象。";
}

function tooltipSpan(innerHtml, tooltip, extraClass = "") {
  const safeTip = escapeHtml(tooltip || "");
  return `<span class="edu-tooltip ${extraClass}" data-tooltip="${safeTip}" title="${safeTip}">${innerHtml}</span>`;
}

function getIndexLabelHtml(indexKey, includeCode = true) {
  const cfg = DATA.indexConfig?.[indexKey];
  if (!cfg) return escapeHtml(indexKey);
  const label = includeCode ? `${indexKey} · ${cfg.name}` : cfg.name;
  return tooltipSpan(escapeHtml(label), getIndexTooltip(indexKey), "index-tooltip");
}


/* ============================================================================
 *  v3.8 新增：通用确认模态框
 *  - 替代浏览器原生 confirm()，样式统一、可写多行说明、可链式调用
 *  - 用法：showConfirmModal({ title, body, okText, cancelText }).then(ok => ...)
 *    返回 Promise<boolean>：true 表示用户点了确认，false 表示取消或关闭
 * ============================================================================ */

const _confirmModalOverlay = document.getElementById("confirmModalOverlay");
const _confirmModalTitle = document.getElementById("confirmModalTitle");
const _confirmModalBody = document.getElementById("confirmModalBody");
const _confirmModalOkBtn = document.getElementById("confirmModalOkBtn");
const _confirmModalCancelBtn = document.getElementById("confirmModalCancelBtn");

let _confirmModalActiveResolver = null;

function _confirmModalClose(result) {
  if (!_confirmModalOverlay) return;
  _confirmModalOverlay.hidden = true;
  if (_confirmModalActiveResolver) {
    const resolver = _confirmModalActiveResolver;
    _confirmModalActiveResolver = null;
    resolver(result);
  }
}

if (_confirmModalOkBtn) {
  _confirmModalOkBtn.addEventListener("click", () => _confirmModalClose(true));
}
if (_confirmModalCancelBtn) {
  _confirmModalCancelBtn.addEventListener("click", () => _confirmModalClose(false));
}
if (_confirmModalOverlay) {
  // 点击遮罩外层 = 取消
  _confirmModalOverlay.addEventListener("click", (e) => {
    if (e.target === _confirmModalOverlay) _confirmModalClose(false);
  });
}
// ESC 键关闭
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    _confirmModalOverlay &&
    !_confirmModalOverlay.hidden
  ) {
    _confirmModalClose(false);
  }
});

/**
 * 显示一个自定义确认对话框
 * @param {Object} opts
 * @param {string} opts.title       标题
 * @param {string} opts.body        正文 HTML（支持 <p>、<strong> 等）
 * @param {string} [opts.okText]    确认按钮文字（默认"确认"）
 * @param {string} [opts.cancelText] 取消按钮文字（默认"取消"）
 * @returns {Promise<boolean>}      true=确认  false=取消/关闭
 */
function showConfirmModal(opts) {
  return new Promise((resolve) => {
    if (!_confirmModalOverlay) {
      // 极端兜底：DOM 缺失时退化为浏览器原生 confirm
      const ok = window.confirm((opts.title || "") + "\n\n" + (opts.body || "").replace(/<[^>]+>/g, ""));
      resolve(ok);
      return;
    }
    // 如果已有进行中的模态框，先关闭它（取消）
    if (_confirmModalActiveResolver) {
      _confirmModalActiveResolver(false);
      _confirmModalActiveResolver = null;
    }
    _confirmModalTitle.textContent = opts.title || "确认";
    _confirmModalBody.innerHTML = opts.body || "";
    _confirmModalOkBtn.textContent = opts.okText || "确认";
    _confirmModalCancelBtn.textContent = opts.cancelText || "取消";
    _confirmModalActiveResolver = resolve;
    _confirmModalOverlay.hidden = false;
    // 默认聚焦到取消按钮，避免误回车直接确认
    setTimeout(() => {
      try { _confirmModalCancelBtn.focus(); } catch (_) { /* ignore */ }
    }, 50);
  });
}



/* v3.10：body 级悬浮信息卡，避免被矩阵、表格或滚动容器边界截断 */
let floatingEduTooltip = null;

function ensureFloatingEduTooltip() {
  if (floatingEduTooltip) return floatingEduTooltip;
  floatingEduTooltip = document.createElement("div");
  floatingEduTooltip.className = "floating-edu-tooltip";
  floatingEduTooltip.hidden = true;
  document.body.appendChild(floatingEduTooltip);
  return floatingEduTooltip;
}

function positionFloatingEduTooltip(target) {
  if (!floatingEduTooltip || !target) return;
  const rect = target.getBoundingClientRect();
  const margin = 10;
  const tooltipRect = floatingEduTooltip.getBoundingClientRect();

  let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
  left = Math.max(margin, Math.min(left, window.innerWidth - tooltipRect.width - margin));

  let top = rect.top - tooltipRect.height - 10;
  if (top < margin) {
    top = rect.bottom + 10;
    floatingEduTooltip.dataset.placement = "bottom";
  } else {
    floatingEduTooltip.dataset.placement = "top";
  }

  floatingEduTooltip.style.left = `${left}px`;
  floatingEduTooltip.style.top = `${top}px`;
}


let junjunGuideScrollTimer = null;
let junjunGuideViewportCommitTimer = null;
let junjunGuidePendingContext = "";
let junjunGuideLastContext = "";
let junjunGuideObserver = null;

const JUNJUN_GUIDE_SCROLL_DEBOUNCE_MS = 180;
const JUNJUN_GUIDE_VIEWPORT_STABLE_MS = 900;
const JUNJUN_GUIDE_IDLE_POLL_MS = 4000;

const JUNJUN_GUIDE_ZONES = [
  ["#dataCheckPanel", "welcome"],
  ["#samplePreview", "groupSelected"],
  ["#lotteryPanel", "lotteryReady"],
  ["#questionChartPanel", "charts"],
  ["#associationPanel", "association"],
  ["#gelPreviewPanel", "matrix"],
  ["#groupMatrixPanel", "matrix"],
  ["#posterPreviewPanel", "poster"],
];

function normalizeJunjunContext(context) {
  if (!context) return null;
  if (context === "groupSelected" && getCurrentSample()) return "sampleSelected";
  if (context === "lotteryReady") {
    const stage = document.querySelector(".lottery-draw-stage");
    if (stage?.classList.contains("is-revealed")) return "lotteryRevealed";
  }
  return context;
}

function getGuideContextForElement(element) {
  if (!element || !element.closest) return null;

  const prologue = element.closest(".story-prologue-card");
  if (prologue) return "welcome";

  for (const [selector, context] of JUNJUN_GUIDE_ZONES) {
    const anchor = document.querySelector(selector);
    if (!anchor) continue;
    const card = anchor.closest(".card") || anchor;
    if (card && card.contains(element)) return normalizeJunjunContext(context);
  }

  return null;
}

function getContextFromViewport() {
  const center = window.innerHeight * 0.46;
  let best = null;

  const candidates = [];

  const prologue = document.querySelector(".story-prologue-card");
  if (prologue) candidates.push([prologue, "welcome"]);

  JUNJUN_GUIDE_ZONES.forEach(([selector, context]) => {
    const anchor = document.querySelector(selector);
    if (!anchor) return;
    const card = anchor.closest(".card") || anchor;
    candidates.push([card, context]);
  });

  candidates.forEach(([element, context]) => {
    const rect = element.getBoundingClientRect();
    const visibleTop = Math.max(rect.top, 0);
    const visibleBottom = Math.min(rect.bottom, window.innerHeight);
    const visibleHeight = Math.max(0, visibleBottom - visibleTop);
    if (visibleHeight <= 16) return;

    const midpoint = (visibleTop + visibleBottom) / 2;
    const distance = Math.abs(midpoint - center);
    const visibilityRatio = Math.min(1, visibleHeight / Math.max(1, rect.height));
    const score = distance - visibilityRatio * 160;

    if (!best || score < best.score) {
      best = { context, score };
    }
  });

  return normalizeJunjunContext(best?.context || null);
}

function refreshJunjunGuideByContext(context, force = false) {
  if (!junjunGuideDock) return;
  const normalized = normalizeJunjunContext(context);
  if (!normalized) return;
  if (!force && normalized === junjunGuideLastContext) return;

  window.clearTimeout(junjunGuideViewportCommitTimer);
  junjunGuidePendingContext = "";
  junjunGuideLastContext = normalized;
  updateJunjunGuide(normalized, {
    groupId: getCurrentGroupId(),
    sample: getCurrentSample(),
    indexKey: getAssignedIndexKeyForCurrentGroup?.(),
  });
}

function scheduleJunjunGuideContextCommit(context, force = false, delayMs = JUNJUN_GUIDE_VIEWPORT_STABLE_MS) {
  const normalized = normalizeJunjunContext(context);
  if (!normalized) return;

  if (force) {
    refreshJunjunGuideByContext(normalized, true);
    return;
  }

  if (normalized === junjunGuideLastContext) {
    window.clearTimeout(junjunGuideViewportCommitTimer);
    junjunGuidePendingContext = "";
    return;
  }

  if (normalized === junjunGuidePendingContext) return;

  junjunGuidePendingContext = normalized;
  window.clearTimeout(junjunGuideViewportCommitTimer);
  junjunGuideViewportCommitTimer = window.setTimeout(() => {
    const currentViewportContext = normalizeJunjunContext(getContextFromViewport());
    if (currentViewportContext === junjunGuidePendingContext) {
      refreshJunjunGuideByContext(junjunGuidePendingContext, false);
    }
    junjunGuidePendingContext = "";
  }, delayMs);
}

function getGuideZoneForContext(context) {
  const normalized = context === "sampleSelected"
    ? "groupSelected"
    : context === "lotteryRevealed"
      ? "lotteryReady"
      : context;

  if (normalized === "welcome") {
    return document.querySelector(".story-prologue-card");
  }

  const match = JUNJUN_GUIDE_ZONES.find(([, zoneContext]) => zoneContext === normalized);
  if (!match) return null;

  const anchor = document.querySelector(match[0]);
  return anchor?.closest(".card") || anchor || null;
}

function updateActiveGuideZone(context) {
  document.querySelectorAll(".is-guide-active").forEach((element) => {
    element.classList.remove("is-guide-active");
  });

  const zone = getGuideZoneForContext(context);
  if (zone) zone.classList.add("is-guide-active");
}

function refreshJunjunGuideByViewport(force = false) {
  scheduleJunjunGuideContextCommit(getContextFromViewport(), force);
}

function refreshJunjunGuideByTarget(target, force = false) {
  const context = getGuideContextForElement(target);
  if (context) {
    refreshJunjunGuideByContext(context, force);
  } else {
    refreshJunjunGuideByViewport(force);
  }
}

function markJunjunGuideZones() {
  const prologue = document.querySelector(".story-prologue-card");
  if (prologue) prologue.dataset.guideContext = "welcome";

  JUNJUN_GUIDE_ZONES.forEach(([selector, context]) => {
    const anchor = document.querySelector(selector);
    const card = anchor?.closest(".card") || anchor;
    if (card) card.dataset.guideContext = context;
  });
}

function initJunjunIntersectionObserver() {
  if (typeof IntersectionObserver === "undefined") return;
  if (junjunGuideObserver) junjunGuideObserver.disconnect();

  const observed = [];
  const prologue = document.querySelector(".story-prologue-card");
  if (prologue) observed.push(prologue);

  JUNJUN_GUIDE_ZONES.forEach(([selector]) => {
    const anchor = document.querySelector(selector);
    const card = anchor?.closest(".card") || anchor;
    if (card && !observed.includes(card)) observed.push(card);
  });

  junjunGuideObserver = new IntersectionObserver(
    (entries) => {
      let best = null;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const context = entry.target.dataset.guideContext;
        if (!context) return;
        if (!best || entry.intersectionRatio > best.ratio) {
          best = { context, ratio: entry.intersectionRatio };
        }
      });
      if (best) scheduleJunjunGuideContextCommit(best.context, false);
    },
    {
      root: null,
      rootMargin: "-18% 0px -36% 0px",
      threshold: [0.08, 0.18, 0.32, 0.5, 0.72],
    }
  );

  observed.forEach((element) => junjunGuideObserver.observe(element));
}

function initJunjunSmartGuide() {
  if (!junjunGuideDock) return;
  markJunjunGuideZones();
  initJunjunIntersectionObserver();
  refreshJunjunGuideByViewport(true);

  const scheduleViewportRefresh = (force = false) => {
    window.clearTimeout(junjunGuideScrollTimer);
    junjunGuideScrollTimer = window.setTimeout(
      () => refreshJunjunGuideByViewport(force),
      force ? 0 : JUNJUN_GUIDE_SCROLL_DEBOUNCE_MS
    );
  };

  window.addEventListener("scroll", () => scheduleViewportRefresh(false), { passive: true, capture: true });
  document.addEventListener("scroll", () => scheduleViewportRefresh(false), { passive: true, capture: true });
  window.addEventListener("resize", () => scheduleViewportRefresh(true), { passive: true });

  ["click", "change", "input", "focusin"].forEach((eventName) => {
    document.addEventListener(
      eventName,
      (event) => {
        window.setTimeout(() => refreshJunjunGuideByTarget(event.target, false), 0);
      },
      true
    );
  });

  // 兜底：少量低频轮询，防止某些浏览器或滚动容器不触发预期事件。
  window.setInterval(() => refreshJunjunGuideByViewport(false), JUNJUN_GUIDE_IDLE_POLL_MS);
}

function initFloatingEduTooltips() {
  const tooltip = ensureFloatingEduTooltip();

  document.addEventListener("pointerover", (event) => {
    const target = event.target.closest?.(".edu-tooltip");
    if (!target) return;
    const text = target.dataset.tooltip || target.getAttribute("title") || "";
    if (!text) return;

    tooltip.textContent = text;
    tooltip.hidden = false;
    tooltip.classList.add("is-visible");
    positionFloatingEduTooltip(target);
  });

  document.addEventListener("pointermove", (event) => {
    const target = event.target.closest?.(".edu-tooltip");
    if (!target || tooltip.hidden) return;
    positionFloatingEduTooltip(target);
  });

  document.addEventListener("pointerout", (event) => {
    const target = event.target.closest?.(".edu-tooltip");
    if (!target) return;
    const related = event.relatedTarget;
    if (related && target.contains(related)) return;
    tooltip.classList.remove("is-visible");
    tooltip.hidden = true;
  });

  window.addEventListener("scroll", () => {
    if (tooltip) {
      tooltip.classList.remove("is-visible");
      tooltip.hidden = true;
    }
  }, true);
}
/* ============================================================================
 *  数据校验
 * ============================================================================ */

function createCheckItem(title, desc, status, statusText) {
  const item = document.createElement("div");
  item.className = `check-item check-item-${status || "info"}`;

  const left = document.createElement("div");
  left.className = "check-left";

  const titleNode = document.createElement("div");
  titleNode.className = "check-title";
  titleNode.textContent = title;

  const descNode = document.createElement("div");
  descNode.className = "check-desc";
  descNode.textContent = desc;

  const badge = document.createElement("span");
  badge.className = `badge ${status}`;
  badge.textContent = statusText;

  left.appendChild(titleNode);
  left.appendChild(descNode);
  item.appendChild(left);
  item.appendChild(badge);

  return item;
}

// 数据文件里的可选说明（meta.dataNotice），用于标明数据性质，例如“合成示例数据”。没有则返回空字符串。
function getDataNotice() {
  const notice = DATA?.meta?.dataNotice ?? getBaseWeek4Meta().dataNotice;
  return typeof notice === "string" ? notice.trim() : "";
}

async function runDataChecks() {
  dataCheckPanel.innerHTML = "";

  if (!DATA) {
    dataCheckPanel.appendChild(
      createCheckItem(
        "数据模块读取",
        "浏览器没有检测到 window.ET_WEEK4_DATA。",
        "error",
        "失败"
      )
    );

    const help = document.createElement("div");
    help.className = "data-fail-help";
    help.innerHTML = `
      <strong>无法继续。请按顺序排查：</strong>
      <ol>
        <li>确认 <code>assets/js/data/week4-data.js</code> 与 <code>index.html</code> 路径一致。</li>
        <li>确认浏览器没有禁用 JavaScript（隐身模式或安全策略可能拦截本地脚本）。</li>
        <li>如果是双击 <code>index.html</code> 直接打开，部分浏览器可能会限制本地脚本。请改用本地服务器：在 <code>website</code> 文件夹中运行 <code>python3 -m http.server 5502</code>，再访问 <code>http://localhost:5502</code>。</li>
        <li>仍不行请联系助教，附上浏览器控制台（F12）截图。</li>
      </ol>
    `;
    dataCheckPanel.appendChild(help);
    return;
  }

  syncCurrentClassData();
  const classData = getCurrentClassData();
  const dataNotice = getDataNotice();
  const noticeBadge = document.getElementById("dataNoticeBadge");
  if (noticeBadge) {
    noticeBadge.textContent = dataNotice;
    noticeBadge.hidden = !dataNotice;
  }
  const currentClassName = DATA.meta?.className || getCurrentClassId();
  const sampleCount = Array.isArray(DATA.samples) ? DATA.samples.length : 0;
  const groupCount = Object.keys(DATA.groups ?? {}).length;
  const hasGelMatrix = !!classData?.meta?.hasGelMatrix;
  const checks = [];

  checks.push({
    title: "数据模块读取",
    desc: "已检测到 window.ET_WEEK4_DATA。",
    ok: true,
  });

  checks.push({
    title: "样本数量",
    desc: `当前班级 ${currentClassName} 读取到 ${sampleCount} 个样本。`,
    ok: Array.isArray(DATA.samples) && sampleCount > 0,
  });

  checks.push({
    title: "组别数量",
    desc: `当前班级 ${currentClassName} 读取到 ${groupCount} 个组。`,
    ok: DATA.groups && groupCount > 0,
  });

  checks.push({
    title: "指数配置",
    desc: `当前读取到 ${Object.keys(DATA.indexConfig ?? {}).join("、")}。`,
    ok:
      DATA.indexConfig &&
      ["SAP", "PNE", "BCI", "GIP", "HSD"].every((key) =>
        Object.prototype.hasOwnProperty.call(DATA.indexConfig, key)
      ),
  });

  checks.push({
    title: "胶图目标",
    desc: `当前读取到 ${Object.keys(DATA.gelTargets ?? {}).length} 个胶图检测对象，预期为 6 个。`,
    ok: DATA.gelTargets && Object.keys(DATA.gelTargets).length === 6,
  });

  checks.push({
    title: "胶图矩阵状态",
    desc: hasGelMatrix
      ? `${currentClassName} 已导入教师核对胶图 0/1 矩阵。`
      : getMissingGelMatrixMessage(),
    ok: hasGelMatrix,
    warnOnly: !hasGelMatrix,
  });

  const ids = Array.isArray(DATA.samples) ? DATA.samples.map((sample) => sample.id) : [];
  const uniqueIds = new Set(ids);

  checks.push({
    title: "匿名编码唯一性",
    desc: `当前读取到 ${uniqueIds.size} 个唯一匿名编码。`,
    ok: uniqueIds.size === DATA.samples.length,
  });

  // 数据文件带有 meta.dataNotice 时（例如合成示例数据），在检查列表里说明数据性质
  if (dataNotice) {
    checks.push({
      title: "数据性质",
      desc: dataNotice,
      ok: true,
    });
  }

  for (const [index, check] of checks.entries()) {
    const status = check.ok ? "ok" : check.warnOnly ? "warn" : "error";
    const item = createCheckItem(
      check.title,
      check.desc,
      status,
      check.ok ? "正常" : check.warnOnly ? "待导入" : "异常"
    );
    item.style.animationDelay = `${index * 55}ms`;
    dataCheckPanel.appendChild(item);
    await sleep(65);
  }
}

/* ============================================================================
 *  种子化随机抽签
 * ============================================================================ */

function hashStringToInt(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seedInt) {
  let value = seedInt >>> 0;
  return function random() {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(array, seedText) {
  const copied = [...array];
  const random = seededRandom(hashStringToInt(seedText));
  for (let i = copied.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copied[i], copied[j]] = [copied[j], copied[i]];
  }
  return copied;
}

function getIndexAssignment() {
  const groupIds = Object.keys(DATA.groups).sort((a, b) => Number(a) - Number(b));
  const indexKeys = Object.keys(DATA.indexConfig);
  const shuffledIndexKeys = seededShuffle(indexKeys, getLotterySeed());

  const assignment = {};
  groupIds.forEach((groupId, index) => {
    assignment[groupId] = shuffledIndexKeys[index];
  });

  const unused = shuffledIndexKeys.slice(groupIds.length);
  return { assignment, unused };
}

function getAssignedIndexForGroup(groupId) {
  const { assignment } = getIndexAssignment();
  return assignment[groupId] || null;
}

function getAssignedIndexKey(groupId) {
  if (groupId) return getAssignedIndexForGroup(groupId) || "";
  return getAssignedIndexKeyForCurrentGroup?.() || "";
}

/* ============================================================================
 *  统计：中位数、卡方、Fisher
 * ============================================================================ */

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function formatPValue(p) {
  if (p < 0.001) return "<0.001";
  // 三位小数有时会把 P 值四舍五入到 0.05 的另一侧（例如 0.0496 显示成 0.050），
  // 看起来就和图例“* 表示 P < 0.05”矛盾。这时多保留小数位，直到显示的数字与星号一致。
  // 只影响显示，不改变任何统计计算；显著性仍然按原始 P 值判定。
  for (let digits = 3; digits < 10; digits += 1) {
    const text = p.toFixed(digits);
    if (Number(text) < 0.05 === p < 0.05) return text;
  }
  return String(p);
}

// 返回用于展示的 P + χ² HTML，两者均加粗；Fisher 无 χ² 则仅标注方法
function formatStatBadge(item) {
  const pStr = formatPValue(item.pValue);
  const sig = item.significant;
  const pHtml = `<strong>P = ${pStr}${sig ? " *" : ""}</strong>`;
  if (item.chiSquare !== null && item.chiSquare !== undefined) {
    return `${pHtml}&ensp;<strong>χ²(1) = ${item.chiSquare.toFixed(2)}</strong>`;
  }
  return `${pHtml}&ensp;<span class="stat-method-note">Fisher</span>`;
}

// 紧凑版：用于堆叠图行内 / 海报迷你表格（换行更小）
function formatStatCompact(item) {
  const pStr = formatPValue(item.pValue);
  const sig = item.significant;
  if (item.chiSquare !== null && item.chiSquare !== undefined) {
    return `<strong>P=${pStr}${sig ? "*" : ""}</strong> <strong>χ²=${item.chiSquare.toFixed(2)}</strong>`;
  }
  return `<strong>P=${pStr}${sig ? "*" : ""}</strong> <span class="stat-method-note">Fisher</span>`;
}

function logFactorial(n) {
  let result = 0;
  for (let i = 2; i <= n; i += 1) result += Math.log(i);
  return result;
}

function logCombination(n, k) {
  if (k < 0 || k > n) return Number.NEGATIVE_INFINITY;
  const kk = Math.min(k, n - k);
  return logFactorial(n) - logFactorial(kk) - logFactorial(n - kk);
}

function hypergeometricProbability(a, row1, col1, total) {
  const col2 = total - col1;
  const logP =
    logCombination(col1, a) +
    logCombination(col2, row1 - a) -
    logCombination(total, row1);
  return Math.exp(logP);
}

function fisherExactTwoSided(a, b, c, d) {
  const row1 = a + b;
  const row2 = c + d;
  const col1 = a + c;
  const total = row1 + row2;

  const minA = Math.max(0, row1 - (total - col1));
  const maxA = Math.min(row1, col1);

  const observedP = hypergeometricProbability(a, row1, col1, total);
  let pValue = 0;
  for (let possibleA = minA; possibleA <= maxA; possibleA += 1) {
    const p = hypergeometricProbability(possibleA, row1, col1, total);
    if (p <= observedP + 1e-12) pValue += p;
  }
  return Math.min(pValue, 1);
}

function normalCdf(x) {
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * absX);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf =
    sign *
    (1 -
      (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) *
        t *
        Math.exp(-absX * absX)));
  return 0.5 * (1 + erf);
}

function chiSquarePValueDf1(chiSquare) {
  return 2 * (1 - normalCdf(Math.sqrt(chiSquare)));
}

function chiSquareTest2x2(a, b, c, d) {
  const total = a + b + c + d;
  const row1 = a + b;
  const row2 = c + d;
  const col1 = a + c;
  const col2 = b + d;

  const expected = [
    (row1 * col1) / total,
    (row1 * col2) / total,
    (row2 * col1) / total,
    (row2 * col2) / total,
  ];
  const observed = [a, b, c, d];

  const chiSquare = observed.reduce((sum, value, index) => {
    const exp = expected[index];
    if (exp === 0) return sum;
    return sum + ((value - exp) ** 2) / exp;
  }, 0);

  return {
    pValue: Math.max(0, Math.min(1, chiSquarePValueDf1(chiSquare))),
    chiSquare,
    expected,
  };
}

function expectedCounts2x2(a, b, c, d) {
  const total = a + b + c + d;
  const row1 = a + b;
  const row2 = c + d;
  const col1 = a + c;
  const col2 = b + d;
  return [
    (row1 * col1) / total,
    (row1 * col2) / total,
    (row2 * col1) / total,
    (row2 * col2) / total,
  ];
}

function splitSamplesByVariable(variableKey, samples = DATA.samples || []) {
  const variableConfig = getVariableConfig(variableKey);
  const scoredSamples = samples
    .map((sample) => ({ sample, value: Number(sample[variableKey]) }))
    .filter((item) => Number.isFinite(item.value));
  const values = scoredSamples.map((item) => item.value);
  const uniqueValues = Array.from(new Set(values));
  const medianValue = median(values);
  const targetLowN = Math.floor(scoredSamples.length / 2);
  const targetHighN = scoredSamples.length - targetLowN;
  const seedText = [
    "WEEK4_BALANCED_MEDIAN_SPLIT",
    variableKey,
    scoredSamples.length,
    getCombinedSampleSignature(samples),
  ].join("|");
  const stableSort = (items, direction = 1) => [...items].sort((a, b) => {
    const valueDelta = (a.value - b.value) * direction;
    if (valueDelta !== 0) return valueDelta;
    return getSampleStableKey(a.sample).localeCompare(getSampleStableKey(b.sample), "zh-Hans-CN");
  });
  const belowMedian = scoredSamples.filter((item) => item.value < medianValue);
  const atMedian = scoredSamples.filter((item) => item.value === medianValue);
  const aboveMedian = scoredSamples.filter((item) => item.value > medianValue);
  const shuffledAtMedian = seededShuffle(atMedian, seedText);
  const orderedForLow = stableSort(belowMedian, 1).concat(shuffledAtMedian);
  const lowItems = orderedForLow.slice(0, targetLowN);
  const lowKeys = new Set(lowItems.map((item) => getSampleStableKey(item.sample)));
  const highItems = stableSort(
    scoredSamples.filter((item) => !lowKeys.has(getSampleStableKey(item.sample))),
    -1
  );
  const lowSamples = lowItems.map((item) => item.sample);
  const highSamples = highItems.map((item) => item.sample);
  let tieAtMedianCount = values.filter((value) => value === medianValue).length;
  let isWeakGrouping = false;
  let groupingNote;

  if (variableConfig.type === "question") {
    const medianLetter = ["A", "B", "C", "D", "E"][Number(medianValue)] || String(medianValue);
    const medianOption = getQuestionOptionText(variableKey, medianValue);

    groupingNote = `${variableKey} 为单题变量：以全部教学样本中位数选项 ${medianLetter}（${medianValue} 分：${medianOption}）作为教学分界线；低于中位数的样本优先进入低评分组，高于中位数的样本优先进入高评分组。为避免中位数并列样本导致高低组人数严重不均，等于中位数的样本按固定随机种子分配，高低组人数保持均衡。`;

    if (uniqueValues.length <= 1) {
      groupingNote += " 当前题目在全部教学样本中取值完全一致，虽然人数已均衡，但变量本身缺少可解释的分布差异。";
      isWeakGrouping = true;
    } else if (uniqueValues.length <= 2 || tieAtMedianCount >= Math.ceil(scoredSamples.length * 0.4)) {
      groupingNote += " 当前题目取值较集中，中位数并列样本较多，因此仅适合作为教学探索性分组。";
      isWeakGrouping = true;
    }
  } else {
    groupingNote = `${variableKey} 为综合指数：以全部教学样本中位数 ${medianValue} 作为教学分界线；低于中位数的样本优先进入低评分组，高于中位数的样本优先进入高评分组。为避免中位数并列样本导致高低组人数严重不均，等于中位数的样本按固定随机种子分配，高低组人数保持均衡。`;

    if (uniqueValues.length <= 1) {
      groupingNote += " 当前综合指数在全部教学样本中取值完全一致，虽然人数已均衡，但变量本身缺少可解释的分布差异。";
      isWeakGrouping = true;
    } else if (uniqueValues.length <= 2 || tieAtMedianCount >= Math.ceil(scoredSamples.length * 0.4)) {
      groupingNote += " 当前综合指数取值较集中，中位数并列样本较多，因此仅适合作为教学探索性分组。";
      isWeakGrouping = true;
    }
  }

  if (scoredSamples.length % 2 === 1) {
    groupingNote += ` 当前样本量为奇数，按规则高评分组比低评分组多 1 人（高 ${targetHighN} 人，低 ${targetLowN} 人）。`;
  }

  return {
    variableKey,
    medianValue,
    uniqueCount: uniqueValues.length,
    tieAtMedianCount,
    lowSamples,
    highSamples,
    lowN: lowSamples.length,
    highN: highSamples.length,
    groupingNote,
    isWeakGrouping,
    splitMethod: "balanced_median_seeded_tie_split",
  };
}

function analyzeVariableGelAssociation(variableKey) {
  const associationSamples = getCombinedAssociationSamples();
  if (!associationSamples.length) return [];
  const cacheKey = `${variableKey}|${getCombinedSampleSignature(associationSamples)}|${getGelTargetKeys().join(",")}`;
  if (week4StatsCache.association.has(cacheKey)) {
    return week4StatsCache.association.get(cacheKey);
  }
  const split = splitSamplesByVariable(variableKey, associationSamples);
  // 16S 是内参，不作为关联分析目标，从二联表和图表中排除
  const gelKeys = getGelTargetKeys().filter((k) => k !== "gel_16S");

  const results = gelKeys.map((gelKey) => {
    let highPositive = 0;
    let highNegative = 0;
    let lowPositive = 0;
    let lowNegative = 0;

    split.highSamples.forEach((sample) => {
      const gelValue = Number(sample[gelKey]);
      if (gelValue === 1) highPositive += 1;
      else highNegative += 1;
    });

    split.lowSamples.forEach((sample) => {
      const gelValue = Number(sample[gelKey]);
      if (gelValue === 1) lowPositive += 1;
      else lowNegative += 1;
    });

    const expected = expectedCounts2x2(
      highPositive,
      highNegative,
      lowPositive,
      lowNegative
    );
    const totalSampleCount = highPositive + highNegative + lowPositive + lowNegative;
    const observed = [highPositive, highNegative, lowPositive, lowNegative];
    const method = getAssociationMethod(totalSampleCount, expected, observed);

    let pValue;
    let chiSquare = null;

    if (method === "Fisher 精确检验") {
      pValue = fisherExactTwoSided(
        highPositive,
        highNegative,
        lowPositive,
        lowNegative
      );
    } else {
      const result = chiSquareTest2x2(
        highPositive,
        highNegative,
        lowPositive,
        lowNegative
      );
      pValue = result.pValue;
      chiSquare = result.chiSquare;
    }

    return {
      gelKey,
      gelConfig: DATA.gelTargets[gelKey],
      variableKey,
      cutoff: split.medianValue,
      medianValue: split.medianValue,
      groupingNote: split.groupingNote,
      isWeakGrouping: split.isWeakGrouping,
      uniqueCount: split.uniqueCount,
      tieAtMedianCount: split.tieAtMedianCount,
      splitMethod: split.splitMethod,
      highPositive,
      highNegative,
      lowPositive,
      lowNegative,
      highTotal: highPositive + highNegative,
      lowTotal: lowPositive + lowNegative,
      positiveTotal: highPositive + lowPositive,
      negativeTotal: highNegative + lowNegative,
      totalSampleCount,
      expected,
      observed,
      method,
      pValue,
      chiSquare,
      significant: pValue < 0.05,
    };
  });
  week4StatsCache.association.set(cacheKey, results);
  return results;
}


function analyzeIndexGelAssociation(indexKey) {
  return analyzeVariableGelAssociation(indexKey);
}

/* ============================================================================
 *  抽签面板
 * ============================================================================ */


function isIndexVariable(variableKey) {
  return !!(variableKey && DATA.indexConfig && DATA.indexConfig[variableKey]);
}

function isQuestionVariable(variableKey) {
  return !!(variableKey && DATA.questionLabels && DATA.questionLabels[variableKey]);
}

function getCurrentGroupId() {
  return groupSelect?.value || "";
}

function getSelectedAnalysisVariableKey() {
  if (!isLotteryUnlocked()) {
    return "";
  }
  const selected = analysisVariableSelect?.value || "";
  if (selected && (isIndexVariable(selected) || isQuestionVariable(selected))) return selected;

  const groupId = getCurrentGroupId();
  const assigned = groupId ? getAssignedIndexForGroup(groupId) : "";
  return assigned || "SAP";
}

function getAssignedIndexKeyForCurrentGroup() {
  const groupId = getCurrentGroupId();
  return groupId ? getAssignedIndexForGroup(groupId) : "";
}

function getPosterAnalysisVariableKey() {
  const assigned = getAssignedIndexKeyForCurrentGroup() || "SAP";
  const sample = getCurrentSample();

  if (!isLotteryUnlocked()) {
    return assigned;
  }

  if (!sample) {
    return assigned;
  }

  if (lockedPosterVariableKey && (isIndexVariable(lockedPosterVariableKey) || isQuestionVariable(lockedPosterVariableKey))) {
    return lockedPosterVariableKey;
  }

  return assigned;
}

function updatePosterVariableLockUI() {
  if (!analysisLockBox || !lockPosterVariableBtn || !lockedPosterVariableStatus) return;

  const groupId = getCurrentGroupId();
  const sample = getCurrentSample();
  const selectedKey = getSelectedAnalysisVariableKey();
  const selectedConfig = getVariableConfig(selectedKey);
  const assignedKey = getAssignedIndexKeyForCurrentGroup();
  const assignedConfig = assignedKey ? getVariableConfig(assignedKey) : null;

  if (!groupId || !isLotteryUnlocked()) {
    analysisLockBox.hidden = true;
    return;
  }

  if (!sample) {
    analysisLockBox.hidden = false;
    lockPosterVariableBtn.disabled = true;
    lockPosterVariableBtn.textContent = "选择匿名编码后可锁定海报分析变量";
    lockedPosterVariableStatus.innerHTML = assignedConfig
      ? `当前未选择匿名编码：网页可查看任意变量，但最终海报固定使用本组抽中指标 <strong>${assignedConfig.code} · ${escapeHtml(assignedConfig.name)}</strong>。`
      : "当前未选择匿名编码。";
    return;
  }

  analysisLockBox.hidden = false;
  lockPosterVariableBtn.disabled = false;
  lockPosterVariableBtn.textContent = lockedPosterVariableKey
    ? "更改海报分析变量为当前选择"
    : "确认将当前分析变量用于海报";

  if (lockedPosterVariableKey) {
    const lockedConfig = getVariableConfig(lockedPosterVariableKey);
    const changed = selectedKey !== lockedPosterVariableKey;
    lockedPosterVariableStatus.innerHTML = `
      已锁定进入海报：<strong>${lockedConfig.code} · ${escapeHtml(lockedConfig.name)}</strong>。
      ${changed ? `当前浏览变量为 <strong>${selectedConfig.code} · ${escapeHtml(selectedConfig.name)}</strong>；如需用于海报，请再次点击确认。` : "当前浏览变量与海报锁定变量一致。"}
    `;
  } else {
    lockedPosterVariableStatus.innerHTML = `
      尚未锁定海报分析变量。若直接生成海报，将默认使用本组抽中指标
      <strong>${assignedConfig.code} · ${escapeHtml(assignedConfig.name)}</strong>。
      当前浏览变量为 <strong>${selectedConfig.code} · ${escapeHtml(selectedConfig.name)}</strong>。
    `;
  }
}

function lockCurrentAnalysisVariableForPoster() {
  const sample = getCurrentSample();
  if (!sample) {
    updatePosterVariableLockUI();
    return;
  }
  lockedPosterVariableKey = getSelectedAnalysisVariableKey();
  const cfg = getVariableConfig(lockedPosterVariableKey);
  setExportStatus(`已锁定海报分析变量：${cfg.code} · ${cfg.name}。如需更改，选择其他变量后再次点击确认。`, "ok");
  updatePosterVariableLockUI();
  scheduleDraftSave();
}


function getVariableConfig(variableKey) {
  if (isIndexVariable(variableKey)) {
    return {
      key: variableKey,
      code: variableKey,
      type: "index",
      name: DATA.indexConfig[variableKey].name,
      fullName: DATA.indexConfig[variableKey].fullName,
      questions: DATA.indexConfig[variableKey].questions,
      interpretation: DATA.indexConfig[variableKey].interpretation,
    };
  }

  if (isQuestionVariable(variableKey)) {
    return {
      key: variableKey,
      code: variableKey,
      type: "question",
      name: DATA.questionLabels[variableKey],
      fullName: `单题变量 ${variableKey}`,
      questions: [variableKey],
      interpretation: "该变量为问卷单题原始赋分，A–E 分别编码为 0–4。",
    };
  }

  return getVariableConfig("SAP");
}

function getQuestionOptionText(questionKey, score) {
  const options = DATA.questionOptions?.[questionKey];
  if (!options) return DATA.scoreOptionLabels?.[score] || `${score}分`;
  return options[Number(score)] ?? `${score}分`;
}

function getQuestionScoreLabel(questionKey, score, compact = false) {
  const letters = ["A", "B", "C", "D", "E"];
  const prefix = `${letters[Number(score)] || "?"} / ${Number(score)}分`;
  const option = getQuestionOptionText(questionKey, score);
  return compact ? `${letters[Number(score)] || "?"} ${option}` : `${prefix}：${option}`;
}

function formatNumberForDisplay(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? String(number) : number.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

function getVariableDistribution(variableKey, samples) {
  const counts = new Map();
  samples.forEach((sample) => {
    const value = Number(sample[variableKey]);
    if (!Number.isFinite(value)) return;
    counts.set(value, (counts.get(value) || 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([value, count]) => ({ value, count, percent: samples.length ? (count / samples.length) * 100 : 0 }));
}

function renderRawDataVariableCard(variableKey, split, variableConfig, samples) {
  const isIndex = variableConfig.type === "index";
  const composition = isIndex
    ? `<div class="raw-data-composition">${variableConfig.code} = ${variableConfig.questions.map((q) => `${q}（${escapeHtml(DATA.questionLabels[q] || q)}）`).join(" + ")}</div>`
    : `
      <div class="raw-data-composition">${variableKey}：${escapeHtml(DATA.questionLabels[variableKey] || "")}</div>
      <div class="raw-data-option-list">
        ${[0, 1, 2, 3, 4].map((score) => `<span>${escapeHtml(getQuestionScoreLabel(variableKey, score, true))}</span>`).join("")}
      </div>
    `;

  return `
    <section class="raw-data-card variable-data-card">
      <div class="raw-data-card-title">变量说明</div>
      <div class="raw-data-facts">
        <div><span>变量类型</span><strong>${isIndex ? "综合指数" : "问卷单题"}</strong></div>
        <div><span>变量代码</span><strong>${variableConfig.code}</strong></div>
        <div><span>变量名称</span><strong>${escapeHtml(variableConfig.name)}</strong></div>
        <div><span>样本数</span><strong>${samples.length}</strong></div>
        <div><span>中位数</span><strong>${formatNumberForDisplay(split.medianValue)}</strong></div>
        <div><span>高评分组</span><strong>${split.highN} 人</strong></div>
        <div><span>低评分组</span><strong>${split.lowN} 人</strong></div>
        <div><span>等于中位数</span><strong>${split.tieAtMedianCount} 人</strong></div>
      </div>
      ${composition}
    </section>
  `;
}

function renderRawDataDistribution(variableKey, variableConfig, samples) {
  const distribution = getVariableDistribution(variableKey, samples);
  const maxCount = Math.max(...distribution.map((item) => item.count), 1);
  const bars = distribution.map((item) => {
    const label = variableConfig.type === "question"
      ? getQuestionScoreLabel(variableKey, item.value, true)
      : formatNumberForDisplay(item.value);
    return `
      <div class="raw-data-bar-row">
        <div class="raw-data-bar-label">${escapeHtml(label)}</div>
        <div class="raw-data-bar-track">
          <div class="raw-data-bar-fill" style="width:${(item.count / maxCount) * 100}%"></div>
        </div>
        <div class="raw-data-bar-value">${item.count} 人 · ${item.percent.toFixed(1)}%</div>
      </div>
    `;
  }).join("");

  return `
    <section class="raw-data-card">
      <div class="raw-data-card-title">分布可视化</div>
      <div class="raw-data-bars">${bars}</div>
    </section>
  `;
}

function renderRawDataSplitPreview(split) {
  const zeroMedianNote = Number(split.medianValue) === 0
    ? `<p class="balanced-split-note">该变量中位数为 0，表示至少一半样本在该指标上得分为 0；这通常见于低发生率或低症状负担变量，不代表计算错误。解释时应注意其探索性和分布集中问题。</p>`
    : "";
  return `
    <section class="raw-data-card balanced-split-card">
      <div class="raw-data-card-title">高低分组预览</div>
      <div class="balanced-split-grid">
        <div><span>高评分组</span><strong>${split.highN} 人</strong></div>
        <div><span>低评分组</span><strong>${split.lowN} 人</strong></div>
        <div><span>中位数</span><strong>${formatNumberForDisplay(split.medianValue)}</strong></div>
        <div><span>等于中位数</span><strong>${split.tieAtMedianCount} 人</strong></div>
      </div>
      <p class="balanced-split-note">为保证课堂统计比较的组间人数均衡，等于中位数的样本按固定随机种子分配至高评分组或低评分组。该分配结果在同一版本数据中保持稳定。</p>
      ${zeroMedianNote}
    </section>
  `;
}

function getSampleGelSummary(sample) {
  return getGelTargetKeys()
    .filter((key) => key !== "gel_16S")
    .map((key) => `${getGelPlainLabel(key)} ${Number(sample[key]) === 1 ? "检出" : "未检出"}`)
    .join("；");
}

function renderRawDataSampleTable(variableKey, variableConfig, split, samples) {
  const lowKeys = new Set(split.lowSamples.map(getSampleStableKey));
  const highKeys = new Set(split.highSamples.map(getSampleStableKey));
  const currentSample = getCurrentSample();
  const currentKey = currentSample ? getSampleStableKey(currentSample) : "";
  const rawKey = `${variableKey}_raw`;
  const sortedSamples = [...samples].sort((a, b) => {
    const groupA = lowKeys.has(getSampleStableKey(a)) ? 0 : 1;
    const groupB = lowKeys.has(getSampleStableKey(b)) ? 0 : 1;
    if (groupA !== groupB) return groupA - groupB;
    const valueDelta = Number(a[variableKey]) - Number(b[variableKey]);
    if (valueDelta !== 0) return valueDelta;
    return getSampleStableKey(a).localeCompare(getSampleStableKey(b), "zh-Hans-CN");
  });

  const rows = sortedSamples.map((sample) => {
    const key = getSampleStableKey(sample);
    const scoreText = variableConfig.type === "index"
      ? `${formatNumberForDisplay(sample[rawKey])} / ${variableConfig.questions.length * 4}`
      : `${formatNumberForDisplay(sample[variableKey])} 分`;
    const normalizedText = variableConfig.type === "index"
      ? `${formatNumberForDisplay(sample[variableKey])} / 100`
      : escapeHtml(getQuestionOptionText(variableKey, sample[variableKey]));
    const groupText = lowKeys.has(key) ? "低评分组" : highKeys.has(key) ? "高评分组" : "未入组";
    return `
      <tr class="${key === currentKey ? "is-current-sample" : ""}">
        <td>${escapeHtml(sample.className || "")}</td>
        <td><strong>${escapeHtml(sample.id || "")}</strong></td>
        <td>${escapeHtml(sample.group || "")}</td>
        <td>${escapeHtml(sample.memberRank || "")}</td>
        <td>${scoreText}</td>
        <td>${normalizedText}</td>
        <td><span class="balanced-split-pill ${lowKeys.has(key) ? "low" : "high"}">${groupText}</span></td>
        <td>${Number(sample.gel_16S) === 1 ? "16S 内参有效；" : "16S 内参未检出；"}${escapeHtml(getSampleGelSummary(sample))}</td>
      </tr>
    `;
  }).join("");

  return `
    <section class="raw-data-card raw-data-table-card">
      <div class="raw-data-card-title">样本明细</div>
      <div class="raw-data-table-note">16S 为内参，可用于观察样本质控状态，不纳入第 5 步关联统计检验。</div>
      <div class="raw-data-table-wrap">
        <table class="raw-data-table">
          <thead>
            <tr>
              <th>班级</th>
              <th>匿名编码</th>
              <th>组号</th>
              <th>组内序号</th>
              <th>${variableConfig.type === "index" ? "原始分" : "选项分"}</th>
              <th>${variableConfig.type === "index" ? "标准化分" : "选项文字"}</th>
              <th>高/低评分组</th>
              <th>胶图检出摘要</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderRawDataModal(variableKey = getSelectedAnalysisVariableKey()) {
  if (!rawDataModalTitle || !rawDataModalBody) return;
  if (!isLotteryUnlocked()) {
    rawDataModalTitle.textContent = "原始数据概览";
    rawDataModalBody.innerHTML = `<div class="raw-data-empty">请先完成第 3 步摸牌揭晓，再查看分析变量原始数据。</div>`;
    return;
  }
  if (!variableKey) {
    rawDataModalTitle.textContent = "原始数据概览";
    rawDataModalBody.innerHTML = `<div class="raw-data-empty">请先选择分析变量。</div>`;
    return;
  }

  const samples = getCombinedAssociationSamples();
  const variableConfig = getVariableConfig(variableKey);
  const split = splitSamplesByVariable(variableKey, samples);
  rawDataModalTitle.textContent = `原始数据概览：${variableConfig.code} · ${variableConfig.name}`;
  rawDataModalBody.innerHTML = `
    ${renderRawDataVariableCard(variableKey, split, variableConfig, samples)}
    ${renderRawDataDistribution(variableKey, variableConfig, samples)}
    ${renderRawDataSplitPreview(split)}
    ${renderRawDataSampleTable(variableKey, variableConfig, split, samples)}
  `;
}

function openRawDataModal() {
  if (!rawDataModalOverlay) return;
  renderRawDataModal();
  rawDataModalOverlay.hidden = false;
  document.body.classList.add("modal-open");
}

function closeRawDataModal() {
  if (!rawDataModalOverlay) return;
  rawDataModalOverlay.hidden = true;
  document.body.classList.remove("modal-open");
}

function updateRawDataButtonState() {
  if (!viewRawDataBtn) return;
  const hasVariable = !!(analysisVariableSelect?.value || getSelectedAnalysisVariableKey());
  viewRawDataBtn.disabled = !isLotteryUnlocked() || !hasVariable;
  viewRawDataBtn.title = isLotteryUnlocked() ? "" : "请先完成第 3 步摸牌揭晓";
}

function truncateText(value, maxLen) {
  const text = String(value || "");
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text;
}

function getGelLabelHtml(gelKey, mode = "display") {
  const cfg = DATA.gelTargets[gelKey];
  if (!cfg) return escapeHtml(gelKey);
  const display = mode === "full" ? cfg.fullName : cfg.displayName;
  const label = gelKey === "gel_16S" ? escapeHtml(display) : `<em>${escapeHtml(display)}</em>`;
  return tooltipSpan(label, getGelTooltip(gelKey), "microbe-tooltip");
}

function getGelPlainLabel(gelKey, mode = "display") {
  const cfg = DATA.gelTargets[gelKey];
  if (!cfg) return gelKey;
  return mode === "full" ? cfg.fullName : cfg.displayName;
}

function initAnalysisVariableSelect() {
  if (!analysisVariableSelect || !DATA) return;

  const groupId = getCurrentGroupId();
  const assigned = groupId ? getAssignedIndexForGroup(groupId) : "";
  const current = analysisVariableSelect.value || assigned || "";

  if (!groupId) {
    analysisVariableSelect.disabled = false;
    analysisVariableSelect.innerHTML = `<option value="">请先选择组号</option>`;
    updateRawDataButtonState();
    return;
  }

  if (!isLotteryUnlocked()) {
    analysisVariableSelect.disabled = true;
    analysisVariableSelect.innerHTML = `<option value="">请先完成第 3 步摸牌揭晓</option>`;
    updateRawDataButtonState();
    return;
  }

  analysisVariableSelect.disabled = false;

  const indexOptions = Object.keys(DATA.indexConfig)
    .map((key) => {
      const suffix = (lotteryRevealedForCurrentGroup && key === assigned) ? "（本组抽中）" : "";
      return `<option value="${key}">${key} · ${DATA.indexConfig[key].name}${suffix}</option>`;
    })
    .join("");

  const questionOptions = Object.keys(DATA.questionLabels)
    .map((key) => `<option value="${key}">${key} · ${DATA.questionLabels[key]}</option>`)
    .join("");

  analysisVariableSelect.innerHTML = `
    <optgroup label="综合指数">
      ${indexOptions}
    </optgroup>
    <optgroup label="单题变量">
      ${questionOptions}
    </optgroup>
  `;

  if (current && analysisVariableSelect.querySelector(`option[value="${current}"]`)) {
    analysisVariableSelect.value = current;
  } else if (assigned) {
    analysisVariableSelect.value = assigned;
  }
  updateRawDataButtonState();
}

function renderAnalysisDependentPanels() {
  const sample = getCurrentSample();
  renderAssociationPanel(sample);
  updatePosterVariableLockUI();
  updateRawDataButtonState();
  if (rawDataModalOverlay && !rawDataModalOverlay.hidden) {
    renderRawDataModal();
  }
}


function startLotteryReveal() {
  if (!lotteryPanel) return;
  const stage = lotteryPanel.querySelector('.lottery-draw-stage');
  if (!stage) return;

  const groupId = stage.dataset.groupId || getCurrentGroupId();
  const indexKey = getAssignedIndexKey(groupId);
  const mascotLine = stage.querySelector('[data-role="mascot-line"]');

  if (mascotLine) {
    mascotLine.textContent = '菌菌：摸牌成功！我先带你们去看一个更有仪式感的揭晓界面。';
  }
  stage.classList.add('is-revealed');
  openLotteryCinematic(groupId, indexKey);
}

function renderLotteryPanel(groupId) {
  if (!lotteryPanel) return;

  const { assignment } = getIndexAssignment();

  if (!groupId) {
    lotteryPanel.innerHTML = `
      <div class="lottery-result lottery-waiting">
        <div class="lottery-main">
          <div>
            <div class="lottery-index-code">等待选择组号</div>
            <div class="lottery-index-name">请先选择当前样本所在的小组</div>
          </div>
        </div>
        <div class="lottery-desc">
          选择组号后，网站会先进入“摸牌”界面。点击摸牌后，系统会用游戏化方式揭晓本组抽中的分析指标，随后会进入本组研究主线。
        </div>
      </div>
    `;
    return;
  }

  const assignedIndexKey = assignment[groupId];
  const assignedIndex = DATA.indexConfig[assignedIndexKey];

  lotteryPanel.innerHTML = `
    <div class="lottery-draw-stage${lotteryRevealedForCurrentGroup ? ' is-revealed' : ''}" data-group-id="${groupId}" aria-live="polite">
      <div class="lottery-stage-topbar">
        <span class="lottery-top-badge">BIO DRAW</span>
        <span class="lottery-top-badge soft">第 ${groupId} 组 · 任务卡抽取</span>
      </div>

      <div class="lottery-spark-layer" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span><span></span>
      </div>

      <div class="lottery-prestage">
        <div class="lottery-mascot-wrap">
          <div class="junjun-mascot" aria-hidden="true">
            <div class="junjun-bud"></div>
            <div class="junjun-body">
              <span class="junjun-eye left"></span>
              <span class="junjun-eye right"></span>
              <span class="junjun-mouth"></span>
              <span class="junjun-blush left"></span>
              <span class="junjun-blush right"></span>
            </div>
          </div>
          <div class="lottery-mascot-bubble" data-role="mascot-line">
            菌菌：准备好了吗？先摸牌，再看系统给你们第 ${groupId} 组安排了哪个分析指标。放心，这一步看起来像抽卡，本质上仍然是任务卡。
          </div>
        </div>

        <div class="lottery-card-stack-wrap">
          <div class="lottery-card-stack" aria-hidden="true">
            <div class="lottery-stack-card layer-1"></div>
            <div class="lottery-stack-card layer-2"></div>
            <button type="button" class="lottery-touch-card" data-action="lottery-draw" aria-label="点击摸牌揭晓本组指标">
              <span class="lottery-touch-glow"></span>
              <span class="lottery-card-chip">实验任务卡</span>
              <span class="lottery-card-title">摸牌揭晓</span>
              <span class="lottery-card-subtitle">Oral Microbiome Index</span>
              <span class="lottery-card-footer">Tap to Draw</span>
            </button>
          </div>
          <div class="lottery-touch-hint">点击卡牌或下方按钮，即可进入揭晓界面</div>
          <div class="lottery-action-row">
            <button type="button" class="btn primary lottery-action-btn" data-action="lottery-draw">摸牌揭晓</button>
          </div>
        </div>
      </div>

      <div class="lottery-reveal-screen" aria-hidden="true">
        <div class="lottery-reveal-burst"></div>
        <div class="lottery-reveal-panel">
          <div class="lottery-result-super">${lotteryRevealedForCurrentGroup ? "分析任务已解锁" : "等待摸牌揭晓"}</div>
          <div class="lottery-result-code">${lotteryRevealedForCurrentGroup ? assignedIndexKey : "???"}</div>
          <div class="lottery-result-name">${lotteryRevealedForCurrentGroup ? getIndexLabelHtml(assignedIndexKey, false) : "本组任务卡尚未公开"}</div>
          <div class="lottery-result-funline">菌菌：先摸牌，再公开本组后续图表和海报默认围绕的核心指标。</div>
          <div class="lottery-result-meta">${lotteryRevealedForCurrentGroup ? "任务卡已锁定；请以当前揭晓结果作为本组分析主题。" : "为避免提前泄漏，卡面信息会在确认揭晓后显示。"}</div>
          <div class="lottery-result-desc">
            ${lotteryRevealedForCurrentGroup ? `<strong>英文名称：</strong>${assignedIndex.fullName}<br>
            <strong>包含题目：</strong>${assignedIndex.questions
              .map((q) => `${q}（${DATA.questionLabels[q]}）`)
              .join('、')}<br>
            <strong>解释：</strong>${assignedIndex.interpretation}` : "请点击摸牌按钮进入揭晓界面。"}
          </div>
          <div class="lottery-reveal-actions">
            <button type="button" class="btn secondary" data-action="lottery-redraw">再看一次揭晓动画</button>
          </div>
        </div>
      </div>
    </div>

    <div class="assignment-grid" id="lotteryAssignmentGrid"${lotteryRevealedForCurrentGroup ? "" : " hidden"}>
      ${lotteryRevealedForCurrentGroup ? `<div class="assignment-item active">
        <div class="assignment-group">当前选择</div>
        <div class="assignment-index">第 ${groupId} 组：${getIndexLabelHtml(assignedIndexKey)}</div>
      </div>` : ""}
    </div>

    <div class="unused-index">
      提示：本轮每组使用 1 个指标，组间指标不重复；摸牌动画只改变呈现方式；后续分析请以揭晓任务卡为准。
    </div>
  `;
}

/* ============================================================================
 *  组号 / 样本下拉
 * ============================================================================ */

function initGroupSelect() {
  if (!groupSelect) return;
  groupSelect.innerHTML = `<option value="">请选择组号</option>`;
  Object.keys(DATA.groups || {}).forEach((groupId) => {
    const option = document.createElement("option");
    option.value = groupId;
    option.textContent = `第 ${groupId} 组`;
    groupSelect.appendChild(option);
  });
}

function updateSampleSelect() {
  if (!groupSelect || !sampleSelect) return;
  const groupId = groupSelect.value;
  sampleSelect.innerHTML = "";

  if (!groupId) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "请先选择组号";
    sampleSelect.appendChild(option);
    updateMemberRankSelect(null);
    initAnalysisVariableSelect();
    renderSamplePreview(null);
    renderLotteryPanel(null);
    renderQuestionCharts(null);
    renderAssociationPanel(null);
    renderGroupMatrixPanel(null);
    return;
  }

  const noSampleOption = document.createElement("option");
  noSampleOption.value = "";
  noSampleOption.textContent = "不选择匿名编码（仅进行小组层面分析）";
  sampleSelect.appendChild(noSampleOption);

  const sampleIds = DATA.groups[groupId] || [];
  sampleIds.forEach((sampleId) => {
    const option = document.createElement("option");
    option.value = sampleId;
    option.textContent = sampleId;
    sampleSelect.appendChild(option);
  });

  updateMemberRankSelect(null);
  initAnalysisVariableSelect();
  renderSamplePreview(null);
  renderLotteryPanel(groupId);
  renderQuestionCharts(null);
  renderAssociationPanel(null);
  renderGroupMatrixPanel(null);
}

function updateMemberRankSelect(sampleId) {
  if (!memberRankLabel || !memberRankSelect) return;
  if (!sampleId) {
    memberRankLabel.hidden = true;
    memberRankSelect.value = "";
    return;
  }
  const groupId = getCurrentGroupId();
  const groupSize = groupId ? (DATA.groups[groupId]?.length || 4) : 4;
  memberRankSelect.innerHTML = `<option value="">请选择组内序号</option>`;
  const configuredRanks = (DATA.groups[groupId] || [])
    .map((id) => getSampleById(id)?.memberRank)
    .filter(Boolean);
  const ranks = configuredRanks.length
    ? [...new Set(configuredRanks)]
    : Array.from({ length: groupSize }, (_, index) => `S${index + 1}`);
  ranks.forEach((rank) => {
    const opt = document.createElement("option");
    opt.value = rank;
    opt.textContent = rank;
    memberRankSelect.appendChild(opt);
  });
  memberRankLabel.hidden = false;
}

function getSampleById(sampleId) {
  return (DATA.samples || []).find((sample) => sample.id === sampleId) || null;
}

function renderSamplePreview(sample) {
  const groupId = getCurrentGroupId();

  if (!groupId) {
    samplePreview.classList.remove("sample-active");
    samplePreview.textContent = "请选择组号。匿名编码为可选项。";
    return;
  }

  const assignedIndexKey = getAssignedIndexForGroup(groupId);
  const assignedIndex = DATA.indexConfig[assignedIndexKey];

  if (!sample) {
    samplePreview.classList.remove("sample-active");
    samplePreview.innerHTML = `
      <p class="preview-title">当前小组预览</p>
      <p>
        <strong>组号：</strong>第 ${groupId} 组<br>
        ${lotteryRevealedForCurrentGroup ? `<strong>本组抽中指标：</strong>${getIndexLabelHtml(assignedIndexKey)}<br>` : ""}
        <strong>匿名编码：</strong>未选择。网页将仅展示小组层面和全班层面的统计结果，不显示个人定位。
      </p>
    `;
    return;
  }

  samplePreview.classList.add("sample-active");
  if (!lotteryRevealedForCurrentGroup) {
    samplePreview.innerHTML = `
      <p class="preview-title">当前样本预览</p>
      <p>
        <strong>匿名编码：</strong>${sample.id}<br>
        <strong>组号：</strong>第 ${groupId} 组<br>
        <strong>指标状态：</strong>尚未摸牌揭晓。为避免提前泄漏，指数明细将在第 3 步确认后显示。
      </p>
    `;
    return;
  }

  samplePreview.innerHTML = `
    <p class="preview-title">当前样本预览</p>
    <p>
      <strong>匿名编码：</strong>${sample.id}<br>
      <strong>组号：</strong>第 ${groupId} 组<br>
      ${lotteryRevealedForCurrentGroup ? `<strong>本组抽中指标：</strong>${getIndexLabelHtml(assignedIndexKey)}` : ""}
    </p>

    <div class="preview-grid">
      <div class="metric ${(lotteryRevealedForCurrentGroup && assignedIndexKey === "SAP") ? "highlight" : ""}">
        <div class="metric-name">${getIndexLabelHtml("SAP", false)}</div>
        <div class="metric-value">${sample.SAP}</div>
      </div>
      <div class="metric ${(lotteryRevealedForCurrentGroup && assignedIndexKey === "PNE") ? "highlight" : ""}">
        <div class="metric-name">${getIndexLabelHtml("PNE", false)}</div>
        <div class="metric-value">${sample.PNE}</div>
      </div>
      <div class="metric ${(lotteryRevealedForCurrentGroup && assignedIndexKey === "BCI") ? "highlight" : ""}">
        <div class="metric-name">${getIndexLabelHtml("BCI", false)}</div>
        <div class="metric-value">${sample.BCI}</div>
      </div>
      <div class="metric ${(lotteryRevealedForCurrentGroup && assignedIndexKey === "GIP") ? "highlight" : ""}">
        <div class="metric-name">${getIndexLabelHtml("GIP", false)}</div>
        <div class="metric-value">${sample.GIP}</div>
      </div>
      <div class="metric ${(lotteryRevealedForCurrentGroup && assignedIndexKey === "HSD") ? "highlight" : ""}">
        <div class="metric-name">${getIndexLabelHtml("HSD", false)}</div>
        <div class="metric-value">${sample.HSD}</div>
      </div>
    </div>
  `;
}

/* ============================================================================
 *  单题分布图：条形 + 饼图（SVG）
 * ============================================================================ */

function getQuestionCounts(questionKey, samples = getCombinedQuestionnaireSamples()) {
  const cacheKey = `${questionKey}|${getCombinedSampleSignature(samples)}`;
  if (week4StatsCache.questionCounts.has(cacheKey)) {
    return week4StatsCache.questionCounts.get(cacheKey);
  }
  const counts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  samples.forEach((sample) => {
    const value = Number(sample[questionKey]);
    if ([0, 1, 2, 3, 4].includes(value)) counts[value] += 1;
  });
  week4StatsCache.questionCounts.set(cacheKey, counts);
  return counts;
}

function renderBarChart(questionKey, myScore) {
  const samples = getCombinedQuestionnaireSamples();
  const counts = getQuestionCounts(questionKey, samples);
  const total = samples.length || 1;
  const maxCount = Math.max(...Object.values(counts), 1);
  const hasPersonalMarker = myScore !== null && myScore !== undefined && myScore !== "" && Number.isFinite(Number(myScore));

  return `
    <div class="bar-chart">
      ${[0, 1, 2, 3, 4]
        .map((score) => {
          const count = counts[score];
          const width = (count / maxCount) * 100;
          const percent = ((count / total) * 100).toFixed(1);
          const isMine = hasPersonalMarker && score === Number(myScore);
          const label = getQuestionScoreLabel(questionKey, score);
          return `
            <div class="bar-row">
              <div class="bar-label option-label" title="${escapeHtml(label)}">${escapeHtml(label)}</div>
              <div class="bar-track" title="${count}人，占${percent}%">
                <div class="bar-fill${isMine ? " is-mine" : ""}" style="width: ${width}%"></div>
                ${isMine ? `<div class="bar-mine-label">当前样本</div>` : ""}
              </div>
              <div class="bar-count">${count}人</div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function buildPieSvg(counts, myScore, opts) {
  opts = opts || {};
  const size = opts.size || 200;
  const r = opts.r || 70;
  const cx = size / 2;
  const cy = size / 2;

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const hasPersonalMarker = myScore !== null && myScore !== undefined && myScore !== "" && Number.isFinite(Number(myScore));

  if (total === 0) {
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#eef2f7" />
    </svg>`;
  }

  const slices = [];
  let cumAngle = -Math.PI / 2;

  for (const score of [0, 1, 2, 3, 4]) {
    const count = counts[score] || 0;
    if (count === 0) continue;
    const angle = (count / total) * 2 * Math.PI;
    slices.push({
      score,
      startAngle: cumAngle,
      endAngle: cumAngle + angle,
      angle,
      count,
    });
    cumAngle += angle;
  }

  let pathsHtml = "";
  for (const slice of slices) {
    const isMine = hasPersonalMarker && slice.score === Number(myScore);
    let path;
    if (slice.angle >= 2 * Math.PI - 1e-9) {
      path = `M ${cx - r},${cy} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${-2 * r},0`;
    } else {
      const x1 = cx + r * Math.cos(slice.startAngle);
      const y1 = cy + r * Math.sin(slice.startAngle);
      const x2 = cx + r * Math.cos(slice.endAngle);
      const y2 = cy + r * Math.sin(slice.endAngle);
      const largeArc = slice.angle > Math.PI ? 1 : 0;
      path = `M ${cx},${cy} L ${x1},${y1} A ${r},${r} 0 ${largeArc},1 ${x2},${y2} Z`;
    }
    const stroke = isMine ? "#ea580c" : "#ffffff";
    const strokeWidth = isMine ? 3 : 1;
    pathsHtml += `<path d="${path}" fill="${PIE_COLORS[slice.score]}" stroke="${stroke}" stroke-width="${strokeWidth}" />`;
  }

  const mySlice = hasPersonalMarker ? slices.find((s) => s.score === Number(myScore)) : null;
  let mineHtml = "";
  if (mySlice) {
    const cAng = (mySlice.startAngle + mySlice.endAngle) / 2;
    const tipR = r;
    const labelR = r + (opts.compact ? 12 : 16);
    const tipX = cx + tipR * Math.cos(cAng);
    const tipY = cy + tipR * Math.sin(cAng);
    const labelX = cx + labelR * Math.cos(cAng);
    const labelY = cy + labelR * Math.sin(cAng);
    const labelRadius = opts.compact ? 9 : 11;
    const fontSize = opts.compact ? 8 : 9.5;
    mineHtml = `
      <line x1="${tipX}" y1="${tipY}" x2="${labelX}" y2="${labelY}"
            stroke="#ea580c" stroke-width="2" />
      <circle cx="${labelX}" cy="${labelY}" r="${labelRadius}" fill="#ea580c" stroke="white" stroke-width="1.5" />
      <text x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="central"
            fill="white" font-size="${opts.compact ? 6.8 : 7.2}" font-weight="900">当前</text>
    `;
  }

  return `
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      ${pathsHtml}
      ${mineHtml}
    </svg>
  `;
}

function renderPieChart(questionKey, myScore) {
  const samples = getCombinedQuestionnaireSamples();
  const counts = getQuestionCounts(questionKey, samples);
  const total = samples.length || 1;
  const hasPersonalMarker = myScore !== null && myScore !== undefined && myScore !== "" && Number.isFinite(Number(myScore));
  const svg = buildPieSvg(counts, myScore, { size: 200, r: 70 });

  return `
    <div class="pie-wrap">
      <div class="pie-chart-svg">${svg}</div>
      <div class="pie-legend">
        ${[0, 1, 2, 3, 4]
          .map((score) => {
            const count = counts[score];
            const percent = ((count / total) * 100).toFixed(1);
            const isMine = hasPersonalMarker && score === Number(myScore);
            return `
              <div class="legend-item${isMine ? " is-mine" : ""}">
                <span class="legend-color" style="background:${PIE_COLORS[score]}"></span>
                <span>${escapeHtml(getQuestionScoreLabel(questionKey, score, true))}${isMine ? "（当前样本）" : ""}</span>
                <span>${count}人 / ${percent}%</span>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderQuestionCharts(sample) {
  if (!questionChartPanel) return;

  const groupId = getCurrentGroupId();
  if (!groupId) {
    questionChartPanel.innerHTML = v320EmptyState({
      emoji: "📊", title: "请先选择组号", hint: "选好组号后，本组抽中指标的单题分布图会自动显示在这里。", jumpN: 2,
    });
    return;
  }

  if (!isLotteryUnlocked()) {
    questionChartPanel.innerHTML = v320EmptyState({
      emoji: "?", title: "请先完成指标抽签", hint: "第 4 步会展示本组抽中指标所含题目的分布。为避免提前泄漏，请先在第 3 步摸牌并确认。", jumpN: 3,
    });
    return;
  }

  const assignedIndexKey = getAssignedIndexKeyForCurrentGroup();
  const variableConfig = getVariableConfig(assignedIndexKey);
  const mode = chartModeSelect.value;
  const questionKeys = variableConfig.questions;
  const hasPersonalMarker = !!sample;

  questionChartPanel.innerHTML = `
    <div class="analysis-summary">
      <strong>当前单题分布来源：</strong>本组抽中指标 ${variableConfig.code} · ${escapeHtml(variableConfig.name)}<br>
      <strong>展示说明：</strong>${hasPersonalMarker ? "已选择匿名编码，图中橙色标记表示该样本所在选项。" : "未选择匿名编码，当前仅展示全部教学样本的合并总体分布。"}<br>
      <strong>注意：</strong>本模块始终展示本组抽中指标所包含题目，不受第 5 步分析变量选择影响。
    </div>
    ${questionKeys
      .map((questionKey) => {
        const myScore = sample ? Number(sample[questionKey]) : null;
        const questionLabel = DATA.questionLabels[questionKey];

        let chartHtml = "";
        if (mode === "bar") {
          chartHtml = `<div class="chart-layout single">${renderBarChart(questionKey, myScore)}</div>`;
        } else if (mode === "pie") {
          chartHtml = `<div class="chart-layout single">${renderPieChart(questionKey, myScore)}</div>`;
        } else {
          chartHtml = `
            <div class="chart-layout">
              ${renderBarChart(questionKey, myScore)}
              ${renderPieChart(questionKey, myScore)}
            </div>
          `;
        }

        return `
          <div class="question-card">
            <div class="question-header">
              <h3 class="question-title">${questionKey}：${escapeHtml(questionLabel)}</h3>
              <div class="my-score-badge">${hasPersonalMarker ? `当前样本：${escapeHtml(getQuestionScoreLabel(questionKey, myScore, true))}` : "小组层面分析"}</div>
            </div>
            ${chartHtml}
            <div class="chart-note">
              说明：本图基于全部教学批次合并后的 ${getCombinedQuestionnaireSamples().length} 份样本单题赋分。A–E 选项已按问卷原始答案显示，括号内数值为统计编码。
            </div>
          </div>
        `;
      })
      .join("")}
  `;
}

/* ============================================================================
 *  指数高低分 × 胶图：堆叠图、列联表、面板
 * ============================================================================ */

function renderStackedChart(results) {
  const maxPositive = Math.max(...results.map((item) => item.positiveTotal), 1);

  return `
    <div class="stacked-chart-wrap">
      <h3 class="stacked-chart-title">5 个目标菌的阳性检出构成（已排除 16S 内参）</h3>
      <div class="stacked-chart">
        ${results
          .map((item) => {
            const highWidth = (item.highPositive / maxPositive) * 100;
            const lowWidth = (item.lowPositive / maxPositive) * 100;
            return `
              <div class="stack-row">
                <div class="stack-label">${getGelLabelHtml(item.gelKey)}</div>
                <div class="stack-bar">
                  <div class="stack-segment high" style="width:${highWidth}%">
                    ${item.highPositive > 0 ? item.highPositive : ""}
                  </div>
                  <div class="stack-segment low" style="width:${lowWidth}%">
                    ${item.lowPositive > 0 ? item.lowPositive : ""}
                  </div>
                </div>
                <div class="stack-p">${formatStatCompact(item)}</div>
              </div>
            `;
          })
          .join("")}
      </div>
      <div class="stack-legend">
        <span class="legend-chip">
          <span class="legend-dot high"></span>
          高评分组阳性人数
        </span>
        <span class="legend-chip">
          <span class="legend-dot low"></span>
          低评分组阳性人数
        </span>
        <span class="legend-chip"><em>* 表示 P &lt; 0.05</em></span>
      </div>
    </div>
  `;
}

function renderContingencyCards(results) {
  return `
    <div class="contingency-grid">
      ${results
        .map((item) => {
          return `
            <div class="contingency-card${item.significant ? " has-sig" : ""}">
              <h3>${getGelLabelHtml(item.gelKey)}</h3>
              <div class="stats-line">
                <strong>预期片段：</strong>${item.gelConfig.expectedBp} bp<br>
                <strong>统计方法：</strong>${item.method}<br>
                <span class="stat-result-line ${item.significant ? "stat-sig" : "stat-ns"}">
                  ${formatStatBadge(item)}
                </span>
              </div>
              <table class="contingency-table">
                <thead>
                  <tr>
                    <th>分组</th>
                    <th>检出 +</th>
                    <th>未检出 −</th>
                    <th>合计</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>高评分组</td>
                    <td>${item.highPositive}</td>
                    <td>${item.highNegative}</td>
                    <td>${item.highTotal}</td>
                  </tr>
                  <tr>
                    <td>低评分组</td>
                    <td>${item.lowPositive}</td>
                    <td>${item.lowNegative}</td>
                    <td>${item.lowTotal}</td>
                  </tr>
                  <tr>
                    <td>合计</td>
                    <td>${item.positiveTotal}</td>
                    <td>${item.negativeTotal}</td>
                    <td>${item.totalSampleCount}</td>
                  </tr>
                </tbody>
              </table>
              <p class="contingency-frequency-note">
                观察频数最小值：${Math.min(...item.observed)}；
                理论频数（高+ / 高− / 低+ / 低−）：
                ${item.expected.map((value) => value.toFixed(2)).join(" / ")}。
              </p>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderAssociationPanel(sample) {
  if (!associationPanel) return;

  const groupId = getCurrentGroupId();
  if (!groupId) {
    associationPanel.innerHTML = v320EmptyState({
      emoji: "🔬", title: "请先选择组号", hint: "选好组号后，可在此进行关联分析并锁定海报分析变量。", jumpN: 2,
    });
    updatePosterVariableLockUI();
    return;
  }

  if (!getCombinedAssociationSamples().length) {
    associationPanel.innerHTML = v320EmptyState({
      emoji: "🔬",
      title: "暂无可分析胶图矩阵",
      hint: "当前尚无完整胶图 0/1 矩阵样本，暂不能完成全部教学样本的合并关联分析。",
      jumpN: 6,
    });
    updatePosterVariableLockUI();
    return;
  }

  if (!isLotteryUnlocked()) {
    associationPanel.innerHTML = v320EmptyState({
      emoji: "?", title: "抽签后再开始分析", hint: "当前分析变量和关联结果会暴露指标信息。请先完成第 3 步摸牌揭晓，再进入本模块。", jumpN: 3,
    });
    updatePosterVariableLockUI();
    return;
  }

  const variableKey = getSelectedAnalysisVariableKey();
  const variableConfig = getVariableConfig(variableKey);
  const results = analyzeVariableGelAssociation(variableKey);
  const first = results[0];

  let imbalanceNote = "";
  if (first?.isWeakGrouping) {
    imbalanceNote = `
      <div class="imbalance-note">
        提示：当前变量取值过于集中或中位数并列样本较多。
        高低评分组人数已按固定随机种子保持均衡，下方 2×2 结果仍建议作为描述性和教学探索展示。
      </div>
    `;
  }
  const zeroMedianNote = Number(first?.medianValue) === 0
    ? `<div class="imbalance-note">该变量中位数为 0，表示至少一半样本在该指标上得分为 0；这通常见于低发生率或低症状负担变量，不代表计算错误。解释时应注意其探索性和分布集中问题。</div>`
    : "";

  associationPanel.innerHTML = `
    <div class="analysis-summary">
      <strong>当前分析变量：</strong>${variableConfig.code} · ${escapeHtml(variableConfig.name)}<br>
      <strong>变量类型：</strong>${variableConfig.type === "index" ? "综合指数" : "问卷单题"}<br>
      <strong>全部教学样本中位数：</strong>${first.medianValue}<br>
      <strong>分组规则：</strong>${escapeHtml(first.groupingNote)}<br>
      <strong>分组人数：</strong>高评分组 ${first.highTotal} 人，低评分组 ${first.lowTotal} 人。<br>
      <strong>${getAssociationMethodNote()}</strong>
    </div>

    ${imbalanceNote}
    ${zeroMedianNote}

    ${renderStackedChart(results)}

    ${renderContingencyCards(results)}

    <div class="interpretation-box">
      <strong>结果解释边界：</strong>
      本模块用于课程教学场景下的探索性关联分析。即使某一检测对象 P &lt; 0.05，也只能表述为“当前变量的高低分组与该胶图检出结果之间存在统计学关联线索”，不能表述为生活行为直接导致目标菌检出或消失。由于样本量较小，结果需结合质控逻辑和后续重复验证谨慎讨论。
    </div>
  `;

  updatePosterVariableLockUI();
}

/* ============================================================================
 *  胶图上传与本组 0/1 矩阵
 * ============================================================================ */

function getGroupSamples(groupId) {
  const ids = DATA.groups[groupId] || [];
  return ids.map((id) => getSampleById(id)).filter(Boolean);
}

function resetMatrixState() {
  matrixSubmitCount = 0;
  finalStudentMatrix = null;
  finalStudentMatrixGroupId = "";
  if (matrixValidationMessage) matrixValidationMessage.innerHTML = "";
}

function renderGelPreview(file) {
  if (!gelPreviewPanel) return;
  if (!file) {
    uploadedGelImageDataUrl = null;
    uploadedGelImageName = "";
    gelPreviewPanel.textContent = "尚未上传胶图。";
    return;
  }

  const reader = new FileReader();
  reader.onload = function handleLoad(event) {
    uploadedGelImageDataUrl = event.target.result;
    uploadedGelImageName = file.name;
    gelPreviewPanel.innerHTML = `
      <img src="${uploadedGelImageDataUrl}" alt="学生上传的胶图" />
      <div class="gel-image-meta">
        <strong>文件名：</strong>${escapeHtml(file.name)}<br>
        <strong>文件大小：</strong>${(file.size / 1024 / 1024).toFixed(2)} MB<br>
        <strong>说明：</strong>网站仅按原图展示，不自动识别条带。
      </div>
    `;
    // Persist image to IndexedDB so it survives localStorage quota limits
    const _idbKey = makeWeek4GelImageStorageKey();
    currentGelStorageKey = _idbKey;
    saveWeek4GelImageToDB(_idbKey, event.target.result).catch((err) => {
      console.warn("[ET] 胶图本地存储失败：", err);
    });
    updateJunjunGuide("matrix", { groupId: getCurrentGroupId(), sample: getCurrentSample(), hasGel: true });
    junjunGuideLastContext = "matrix";
    scheduleDraftSave();
  };
  reader.readAsDataURL(file);
}

function renderStoredGelPreview() {
  if (!gelPreviewPanel) return;
  if (!uploadedGelImageDataUrl) {
    renderGelPreview(null);
    return;
  }
  gelPreviewPanel.innerHTML = `
    <img src="${uploadedGelImageDataUrl}" alt="学生上传的胶图" />
    <div class="gel-image-meta">
      <strong>文件名：</strong>${escapeHtml(uploadedGelImageName || "已恢复的胶图")}<br>
      <strong>说明：</strong>已从本地工作区恢复图片；网站仅按原图展示，不自动识别条带。
    </div>
  `;
}

const MATRIX_CONTROL_ROWS = [
  { id: "__NTC__", label: "阴性对照", expected: 0 },
  { id: "__PC__", label: "阳性对照", expected: 1 },
];

function isMatrixControlId(sampleId) {
  return MATRIX_CONTROL_ROWS.some((row) => row.id === sampleId);
}

function getMatrixRowLabel(sampleId) {
  const control = MATRIX_CONTROL_ROWS.find((row) => row.id === sampleId);
  return control ? control.label : sampleId;
}

function getVerifiedMatrixValue(sampleId, gelKey) {
  if (!currentClassHasGelMatrix()) return null;
  const control = MATRIX_CONTROL_ROWS.find((row) => row.id === sampleId);
  if (control) return control.expected;
  const verifiedSample = getSampleById(sampleId);
  return Number(verifiedSample?.[gelKey]);
}

function getMatrixRows(groupId) {
  const sampleRows = getGroupSamples(groupId).map((sample) => ({
    id: sample.id,
    label: sample.id,
    sample,
  }));
  return [...MATRIX_CONTROL_ROWS.map((row) => ({ ...row, sample: null })), ...sampleRows];
}

function updateMatrixSelectVisual(select, flash = false) {
  if (!select) return;
  const td = select.closest("td");
  const value = select.value;
  select.dataset.matrixValue = value || "empty";
  if (td) {
    td.dataset.matrixValue = value || "empty";
    if (flash) {
      const previous = select.dataset.lastValue || "";
      const flashClass = previous && previous !== value ? "matrix-cell-flash-change" : "matrix-cell-flash-record";
      td.classList.remove("matrix-cell-flash-record", "matrix-cell-flash-change");
      void td.offsetWidth;
      td.classList.add(flashClass);
      setTimeout(() => {
        td.classList.remove("matrix-cell-flash-record", "matrix-cell-flash-change");
      }, 520);
    }
  }
  select.dataset.lastValue = value || "";
}

function markFirstMatrixSelectGuide() {
  const first = document.querySelector(".matrix-select");
  if (!first) return;
  first.classList.add("matrix-start-guide");
  setTimeout(() => first.classList.remove("matrix-start-guide"), 1400);
}

function renderGroupMatrixPanel(sample, options = {}) {
  if (!groupMatrixPanel) return;

  const groupId = getCurrentGroupId();
  if (!groupId) {
    matrixPanelGroupId = "";
    groupMatrixPanel.innerHTML = v320EmptyState({
      emoji: "🧬", title: "请先选择组号", hint: "选好组号后，胶图 0/1 矩阵会在此展示供填写和提交。", jumpN: 2,
    });
    return;
  }

  if (!currentClassHasGelMatrix()) {
    matrixPanelGroupId = "";
    resetMatrixState();
    groupMatrixPanel.innerHTML = v320EmptyState({
      emoji: "🧬",
      title: "胶图矩阵待导入",
      hint: getMissingGelMatrixMessage(),
      jumpN: 6,
    });
    return;
  }

  if (options.reset) resetMatrixState();

  const currentDraft =
    matrixPanelGroupId === groupId && !options.reset
      ? collectStudentMatrixSafe()
      : null;
  const restoredMatrix =
    finalStudentMatrix && finalStudentMatrixGroupId === groupId
      ? finalStudentMatrix
      : currentDraft;

  const matrixRows = getMatrixRows(groupId);
  const currentSampleId = sample?.id || "";
  const gelKeys = getGelTargetKeys();

  groupMatrixPanel.innerHTML = `
    <div class="matrix-card">
      <h3>第 ${groupId} 组 0/1 胶图判读矩阵</h3>
      <p class="matrix-help">
        请同时填写阴性对照、阳性对照和本组样本。阴性对照理论上应全部为 0；阳性对照理论上应全部为 1。样本行依据实际胶图条带判读填写。
      </p>
      <div class="matrix-scroll">
        <table class="group-matrix-table">
          <thead>
            <tr>
              <th>行别 / 编码</th>
              ${gelKeys.map((key) => `<th>${getGelLabelHtml(key)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${matrixRows
              .map((row) => {
                const isCurrent = row.id === currentSampleId;
                const rowClass = `${isCurrent ? "current-student-row " : ""}${isMatrixControlId(row.id) ? "control-row" : ""}`.trim();
                return `
                  <tr${rowClass ? ` class="${rowClass}"` : ""}>
                    <td>${escapeHtml(row.label)}</td>
                    ${gelKeys
                      .map((key) => {
                        return `
                          <td>
                            <select
                              class="matrix-select"
                              data-sample-id="${row.id}"
                              data-gel-key="${key}"
                            >
                              <option value="">请选择</option>
                              <option value="1">1：检出</option>
                              <option value="0">0：未检出</option>
                            </select>
                          </td>
                        `;
                      })
                      .join("")}
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="matrix-actions">
        <button id="submitMatrixButton" class="btn primary" type="button">
          第一次提交并校验
        </button>
        <button id="resetMatrixButton" class="btn secondary" type="button">
          清空重填
        </button>
      </div>

      <div class="final-matrix-note">
        说明：学生填写的 0/1 判断将作为本组实验结果展示在海报对应位置。为保持全部教学样本合并统计分析口径一致，第 5 步的数据分析仍以教师核对数据为准；两者用途不同，互不影响。
      </div>
    </div>
  `;

  document.getElementById("submitMatrixButton").addEventListener("click", handleMatrixSubmit);
  document.getElementById("resetMatrixButton").addEventListener("click", () => {
    resetMatrixState();
    renderGroupMatrixPanel(getCurrentSample(), { reset: true });
    scheduleDraftSave();
  });

  document.querySelectorAll(".matrix-select").forEach((sel) => {
    updateMatrixSelectVisual(sel, false);
    sel.addEventListener("change", () => {
      updateMatrixSelectVisual(sel, true);
      scheduleDraftSave();
    });
  });
  matrixPanelGroupId = groupId;

  if (restoredMatrix) {
    applyMatrixValuesToControls(restoredMatrix);
  }

  const submitButton = document.getElementById("submitMatrixButton");
  if (finalStudentMatrix && finalStudentMatrixGroupId === groupId && isMatrixComplete(finalStudentMatrix)) {
    const diffs = compareWithVerifiedMatrix(finalStudentMatrix);
    const isFinalConfirmed = matrixSubmitCount > 1 || diffs.length === 0;
    if (submitButton) {
      submitButton.textContent = isFinalConfirmed ? "矩阵已确认" : "第二次提交并确认最终矩阵";
      submitButton.disabled = isFinalConfirmed;
    }
    if (isFinalConfirmed) {
      renderMatrixMessage(
        "info",
        `<strong>已恢复本组矩阵确认状态。</strong><br>
         如需重新校验，请点击“清空重填”。`
      );
    }
  }
  markFirstMatrixSelectGuide();
}

function collectStudentMatrix() {
  const selects = Array.from(document.querySelectorAll(".matrix-select"));
  const matrix = {};
  const missing = [];

  selects.forEach((select) => {
    const sampleId = select.dataset.sampleId;
    const gelKey = select.dataset.gelKey;
    const value = select.value;
    if (!matrix[sampleId]) matrix[sampleId] = {};
    if (value === "") {
      missing.push({ sampleId, gelKey });
      matrix[sampleId][gelKey] = null;
    } else {
      matrix[sampleId][gelKey] = Number(value);
    }
  });

  return { matrix, missing };
}

function compareWithVerifiedMatrix(studentMatrix) {
  if (!currentClassHasGelMatrix()) return [];
  const diffs = [];
  Object.keys(studentMatrix).forEach((sampleId) => {
    getGelTargetKeys().forEach((gelKey) => {
      const studentValue = studentMatrix[sampleId][gelKey];
      const verifiedValue = getVerifiedMatrixValue(sampleId, gelKey);
      if (studentValue !== verifiedValue) {
        diffs.push({
          sampleId,
          gelKey,
          targetName: getGelPlainLabel(gelKey),
          rowLabel: getMatrixRowLabel(sampleId),
          studentValue,
          verifiedValue,
        });
      }
    });
  });
  return diffs;
}

function clearMatrixDiffHighlights() {
  document.querySelectorAll(".matrix-select.diff-cell").forEach((select) => {
    select.classList.remove("diff-cell");
  });
}

function highlightMatrixDiffs(diffs) {
  clearMatrixDiffHighlights();
  let firstDiffSelect = null;
  diffs.forEach((diff) => {
    const selector = `.matrix-select[data-sample-id="${diff.sampleId}"][data-gel-key="${diff.gelKey}"]`;
    const select = document.querySelector(selector);
    if (select) {
      select.classList.add("diff-cell");
      if (!firstDiffSelect) firstDiffSelect = select;
    }
  });
  if (firstDiffSelect) {
    firstDiffSelect.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }
}

function renderMatrixMessage(type, html) {
  if (!matrixValidationMessage) return;
  matrixValidationMessage.innerHTML = `<div class="validation-box ${type}">${html}</div>`;
}

/**
 * 完成最终矩阵确认（第二次提交的最终落库步骤）
 * 抽出为独立函数，便于在不同弹框分支后统一调用
 */
function _finalizeMatrixSubmit() {
  const submitButton = document.getElementById("submitMatrixButton");
  renderMatrixMessage(
    "info",
    `<strong>最终矩阵已确认。</strong><br>
     这是第二次提交，网站不再进行校验。后续海报将使用当前填写的本组 0/1 矩阵。`
  );
  if (submitButton) {
    submitButton.textContent = "最终矩阵已确认";
    submitButton.disabled = true;
  }
  updateJunjunGuide("matrix", { groupId: getCurrentGroupId(), sample: getCurrentSample(), matrixReady: true });
  junjunGuideLastContext = "matrix";
  scheduleDraftSave();
}

async function handleMatrixSubmit() {
  clearMatrixDiffHighlights();
  const { matrix, missing } = collectStudentMatrix();

  if (missing.length > 0) {
    renderMatrixMessage(
      "warn",
      `<strong>还有 ${missing.length} 个格子没有填写。</strong><br>
       请把阴性对照、阳性对照、本组所有样本和所有检测对象都选择为 0 或 1 后再提交。`
    );
    return;
  }

  // 注意：matrixSubmitCount 与 finalStudentMatrix 的赋值时机
  // - 第一次提交：立即赋值（保留 v3.7 行为）
  // - 第二次提交：放到弹框确认通过后才赋值，避免学生取消后状态被污染
  const submitButton = document.getElementById("submitMatrixButton");

  // === 第一次提交分支：行为完全保留 v3.7 ===
  if (matrixSubmitCount === 0) {
    matrixSubmitCount = 1;
    finalStudentMatrix = matrix;
    finalStudentMatrixGroupId = getCurrentGroupId();
    scheduleDraftSave();

    const diffs = compareWithVerifiedMatrix(matrix);
    if (diffs.length > 0) highlightMatrixDiffs(diffs);

    if (diffs.length === 0) {
      renderMatrixMessage(
        "ok",
        `<strong>本组 0/1 矩阵已确认。</strong><br>
         学生填写的结果与教师核实过的胶图结果完全一致。后续海报将使用当前填写矩阵。`
      );
      if (submitButton) {
        submitButton.textContent = "矩阵已确认";
        submitButton.disabled = true;
      }
      updateJunjunGuide("matrix", { groupId: getCurrentGroupId(), sample: getCurrentSample(), matrixReady: true });
      junjunGuideLastContext = "matrix";
      return;
    }

    renderMatrixMessage(
      "warn",
      `<strong>发现 ${diffs.length} 处与教师核实数据不一致。</strong><br>
       请根据胶图重新检查。可修改一次；若坚持自己的判断，也可以第二次提交，第二次提交后不再校验。
       <ul class="diff-list">
         ${diffs
           .map((diff) => {
             return `<li>${escapeHtml(diff.rowLabel || diff.sampleId)} · ${escapeHtml(diff.targetName)}：学生填写 ${diff.studentValue}，教师核实数据为 ${diff.verifiedValue}</li>`;
           })
           .join("")}
       </ul>`
    );
    if (submitButton) submitButton.textContent = "第二次提交并确认最终矩阵";
    return;
  }

  // === 第二次（含以后）提交分支：v3.8 新增双层确认 ===

  // 计算两个独立条件
  const diffsNow = compareWithVerifiedMatrix(matrix);
  const stillHasDiff = diffsNow.length > 0;
  const noSampleCode = !getCurrentSample();   // 当前没选匿名编码 → 小组名义提交

  // 守卫 1：仍与核对数据不一致 → 弹差异确认框
  if (stillHasDiff) {
    const okDiff = await showConfirmModal({
      title: "提交结果与核对数据仍不一致",
      body: `
        <p>当前提交的本组 0/1 矩阵中，仍有 <strong>${diffsNow.length}</strong> 处与教师核对数据不一致。</p>
        <p>第二次提交后网站将不再校验，<strong>当前填写结果将作为最终矩阵进入海报</strong>。</p>
        <div class="modal-note">
          请确认学生已根据胶图反复核查；若坚持当前判断，可点击"确认提交"。
        </div>
      `,
      okText: "确认提交",
      cancelText: "暂不提交",
    });
    if (!okDiff) {
      // 用户取消 → 整个二次提交流程中止；matrixSubmitCount 不增加，海报状态不变
      renderMatrixMessage(
        "info",
        `已取消本次提交。学生可继续修改矩阵；本组矩阵尚未进入最终海报。`
      );
      return;
    }
  }

  // 守卫 2：未选匿名编码 → 弹小组共同核对提示
  if (noSampleCode) {
    const okGroup = await showConfirmModal({
      title: "小组名义提交，请确认共同核对",
      body: `
        <p>当前未选择匿名编码，本次提交将以<strong>小组名义</strong>完成最终矩阵确认。</p>
        <p>建议小组 4 位成员共同核对胶图判读结果后再提交，以确保本组实验结果在海报中的准确性。</p>
        <div class="modal-note">
          点击"确认提交"后，矩阵将作为最终结果进入海报，不再进行修改。
        </div>
      `,
      okText: "已共同核对，确认提交",
      cancelText: "暂不提交",
    });
    if (!okGroup) {
      renderMatrixMessage(
        "info",
        `已取消本次提交。学生可继续修改矩阵；本组矩阵尚未进入最终海报。`
      );
      return;
    }
  }

  // 所有守卫通过 → 真正落库
  matrixSubmitCount += 1;
  finalStudentMatrix = matrix;
  finalStudentMatrixGroupId = getCurrentGroupId();
  _finalizeMatrixSubmit();
}

function updateGelInterpretationCounter() {
  if (!gelInterpretation || !gelInterpretationCounter) return;
  gelInterpretationCounter.textContent = `${gelInterpretation.value.length} / 90`;
}

function updateStudentConclusionCounter() {
  if (!studentConclusion || !studentConclusionCounter) return;
  studentConclusionCounter.textContent = `${studentConclusion.value.length} / 120`;
}


/* ============================================================================
 *  海报渲染
 * ============================================================================ */

function getBasicPosterInfo(sample) {
  const groupId = getCurrentGroupId() || sample?.group || "";
  const sampleId = sample?.id || sampleSelect?.value || "";
  const rawMembers = memberNamesInput?.value.trim() || "";
  const hideMembers = !!hideMemberNamesInput?.checked;
  const memberRank = memberRankSelect?.value || "";

  let memberNames = rawMembers || `第 ${groupId || "未选择"} 组成员`;
  if (hideMembers) memberNames = `第 ${groupId || "未选择"} 组成员`;

  return {
    className: getCurrentClassId(),
    groupId,
    sampleId,
    memberRank,
    memberNames,
    title:
      posterTitleInput?.value.trim() ||
      "口腔生态暴露变量与 PCR 胶图检出特征的探索性分析",
  };
}

function getPosterMatrixOrNull() {
  if (!currentClassHasGelMatrix()) return null;
  return finalStudentMatrix && finalStudentMatrixGroupId === getCurrentGroupId()
    ? finalStudentMatrix
    : null;
}

function renderPosterGelImage() {
  if (!uploadedGelImageDataUrl) {
    return `
      <div class="poster-placeholder poster-gel-placeholder">
        尚未上传胶图。海报最终版建议上传本组 PNG/JPG 胶图。
      </div>
    `;
  }
  return `<img class="poster-gel-image" src="${uploadedGelImageDataUrl}" alt="本组上传胶图" />`;
}

function getPosterMatrixShortName(key) {
  const names = {
    gel_16S: "16S",
    gel_Ss: "<em>S.s</em>",
    gel_N: "<em>Nei.</em>",
    gel_R: "<em>Rot.</em>",
    gel_Sm: "<em>S.m</em>",
    gel_Pg: "<em>P.g</em>",
  };

  return names[key] || (key === "gel_16S"
    ? escapeHtml(DATA.gelTargets[key]?.displayName || key)
    : `<em>${escapeHtml(DATA.gelTargets[key]?.displayName || key)}</em>`);
}

function renderPosterMatrix(matrix, currentSampleId) {
  if (!currentClassHasGelMatrix()) {
    return `
      <div class="poster-placeholder poster-matrix-placeholder">
        ${getMissingGelMatrixMessage()}
      </div>
    `;
  }

  if (!matrix) {
    return `
      <div class="poster-placeholder poster-matrix-placeholder">
        尚未确认本组 0/1 矩阵。请先在第 6 步完成矩阵提交。
      </div>
    `;
  }

  const sampleIds = Object.keys(matrix);
  const gelKeys = getGelTargetKeys();

  return `
    <div class="poster-matrix-fit">
      <table class="poster-matrix-table compact">
        <thead>
          <tr>
            <th>行别</th>
            ${gelKeys
              .map((key) => {
                return `
                  <th title="${DATA.gelTargets[key].displayName}">
                    ${getPosterMatrixShortName(key)}
                  </th>
                `;
              })
              .join("")}
          </tr>
        </thead>
        <tbody>
          ${sampleIds
            .map((sampleId) => {
              const isCurrent = currentSampleId && sampleId === currentSampleId;
              const isControl = isMatrixControlId(sampleId);
              return `
                <tr class="${isCurrent ? "poster-current-sample-row" : ""} ${isControl ? "poster-control-row" : ""}">
                  <td>${escapeHtml(getMatrixRowLabel(sampleId))}</td>
                  ${gelKeys
                    .map((key) => `<td>${matrix[sampleId][key]}</td>`)
                    .join("")}
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}
function renderPosterIndexVisual(sample, variableKey) {
  const variableConfig = getVariableConfig(variableKey);
  const questionList = variableConfig.questions
    .map((q) => `${q} ${DATA.questionLabels[q]}`)
    .join("；");

  return `
    <div class="poster-index-summary">
      <div class="poster-index-main">
        <span>本组抽中指标</span>
        <strong>${variableConfig.code} · ${escapeHtml(variableConfig.name)}</strong>
        <small>${escapeHtml(variableConfig.fullName)}</small>
      </div>
      <div class="poster-index-desc">
        <strong>构成题目：</strong>${escapeHtml(questionList)}<br>
        <strong>指标解释：</strong>${escapeHtml(variableConfig.interpretation)}
      </div>
    </div>
  `;
}

function renderPosterMiniBar(questionKey, myScore) {
  const counts = getQuestionCounts(questionKey);
  const maxCount = Math.max(...Object.values(counts), 1);
  const hasPersonalMarker = myScore !== null && myScore !== undefined && myScore !== "" && Number.isFinite(Number(myScore));

  return `
    <div class="poster-mini-bar">
      ${[0, 1, 2, 3, 4]
        .map((score) => {
          const isMine = hasPersonalMarker && score === Number(myScore);
          const label = truncateText(getQuestionScoreLabel(questionKey, score, true), 10);
          return `
            <div class="poster-mini-row">
              <span title="${escapeHtml(getQuestionScoreLabel(questionKey, score))}">${escapeHtml(label)}</span>
              <div class="poster-mini-track">
                <div class="poster-mini-fill${isMine ? " is-mine" : ""}" style="width:${(counts[score] / maxCount) * 100}%"></div>
              </div>
              <em>${counts[score]}</em>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderPosterPieLegend(questionKey, myScore) {
  const samples = getCombinedQuestionnaireSamples();
  const counts = getQuestionCounts(questionKey, samples);
  const total = samples.length || 1;
  const hasPersonalMarker =
    myScore !== null &&
    myScore !== undefined &&
    myScore !== "" &&
    Number.isFinite(Number(myScore));

  return `
    <div class="poster-pie-legend">
      ${[0, 1, 2, 3, 4]
        .map((score) => {
          const count = counts[score];
          const percent = total > 0 ? ((count / total) * 100).toFixed(0) : "0";
          const isMine = hasPersonalMarker && score === Number(myScore);
          const label = truncateText(getQuestionScoreLabel(questionKey, score, true), 9);

          return `
            <div class="poster-pie-legend-item${isMine ? " is-mine" : ""}" title="${escapeHtml(getQuestionScoreLabel(questionKey, score))}">
              <span class="poster-pie-legend-color" style="background:${PIE_COLORS[score]}"></span>
              <span class="poster-pie-legend-label">${escapeHtml(label)}</span>
              <span class="poster-pie-legend-count">${count}人</span>
              <span class="poster-pie-legend-percent">${percent}%</span>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderPosterMiniPie(questionKey, myScore, withLegend = false) {
  const counts = getQuestionCounts(questionKey);
  const pieHtml = `
    <div class="poster-mini-pie">
      ${buildPieSvg(counts, myScore, { size: 120, r: 42, compact: true })}
    </div>
  `;

  if (!withLegend) return pieHtml;

  return `
    <div class="poster-mini-pie-with-legend">
      ${pieHtml}
      ${renderPosterPieLegend(questionKey, myScore)}
    </div>
  `;
}

function renderPosterQuestionVisuals(sample, variableKey, mode) {
  const variableConfig = getVariableConfig(variableKey);
  const questionKeys = variableConfig.questions;
  const countClass = `count-${questionKeys.length}`;
  const modeClass = `mode-${mode}`;

  return `
    <div class="poster-question-visual-grid ${countClass} ${modeClass}">
      ${questionKeys
        .map((questionKey) => {
          const myScore = sample ? Number(sample[questionKey]) : null;
          let visual = "";
          if (mode === "bar") {
            visual = renderPosterMiniBar(questionKey, myScore);
          } else if (mode === "pie") {
            visual = renderPosterMiniPie(questionKey, myScore, true);
          } else {
            visual = `
              <div class="poster-mini-dual">
                ${renderPosterMiniBar(questionKey, myScore)}
                ${renderPosterMiniPie(questionKey, myScore)}
              </div>
            `;
          }

          return `
            <div class="poster-question-visual-card">
              <div class="poster-question-visual-title">
                ${questionKey}：${escapeHtml(DATA.questionLabels[questionKey])}
              </div>
              ${visual}
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}


function renderPosterAssociationMiniTables(results) {
  return `
    <div class="poster-contingency-mini-grid">
      ${results
        .map((item) => {
          return `
            <table class="poster-contingency-mini-table">
              <thead>
                <tr>
                  <th colspan="4">${getGelLabelHtml(item.gelKey)}&ensp;${formatStatCompact(item)}</th>
                </tr>
                <tr>
                  <th>分组</th>
                  <th>+</th>
                  <th>−</th>
                  <th>合计</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>高</td>
                  <td>${item.highPositive}</td>
                  <td>${item.highNegative}</td>
                  <td>${item.highTotal}</td>
                </tr>
                <tr>
                  <td>低</td>
                  <td>${item.lowPositive}</td>
                  <td>${item.lowNegative}</td>
                  <td>${item.lowTotal}</td>
                </tr>
              </tbody>
            </table>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderPosterAssociationVisual(variableKey) {
  if (!getCombinedAssociationSamples().length) {
    return `
      <div class="poster-placeholder">
        暂无可用于关联分析的完整胶图结果。
      </div>
    `;
  }
  const results = analyzeVariableGelAssociation(variableKey);
  if (!results.length) {
    return `
      <div class="poster-placeholder">
        暂无可用于关联分析的胶图结果。
      </div>
    `;
  }
  const maxPositive = Math.max(...results.map((item) => item.positiveTotal), 1);
  const first = results[0];

  const stacked = `
    <div class="poster-association-combo">
      <div class="poster-association-rule">
        分组规则：${escapeHtml(first.groupingNote)}
      </div>
      <div class="poster-association-visual">
        ${results
          .map((item) => {
            const highWidth = (item.highPositive / maxPositive) * 100;
            const lowWidth = (item.lowPositive / maxPositive) * 100;
            return `
              <div class="poster-association-row">
                <div class="poster-association-label">
                  <strong>${getGelLabelHtml(item.gelKey)}</strong>
                  <span class="poster-stat-compact">${formatStatCompact(item)}</span>
                </div>
                <div class="poster-association-bar" title="高评分组阳性 ${item.highPositive}；低评分组阳性 ${item.lowPositive}">
                  <div class="poster-association-seg poster-association-high" style="width:${highWidth}%"></div>
                  <div class="poster-association-seg poster-association-low" style="width:${lowWidth}%"></div>
                </div>
                <div class="poster-association-small">
                  高${item.highPositive}/${item.highTotal} 低${item.lowPositive}/${item.lowTotal}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
      <div class="poster-association-legend">
        蓝：高评分组阳性；橙：低评分组阳性；* 表示 P&lt;0.05。
      </div>
      <div class="poster-association-legend">
        ${getAssociationMethodNote()}
      </div>
      ${first?.isWeakGrouping ? `<div class="poster-association-warning">提示：当前变量存在较多并列值，分组仅作教学探索展示。</div>` : ""}
    </div>
  `;

  return `
    <div class="poster-association-combo">
      ${stacked}
      ${renderPosterAssociationMiniTables(results)}
    </div>
  `;
}

function renderPosterPreview() {
  if (!posterPreviewPanel) return;

  const groupId = getCurrentGroupId();
  if (!groupId) {
    posterPreviewPanel.innerHTML = `
      <div class="poster-placeholder">
        请先选择组号。匿名编码为可选项；若未选择匿名编码，海报将以小组层面结果为主。
      </div>
    `;
    return;
  }

  if (!isLotteryUnlocked()) {
    posterPreviewPanel.innerHTML = `
      <div class="poster-placeholder">
        请先完成第 3 步摸牌揭晓。本页会在抽签确认后再生成包含指标、单题分布和关联分析的海报。
      </div>
    `;
    return;
  }

  const sample = getCurrentSample();
  const matrix = getPosterMatrixOrNull();
  const info = getBasicPosterInfo(sample);
  const assignedIndexKey = getAssignedIndexKeyForCurrentGroup();
  const posterAnalysisKey = getPosterAnalysisVariableKey();
  const assignedConfig = getVariableConfig(assignedIndexKey);
  const posterAnalysisConfig = getVariableConfig(posterAnalysisKey);
  const layoutValue = posterLayoutSelect?.value || "balanced-blue";
  const [layout, theme] = layoutValue.split("-");
  const chartMode = chartModeSelect?.value || "bar";
  const gelText = gelInterpretation?.value.trim() || "学生尚未填写胶图判读说明。";
  const conclusionText = studentConclusion?.value.trim() || "学生尚未填写结果与讨论。";
  // 数据文件带有 meta.dataNotice 时（例如合成示例数据），在海报页脚注明数据性质；真实数据没有这一行
  const dataNotice = getDataNotice();

  const metaItems = [
    `<span>${escapeHtml(info.className)}</span>`,
    `<span>第 ${escapeHtml(info.groupId)} 组</span>`,
    sample ? `<span>匿名编码：${escapeHtml(info.sampleId)}</span>` : `<span>小组层面分析</span>`,
    sample && info.memberRank ? `<span>组内序号：${escapeHtml(info.memberRank)}</span>` : "",
    `<span>小组成员：${escapeHtml(info.memberNames)}</span>`,
  ].filter(Boolean).join("");

  const analysisSourceNote = sample
    ? lockedPosterVariableKey
      ? `海报分析变量：${posterAnalysisConfig.code} · ${escapeHtml(posterAnalysisConfig.name)}（已由当前样本确认锁定）`
      : `海报分析变量：${assignedConfig.code} · ${escapeHtml(assignedConfig.name)}（尚未锁定，默认使用本组抽中指标）`
    : `海报分析变量：${assignedConfig.code} · ${escapeHtml(assignedConfig.name)}（未选择匿名编码，固定使用本组抽中指标）`;

  posterPreviewPanel.innerHTML = `
    <div class="poster-canvas theme-${theme}" id="posterCanvas">
      <div class="poster-header">
        <p class="poster-kicker">《ET创新实验》 · 人体口腔菌群特征探究</p>
        <h2 class="poster-title">${escapeHtml(info.title)}</h2>
        <div class="poster-meta">
          ${metaItems}
        </div>
      </div>

      <div class="poster-grid ${layout}">
        <section class="poster-section poster-gel-matrix-section">
          <h3>一、胶图结果判读</h3>
          <div class="poster-gel-matrix-layout">
            <div>
              ${renderPosterGelImage()}
              <p class="poster-text">${escapeHtml(gelText)}</p>
            </div>
            <div>
              ${renderPosterMatrix(matrix, sample?.id || "")}
              <p class="poster-small-note">
                说明：0/1 矩阵为学生最终确认的本组判读结果；阴性对照理论值为全 0，阳性对照理论值为全 1。
              </p>
            </div>
          </div>
        </section>

        <section class="poster-section poster-variable-section">
          <h3>二、本组抽中指标与单题分布</h3>
          ${renderPosterIndexVisual(sample, assignedIndexKey)}
          <div class="poster-question-mode-note">
            单题图展示方式：${chartMode === "bar" ? "条形图" : chartMode === "pie" ? "饼图" : "条形图 + 饼图"}；单题分布固定来源：${assignedConfig.code} · ${escapeHtml(assignedConfig.name)}
          </div>
          ${renderPosterQuestionVisuals(sample, assignedIndexKey, chartMode)}
        </section>

        <section class="poster-section poster-association-section">
          <h3>三、变量高低分组与胶图检出关联</h3>
          <div class="poster-analysis-note">${analysisSourceNote}</div>
          ${renderPosterAssociationVisual(posterAnalysisKey)}
        </section>

        <section class="poster-section poster-conclusion-section">
          <h3>四、结果与讨论</h3>
          <div class="poster-conclusion-box">${escapeHtml(conclusionText)}</div>
        </section>
      </div>

      <div class="poster-footer-note">
        本海报由《ET创新实验》课堂教学网页生成；结果仅用于课程教学与探索性分析。
      </div>
      ${dataNotice ? `<p class="poster-data-notice">${escapeHtml(dataNotice)}</p>` : ""}
    </div>
  `;
}

/* ============================================================================
 *  PDF / PNG 导出（使用 html2canvas + jsPDF）
 * ============================================================================ */

function buildExportFilename(extension) {
  const sample = getCurrentSample();
  const info = getBasicPosterInfo(sample);
  const safeClass = (info.className || "未知班级").replace(/[\\/:*?"<>|]/g, "_");
  const groupPart = info.groupId ? `第${info.groupId}组` : "未选组";
  const samplePart = info.sampleId || "小组层面";
  return `ET_Week4_海报_${safeClass}_${groupPart}_${samplePart}_${formatDateStamp()}.${extension}`;
}

async function renderPosterToCanvas() {
  const posterCanvas = document.getElementById("posterCanvas");
  if (!posterCanvas) {
    setExportStatus("请先点击\"生成 / 刷新海报预览\"，确认海报已经显示后再导出。", "warn");
    return null;
  }

  if (typeof window.html2canvas !== "function") {
    setExportStatus("html2canvas 未加载成功：PDF 会自动使用浏览器打印兜底；PNG 导出需要联网导图库。", "warn");
    return null;
  }

  const images = Array.from(posterCanvas.querySelectorAll("img"));
  await Promise.all(
    images.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener("load", resolve, { once: true });
        img.addEventListener("error", resolve, { once: true });
      });
    })
  );
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  setExportStatus("正在渲染完整海报…（首次导出可能需要 3-10 秒）", "info");

  posterCanvas.classList.add("is-exporting");
  const previousInlineWidth = posterCanvas.style.width;
  posterCanvas.style.width = `${Math.max(1122, posterCanvas.offsetWidth)}px`;
  await sleep(80);
  const renderWidth = Math.ceil(Math.max(posterCanvas.scrollWidth, posterCanvas.offsetWidth));
  const renderHeight = Math.ceil(Math.max(posterCanvas.scrollHeight, posterCanvas.offsetHeight));
  const exportScale = renderWidth * renderHeight > 1800000 ? 1.6 : 2;

  try {
    const canvas = await window.html2canvas(posterCanvas, {
      scale: exportScale,
      backgroundColor: "#ffffff",
      useCORS: true,
      allowTaint: true,
      logging: false,
      width: renderWidth,
      height: renderHeight,
      windowWidth: document.documentElement.scrollWidth,
      windowHeight: renderHeight,
      x: 0,
      y: 0,
      scrollX: -window.scrollX,
      scrollY: -window.scrollY,
    });

    return canvas;
  } finally {
    posterCanvas.style.width = previousInlineWidth;
    posterCanvas.classList.remove("is-exporting");
  }
}

function _printFallback() {
  const posterCanvas = document.getElementById("posterCanvas");
  if (!posterCanvas) {
    setExportStatus("请先点击「生成 / 刷新海报预览」，再尝试导出。", "warn");
    return;
  }
  setExportStatus(
    "导图库未加载成功，已改用浏览器打印兜底。\n" +
    "打印窗口打开后：① 方向选「横向」② 选「存储为 PDF / 另存为 PDF」",
    "warn"
  );
  window.print();
}
function exportPosterToPdfByPrintFallback() {
  const posterCanvas = document.getElementById("posterCanvas");

  if (!posterCanvas) {
    setExportStatus("请先点击“生成 / 刷新海报预览”，确认海报已经显示后再导出。", "warn");
    return;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    setExportStatus("浏览器阻止了打印窗口。请允许弹出窗口，或改用一键 PNG 导出。", "error");
    return;
  }

  const posterClone = posterCanvas.cloneNode(true);

  const printCss = `
    @page {
      size: A4 landscape;
      margin: 0;
    }

    html,
    body {
      margin: 0 !important;
      padding: 0 !important;
      width: 297mm !important;
      height: 210mm !important;
      overflow: visible !important;
      background: white !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    #printPage {
      position: relative;
      width: 1122px;
      height: 794px;
      overflow: hidden;
      background: white;
    }

    #printScaleBox {
      position: absolute;
      left: 0;
      top: 0;
      transform-origin: top left;
    }

    .poster-canvas {
      width: 1122px !important;
      min-height: 794px !important;
      height: auto !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 18px !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      overflow: visible !important;
      background: white !important;
      box-sizing: border-box !important;
    }

    .poster-header {
      padding-bottom: 8px !important;
      margin: -18px -18px 8px !important;
      padding: 14px 18px 10px !important;
      border-bottom-width: 2px !important;
      border-radius: 0 !important;
    }

    .poster-kicker {
      font-size: 10px !important;
      margin: 0 0 2px !important;
    }

    .poster-title {
      font-size: 20px !important;
      line-height: 1.15 !important;
      margin: 0 !important;
    }

    .poster-meta {
      margin-top: 5px !important;
      gap: 5px !important;
    }

    .poster-meta span {
      font-size: 9px !important;
      padding: 2px 6px !important;
    }

    .poster-grid {
      gap: 7px !important;
    }

    .poster-section {
      padding: 7px !important;
      border-radius: 8px !important;
      overflow: visible !important;
    }

    .poster-section h3 {
      font-size: 12px !important;
      margin: 0 0 4px !important;
      padding-left: 6px !important;
      border-left-width: 3px !important;
    }

    .poster-gel-image {
      max-height: 190px !important;
    }

    .poster-text,
    .poster-small-note,
    .poster-conclusion-box,
    .poster-footer-note {
      font-size: 8.5px !important;
      line-height: 1.3 !important;
    }

    .poster-footer-note {
      display: none !important;
    }

    /* 数据性质说明（合成示例数据）在打印兜底里也要保留 */
    .poster-data-notice {
      margin-top: 4px !important;
      font-size: 8.5px !important;
      line-height: 1.3 !important;
    }

    .poster-matrix-table,
    .poster-summary-table {
      font-size: 8.5px !important;
    }

    .poster-matrix-table th,
    .poster-matrix-table td,
    .poster-summary-table th,
    .poster-summary-table td {
      padding: 2px 3px !important;
    }

    .poster-question-visual-title,
    .poster-association-label strong {
      font-size: 9px !important;
    }

    .poster-mini-row,
    .poster-association-label span,
    .poster-association-small,
    .poster-association-legend,
    .poster-index-numbers,
    .poster-index-group-label {
      font-size: 8px !important;
    }

    .poster-index-main {
      padding: 6px !important;
    }

    .poster-index-main strong {
      font-size: 13px !important;
    }

    .poster-index-track {
      height: 14px !important;
    }

    .poster-index-scale {
      padding-top: 14px !important;
    }

    .poster-association-row {
      padding: 4px !important;
      gap: 4px !important;
      grid-template-columns: 92px minmax(0, 1fr) 72px !important;
    }

    .poster-association-bar {
      height: 14px !important;
    }

    .poster-question-visual-card {
      padding: 5px !important;
    }

    .poster-conclusion-box {
      padding: 6px !important;
      max-height: none !important;
      overflow: visible !important;
    }
  `;

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8" />
      <title>《ET创新实验》Week4 海报打印</title>
      <base href="${document.baseURI}" />
      <link rel="stylesheet" href="./assets/css/base.css?v=4.4.0" />
      <link rel="stylesheet" href="./assets/css/week4.css?v=4.4.0" />
      <link rel="stylesheet" href="./assets/css/poster.css?v=4.4.0" />
      <link rel="stylesheet" href="./assets/css/raw-data-modal.css?v=4.4.0" />
      <link rel="stylesheet" href="./assets/css/components.css?v=4.4.0" />
      <link rel="stylesheet" href="./assets/css/layout.css?v=4.4.0" />
      <link rel="stylesheet" href="./assets/css/week2.css?v=4.4.0" />
      <style>${printCss}</style>
    </head>
    <body>
      <div id="printPage">
        <div id="printScaleBox">
          ${posterClone.outerHTML}
        </div>
      </div>

      <script>
        function fitAndPrint() {
          const page = document.getElementById("printPage");
          const scaleBox = document.getElementById("printScaleBox");
          const poster = scaleBox.querySelector(".poster-canvas");

          const pageWidth = page.clientWidth;
          const pageHeight = page.clientHeight;
          const contentWidth = poster.scrollWidth;
          const contentHeight = poster.scrollHeight;

          const scaleX = pageWidth / contentWidth;
          const scaleY = pageHeight / contentHeight;
          const scale = Math.min(scaleX, scaleY, 1);

          scaleBox.style.width = contentWidth + "px";
          scaleBox.style.height = contentHeight + "px";
          scaleBox.style.transform = "scale(" + scale + ")";
          scaleBox.style.left = Math.max((pageWidth - contentWidth * scale) / 2, 0) + "px";
          scaleBox.style.top = Math.max((pageHeight - contentHeight * scale) / 2, 0) + "px";

          setTimeout(function () {
            window.focus();
            window.print();
          }, 250);
        }

        window.addEventListener("load", function () {
          const images = Array.from(document.images);
          if (images.length === 0) {
            fitAndPrint();
            return;
          }

          let loadedCount = 0;
          function doneOne() {
            loadedCount += 1;
            if (loadedCount === images.length) fitAndPrint();
          }

          images.forEach(function (img) {
            if (img.complete) {
              doneOne();
            } else {
              img.addEventListener("load", doneOne, { once: true });
              img.addEventListener("error", doneOne, { once: true });
            }
          });
        });
      <\/script>
    </body>
    </html>
  `);
  printWindow.document.close();

  setExportStatus("已打开浏览器打印兜底窗口。请在打印窗口选择“存储为 PDF”。", "info");
}

async function exportPosterToPdf() {
  const btn = exportPdfButton;
  const origText = btn?.textContent || "";
  try {
    if (btn) { btn.disabled = true; btn.textContent = "导出中…"; }
    const canvas = await renderPosterToCanvas();
    if (!canvas) {
      exportPosterToPdfByPrintFallback();
      return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      setExportStatus("jsPDF 未加载（检查网络），已改用浏览器打印兜底…", "warn");
      exportPosterToPdfByPrintFallback();
      return;
    }

    const { jsPDF } = window.jspdf;

    // A4 横向：297 × 210 mm
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = pdf.internal.pageSize.getHeight();

    // 等比缩放至 PDF 页面（保留 3mm 边距，优先充分利用横版空间）
    const margin = 3;
    const maxW = pdfW - margin * 2;
    const maxH = pdfH - margin * 2;
    const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
    const drawW = canvas.width * ratio;
    const drawH = canvas.height * ratio;
    const offsetX = (pdfW - drawW) / 2;
    const offsetY = (pdfH - drawH) / 2;

    const imgData = canvas.toDataURL("image/png");
    pdf.addImage(imgData, "PNG", offsetX, offsetY, drawW, drawH, undefined, "FAST");

    const filename = buildExportFilename("pdf");
    pdf.save(filename);
    setExportStatus(`已导出 PDF：${filename}`, "ok");
  } catch (err) {
    console.error(err);
    setExportStatus(`PDF 导出出错：${err?.message || err}，已改用浏览器打印兜底…`, "warn");
    exportPosterToPdfByPrintFallback();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = origText; }
  }
}


async function exportPosterToPng() {
  const btn = exportPngButton;
  const origText = btn?.textContent || "";
  try {
    if (btn) { btn.disabled = true; btn.textContent = "导出中…"; }
    const canvas = await renderPosterToCanvas();
    if (!canvas) {
      if (btn) { btn.disabled = false; btn.textContent = origText; }
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        setExportStatus("PNG 生成失败。请重试或导出 PDF。", "error");
        return;
      }
      const filename = buildExportFilename("png");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportStatus(`已导出 PNG：${filename}`, "ok");
      if (btn) { btn.disabled = false; btn.textContent = origText; }
    }, "image/png");
  } catch (err) {
    console.error(err);
    setExportStatus(`PNG 导出失败：${err?.message || err}`, "error");
    if (btn) { btn.disabled = false; btn.textContent = origText; }
  }
}

/* ============================================================================
 *  工作区数据保存、恢复与 JSON 导入/导出
 *  注意：不保存胶图 base64（避免浏览器存储配额超限）
 * ============================================================================ */

let draftSaveTimer = null;

function scheduleDraftSave() {
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(saveDraft, 400);
}

function collectDraftSnapshot() {
  return {
    version: 5,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    classId: getCurrentClassId(),
    groupId: groupSelect?.value || "",
    sampleId: sampleSelect?.value || "",
    memberRank: memberRankSelect?.value || "",
    analysisVariable: analysisVariableSelect?.value || "",
    lockedPosterVariableKey,
    lotteryRevealed: lotteryRevealedForCurrentGroup,
    title: posterTitleInput?.value || "",
    members: memberNamesInput?.value || "",
    hideMembers: !!hideMemberNamesInput?.checked,
    chartMode: chartModeSelect?.value || "bar",
    layout: posterLayoutSelect?.value || "balanced-blue",
    uploadedGelImageDataUrl,
    uploadedGelImageName,
    uploadedGelImageStorageKey: currentGelStorageKey,
    hasStoredGelImage: Boolean(uploadedGelImageDataUrl || currentGelStorageKey),
    gelInterpretation: gelInterpretation?.value || "",
    studentConclusion: studentConclusion?.value || "",
    matrixSubmitCount,
    finalStudentMatrix,
    finalStudentMatrixGroupId,
    studentMatrixDraft: collectStudentMatrixSafe(),
    lotteryCinematicState: currentLotteryCinematicState,
  };
}

function hasMeaningfulDraft(draft) {
  if (!draft || typeof draft !== "object") {
    return false;
  }

  const textFields = [
    draft.groupId,
    draft.sampleId,
    draft.analysisVariable,
    draft.lockedPosterVariableKey,
    draft.title,
    draft.members,
    draft.memberRank,
    draft.uploadedGelImageName,
    draft.gelInterpretation,
    draft.studentConclusion,
  ];

  if (textFields.some((value) => String(value || "").trim().length > 0)) {
    return true;
  }

  if (draft.hideMembers === true) {
    return true;
  }

  if (draft.chartMode && draft.chartMode !== "bar") {
    return true;
  }

  if (draft.layout && draft.layout !== "balanced-blue") {
    return true;
  }

  if (draft.uploadedGelImageDataUrl) {
    return true;
  }

  if (draft.lotteryRevealed === true || draft.lotteryCinematicState) {
    return true;
  }

  if (draft.finalStudentMatrix) {
    return true;
  }

  if (draft.studentMatrixDraft) {
    return Object.values(draft.studentMatrixDraft).some((row) => {
      return Object.values(row || {}).some((value) => String(value || "").trim() !== "");
    });
  }

  return false;
}

function hideDraftBanner() {
  draftBannerDismissedThisSession = true;

  if (draftRestoreBanner) {
    draftRestoreBanner.hidden = true;
    draftRestoreBanner.setAttribute("hidden", "");
    draftRestoreBanner.style.display = "none";
  }
}

function showDraftBanner() {
  if (draftRestoreBanner) {
    draftRestoreBanner.hidden = false;
    draftRestoreBanner.removeAttribute("hidden");
    draftRestoreBanner.style.display = "";
  }
}

function collectStudentMatrixSafe() {
  const selects = Array.from(document.querySelectorAll(".matrix-select"));
  if (selects.length === 0) return null;
  const matrix = {};
  selects.forEach((select) => {
    const sampleId = select.dataset.sampleId;
    const gelKey = select.dataset.gelKey;
    if (!matrix[sampleId]) matrix[sampleId] = {};
    matrix[sampleId][gelKey] = select.value === "" ? null : Number(select.value);
  });
  return matrix;
}

function applyMatrixValuesToControls(matrix) {
  if (!matrix || typeof matrix !== "object") return;
  Object.keys(matrix).forEach((sampleId) => {
    const row = matrix[sampleId];
    Object.keys(row || {}).forEach((gelKey) => {
      const sel = document.querySelector(
        `.matrix-select[data-sample-id="${sampleId}"][data-gel-key="${gelKey}"]`
      );
      if (sel) {
        sel.value = row[gelKey] == null ? "" : String(row[gelKey]);
        updateMatrixSelectVisual(sel, false);
      }
    });
  });
}

function isMatrixComplete(matrix) {
  if (!matrix || typeof matrix !== "object") return false;
  return Object.values(matrix).every((row) =>
    Object.values(row || {}).every((v) => v === 0 || v === 1)
  );
}

function saveDraft() {
  try {
    const snapshot = collectDraftSnapshot();

    if (!hasMeaningfulDraft(snapshot)) {
      if (document.body.dataset.activePage === "week4" || !document.getElementById("landingPage")) {
        clearDraft();
      }
      return;
    }

    snapshot.schemaVersion = CURRENT_SCHEMA_VERSION;
    try {
      localStorage.setItem(STABLE_STORAGE_KEY, JSON.stringify(snapshot));
    } catch (quotaErr) {
      // 胶图 DataURL 过大时降级保存：移除图片数据后再次尝试，确保其他字段不丢失
      console.warn("[ET] 胶图图片数据过大，本次保存不含图片内容，其他字段已正常保存：", quotaErr);
      try {
        const snapshotWithoutImage = { ...snapshot, uploadedGelImageDataUrl: null };
        localStorage.setItem(STABLE_STORAGE_KEY, JSON.stringify(snapshotWithoutImage));
      } catch (err2) {
        console.warn("[ET] 降级保存仍失败，草稿未保存：", err2);
      }
    }
  } catch (err) {
    console.warn("草稿本地化保存失败：", err);
  }
}

function loadDraft() {
  try {
    let raw = localStorage.getItem(STABLE_STORAGE_KEY);

    if (!raw) {
      for (const key of LEGACY_STORAGE_KEYS) {
        raw = localStorage.getItem(key);
        if (raw) break;
      }
    }

    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(STABLE_STORAGE_KEY);
    LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch (err) {
    /* ignore */
  }
}

function applyDraft(draft) {
  if (!draft) return;

  const classSelectEl = document.getElementById("classSelect");
  if (classSelectEl && draft.classId && classSelectEl.querySelector(`option[value="${draft.classId}"]`)) {
    classSelectEl.value = draft.classId;
  }
  syncCurrentClassData();
  initGroupSelect();
  if (posterTitleInput) posterTitleInput.value = draft.title || "";
  if (memberNamesInput) memberNamesInput.value = draft.members || "";
  if (hideMemberNamesInput) hideMemberNamesInput.checked = !!draft.hideMembers;
  if (chartModeSelect) chartModeSelect.value = draft.chartMode || "bar";
  if (posterLayoutSelect) posterLayoutSelect.value = draft.layout || "balanced-blue";
  if (gelInterpretation) gelInterpretation.value = draft.gelInterpretation || "";
  if (studentConclusion) studentConclusion.value = draft.studentConclusion || "";
  uploadedGelImageDataUrl = typeof draft.uploadedGelImageDataUrl === "string"
    ? draft.uploadedGelImageDataUrl
    : (typeof draft.gelImageDataUrl === "string" ? draft.gelImageDataUrl : null);
  uploadedGelImageName = draft.uploadedGelImageName || draft.gelImageName || "";
  currentGelStorageKey = draft.uploadedGelImageStorageKey || null;
  currentLotteryCinematicState = draft.lotteryCinematicState || null;
  resetMatrixState();
  // Pre-populate final matrix state so renderGroupMatrixPanel() can pick it up.
  // Must happen after resetMatrixState() and before the first renderGroupMatrixPanel call.
  if (draft.finalStudentMatrix) {
    finalStudentMatrix = draft.finalStudentMatrix;
    finalStudentMatrixGroupId = draft.finalStudentMatrixGroupId || draft.groupId || "";
    matrixSubmitCount = draft.matrixSubmitCount || 1;
  }
  renderStoredGelPreview();
  // If no DataURL in localStorage snapshot (e.g. quota-exceeded fallback), try IndexedDB
  if (!uploadedGelImageDataUrl && currentGelStorageKey) {
    loadWeek4GelImageFromDB(currentGelStorageKey).then((dataUrl) => {
      if (dataUrl && typeof dataUrl === "string") {
        uploadedGelImageDataUrl = dataUrl;
        renderStoredGelPreview();
        setExportStatus("已恢复上次未完成的工作区数据（含已保存胶图）。", "info");
      }
    }).catch(() => {});
  }

  updateGelInterpretationCounter();
  updateStudentConclusionCounter();

  if (draft.groupId && DATA.groups[draft.groupId]) {
    groupSelect.value = draft.groupId;
    lotteryRevealedForCurrentGroup = !!draft.lotteryRevealed;
    updateSampleSelect();

    if (analysisVariableSelect && draft.analysisVariable) {
      initAnalysisVariableSelect();
      if (analysisVariableSelect.querySelector(`option[value="${draft.analysisVariable}"]`)) {
        analysisVariableSelect.value = draft.analysisVariable;
      }
    }

    if (draft.sampleId && DATA.groups[draft.groupId].includes(draft.sampleId)) {
      sampleSelect.value = draft.sampleId;
      updateMemberRankSelect(draft.sampleId);
      if (draft.memberRank && memberRankSelect?.querySelector(`option[value="${draft.memberRank}"]`)) {
        memberRankSelect.value = draft.memberRank;
      }
    } else {
      sampleSelect.value = "";
      updateMemberRankSelect(null);
    }

    lockedPosterVariableKey = draft.lockedPosterVariableKey || null;

    const sample = getCurrentSample();
    updateJunjunGuide(sample ? "sampleSelected" : "groupSelected", { sample, groupId: getCurrentGroupId() });
    junjunGuideLastContext = "";
    renderSamplePreview(sample);
    renderQuestionCharts(sample);
    renderAssociationPanel(sample);
    renderGroupMatrixPanel(sample);

    // finalStudentMatrix was pre-set before renderGroupMatrixPanel() so the panel already
    // restored confirmed state. Here we handle the draft (partial fill) fallback and the
    // old-snapshot compatibility path where finalStudentMatrix was missing.
    if (finalStudentMatrix) {
      // renderGroupMatrixPanel already applied values; just ensure the message and button
      // state are correct (they depend on matrixSubmitCount which is also pre-set).
      const submitButton = document.getElementById("submitMatrixButton");
      if (submitButton) {
        const diffs = compareWithVerifiedMatrix(finalStudentMatrix);
        const isFinalConfirmed = matrixSubmitCount > 1 || diffs.length === 0;
        submitButton.textContent = isFinalConfirmed ? "矩阵已恢复" : "第二次提交并确认最终矩阵";
        submitButton.disabled = isFinalConfirmed;
        if (isFinalConfirmed) {
          renderMatrixMessage(
            "info",
            `<strong>已从本地工作区恢复矩阵确认状态。</strong><br>如需重新校验，请清空重填。`
          );
        }
      }
    } else if (draft.studentMatrixDraft) {
      // Unconfirmed draft — apply values to the freshly-rendered selects.
      applyMatrixValuesToControls(draft.studentMatrixDraft);

      // Backward compatibility: if the old snapshot stored matrixSubmitCount but not
      // finalStudentMatrix, rebuild the confirmed state from the draft when fully filled.
      if (draft.matrixSubmitCount > 0) {
        const allFilled = Object.values(draft.studentMatrixDraft).every((row) =>
          Object.values(row || {}).every((v) => v !== null && v !== undefined)
        );
        if (allFilled) {
          finalStudentMatrix = draft.studentMatrixDraft;
          finalStudentMatrixGroupId = draft.groupId;
          matrixSubmitCount = draft.matrixSubmitCount;
          const submitButton = document.getElementById("submitMatrixButton");
          if (submitButton) {
            submitButton.textContent = "矩阵已恢复";
            submitButton.disabled = true;
          }
          renderMatrixMessage(
            "info",
            `<strong>已从本地工作区重建矩阵状态。</strong><br>如需重新校验，请清空重填。`
          );
        }
      }
    }

    v320RefreshAll();
  } else {
    lotteryRevealedForCurrentGroup = false;
    lockedPosterVariableKey = draft.lockedPosterVariableKey || null;
    updateSampleSelect();
    initAnalysisVariableSelect();
    renderLotteryPanel(null);
    renderSamplePreview(null);
    renderQuestionCharts(null);
    renderAssociationPanel(null);
    renderGroupMatrixPanel(null);
    renderPosterPreview();
    updatePosterVariableLockUI();
    v320RefreshAll();
  }

  setExportStatus(
    uploadedGelImageDataUrl
      ? "已恢复上次未完成的工作区数据（含已保存胶图）。"
      : currentGelStorageKey
        ? "已恢复上次未完成的工作区数据，正在加载胶图…"
        : "已恢复上次未完成的工作区数据。",
    "info"
  );
}

function maybeShowDraftBanner() {
  const draft = loadDraft();

  if (!draftRestoreBanner) {
    return;
  }

  if (draftBannerDismissedThisSession || !hasMeaningfulDraft(draft)) {
    hideDraftBanner();
    return;
  }

  showDraftBanner();
}

function exportWorkspaceData() {
  const snapshot = collectDraftSnapshot();
  if (!hasMeaningfulDraft(snapshot)) {
    alert("当前没有可导出的有效工作区数据。");
    return;
  }

  snapshot.schemaVersion = CURRENT_SCHEMA_VERSION;
  // 让导出的文件自己说明用的是哪一份数据（合成示例数据会在这里注明）
  snapshot.dataNotice = getDataNotice();
  const dataStr = JSON.stringify(snapshot, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  const groupId = snapshot.groupId ? `G${snapshot.groupId}` : "NoGroup";
  const timestamp = formatDateStamp();
  a.href = url;
  a.download = `ET_Week4_Workspace_${groupId}_${timestamp}.json`;

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  setExportStatus("工作区数据已导出为 JSON 文件。", "ok");
}

function sanitizeFilenamePart(value, fallback = "unknown") {
  const cleaned = String(value || "")
    .trim()
    .replace(/[\\/:*?"<>|#%&{}$!'@+`=]/g, "")
    .replace(/\s+/g, "")
    .slice(0, 48);
  return cleaned || fallback;
}

function downloadTextFile(content, filename, mimeType = "text/plain") {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function buildSubmissionBaseName(info, timestamp) {
  return [
    "ET_Week4_submission",
    sanitizeFilenamePart(info.className, "noClass"),
    sanitizeFilenamePart(info.groupId ? `G${info.groupId}` : "", "noGroup"),
    sanitizeFilenamePart(info.anonymousCode, "noCode"),
    timestamp,
  ].join("_");
}

function buildSubmissionWorkspace() {
  const sample = getCurrentSample();
  const posterInfo = getBasicPosterInfo(sample);
  const selectedIndex = lockedPosterVariableKey || getSelectedAnalysisVariableKey() || "";
  const matrix = getPosterMatrixOrNull();
  const gelKeys = getGelTargetKeys();
  const classData = getCurrentClassData();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: CURRENT_SCHEMA_VERSION,
    exportTime: new Date().toISOString(),
    className: getCurrentClassId(),
    groupId: getCurrentGroupId(),
    anonymousCode: sample?.id || sampleSelect?.value || "",
    memberRank: memberRankSelect?.value || sample?.memberRank || "",
    selectedIndex,
    posterTitle: posterInfo.title,
    memberNames: hideMemberNamesInput?.checked ? null : (memberNamesInput?.value || ""),
    memberNamesHidden: !!hideMemberNamesInput?.checked,
    finalStudentMatrix: matrix,
    gelInterpretation: gelInterpretation?.value || "",
    studentConclusion: studentConclusion?.value || "",
    lockedPosterVariable: lockedPosterVariableKey,
    chartConfig: {
      chartMode: chartModeSelect?.value || "bar",
      analysisVariable: analysisVariableSelect?.value || "",
      selectedIndex,
      gelTargets: gelKeys,
    },
    associationConfig: {
      className: getCurrentClassId(),
      groupId: getCurrentGroupId(),
      selectedIndex,
      compatibleGroup: DATA?.meta?.compatibleGroup || "",
    },
    dataVersion: DATA?.meta?.version || CURRENT_SCHEMA_VERSION,
    dataMeta: {
      datasetId: DATA?.meta?.datasetId || "",
      datasetVersion: DATA?.meta?.datasetVersion || "",
      courseYear: DATA?.meta?.courseYear || "",
      compatibleGroup: DATA?.meta?.compatibleGroup || "",
      classSampleCount: classData?.samples?.length || 0,
      dataNotice: getDataNotice(),
    },
    uploadedGelImage: {
      fileName: uploadedGelImageName || "",
      exists: Boolean(uploadedGelImageDataUrl || currentGelStorageKey),
    },
    authorizationSummary: "仅限《ET创新实验》课程教学使用；本提交包由学生端本地生成，不上传服务器。",
  };
}

function buildSubmissionMatrixCsv(workspace) {
  const gelKeys = getGelTargetKeys();
  const matrix = workspace.finalStudentMatrix || {};
  const sampleIds = Object.keys(matrix);
  const rows = [[
    "className",
    "groupId",
    "sampleId",
    "memberRank",
    ...gelKeys,
  ]];
  const classData = getCurrentClassData();
  const samplesById = Object.fromEntries((classData?.samples || []).map((s) => [s.id, s]));
  sampleIds.forEach((sampleId) => {
    const sample = samplesById[sampleId] || {};
    rows.push([
      workspace.className || sample.className || "",
      workspace.groupId || sample.group || "",
      sampleId,
      sample.memberRank || "",
      ...gelKeys.map((key) => matrix[sampleId]?.[key] ?? ""),
    ]);
  });
  return rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function buildSubmissionMetadata(workspace, flags = {}) {
  return {
    schemaVersion: workspace.schemaVersion,
    appVersion: workspace.appVersion,
    exportTime: workspace.exportTime,
    className: workspace.className,
    groupId: workspace.groupId,
    anonymousCode: workspace.anonymousCode,
    memberRank: workspace.memberRank,
    selectedIndex: workspace.selectedIndex,
    dataVersion: workspace.dataVersion,
    dataNotice: workspace.dataMeta?.dataNotice || "",
    hasPosterPng: !!flags.hasPosterPng,
    hasPosterPdf: !!flags.hasPosterPdf,
    hasWorkspace: true,
    hasMatrix: !!workspace.finalStudentMatrix,
    missingAnonymousCode: !workspace.anonymousCode,
  };
}

function buildSubmissionSummary(workspace) {
  return [
    "《ET创新实验》Week4 学生提交摘要",
    "",
    `班级：${workspace.className || "未填写"}`,
    `组号：${workspace.groupId || "未填写"}`,
    `匿名编码：${workspace.anonymousCode || "未填写"}`,
    `组内序号：${workspace.memberRank || "未填写"}`,
    `研究指标：${workspace.selectedIndex || "未锁定"}`,
    `海报标题：${workspace.posterTitle || "未填写"}`,
    `导出时间：${workspace.exportTime}`,
    ...(workspace.dataMeta?.dataNotice ? [`数据性质：${workspace.dataMeta.dataNotice}`] : []),
    `是否填写胶图判读：${workspace.gelInterpretation?.trim() ? "是" : "否"}`,
    `是否确认矩阵：${workspace.finalStudentMatrix ? "是" : "否"}`,
    `是否填写学生结论：${workspace.studentConclusion?.trim() ? "是" : "否"}`,
    "",
    "注意：本提交包由学生端本地生成，用于课程作业提交和教师汇总。",
  ].join("\n");
}

function buildSubmissionReadme() {
  return [
    "《ET创新实验》Week4 标准提交包说明",
    "",
    "请将本提交包交给课程教师或助教。本文件由学生端浏览器本地生成，不会上传服务器。",
    "",
    "包内文件：",
    "- workspace.json：标准工作区数据，供教师离线汇总工具读取。",
    "- metadata.json：机器可读提交元数据。",
    "- matrix.csv：本组最终 0/1 胶图矩阵。",
    "- student_summary.txt：教师快速查看摘要。",
    "",
    "教师可打开 teacher-review.html，在浏览器本地上传多个 workspace.json 或提交包 zip 进行汇总。",
  ].join("\n");
}

async function exportSubmissionPackage() {
  const workspace = buildSubmissionWorkspace();
  const missing = [];
  if (!workspace.className) missing.push("班级");
  if (!workspace.groupId) missing.push("组号");
  if (!workspace.anonymousCode) missing.push("匿名编码");
  if (!workspace.finalStudentMatrix) missing.push("最终矩阵");
  if (missing.length > 0) {
    const ok = await showConfirmModal({
      title: "提交包信息不完整",
      body: `<p>以下信息尚未填写或确认：<strong>${escapeHtml(missing.join("、"))}</strong>。</p><p>建议补全后再导出，是否仍然继续？</p>`,
      okText: "继续导出",
      cancelText: "返回补全",
    });
    if (!ok) return;
  }

  const timestamp = formatDateStamp();
  const baseName = buildSubmissionBaseName(workspace, timestamp);
  const matrixCsv = buildSubmissionMatrixCsv(workspace);
  const metadata = buildSubmissionMetadata(workspace);
  const files = {
    "workspace.json": JSON.stringify(workspace, null, 2),
    "metadata.json": JSON.stringify(metadata, null, 2),
    "matrix.csv": matrixCsv,
    "student_summary.txt": buildSubmissionSummary(workspace),
    "README_SUBMISSION.txt": buildSubmissionReadme(),
  };

  try {
    if (window.JSZip) {
      const zip = new window.JSZip();
      Object.entries(files).forEach(([name, content]) => zip.file(name, content));
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setExportStatus("课程提交包已导出为 zip 文件。", "ok");
    } else {
      Object.entries(files).forEach(([name, content]) => {
        const mime = name.endsWith(".json")
          ? "application/json"
          : name.endsWith(".csv")
            ? "text/csv"
            : "text/plain";
        downloadTextFile(content, `${baseName}_${name}`, mime);
      });
      setExportStatus("JSZip 未加载，已改为逐文件下载提交包内容。", "warn");
    }
  } catch (err) {
    console.error(err);
    Object.entries(files).forEach(([name, content]) => downloadTextFile(content, `${baseName}_${name}`));
    setExportStatus("提交包打包失败，已改为逐文件下载。", "warn");
  }
}

function importWorkspaceData(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported && typeof imported === "object" && (imported.version || imported.schemaVersion)) {
        // v3.8：schemaVersion 兼容性提示。不同版本仍然尝试导入，但给出明确提醒。
        const importedVer = imported.schemaVersion || imported.version || "未知";
        const versionMatch = importedVer === CURRENT_SCHEMA_VERSION;
        applyDraft(imported);
        saveDraft();
        hideDraftBanner();
        if (versionMatch) {
          setExportStatus("工作区数据导入成功，页面已恢复至导入状态。", "ok");
        } else {
          setExportStatus(
            `工作区数据已导入，但版本号不一致（文件版本 ${importedVer}，当前版本 ${CURRENT_SCHEMA_VERSION}）。如发现部分字段未恢复，请检查相应步骤。`,
            "warn"
          );
        }
      } else {
        setExportStatus("解析失败：JSON 结构不符合工作区数据标准。", "error");
      }
    } catch (err) {
      setExportStatus("读取失败：请确认上传的是有效的工作区 JSON 文件。", "error");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}


/* ============================================================================
 *  事件绑定与入口
 * ============================================================================ */

function getCurrentSample() {
  const sampleId = sampleSelect.value;
  if (!sampleId) return null;
  return getSampleById(sampleId);
}

function bindEvents() {
  groupSelect.addEventListener("change", () => {
    lockedPosterVariableKey = null;
    lotteryRevealedForCurrentGroup = false;
    resetMatrixState();
    updateSampleSelect();
    updatePosterVariableLockUI();
    updateJunjunGuide("groupSelected", { groupId: getCurrentGroupId(), sample: getCurrentSample() });
    junjunGuideLastContext = "";
    setExportStatus("");
    scheduleDraftSave();
  });

  sampleSelect.addEventListener("change", () => {
    const sample = getCurrentSample();
    updateMemberRankSelect(sample ? sample.id : null);
    updateJunjunGuide(sample ? "sampleSelected" : "groupSelected", { sample, groupId: getCurrentGroupId() });
    junjunGuideLastContext = "";
    renderSamplePreview(sample);
    renderQuestionCharts(sample);
    renderAssociationPanel(sample);
    renderGroupMatrixPanel(sample);
    if (!sample) lockedPosterVariableKey = null;
    updatePosterVariableLockUI();
    setExportStatus("");
    scheduleDraftSave();
  });

  if (memberRankSelect) {
    memberRankSelect.addEventListener("change", scheduleDraftSave);
  }

  if (lotteryPanel) {
    lotteryPanel.addEventListener("click", (event) => {
      const actionTarget = event.target.closest("[data-action]");
      if (!actionTarget) return;
      const action = actionTarget.dataset.action;
      if (action === "lottery-draw") {
        startLotteryReveal();
      } else if (action === "lottery-redraw") {
        renderLotteryPanel(getCurrentGroupId());
      }
    });
  }

  if (junjunGuideToggle) {
    junjunGuideToggle.addEventListener("click", () => {
      setJunjunGuideCollapsed(!isJunjunGuideCollapsed);
    });
  }
  if (lotteryCinematicAgainBtn) {
    lotteryCinematicAgainBtn.addEventListener("click", () => {
      runLotteryCinematicSequence();
    });
  }
  // lotteryCinematicOkBtn 的 click 由 v320HookLotteryConfirm() 中的
  // revealLotteryForCurrentGroup() 统一处理，此处不重复注册。
  if (lotteryCinematicClose) {
    lotteryCinematicClose.addEventListener("click", () => {
      closeLotteryCinematic();
    });
  }
  if (lotteryCinematicOverlay) {
    lotteryCinematicOverlay.addEventListener("click", (event) => {
      if (event.target === lotteryCinematicOverlay) closeLotteryCinematic();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (rawDataModalOverlay && !rawDataModalOverlay.hidden) {
        closeRawDataModal();
        return;
      }
      closeLotteryCinematic();
    }
  });

  const classSelectEl = document.getElementById("classSelect");
  if (classSelectEl) {
    classSelectEl.addEventListener("change", () => {
      syncCurrentClassData(classSelectEl.value);
      clearWeek4StatsCache();
      lockedPosterVariableKey = null;
      lotteryRevealedForCurrentGroup = false;
      resetMatrixState();
      uploadedGelImageDataUrl = null;
      uploadedGelImageName = "";
      currentGelStorageKey = null;
      if (gelImageInput) gelImageInput.value = "";
      initGroupSelect();
      updateSampleSelect();
      initAnalysisVariableSelect();
      renderLotteryPanel(null);
      renderSamplePreview(null);
      renderQuestionCharts(null);
      renderAssociationPanel(null);
      renderGroupMatrixPanel(null);
      renderPosterPreview();
      updatePosterVariableLockUI();
      runDataChecks();
      v320RefreshAll();
      setExportStatus("班级已更新。为保证抽签分配一致性，请重新完成第 3 步摸牌揭晓。", "info");
      scheduleDraftSave();
    });
  }

  if (analysisVariableSelect) {
    analysisVariableSelect.addEventListener("change", () => {
      updateJunjunGuide("association", { groupId: getCurrentGroupId(), sample: getCurrentSample() });
      renderAnalysisDependentPanels();
      setExportStatus("");
      scheduleDraftSave();
    });
  }

  if (viewRawDataBtn) {
    viewRawDataBtn.addEventListener("click", () => {
      if (!isLotteryUnlocked()) {
        setExportStatus("请先完成第 3 步摸牌揭晓，再查看分析变量原始数据。", "warn");
        return;
      }
      if (!getSelectedAnalysisVariableKey()) {
        setExportStatus("请先选择分析变量。", "warn");
        return;
      }
      openRawDataModal();
    });
  }

  if (rawDataModalCloseBtn) {
    rawDataModalCloseBtn.addEventListener("click", closeRawDataModal);
  }

  if (rawDataModalOverlay) {
    rawDataModalOverlay.addEventListener("click", (event) => {
      if (event.target === rawDataModalOverlay) closeRawDataModal();
    });
  }

  chartModeSelect.addEventListener("change", () => {
    updateJunjunGuide("charts", { groupId: getCurrentGroupId(), sample: getCurrentSample() });
    renderQuestionCharts(getCurrentSample());
    renderPosterPreviewDebounced(180);
    setExportStatus("");
    scheduleDraftSave();
  });

  if (gelImageInput) {
    gelImageInput.addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const confirmed = await showConfirmModal({
        title: "上传前学术规范确认",
        body: `
          <p>请确认你已在 <strong>PPT 或图片编辑工具</strong> 中完成胶图整理。</p>
          <div class="modal-checklist">
            <div>Marker size / 分子量标尺已标注清楚</div>
            <div>各泳道对应的检测对象名称已标注清楚</div>
            <div>样本名称或匿名编号已标注清楚</div>
            <div>阴性对照、阳性对照和必要方向信息已能被读者识别</div>
          </div>
          <div class="modal-note">
            若尚未整理，请点击“暂不上传”，回到 PPT 或图片编辑工具中完善后再重新选择文件。
          </div>
        `,
        okText: "我已标注并核对，继续上传",
        cancelText: "暂不上传，重新检查",
      });

      if (confirmed) {
        renderGelPreview(file);
        setExportStatus("胶图已载入。请继续核对 0/1 矩阵，并在海报预览前再次检查图片标注是否清晰。", "ok");
      } else {
        gelImageInput.value = "";
        setExportStatus("已取消本次胶图上传。请整理好 Marker、泳道名称和样本编号后重新选择文件。", "info");
      }
    });
  }

  if (gelInterpretation) {
    gelInterpretation.addEventListener("input", () => {
      updateGelInterpretationCounter();
      scheduleDraftSave();
    });
  }

  if (studentConclusion) {
    studentConclusion.addEventListener("input", () => {
      updateStudentConclusionCounter();
      scheduleDraftSave();
    });
  }

  if (posterTitleInput) {
    posterTitleInput.addEventListener("input", scheduleDraftSave);
  }
  if (memberNamesInput) {
    memberNamesInput.addEventListener("input", scheduleDraftSave);
  }
  if (hideMemberNamesInput) {
    hideMemberNamesInput.addEventListener("change", scheduleDraftSave);
  }
  if (posterLayoutSelect) {
    posterLayoutSelect.addEventListener("change", () => {
      renderPosterPreviewDebounced(180);
      scheduleDraftSave();
    });
  }

  if (generatePosterButton) {
    generatePosterButton.addEventListener("click", async () => {
      setExportStatus("正在整合胶图、矩阵、单题分布与关联分析…", "info");
      posterPreviewPanel?.classList.remove("poster-preview-fresh");
      posterPreviewPanel?.classList.add("poster-preview-generating");
      await sleep(220);
      renderPosterPreview();
      if (!document.getElementById("posterCanvas")) {
        posterPreviewPanel?.classList.remove("poster-preview-generating");
        setExportStatus(isLotteryUnlocked() ? "海报暂未生成，请检查必填信息。" : "请先完成第 3 步摸牌揭晓，再生成海报。", "warn");
        return;
      }
      const expectedPdf = buildExportFilename("pdf");
      requestAnimationFrame(() => {
        posterPreviewPanel?.classList.remove("poster-preview-generating");
        posterPreviewPanel?.classList.add("poster-preview-fresh");
      });
      setTimeout(() => posterPreviewPanel?.classList.remove("poster-preview-fresh"), 900);
      setExportStatus(`海报预览已刷新。建议先检查内容，再导出 PDF。预计文件名：${expectedPdf}`, "ok");
      updateJunjunGuide("poster", { groupId: getCurrentGroupId(), sample: getCurrentSample() });
      junjunGuideLastContext = "poster";
      scheduleDraftSave();
    });
  }
  if (exportPdfButton) {
    exportPdfButton.addEventListener("click", exportPosterToPdf);
  }
  if (exportPngButton) {
    exportPngButton.addEventListener("click", exportPosterToPng);
  }
  if (exportWorkspaceBtn) {
    exportWorkspaceBtn.addEventListener("click", exportWorkspaceData);
  }
  if (exportSubmissionPkgBtn) {
    exportSubmissionPkgBtn.addEventListener("click", exportSubmissionPackage);
  }
  if (lockPosterVariableBtn) {
    lockPosterVariableBtn.addEventListener("click", lockCurrentAnalysisVariableForPoster);
  }
  if (importWorkspaceInput) {
    importWorkspaceInput.addEventListener("change", importWorkspaceData);
  }

  if (restoreDraftBtn) {
    restoreDraftBtn.addEventListener("click", () => {
      const draft = loadDraft();
      applyDraft(draft);
      hideDraftBanner();
    });
  }
  if (discardDraftBtn) {
    discardDraftBtn.addEventListener("click", () => {
      clearDraft();
      hideDraftBanner();
      setExportStatus("已忽略本地工作区数据。本次重新填写后，下一次进入网页才会再次提示恢复。", "info");
    });
  }

  window.addEventListener("beforeunload", () => {
    saveDraft();
  });
}

function main() {
  resetBlockingOverlays();
  if (!DATA) {
    runDataChecks();
    return;
  }

  initClassSelect();
  runDataChecks();
  initGroupSelect();
  initAnalysisVariableSelect();
  updatePosterVariableLockUI();
  renderLotteryPanel(null);
  renderQuestionCharts(null);
  renderAssociationPanel(null);
  renderGroupMatrixPanel(null);
  updateGelInterpretationCounter();
  updateJunjunGuide("welcome");
  updateStudentConclusionCounter();
  bindEvents();
  initFloatingEduTooltips();
  addStoryCallouts();
  initJunjunSmartGuide();
  maybeShowDraftBanner();
}

function initWeek4() {
  main();
  initV320UX();
}

/* ============================================================================
 *  v3.20 学生体验五件套 JS
 * ============================================================================ */

// ── 步骤配置 ─────────────────────────────────────────────────────────────────
const V320_STEPS = [
  { n: 1, key: "dataCheck",   label: "数据核查",  emoji: "🔍" },
  { n: 2, key: "basicInfo",   label: "基本信息",  emoji: "🪪" },
  { n: 3, key: "lottery",     label: "任务抽签",  emoji: "🎲" },
  { n: 4, key: "charts",      label: "单题图表",  emoji: "📊" },
  { n: 5, key: "association", label: "关联分析",  emoji: "🔬" },
  { n: 6, key: "gelMatrix",   label: "胶图矩阵",  emoji: "🧬" },
  { n: 7, key: "poster",      label: "海报生成",  emoji: "🖼" },
];

// ── 空状态 HTML（供 renderXxx 函数中提前引用） ─────────────────────────────
function v320EmptyState({ emoji, title, hint, jumpN }) {
  const jumpBtn = jumpN
    ? `<button class="empty-state-arrow" type="button"
         onclick="(function(){var c=document.getElementById('stepCard${jumpN}');if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.classList.add('step-just-jumped');setTimeout(function(){c.classList.remove('step-just-jumped');},1100);}})()">
         ↑ 前往步骤 ${jumpN}</button>`
    : "";
  return `
    <div class="empty-state">
      <div class="empty-state-icon">${emoji}</div>
      <div class="empty-state-text">
        <div class="empty-state-title">${title}</div>
        <div class="empty-state-hint">${hint}</div>
        ${jumpBtn}
      </div>
    </div>`;
}

// ── 1. 步骤进度导航栏 ─────────────────────────────────────────────────────────
function initStepNav() {
  const list = document.getElementById("stepNavList");
  if (!list) return;

  list.innerHTML = "";
  V320_STEPS.forEach(({ n, label }) => {
    const li = document.createElement("li");
    li.className = "step-nav-item";
    li.dataset.stepN = n;
    li.style.setProperty("--step-color", `var(--step-${n})`);
    li.style.setProperty("--step-color-soft", `var(--step-${n}-soft)`);
    li.style.setProperty("--step-color-deep", `var(--step-${n}-deep)`);

    const btn = document.createElement("button");
    btn.className = "step-nav-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", `步骤 ${n}：${label}`);
    btn.textContent = n;
    btn.addEventListener("click", () => {
      const card = document.getElementById(`stepCard${n}`);
      if (!card) return;
      card.scrollIntoView({ behavior: "smooth", block: "start" });
      card.classList.add("step-just-jumped");
      setTimeout(() => card.classList.remove("step-just-jumped"), 1100);
    });

    const labelEl = document.createElement("span");
    labelEl.className = "step-nav-label";
    labelEl.innerHTML = `<span class="step-nav-label-num">0${n}</span>${label}`;

    li.appendChild(btn);
    li.appendChild(labelEl);
    list.appendChild(li);
  });

  updateStepNavStatus();
}

function v320GetReadiness() {
  const groupId = getCurrentGroupId();
  const sample = getCurrentSample();
  const memberNames = memberNamesInput?.value.trim() || "";
  const posterTitle = posterTitleInput?.value.trim() || "";
  const membersOk = Boolean(hideMemberNamesInput?.checked) || memberNames.length >= 2;
  const basicInfoOk = membersOk || posterTitle.length >= 4;
  const hasGel = Boolean(uploadedGelImageDataUrl);
  const matrixOk = Boolean(finalStudentMatrix && finalStudentMatrixGroupId === groupId);
  const lockedVar = Boolean(lockedPosterVariableKey);
  const lotteryOk = isLotteryUnlocked();
  const analysisVariableOk = Boolean(groupId) && lotteryOk && (!sample || lockedVar);
  const posterOk = Boolean(document.getElementById("posterCanvas"));

  return {
    ready: { 1: true, 2: true, 3: Boolean(groupId), 4: lotteryOk, 5: lotteryOk, 6: Boolean(groupId), 7: lotteryOk },
    done:  { 1: true, 2: basicInfoOk, 3: lotteryOk, 4: lotteryOk, 5: analysisVariableOk, 6: matrixOk, 7: posterOk },
  };
}

function updateStepNavStatus() {
  const list = document.getElementById("stepNavList");
  const fill = document.getElementById("stepNavTrackFill");
  if (!list) return;

  const { ready, done } = v320GetReadiness();
  let doneCount = 0;

  list.querySelectorAll(".step-nav-item").forEach((item) => {
    const n = Number(item.dataset.stepN);
    item.classList.toggle("is-ready", Boolean(ready[n]));
    item.classList.toggle("is-done",  Boolean(done[n]));
    if (done[n]) doneCount++;
  });

  if (fill) fill.style.width = `${Math.round((doneCount / V320_STEPS.length) * 100)}%`;
}

// ── 2. 滚动跟踪：IntersectionObserver 高亮当前步骤 ──────────────────────────
let _v320ActiveN = 0;

function initStepScrollObserver() {
  const cards = document.querySelectorAll(".card[data-step]");
  if (!cards.length || typeof IntersectionObserver === "undefined") return;

  const obs = new IntersectionObserver(
    (entries) => {
      // 找到所有进入视口的 card 中 step 最小的那个（最靠上）
      let topN = null;
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const n = Number(e.target.dataset.step);
        if (topN === null || n < topN) topN = n;
      });
      if (topN === null || topN === _v320ActiveN) return;
      _v320ActiveN = topN;

      const list = document.getElementById("stepNavList");
      if (!list) return;
      list.querySelectorAll(".step-nav-item").forEach((item) => {
        item.classList.toggle("is-active", Number(item.dataset.stepN) === topN);
      });
    },
    { threshold: 0.15, rootMargin: "-72px 0px -40% 0px" }
  );

  cards.forEach((c) => obs.observe(c));
}

// ── 3. 步骤编号徽章注入到各卡片 h2 ──────────────────────────────────────────
function v320InjectStepBadges() {
  V320_STEPS.forEach(({ n }) => {
    const card = document.getElementById(`stepCard${n}`);
    if (!card) return;

    const h2 = card.querySelector("h2");
    if (!h2 || h2.querySelector(".step-badge")) return;

    const badge = document.createElement("span");
    badge.className = "step-badge";
    badge.textContent = n;
    h2.prepend(badge);
  });
}

// ── 4. 庆祝粒子效果 ──────────────────────────────────────────────────────────
function v320Celebrate(anchorEl) {
  const COLORS = ["#6366f1","#f59e0b","#10b981","#f43f5e","#0ea5e9","#8b5cf6","#2563eb","#fbbf24"];

  // 定位原点
  let cx = window.innerWidth / 2, cy = window.innerHeight / 3;
  if (anchorEl) {
    const r = anchorEl.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
  }

  // 光晕环
  const burst = document.createElement("div");
  burst.className = "celebrate-burst";
  burst.style.left = cx + "px";
  burst.style.top  = cy + "px";
  const stepN = anchorEl?.closest(".card[data-step]")?.dataset?.step || "7";
  burst.style.setProperty("--step-color", `var(--step-${stepN})`);
  document.body.appendChild(burst);
  setTimeout(() => burst.remove(), 800);

  // 纸屑
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("div");
    p.className = "celebrate-confetti";
    const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.4;
    const dist  = 50 + Math.random() * 90;
    p.style.cssText = `
      left: ${cx}px; top: ${cy}px;
      width: ${5 + Math.random() * 7}px; height: ${5 + Math.random() * 8}px;
      border-radius: ${Math.random() > 0.5 ? "50%" : "2px"};
      background: ${COLORS[i % COLORS.length]};
      --cx: ${Math.cos(angle) * dist}px;
      --cy: ${Math.sin(angle) * dist}px;
      --cr: ${Math.random() * 720 - 360}deg;
      animation: confetti-fall ${0.55 + Math.random() * 0.55}s ease-out ${Math.random() * 0.12}s forwards;
    `;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1400);
  }
}

// ── 5. 关键动作完成动画钩子 ──────────────────────────────────────────────────

/**
 * 统一揭晓函数：所有"确认揭晓"入口均通过此函数更新状态，避免某个按钮只关闭动画
 * 而不刷新主页面导致仍显示"本组任务卡尚未公开"。
 * @param {Object} opts
 * @param {boolean} [opts.closeOverlay=true]  - 是否同时关闭抽卡动画遮罩
 * @param {boolean} [opts.save=true]          - 是否保存草稿
 */
function revealLotteryForCurrentGroup({ closeOverlay = true, save = true } = {}) {
  lotteryRevealedForCurrentGroup = true;

  const groupId = getCurrentGroupId();
  const assignedIndexKey = getAssignedIndexKeyForCurrentGroup();

  // 确保 currentLotteryCinematicState 同步
  if (!currentLotteryCinematicState && groupId && assignedIndexKey) {
    currentLotteryCinematicState = { groupId, indexKey: assignedIndexKey };
  }

  // 重新渲染抽卡面板，让主页面从"未公开"切换为"已公开"
  renderLotteryPanel(groupId);

  // 刷新依赖抽签状态的其他面板
  initAnalysisVariableSelect();
  renderSamplePreview(getCurrentSample());
  renderQuestionCharts(getCurrentSample());
  renderAssociationPanel(getCurrentSample());
  updatePosterVariableLockUI();
  updateJunjunGuide("lotteryRevealed", { groupId, indexKey: assignedIndexKey });
  junjunGuideLastContext = "lotteryRevealed";

  if (closeOverlay) {
    closeLotteryCinematic();
  }

  if (save) {
    scheduleDraftSave();
  }

  setTimeout(() => {
    v320Celebrate(document.getElementById("stepCard3"));
    const item = document.querySelector("#stepNavList [data-step-n='3']");
    if (item) {
      item.classList.add("just-completed");
      setTimeout(() => item.classList.remove("just-completed"), 500);
    }
    updateStepNavStatus();
    renderPrePosterChecklist();
  }, 350);
}

function v320HookLotteryConfirm() {
  if (!lotteryCinematicOkBtn) return;
  lotteryCinematicOkBtn.addEventListener("click", () => {
    revealLotteryForCurrentGroup({ closeOverlay: true, save: true });
  });
}

function v320HookBasicInfoBloom() {
  function check() {
    const names = memberNamesInput?.value.trim() || "";
    const title = posterTitleInput?.value.trim() || "";
    if (names.length >= 2 || title.length >= 4) {
      const box = document.querySelector(".preview-box");
      if (box) { box.classList.remove("bloom-once"); void box.offsetWidth; box.classList.add("bloom-once"); }
    }
    updateStepNavStatus();
    renderPrePosterChecklist();
  }
  memberNamesInput?.addEventListener("input", check);
  posterTitleInput?.addEventListener("input", check);
}

function v320HookLockButton() {
  if (!lockPosterVariableBtn) return;
  lockPosterVariableBtn.addEventListener("click", () => {
    setTimeout(() => {
      lockPosterVariableBtn.classList.remove("lock-just-confirmed");
      void lockPosterVariableBtn.offsetWidth;
      lockPosterVariableBtn.classList.add("lock-just-confirmed");
      setTimeout(() => lockPosterVariableBtn.classList.remove("lock-just-confirmed"), 400);
      updateStepNavStatus();
      renderPrePosterChecklist();
    }, 40);
  });
}

function v320HookMatrixSubmit() {
  // 事件委托：矩阵面板在组切换时被整体替换，用委托捕获提交按钮点击
  if (!groupMatrixPanel) return;
  groupMatrixPanel.addEventListener("click", (e) => {
    const btn = e.target.closest("#submitMatrixButton");
    if (!btn) return;
    // 延迟检查，等 handleMatrixSubmit 完成赋值
    setTimeout(() => {
      if (!finalStudentMatrix) return;
      const table = groupMatrixPanel.querySelector(".group-matrix-table");
      if (table) {
        table.classList.remove("is-complete");
        void table.offsetWidth;
        table.classList.add("is-complete");
      }
      v320Celebrate(document.getElementById("stepCard6"));
      const item = document.querySelector("#stepNavList [data-step-n='6']");
      if (item) { item.classList.add("just-completed"); setTimeout(() => item.classList.remove("just-completed"), 500); }
      updateStepNavStatus();
      renderPrePosterChecklist();
    }, 700);
  });
}

function v320HookPosterGenerate() {
  if (!generatePosterButton) return;
  generatePosterButton.addEventListener("click", () => {
    setTimeout(() => {
      const canvas = document.getElementById("posterCanvas");
      if (canvas) {
        canvas.classList.remove("is-just-rendered");
        void canvas.offsetWidth;
        canvas.classList.add("is-just-rendered");
        v320Celebrate(canvas);
      }
      updateStepNavStatus();
      renderPrePosterChecklist();
    }, 300);
  });
}

// ── 6. 前置海报完成度自检清单 ─────────────────────────────────────────────────
const V320_CHECKLIST = [
  { id: "chk-group",   label: "已选择组号", level: "required", jumpN: 2, check: () => Boolean(getCurrentGroupId()) },
  {
    id: "chk-sample",
    label: () => getCurrentSample()
      ? `匿名编码：${getCurrentSample().id}`
      : "匿名编码未选择（可选，小组层面分析）",
    level: "optional",
    jumpN: 0,
    check: () => Boolean(getCurrentSample()),
  },
  {
    id: "chk-members",
    label: () => hideMemberNamesInput?.checked ? "已选择隐藏真实姓名" : "已填写小组成员姓名",
    level: "required",
    jumpN: 2,
    check: () => Boolean(hideMemberNamesInput?.checked) || (memberNamesInput?.value.trim().length || 0) >= 2,
  },
  {
    id: "chk-var",
    label: () => !getCurrentGroupId()
      ? "选择组号后确定海报分析变量"
      : !isLotteryUnlocked()
      ? "先完成抽签揭晓"
      : getCurrentSample()
      ? "已锁定海报分析变量"
      : "海报分析变量已确定（默认本组指标）",
    level: "required",
    jumpN: () => isLotteryUnlocked() ? 5 : 3,
    check: () => Boolean(getCurrentGroupId()) && isLotteryUnlocked() && (!getCurrentSample() || Boolean(lockedPosterVariableKey)),
  },
  { id: "chk-gel",     label: "已上传胶图",      level: "required", jumpN: 6, check: () => Boolean(uploadedGelImageDataUrl) },
  { id: "chk-matrix",  label: "已提交 0/1 矩阵", level: "required", jumpN: 6, check: () => Boolean(finalStudentMatrix && finalStudentMatrixGroupId === getCurrentGroupId()) },
];

function renderPrePosterChecklist() {
  const listEl   = document.getElementById("prePosterChecklistList");
  const countEl  = document.getElementById("prePosterChecklistCount");
  const wrapEl   = document.getElementById("prePosterChecklist");
  if (!listEl || !countEl) return;

  const requiredItems = V320_CHECKLIST.filter((item) => item.level !== "optional");
  let doneCount = 0;
  const html = V320_CHECKLIST.map(({ id, label, level, jumpN, check }) => {
    const ok = check();
    const countable = level !== "optional";
    if (ok && countable) doneCount++;
    const status = ok ? "done" : level === "optional" ? "optional" : level === "warn" ? "warn" : "missing";
    const itemLabel = typeof label === "function" ? label() : label;
    const resolvedJumpN = typeof jumpN === "function" ? jumpN() : jumpN;
    const jumpBtn = (!ok && resolvedJumpN && level !== "optional")
      ? `<span class="pre-poster-checklist-jump" role="button" tabindex="0"
           onclick="(function(){var c=document.getElementById('stepCard${resolvedJumpN}');if(c){c.scrollIntoView({behavior:'smooth',block:'start'});}})()">前往</span>`
      : "";
    return `
      <li class="pre-poster-checklist-item" id="${id}" data-status="${status}">
        <span class="pre-poster-checklist-icon"></span>
        <span>${escapeHtml(itemLabel)}</span>
        ${jumpBtn}
      </li>`;
  }).join("");

  listEl.innerHTML = html;
  countEl.textContent = `${doneCount} / ${requiredItems.length}`;

  if (wrapEl) wrapEl.classList.toggle("all-done", doneCount === requiredItems.length);
}

// ── 统一刷新 ──────────────────────────────────────────────────────────────────
function v320RefreshAll() {
  updateStepNavStatus();
  renderPrePosterChecklist();
}

// ── 初始化入口 ────────────────────────────────────────────────────────────────
function initV320UX() {
  v320InjectStepBadges();
  initStepNav();
  initStepScrollObserver();

  v320HookLotteryConfirm();
  v320HookBasicInfoBloom();
  v320HookLockButton();
  v320HookMatrixSubmit();
  v320HookPosterGenerate();

  // 监听选组/选样本 → 刷新导航栏和清单
  groupSelect?.addEventListener("change",  v320RefreshAll);
  sampleSelect?.addEventListener("change", v320RefreshAll);

  // 胶图上传后刷新（上传是异步 FileReader，延迟一点）
  gelImageInput?.addEventListener("change", () => setTimeout(v320RefreshAll, 600));

  renderPrePosterChecklist();
}

/* ============================================================================
 *  课程工具箱入口 + Week2 Primer-BLAST 引物验证
 * ============================================================================ */

const WEEK2_DATA = window.ET_WEEK2_DATA;
const WEEK2_STORAGE_KEY = WEEK2_DATA?.meta?.storageKey || "et_week2_primer_blast_workspace";
const WEEK2_SCHEMA_VERSION = "2.9.0";
const WEEK2_TAXON_NAMES = [
  "Porphyromonas gingivalis",
  "Streptococcus sanguinis",
  "Streptococcus sobrinus",
  "Streptococcus mutans",
  "Escherichia coli",
  "P. gingivalis",
  "S. sanguinis",
  "S. sobrinus",
  "S. mutans",
  "Neisseria",
  "Rothia",
];

let currentWeek2PairId = WEEK2_DATA?.pairs?.[0]?.id || "";
let week2DraftTimer = null;
let week2DraftBannerDismissed = false;
let week2CompletionPanelVisible = false;
let week2Workspace = createEmptyWeek2Workspace();

function getPageEl(id) {
  return document.getElementById(id);
}

function setActiveCoursePage(pageKey, options = {}) {
  const landing = getPageEl("landingPage");
  const week2 = getPageEl("week2Page");
  const week4 = getPageEl("week4Page");
  const pages = { landing, week2, week4 };
  const next = pages[pageKey] ? pageKey : "landing";

  Object.entries(pages).forEach(([key, el]) => {
    if (el) el.hidden = key !== next;
  });

  document.body.dataset.activePage = next;
  document.body.classList.toggle("week2-active", next === "week2");
  document.body.classList.toggle("week4-active", next === "week4");
  document.body.classList.toggle("landing-active", next === "landing");

  const titles = {
    landing: "《ET创新实验》教学工具箱",
    week2: "《ET创新实验》Week2 Primer-BLAST 引物验证",
    week4: "《ET创新实验》Week4 口腔菌群海报生成器",
  };
  document.title = titles[next] || titles.landing;

  if (options.updateHash !== false) {
    const nextHash = next === "landing" ? "" : `#${next}`;
    const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
    window.history.replaceState(null, "", nextUrl);
  }

  window.scrollTo({ top: 0, behavior: options.instant ? "auto" : "smooth" });

  if (next === "week4") {
    updateStepNavStatus();
    renderPrePosterChecklist();
    window.dispatchEvent(new Event("resize"));
  }
  if (next === "week2") {
    renderWeek2Output();
    maybeShowWeek2DraftBanner();
  }
}

function handleRouteChange(route, options = {}) {
  setActiveCoursePage(route === "week2" || route === "week4" ? route : "landing", options);
}

function showLanding() {
  handleRouteChange("landing");
}

function showWeek2() {
  handleRouteChange("week2");
}

function showWeek4() {
  handleRouteChange("week4");
}

window.showLanding = showLanding;
window.showWeek2 = showWeek2;
window.showWeek4 = showWeek4;

function initCourseShell() {
  getPageEl("enterWeek2Btn")?.setAttribute("data-route", "week2");
  getPageEl("enterWeek4Btn")?.setAttribute("data-route", "week4");

  document.addEventListener("click", (event) => {
    const routeButton = event.target.closest("[data-route]");
    if (!routeButton) return;
    const route = routeButton.dataset.route || "landing";
    event.preventDefault();
    handleRouteChange(route);
  });

  window.addEventListener("hashchange", () => {
    const route = window.location.hash.replace("#", "");
    handleRouteChange(route, {
      updateHash: false,
      instant: true,
    });
  });

  const initialRoute = window.location.hash.replace("#", "");
  handleRouteChange(initialRoute, {
    updateHash: false,
    instant: true,
  });
}

function week2El(id) {
  return document.getElementById(id);
}

function renderTaxaText(value) {
  let html = escapeHtml(value || "");
  WEEK2_TAXON_NAMES.forEach((name) => {
    const safeName = escapeHtml(name);
    const pattern = new RegExp(`(^|[^A-Za-z])(${safeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?=$|[^A-Za-z])`, "g");
    html = html.replace(pattern, `$1<em class="taxon-name">$2</em>`);
  });
  return html;
}

function createEmptyWeek2PairInput() {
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

function createEmptyWeek2Workspace() {
  return {
    tool: "et-week2-primer-blast",
    schemaVersion: WEEK2_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    selectedPairId: WEEK2_DATA?.pairs?.[0]?.id || "",
    anonymousCode: "",
    groupNumber: "",
    memberRank: "",
    pairRecords: {},
  };
}

function getCurrentWeek2Pair() {
  return WEEK2_DATA?.pairs?.find((pair) => pair.id === currentWeek2PairId) || WEEK2_DATA?.pairs?.[0] || null;
}

function getWeek2LocationLabel(value) {
  return WEEK2_DATA?.locationOptions?.find((option) => option.value === value)?.label || "未选择";
}

function getWeek2HitValue() {
  return document.querySelector("input[name='week2Hit']:checked")?.value || "";
}

function setWeek2HitValue(value) {
  document.querySelectorAll("input[name='week2Hit']").forEach((input) => {
    input.checked = input.value === value;
  });
}

function readNumberFromInput(id) {
  const value = week2El(id)?.value;
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function readTextFromInput(id) {
  return week2El(id)?.value?.trim() || "";
}

function getWeek2IdentityFromControls() {
  return {
    anonymousCode: readTextFromInput("week2AnonymousCode"),
    groupNumber: week2El("week2GroupNumber")?.value || "",
    memberRank: week2El("week2MemberRank")?.value || "",
  };
}

function applyWeek2IdentityToControls() {
  if (week2El("week2AnonymousCode")) week2El("week2AnonymousCode").value = week2Workspace.anonymousCode || "";
  if (week2El("week2GroupNumber")) week2El("week2GroupNumber").value = week2Workspace.groupNumber || "";
  if (week2El("week2MemberRank")) week2El("week2MemberRank").value = week2Workspace.memberRank || "";
}

function syncWeek2IdentityFromControls() {
  Object.assign(week2Workspace, getWeek2IdentityFromControls());
}

function setWeek2Status(text, type) {
  const status = week2El("week2Status");
  if (!status) return;
  if (!text) {
    status.textContent = "";
    status.removeAttribute("data-type");
    return;
  }
  status.textContent = text;
  status.dataset.type = type || "info";
}

function getWeek2PairRecord(pairId) {
  return week2Workspace.pairRecords?.[pairId] || null;
}

function getWeek2PairInput(pairId) {
  return getWeek2PairRecord(pairId)?.input || createEmptyWeek2PairInput();
}

function getWeek2CompletionCount() {
  return (WEEK2_DATA?.pairs || []).filter((pair) => isWeek2PairCompleted(pair.id)).length;
}

function areAllWeek2PairsCompleted() {
  return getWeek2CompletionCount() === (WEEK2_DATA?.pairs?.length || 0);
}

function getWeek2PairStatus(pairId) {
  const record = getWeek2PairRecord(pairId);
  const pair = WEEK2_DATA?.pairs?.find((item) => item.id === pairId);
  if (record?.saved && pair && isWeek2PairInputComplete(record.input, pair)) {
    const studentJudgement = normalizeWeek2PairInput(record.input).studentJudgement;
    return studentJudgement.overall === "适合"
      ? { text: "适合", className: "suitable" }
      : { text: "不适合", className: "unsuitable" };
  }
  if (record?.saved) return { text: "已保存", className: "saved" };
  if (record && hasMeaningfulWeek2PairInput(record.input)) return { text: "草稿", className: "draft" };
  return { text: "未完成", className: "empty" };
}

function renderWeek2PairControls() {
  if (!WEEK2_DATA?.pairs?.length) return;
  const pairSelect = week2El("week2PairSelect");
  const pairGrid = week2El("week2PairGrid");

  if (pairSelect) {
    pairSelect.innerHTML = WEEK2_DATA.pairs
      .map((pair) => `<option value="${escapeHtml(pair.id)}">${escapeHtml(pair.id)}｜${escapeHtml(pair.title)}</option>`)
      .join("");
    pairSelect.value = currentWeek2PairId;
  }

  if (pairGrid) {
    pairGrid.innerHTML = WEEK2_DATA.pairs
      .map((pair) => {
        const active = pair.id === currentWeek2PairId ? " active" : "";
        const templateText = pair.template || "不填";
        const status = getWeek2PairStatus(pair.id);
        return `
          <button class="primer-card${active} status-${status.className}" type="button" data-pair-id="${escapeHtml(pair.id)}">
            <span class="primer-card-topline">
              <span class="primer-card-id">${escapeHtml(pair.id)}</span>
              <span class="pair-status-badge">${escapeHtml(status.text)}</span>
            </span>
            <strong>${renderTaxaText(pair.title)}</strong>
            <span>${renderTaxaText(pair.target)}</span>
            <span class="pair-category">${escapeHtml(pair.category || "引物案例")}</span>
            <small>Template：${escapeHtml(templateText)}｜预期：${escapeHtml(pair.expectedProductText)}</small>
          </button>
        `;
      })
      .join("");
  }
}

function renderWeek2PairDetail() {
  const pair = getCurrentWeek2Pair();
  const detail = week2El("week2PairDetail");
  if (!pair || !detail) return;

  const templateText = pair.template || "不填";
  const templateDisabled = pair.template ? "" : " disabled";
  detail.innerHTML = `
    <div class="primer-detail-head">
      <div>
        <span class="primer-card-id">${escapeHtml(pair.id)}</span>
        <h3>${renderTaxaText(pair.title)}</h3>
      </div>
      <span class="badge ok">案例已选择</span>
    </div>
    <dl class="primer-detail-grid">
      <div><dt>设计目标</dt><dd>${renderTaxaText(pair.target)}</dd></div>
      <div><dt>PCR Template</dt><dd>${escapeHtml(templateText)}</dd></div>
      <div><dt>Organism</dt><dd>${renderTaxaText(pair.organism)}</dd></div>
      <div><dt>Database</dt><dd>${escapeHtml(pair.database)}</dd></div>
      <div><dt>预期产物长度</dt><dd>${escapeHtml(pair.expectedProductText)}</dd></div>
      ${pair.focus ? `<div><dt>观察重点</dt><dd>${escapeHtml(pair.focus)}</dd></div>` : ""}
    </dl>
    <div class="primer-sequence-box">
      <div>
        <span>Forward primer</span>
        <code>${escapeHtml(pair.forward)}</code>
        <button class="btn secondary compact-btn" type="button" data-week2-copy="forward">复制 Forward primer</button>
      </div>
      <div>
        <span>Reverse primer</span>
        <code>${escapeHtml(pair.reverse)}</code>
        <button class="btn secondary compact-btn" type="button" data-week2-copy="reverse">复制 Reverse primer</button>
      </div>
      <div>
        <span>Organism</span>
        <code>${escapeHtml(pair.organism)}</code>
        <button class="btn secondary compact-btn" type="button" data-week2-copy="organism">复制 Organism</button>
      </div>
      <div>
        <span>PCR Template</span>
        <code>${escapeHtml(templateText)}</code>
        <button class="btn secondary compact-btn" type="button" data-week2-copy="template"${templateDisabled}>复制 PCR Template</button>
      </div>
    </div>
  `;
}

function renderWeek2IupacCard() {
  const grid = week2El("week2IupacGrid");
  if (!grid || !WEEK2_DATA?.iupacCodes) return;
  grid.innerHTML = WEEK2_DATA.iupacCodes
    .map((item) => `
      <div class="iupac-item">
        <strong>${escapeHtml(item.code)}</strong>
        <span>${escapeHtml(item.bases)}</span>
      </div>
    `)
    .join("");
}

function renderWeek2LocationOptions() {
  const select = week2El("week2LocationSelect");
  if (!select || !WEEK2_DATA?.locationOptions) return;
  select.innerHTML = [
    `<option value="">请选择产物落位</option>`,
    ...WEEK2_DATA.locationOptions.map((option) => (
      `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`
    )),
  ].join("");
}

function clearWeek2ResultInputs() {
  setWeek2HitValue("");
  [
    "week2ProductLength",
    "week2ForwardLength",
    "week2ForwardTm",
    "week2ForwardGc",
    "week2ForwardSelf",
    "week2ForwardSelf3",
    "week2ReverseLength",
    "week2ReverseTm",
    "week2ReverseGc",
    "week2ReverseSelf",
    "week2ReverseSelf3",
    "week2StudentTargeting",
    "week2StudentProductLength",
    "week2StudentTargetLogic",
    "week2StudentPrimerParams",
    "week2StudentOverall",
    "week2StudentRationale",
  ].forEach((id) => {
    const input = week2El(id);
    if (input) input.value = "";
  });
  const locationSelect = week2El("week2LocationSelect");
  if (locationSelect) locationSelect.value = "";
  updateWeek2HitDependentControls();
}

function getCurrentWeek2InputFromControls() {
  return {
    hit: getWeek2HitValue(),
    productLength: readNumberFromInput("week2ProductLength"),
    location: week2El("week2LocationSelect")?.value || "",
    forwardParams: collectWeek2PrimerParams("forward"),
    reverseParams: collectWeek2PrimerParams("reverse"),
    studentJudgement: collectWeek2StudentJudgement(),
  };
}

function setWeek2ControlsFromInput(input) {
  const normalized = normalizeWeek2PairInput(input);
  setWeek2HitValue(normalized.hit);
  if (week2El("week2ProductLength")) {
    week2El("week2ProductLength").value = Number.isFinite(normalized.productLength) ? normalized.productLength : "";
  }
  if (week2El("week2LocationSelect")) {
    week2El("week2LocationSelect").value = normalized.location || "";
  }

  [
    ["week2ForwardLength", normalized.forwardParams.length],
    ["week2ForwardTm", normalized.forwardParams.tm],
    ["week2ForwardGc", normalized.forwardParams.gc],
    ["week2ForwardSelf", normalized.forwardParams.self],
    ["week2ForwardSelf3", normalized.forwardParams.self3],
    ["week2ReverseLength", normalized.reverseParams.length],
    ["week2ReverseTm", normalized.reverseParams.tm],
    ["week2ReverseGc", normalized.reverseParams.gc],
    ["week2ReverseSelf", normalized.reverseParams.self],
    ["week2ReverseSelf3", normalized.reverseParams.self3],
  ].forEach(([id, value]) => {
    const inputEl = week2El(id);
    if (inputEl) inputEl.value = Number.isFinite(value) ? value : "";
  });

  updateWeek2HitDependentControls();
  setWeek2StudentJudgementControls(normalized.studentJudgement, getCurrentWeek2Pair());
}

function selectWeek2Pair(pairId, options = {}) {
  if (!WEEK2_DATA?.pairs?.some((pair) => pair.id === pairId)) return;
  if (!options.skipStoreCurrent) {
    storeCurrentWeek2PairDraft({ markUnsaved: false });
  }
  currentWeek2PairId = pairId;
  week2Workspace.selectedPairId = pairId;

  const pairSelect = week2El("week2PairSelect");
  if (pairSelect) pairSelect.value = currentWeek2PairId;

  renderWeek2PairControls();
  renderWeek2PairDetail();
  setWeek2ControlsFromInput(getWeek2PairInput(pairId));

  renderWeek2Output();
  if (options.save !== false) scheduleWeek2DraftSave();
}

function collectWeek2PrimerParams(prefix) {
  const cap = prefix === "forward" ? "Forward" : "Reverse";
  return {
    length: readNumberFromInput(`week2${cap}Length`),
    tm: readNumberFromInput(`week2${cap}Tm`),
    gc: readNumberFromInput(`week2${cap}Gc`),
    self: readNumberFromInput(`week2${cap}Self`),
    self3: readNumberFromInput(`week2${cap}Self3`),
  };
}

function normalizeWeek2PairInput(input) {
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

function collectWeek2StudentJudgement() {
  return {
    targeting: week2El("week2StudentTargeting")?.value || "",
    productLength: week2El("week2StudentProductLength")?.value || "",
    targetLogic: week2El("week2StudentTargetLogic")?.value || "",
    primerParams: week2El("week2StudentPrimerParams")?.value || "",
    overall: week2El("week2StudentOverall")?.value || "",
    rationale: readTextFromInput("week2StudentRationale"),
  };
}

function setWeek2StudentJudgementControls(studentJudgement, pair = getCurrentWeek2Pair()) {
  const normalized = { ...createEmptyWeek2PairInput().studentJudgement, ...(studentJudgement || {}) };
  const controls = [
    ["week2StudentTargeting", normalized.targeting],
    ["week2StudentProductLength", normalized.productLength],
    ["week2StudentPrimerParams", normalized.primerParams],
    ["week2StudentOverall", normalized.overall],
  ];
  controls.forEach(([id, value]) => {
    const control = week2El(id);
    if (control) control.value = value || "";
  });

  const targetLogic = week2El("week2StudentTargetLogic");
  if (targetLogic) {
    const hasTemplate = Boolean(pair?.template);
    targetLogic.disabled = !hasTemplate;
    targetLogic.value = hasTemplate ? (normalized.targetLogic || "") : "不考察";
  }
  const rationale = week2El("week2StudentRationale");
  if (rationale) rationale.value = normalized.rationale || "";
}

function collectWeek2Workspace() {
  syncWeek2IdentityFromControls();
  const pair = getCurrentWeek2Pair();
  storeCurrentWeek2PairDraft({ markUnsaved: false, skipSave: true });
  return {
    tool: "et-week2-primer-blast",
    schemaVersion: WEEK2_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    selectedPairId: pair?.id || currentWeek2PairId,
    anonymousCode: week2Workspace.anonymousCode || "",
    groupNumber: week2Workspace.groupNumber || "",
    memberRank: week2Workspace.memberRank || "",
    pairRecords: week2Workspace.pairRecords || {},
  };
}

function hasMeaningfulWeek2Workspace(workspace) {
  if (!workspace) return false;
  if (workspace.anonymousCode || workspace.groupNumber || workspace.memberRank) return true;
  if (workspace.student && Object.values(workspace.student).some(Boolean)) return true;
  return Object.values(workspace.pairRecords || {}).some((record) => {
    return record?.saved || hasMeaningfulWeek2PairInput(record?.input);
  });
}

function hasMeaningfulWeek2PairInput(input) {
  const normalized = normalizeWeek2PairInput(input);
  if (normalized.hit || normalized.location || Number.isFinite(normalized.productLength)) return true;
  if (Object.values(normalized.studentJudgement || {}).some(Boolean)) return true;
  return [...Object.values(normalized.forwardParams), ...Object.values(normalized.reverseParams)]
    .some((value) => Number.isFinite(value));
}

function isWeek2PairInputComplete(input, pair) {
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

function isWeek2PairCompleted(pairId) {
  const record = getWeek2PairRecord(pairId);
  const pair = WEEK2_DATA?.pairs?.find((item) => item.id === pairId);
  return Boolean(record?.saved && isWeek2PairInputComplete(record.input, pair));
}

function formatWeek2Decimal(value, digits = 1) {
  if (!Number.isFinite(value)) return "未填写";
  const fixed = Number(value).toFixed(digits);
  return fixed.replace(/\.0$/, "");
}

function evaluateWeek2PairInput(input, pair = getCurrentWeek2Pair()) {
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

function evaluateWeek2Workspace(workspace = collectWeek2Workspace()) {
  const pair = WEEK2_DATA?.pairs?.find((item) => item.id === workspace.selectedPairId) || getCurrentWeek2Pair();
  const record = workspace.pairRecords?.[pair?.id] || {};
  return evaluateWeek2PairInput(record.input || getCurrentWeek2InputFromControls(), pair);
}

function formatWeek2Number(value, unit) {
  return Number.isFinite(value) ? `${value}${unit ? ` ${unit}` : ""}` : "未填写";
}

function formatWeek2PrimerParams(params) {
  const normalized = { ...createEmptyWeek2PairInput().forwardParams, ...(params || {}) };
  return [
    `长度 ${formatWeek2Number(normalized.length, "nt")}`,
    `Tm ${formatWeek2Number(normalized.tm, "℃")}`,
    `GC ${formatWeek2Number(normalized.gc, "%")}`,
    `Self ${formatWeek2Number(normalized.self, "")}`,
    `Self 3′ ${formatWeek2Number(normalized.self3, "")}`,
  ].join("；");
}

function calculateWeek2TmDelta(input) {
  const normalized = normalizeWeek2PairInput(input);
  const forwardTm = normalized.forwardParams.tm;
  const reverseTm = normalized.reverseParams.tm;
  return Number.isFinite(forwardTm) && Number.isFinite(reverseTm)
    ? Math.abs(forwardTm - reverseTm)
    : null;
}

function formatWeek2ProductLengthDiff(evaluation, pair) {
  if (!pair?.expectedProductLength) return "不预设";
  return Number.isFinite(evaluation?.lengthDiffPercent)
    ? `${formatWeek2Decimal(evaluation.lengthDiffPercent, 1)}%`
    : "未计算";
}

function renderWeek2JudgePanel(evaluation) {
  const panel = week2El("week2JudgePanel");
  if (!panel) return;
  const items = Object.values(evaluation.judgments);
  panel.innerHTML = `
    <div class="judge-grid">
      ${items.map((item) => {
        const isNA = item.pass === null;
        const cssClass = isNA ? "na" : (item.pass ? "pass" : "fail");
        const statusText = isNA ? "不考察" : (item.pass ? "未触发提醒" : "需关注");
        return `
          <div class="judge-item ${cssClass}">
            <div class="judge-item-head">
              <span>${escapeHtml(item.label)}</span>
              <strong>${statusText}</strong>
            </div>
            <p>${escapeHtml(item.reason)}</p>
          </div>
        `;
      }).join("")}
    </div>
    <div class="week2-classroom-note">这些提示只用于辅助检查数据，不替代你的最终判定；请在第 5 步手动选择各项是否合格，并填写一句话依据。</div>
  `;
}

function renderWeek2ResultCard(input, evaluation) {
  const resultCard = week2El("week2ResultCard");
  if (!resultCard) return;
  const normalized = normalizeWeek2PairInput(input);
  const record = getWeek2PairRecord(currentWeek2PairId);
  const hitText = normalized.hit === "yes" ? "是" : normalized.hit === "no" ? "否" : "未选择";
  const lengthText = normalized.hit === "no"
    ? "未命中，不填 bp"
    : formatWeek2Number(normalized.productLength, "bp");
  const pair = evaluation.pair;
  const locationText = pair?.template ? getWeek2LocationLabel(normalized.location) : "不考察";
  const saveStateText = record?.saved ? "当前 Pair 已保存" : "当前 Pair 尚未保存";
  const student = normalized.studentJudgement || createEmptyWeek2PairInput().studentJudgement;
  const studentRows = [
    ["靶向性", student.targeting],
    ["产物长度", student.productLength],
    ["靶点逻辑", pair?.template ? student.targetLogic : "不考察"],
    ["理化参数", student.primerParams],
    ["综合判定", student.overall],
  ].map(([label, value]) => `
    <div class="result-table-row">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value || "未选择")}</strong>
    </div>
  `).join("");
  const tmDelta = calculateWeek2TmDelta(normalized);
  const diffText = formatWeek2ProductLengthDiff(evaluation, pair);

  resultCard.innerHTML = `
    <div class="result-card-head">
      <div>
        <span class="primer-card-id">${escapeHtml(pair?.id || "-")}</span>
        <h3>${renderTaxaText(pair?.title || "未选择案例")}</h3>
      </div>
      <span class="result-badge neutral">${escapeHtml(saveStateText)}</span>
    </div>

    <div class="result-summary-grid">
      <div><span>匿名编码</span><strong>${escapeHtml(week2Workspace.anonymousCode || "未填写")}</strong></div>
      <div><span>组号</span><strong>${escapeHtml(week2Workspace.groupNumber || "未填写")}</strong></div>
      <div><span>组内序号</span><strong>${escapeHtml(week2Workspace.memberRank || "未填写")}</strong></div>
      <div><span>是否命中</span><strong>${escapeHtml(hitText)}</strong></div>
      <div><span>实际产物长度</span><strong>${escapeHtml(lengthText)}</strong></div>
      <div><span>与预期长度差异</span><strong>${escapeHtml(diffText)}</strong></div>
      <div><span>产物落位</span><strong>${escapeHtml(locationText)}</strong></div>
      <div><span>Tm 差</span><strong>${escapeHtml(formatWeek2Number(tmDelta, "℃"))}</strong></div>
    </div>

    <div class="result-primer-lines">
      <p><strong>Forward primer 参数：</strong>${escapeHtml(formatWeek2PrimerParams(normalized.forwardParams))}</p>
      <p><strong>Reverse primer 参数：</strong>${escapeHtml(formatWeek2PrimerParams(normalized.reverseParams))}</p>
    </div>

    <div class="result-table">
      ${studentRows}
    </div>

    <div class="result-conclusion">
      <strong>系统提示</strong>
      <p>${escapeHtml(evaluation.systemHints.join("；"))}</p>
      <strong>一句话依据</strong>
      <p>${escapeHtml(student.rationale || "未填写")}</p>
    </div>
  `;
}

function renderWeek2Output() {
  if (!WEEK2_DATA?.pairs?.length) return;
  updateWeek2HitDependentControls();
  syncWeek2IdentityFromControls();
  const input = getCurrentWeek2InputFromControls();
  const evaluation = evaluateWeek2PairInput(input, getCurrentWeek2Pair());
  renderWeek2JudgePanel(evaluation);
  renderWeek2ResultCard(input, evaluation);
  renderWeek2PairControls();
  renderWeek2ProgressPanel();
  renderWeek2CompletionPanel();
  renderWeek2FullReport();
  updateWeek2ExportControls();
}

function updateWeek2HitDependentControls() {
  const hit = getWeek2HitValue();
  const pair = getCurrentWeek2Pair();
  const hasTemplate = Boolean(pair?.template);
  const lengthInput = week2El("week2ProductLength");
  const lengthHelp = week2El("week2ProductLengthHelp");
  const locationRow = week2El("week2LocationRow");
  const locationNA = week2El("week2LocationNA");
  const locationSelect = week2El("week2LocationSelect");

  if (locationRow) {
    const locationLabel = locationRow.querySelector("label");
    if (locationLabel) locationLabel.hidden = !hasTemplate;
  }
  if (locationNA) locationNA.hidden = hasTemplate;
  const studentTargetLogic = week2El("week2StudentTargetLogic");
  if (studentTargetLogic) {
    studentTargetLogic.disabled = !hasTemplate;
    if (!hasTemplate) studentTargetLogic.value = "不考察";
  }

  if (hit === "no") {
    if (lengthInput) {
      lengthInput.value = "";
      lengthInput.disabled = true;
      lengthInput.placeholder = "未命中，不填 bp";
    }
    if (lengthHelp) lengthHelp.textContent = "未命中，不填 bp";
    if (locationSelect && hasTemplate) {
      locationSelect.value = "";
      locationSelect.disabled = true;
    }
  } else {
    if (lengthInput) {
      lengthInput.disabled = false;
      lengthInput.placeholder = "只填数字";
    }
    if (lengthHelp) lengthHelp.textContent = "单位：bp";
    if (locationSelect) {
      locationSelect.disabled = !hasTemplate;
      if (hasTemplate && hit === "yes" && locationSelect.value === "miss") locationSelect.value = "";
    }
  }
}

function scheduleWeek2DraftSave() {
  window.clearTimeout(week2DraftTimer);
  week2DraftTimer = window.setTimeout(saveWeek2Draft, 250);
}

function storeCurrentWeek2PairDraft({ markUnsaved = false, skipSave = false } = {}) {
  if (!currentWeek2PairId) return;
  syncWeek2IdentityFromControls();
  const existing = getWeek2PairRecord(currentWeek2PairId);
  const input = getCurrentWeek2InputFromControls();
  const meaningful = hasMeaningfulWeek2PairInput(input);

  if (!meaningful && !existing?.saved) {
    delete week2Workspace.pairRecords[currentWeek2PairId];
  } else {
    const shouldKeepSaved = existing?.saved && !markUnsaved;
    const evaluation = meaningful ? evaluateWeek2PairInput(input, getCurrentWeek2Pair()) : null;
    week2Workspace.pairRecords[currentWeek2PairId] = {
      input,
      saved: shouldKeepSaved,
      savedAt: shouldKeepSaved ? existing?.savedAt || new Date().toISOString() : existing?.savedAt || "",
      evaluation: shouldKeepSaved ? evaluation : null,
    };
  }

  week2Workspace.selectedPairId = currentWeek2PairId;
  week2Workspace.savedAt = new Date().toISOString();
  if (!skipSave) scheduleWeek2DraftSave();
}

function saveWeek2Draft() {
  try {
    storeCurrentWeek2PairDraft({ markUnsaved: false, skipSave: true });
    if (!hasMeaningfulWeek2Workspace(week2Workspace)) {
      if (document.body.dataset.activePage === "week2") {
        localStorage.removeItem(WEEK2_STORAGE_KEY);
      }
      return;
    }
    week2Workspace.schemaVersion = WEEK2_SCHEMA_VERSION;
    week2Workspace.savedAt = new Date().toISOString();
    localStorage.setItem(WEEK2_STORAGE_KEY, JSON.stringify(week2Workspace));
  } catch (error) {
    console.warn("Week2 草稿保存失败：", error);
  }
}

function loadWeek2Draft() {
  try {
    const raw = localStorage.getItem(WEEK2_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function showWeek2DraftBanner() {
  const banner = week2El("week2DraftBanner");
  if (banner) {
    banner.hidden = false;
    banner.classList.remove("is-hidden");
  }
}

function hideWeek2DraftBanner() {
  const banner = week2El("week2DraftBanner");
  if (banner) {
    banner.hidden = true;
    banner.classList.add("is-hidden");
  }
}

function maybeShowWeek2DraftBanner() {
  const draft = migrateWeek2Workspace(loadWeek2Draft());
  if (
    !week2DraftBannerDismissed &&
    hasMeaningfulWeek2Workspace(draft) &&
    !hasMeaningfulWeek2Workspace(week2Workspace)
  ) {
    showWeek2DraftBanner();
  } else {
    hideWeek2DraftBanner();
  }
}

function clearWeek2Draft() {
  try {
    localStorage.removeItem(WEEK2_STORAGE_KEY);
  } catch (error) {
    /* ignore */
  }
}

function migrateWeek2Workspace(workspace) {
  if (!workspace || typeof workspace !== "object") return null;
  const migrated = createEmptyWeek2Workspace();
  migrated.schemaVersion = WEEK2_SCHEMA_VERSION;
  migrated.selectedPairId = workspace.selectedPairId || WEEK2_DATA?.pairs?.[0]?.id || "";
  migrated.anonymousCode = workspace.anonymousCode || workspace.student?.anonymousCode || workspace.student?.name || "";
  migrated.groupNumber = workspace.groupNumber || workspace.student?.groupNumber || workspace.student?.group || "";
  migrated.memberRank = workspace.memberRank || workspace.student?.memberRank || "";

  if (workspace.pairRecords && typeof workspace.pairRecords === "object") {
    Object.keys(workspace.pairRecords).forEach((pairId) => {
      const pair = WEEK2_DATA?.pairs?.find((item) => item.id === pairId);
      if (!pair) return;
      const record = workspace.pairRecords[pairId] || {};
      const input = normalizeWeek2PairInput(record.input);
      const evaluation = hasMeaningfulWeek2PairInput(input) ? evaluateWeek2PairInput(input, pair) : null;
      migrated.pairRecords[pairId] = {
        input,
        saved: Boolean(record.saved),
        savedAt: record.savedAt || "",
        evaluation: record.saved ? evaluation : null,
      };
    });
    return migrated;
  }

  if (Array.isArray(workspace.pairs)) {
    workspace.pairs.forEach((item) => {
      const pair = WEEK2_DATA?.pairs?.find((candidate) => candidate.id === item.pairId);
      if (!pair) return;
      const input = normalizeWeek2PairInput({
        hit: item.input?.hit,
        productLength: item.input?.productLength,
        location: item.input?.location,
        forwardParams: item.input?.forwardParams,
        reverseParams: item.input?.reverseParams,
        studentJudgement: item.studentJudgement,
      });
      migrated.pairRecords[pair.id] = {
        input,
        saved: isWeek2PairInputComplete(input, pair),
        savedAt: item.savedAt || workspace.exportedAt || "",
        evaluation: evaluateWeek2PairInput(input, pair),
      };
    });
    return migrated;
  }

  if (workspace.selectedPairId && (workspace.result || workspace.primers)) {
    const pair = WEEK2_DATA?.pairs?.find((candidate) => candidate.id === workspace.selectedPairId);
    if (pair) {
      const input = normalizeWeek2PairInput({
        hit: workspace.result?.hit,
        productLength: workspace.result?.productLength,
        location: workspace.result?.location,
        forwardParams: workspace.primers?.forward,
        reverseParams: workspace.primers?.reverse,
      });
      migrated.pairRecords[pair.id] = {
        input,
        saved: Boolean(workspace.judgments || workspace.saved),
        savedAt: workspace.savedAt || "",
        evaluation: evaluateWeek2PairInput(input, pair),
      };
    }
  }
  return migrated;
}

function applyWeek2Workspace(workspace) {
  const migrated = migrateWeek2Workspace(workspace);
  if (!migrated) return;
  week2Workspace = migrated;
  currentWeek2PairId = migrated.selectedPairId || WEEK2_DATA?.pairs?.[0]?.id || "";
  applyWeek2IdentityToControls();
  selectWeek2Pair(currentWeek2PairId, { save: false, skipStoreCurrent: true });
  renderWeek2Output();
}

async function copyWeek2Text(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    /* fall back below */
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-1000px";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
}

function getWeek2CopyValue(field) {
  const pair = getCurrentWeek2Pair();
  if (!pair) return "";
  const map = {
    forward: pair.forward,
    reverse: pair.reverse,
    organism: pair.organism,
    template: pair.template,
  };
  return map[field] || "";
}

function buildWeek2SummaryText() {
  const full = buildWeek2FullExport();
  const lines = [
    "《ET创新实验》Week2 Primer-BLAST 引物验证完整结果",
    `匿名编码：${full.anonymousCode || "未填写"}`,
    `组号：${full.groupNumber || "未填写"}`,
    `组内序号：${full.memberRank || "未填写"}`,
    `导出时间：${full.exportedAt}`,
    "",
  ];
  full.pairs.forEach((item) => {
    lines.push(`${item.pairId}｜${item.title}`);
    lines.push(`是否命中：${item.input.hit === "yes" ? "是" : "否"}；实际产物长度：${item.input.hit === "no" ? "未命中，不填 bp" : formatWeek2Number(item.input.productLength, "bp")}；与预期差异：${formatWeek2ExportDiff(item)}；产物落位：${item.template ? getWeek2LocationLabel(item.input.location) : "不考察"}；Tm 差：${formatWeek2Number(item.tmDelta, "℃")}`);
    lines.push(`Forward：${formatWeek2PrimerParams(item.input.forwardParams)}`);
    lines.push(`Reverse：${formatWeek2PrimerParams(item.input.reverseParams)}`);
    lines.push(`系统提示：${item.systemHints.join("；")}`);
    lines.push(`学生判定：靶向性${item.studentJudgement.targeting}；产物长度${item.studentJudgement.productLength}；靶点逻辑${item.studentJudgement.targetLogic}；理化参数${item.studentJudgement.primerParams}；综合${item.studentJudgement.overall}`);
    lines.push(`一句话依据：${item.studentJudgement.rationale}`);
    lines.push("");
  });
  return lines.join("\n");
}

function formatWeek2ExportDiff(item) {
  return Number.isFinite(item.productLengthDifferencePercent)
    ? `${formatWeek2Decimal(item.productLengthDifferencePercent, 1)}%`
    : (item.expectedProductLength ? "未计算" : "不预设");
}

function exportWeek2Json() {
  if (!requireAllWeek2PairsComplete()) return;
  const fullExport = buildWeek2FullExport();

  const blob = new Blob([JSON.stringify(fullExport, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const code = (fullExport.anonymousCode || "NoCode").replace(/[^\w-]+/g, "");
  a.href = url;
  a.download = `ET_Week2_PrimerBLAST_AllPairs_${code}_${formatDateStamp()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  setWeek2Status("9 对引物完整结果已导出为 JSON 文件。", "ok");
  saveWeek2Draft();
}

function bindWeek2Events() {
  week2El("week2PairSelect")?.addEventListener("change", (event) => {
    selectWeek2Pair(event.target.value);
  });

  week2El("week2PairGrid")?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-pair-id]");
    if (!card) return;
    selectWeek2Pair(card.dataset.pairId);
  });

  week2El("week2PairDetail")?.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-week2-copy]");
    if (!btn || btn.disabled) return;
    const value = getWeek2CopyValue(btn.dataset.week2Copy);
    if (!value) {
      setWeek2Status("本案例不需要填写 PCR Template。", "info");
      return;
    }
    const ok = await copyWeek2Text(value);
    setWeek2Status(ok ? "已复制到剪贴板。" : "复制失败，请手动选中文本复制。", ok ? "ok" : "error");
  });

  [
    "week2AnonymousCode",
    "week2GroupNumber",
    "week2MemberRank",
    "week2ProductLength",
    "week2LocationSelect",
    "week2ForwardLength",
    "week2ForwardTm",
    "week2ForwardGc",
    "week2ForwardSelf",
    "week2ForwardSelf3",
    "week2ReverseLength",
    "week2ReverseTm",
    "week2ReverseGc",
    "week2ReverseSelf",
    "week2ReverseSelf3",
  ].forEach((id) => {
    const input = week2El(id);
    if (!input) return;
    const eventName = input.tagName === "SELECT" ? "change" : "input";
    input.addEventListener(eventName, () => {
      const isIdentityField = id === "week2AnonymousCode" || id === "week2GroupNumber" || id === "week2MemberRank";
      if (isIdentityField) {
        syncWeek2IdentityFromControls();
      } else {
        storeCurrentWeek2PairDraft({ markUnsaved: true, skipSave: true });
      }
      renderWeek2Output();
      scheduleWeek2DraftSave();
    });
  });

  document.querySelectorAll("input[name='week2Hit']").forEach((input) => {
    input.addEventListener("change", () => {
      updateWeek2HitDependentControls();
      storeCurrentWeek2PairDraft({ markUnsaved: true, skipSave: true });
      renderWeek2Output();
      scheduleWeek2DraftSave();
    });
  });

  week2El("week2SavePairBtn")?.addEventListener("click", saveCurrentWeek2PairResult);
  week2El("week2ToggleCompletionBtn")?.addEventListener("click", () => {
    week2CompletionPanelVisible = !week2CompletionPanelVisible;
    renderWeek2CompletionPanel();
  });

  week2El("week2CopySummaryBtn")?.addEventListener("click", async () => {
    if (!requireAllWeek2PairsComplete()) return;
    const ok = await copyWeek2Text(buildWeek2SummaryText());
    setWeek2Status(ok ? "9 对结果摘要已复制。" : "复制失败，请手动复制结果汇总。", ok ? "ok" : "error");
  });

  week2El("week2ExportJsonBtn")?.addEventListener("click", exportWeek2Json);
  week2El("week2PrintBtn")?.addEventListener("click", () => {
    if (!requireAllWeek2PairsComplete()) return;
    renderWeek2FullReport();
    saveWeek2Draft();
    window.print();
  });

  week2El("week2RestoreDraftBtn")?.addEventListener("click", () => {
    applyWeek2Workspace(loadWeek2Draft());
    hideWeek2DraftBanner();
    week2DraftBannerDismissed = true;
    setWeek2Status("已恢复上次 Week2 引物验证记录。", "info");
  });

  week2El("week2DiscardDraftBtn")?.addEventListener("click", () => {
    clearWeek2Draft();
    hideWeek2DraftBanner();
    week2DraftBannerDismissed = true;
    setWeek2Status("已忽略本地 Week2 草稿。本次填写会重新自动保存。", "info");
  });

  window.addEventListener("beforeunload", saveWeek2Draft);
}

function saveCurrentWeek2PairResult() {
  updateWeek2HitDependentControls();
  syncWeek2IdentityFromControls();
  const pair = getCurrentWeek2Pair();
  const input = getCurrentWeek2InputFromControls();

  if (!isWeek2PairInputComplete(input, pair)) {
    storeCurrentWeek2PairDraft({ markUnsaved: true, skipSave: true });
    saveWeek2Draft();
    const locationHint = pair?.template ? "、产物落位" : "";
    setWeek2Status(`请先补全当前 Pair 的命中情况、产物长度${locationHint}、两条引物的理化参数、学生判定和一句话依据。`, "warn");
    renderWeek2Output();
    return;
  }

  const evaluation = evaluateWeek2PairInput(input, pair);
  week2Workspace.pairRecords[pair.id] = {
    input,
    saved: true,
    savedAt: new Date().toISOString(),
    evaluation,
  };
  week2Workspace.selectedPairId = pair.id;
  saveWeek2Draft();
  const done = getWeek2CompletionCount();
  setWeek2Status(
    done === WEEK2_DATA.pairs.length
      ? "9 对引物已全部完成，可以导出完整结果。"
      : `${pair.id} 已保存，当前进度 ${done}/9。`,
    "ok"
  );
  renderWeek2Output();
}

function requireAllWeek2PairsComplete() {
  storeCurrentWeek2PairDraft({ markUnsaved: false, skipSave: true });
  const done = getWeek2CompletionCount();
  const total = WEEK2_DATA?.pairs?.length || 0;
  if (done === total) return true;
  week2CompletionPanelVisible = true;
  renderWeek2CompletionPanel();
  setWeek2Status(`请先完成 Pair A-Pair I 共 9 对引物的分析。当前已完成 ${done}/${total}。`, "warn");
  return false;
}

function updateWeek2ExportControls() {
  const ready = areAllWeek2PairsCompleted();
  ["week2ExportJsonBtn", "week2PrintBtn", "week2CopySummaryBtn"].forEach((id) => {
    const btn = week2El(id);
    if (!btn) return;
    btn.dataset.ready = ready ? "true" : "false";
    btn.title = ready ? "9 对引物已完成，可以导出。" : `当前已完成 ${getWeek2CompletionCount()}/${WEEK2_DATA?.pairs?.length || 9}。`;
  });
}

function renderWeek2ProgressPanel() {
  const panel = week2El("week2ProgressPanel");
  if (!panel) return;
  const total = WEEK2_DATA?.pairs?.length || 0;
  const done = getWeek2CompletionCount();
  const pct = total ? Math.round((done / total) * 100) : 0;
  panel.innerHTML = `
    <div class="week2-progress-head">
      <strong>9 对引物验证进度：${done}/${total}</strong>
      <span>${done === total ? "可以导出完整结果" : "保存每个 Pair 后自动更新"}</span>
    </div>
    <div class="week2-progress-track" aria-hidden="true">
      <div class="week2-progress-fill" style="width: ${pct}%"></div>
    </div>
  `;
}

function renderWeek2CompletionPanel() {
  const panel = week2El("week2CompletionPanel");
  if (!panel) return;
  panel.hidden = !week2CompletionPanelVisible;
  const rows = (WEEK2_DATA?.pairs || []).map((pair) => {
    const status = getWeek2PairStatus(pair.id);
    const record = getWeek2PairRecord(pair.id);
    const student = normalizeWeek2PairInput(record?.input).studentJudgement;
    const overall = record?.saved ? student.overall || "-" : "-";
    return `
      <button class="completion-row" type="button" data-pair-id="${escapeHtml(pair.id)}">
        <span>${escapeHtml(pair.id)}</span>
        <strong>${renderTaxaText(pair.title)}</strong>
        <span>${escapeHtml(pair.category || "-")}</span>
        <span class="pair-status-badge status-${status.className}">${escapeHtml(status.text)}</span>
        <span>${escapeHtml(overall)}</span>
      </button>
    `;
  }).join("");
  panel.innerHTML = `
    <div class="completion-head">
      <strong>9 对完成情况</strong>
      <span>点击任意 Pair 可回到对应输入区。</span>
    </div>
    <div class="completion-table">${rows}</div>
  `;
  panel.querySelectorAll("[data-pair-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectWeek2Pair(btn.dataset.pairId);
      week2El("week2Step3")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function buildWeek2PairExport(pair) {
  const record = getWeek2PairRecord(pair.id);
  const input = normalizeWeek2PairInput(record?.input);
  const evaluation = evaluateWeek2PairInput(input, pair);
  const tmDelta = calculateWeek2TmDelta(input);
  const studentJudgement = {
    ...input.studentJudgement,
    targetLogic: pair.template ? input.studentJudgement.targetLogic : "不考察",
  };
  return {
    pairId: pair.id,
    title: pair.title,
    target: pair.target,
    template: pair.template || "",
    forward: pair.forward,
    reverse: pair.reverse,
    organism: pair.organism,
    expectedProductLength: pair.expectedProductLength,
    expectedProductText: pair.expectedProductText,
    requiresClearTargetLocation: !!pair.requiresClearTargetLocation,
    input: {
      hit: input.hit,
      productLength: input.productLength,
      location: input.location,
      forwardParams: input.forwardParams,
      reverseParams: input.reverseParams,
    },
    tmDelta: Number.isFinite(tmDelta) ? Number(tmDelta.toFixed(1)) : null,
    systemChecks: {
      targeting: evaluation.judgments.targeting.reason,
      productLength: evaluation.judgments.length.reason,
      targetLogic: evaluation.judgments.logic.reason,
      primerParams: evaluation.judgments.physical.reason,
    },
    systemHints: evaluation.systemHints || [],
    studentJudgement,
    productLengthDifferencePercent: Number.isFinite(evaluation.lengthDiffPercent)
      ? Number(evaluation.lengthDiffPercent.toFixed(1))
      : null,
  };
}

function buildWeek2FullExport() {
  storeCurrentWeek2PairDraft({ markUnsaved: false, skipSave: true });
  syncWeek2IdentityFromControls();
  return {
    schemaVersion: WEEK2_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    anonymousCode: week2Workspace.anonymousCode || "",
    groupNumber: week2Workspace.groupNumber || "",
    memberRank: week2Workspace.memberRank || "",
    thresholds: WEEK2_DATA?.thresholds || {},
    pairs: (WEEK2_DATA?.pairs || []).map(buildWeek2PairExport),
  };
}

function renderWeek2FullReport() {
  const report = week2El("week2FullReport");
  if (!report) return;
  const done = getWeek2CompletionCount();
  const total = WEEK2_DATA?.pairs?.length || 0;
  if (done !== total) {
    report.innerHTML = `
      <div class="full-report-placeholder">
        完成 9 对引物并保存后，这里会生成可打印的完整汇总表。
      </div>
    `;
    return;
  }

  const full = buildWeek2FullExport();
  const rows = full.pairs.map((item) => `
    <tr>
      <td>${escapeHtml(item.pairId)}</td>
      <td>${renderTaxaText(item.title)}</td>
      <td>${escapeHtml(item.input.hit === "yes" ? "是" : item.input.hit === "no" ? "否" : "未选择")}</td>
      <td>${escapeHtml(item.input.hit === "no" ? "未命中，不填 bp" : formatWeek2Number(item.input.productLength, "bp"))}</td>
      <td>${escapeHtml(formatWeek2ExportDiff(item))}</td>
      <td>${escapeHtml(item.template ? getWeek2LocationLabel(item.input.location) : "不考察")}</td>
      <td>${escapeHtml(formatWeek2PrimerParams(item.input.forwardParams))}</td>
      <td>${escapeHtml(formatWeek2PrimerParams(item.input.reverseParams))}</td>
      <td>${escapeHtml(formatWeek2Number(item.tmDelta, "℃"))}</td>
      <td>${escapeHtml(item.systemHints.join("；"))}</td>
      <td>${escapeHtml(`靶向性${item.studentJudgement.targeting}；产物长度${item.studentJudgement.productLength}；靶点逻辑${item.studentJudgement.targetLogic}；理化参数${item.studentJudgement.primerParams}；综合${item.studentJudgement.overall}`)}</td>
      <td>${escapeHtml(item.studentJudgement.rationale)}</td>
    </tr>
  `).join("");

  report.innerHTML = `
    <div class="full-report-head week2-print-only-report">
      <div>
        <h3>Week2 Primer-BLAST 9 对引物数据记录与学生判定</h3>
        <p class="full-report-identity">
          <span>匿名编码：${escapeHtml(full.anonymousCode || "未填写")}</span>
          <span>组号：${escapeHtml(full.groupNumber || "未填写")}</span>
          <span>组内序号：${escapeHtml(full.memberRank || "未填写")}</span>
        </p>
      </div>
      <span>导出时间：${escapeHtml(full.exportedAt)}</span>
    </div>
    <div class="full-report-table-wrap">
      <table class="full-report-table">
        <thead>
          <tr>
            <th>Pair</th>
            <th>案例</th>
            <th>命中</th>
            <th>实际产物长度</th>
            <th>与预期差异</th>
            <th>产物落位</th>
            <th>Forward 参数</th>
            <th>Reverse 参数</th>
            <th>Tm 差</th>
            <th>系统提示</th>
            <th>学生判定</th>
            <th>一句话依据</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function initWeek2() {
  if (!WEEK2_DATA?.pairs?.length || !week2El("week2Page")) return;
  week2Workspace = createEmptyWeek2Workspace();
  currentWeek2PairId = WEEK2_DATA.pairs[0].id;
  renderWeek2LocationOptions();
  renderWeek2PairControls();
  renderWeek2PairDetail();
  renderWeek2IupacCard();
  applyWeek2IdentityToControls();
  setWeek2ControlsFromInput(createEmptyWeek2PairInput());
  updateWeek2HitDependentControls();
  renderWeek2Output();
  bindWeek2Events();
}

export function bootstrapApp() {
  initWeek4();
  initWeek2();
  initCourseShell();
}
