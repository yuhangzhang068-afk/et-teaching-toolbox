/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

export function getAvailableClassIds(data) {
  return Object.keys(data?.classes || {});
}

export function getAllClassSamples(data) {
  return getAvailableClassIds(data).flatMap((classId) => data.classes[classId]?.samples || []);
}

export function getCombinedAssociationSamples(data) {
  const gelKeys = Object.keys(data?.gelTargets || {});
  return getAllClassSamples(data).filter((sample) =>
    sample && gelKeys.every((key) => [0, 1].includes(Number(sample[key])))
  );
}

export function getCombinedSampleSignature(samples) {
  return samples.map((sample) => `${sample.className || ""}:${sample.id}`).join("|");
}

/* ============================================================================
 *  数据校验（E8 拆分：原 app-controller.js 段 4）
 *  页面状态（数据对象、面板节点、当前班级相关函数、sleep）由调用方传入，
 *  这样本模块不依赖控制器的第 0 段，可以先于它拆开。
 * ============================================================================ */

export function createCheckItem(title, desc, status, statusText) {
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
// getBaseMeta 传函数而不是对象：原实现只在 data.meta.dataNotice 为空时才去读基础 meta。
export function getDataNotice(data, getBaseMeta) {
  const notice = data?.meta?.dataNotice ?? getBaseMeta().dataNotice;
  return typeof notice === "string" ? notice.trim() : "";
}

export async function checkWeek4Data({
  data,
  panel,
  getBaseMeta,
  syncClassData,
  getClassData,
  getClassId,
  getMissingGelMatrixMessage,
  sleep,
}) {
  panel.innerHTML = "";

  if (!data) {
    panel.appendChild(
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
    panel.appendChild(help);
    return;
  }

  syncClassData();
  const classData = getClassData();
  const dataNotice = getDataNotice(data, getBaseMeta);
  const noticeBadge = document.getElementById("dataNoticeBadge");
  if (noticeBadge) {
    noticeBadge.textContent = dataNotice;
    noticeBadge.hidden = !dataNotice;
  }
  const currentClassName = data.meta?.className || getClassId();
  const sampleCount = Array.isArray(data.samples) ? data.samples.length : 0;
  const groupCount = Object.keys(data.groups ?? {}).length;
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
    ok: Array.isArray(data.samples) && sampleCount > 0,
  });

  checks.push({
    title: "组别数量",
    desc: `当前班级 ${currentClassName} 读取到 ${groupCount} 个组。`,
    ok: data.groups && groupCount > 0,
  });

  checks.push({
    title: "指数配置",
    desc: `当前读取到 ${Object.keys(data.indexConfig ?? {}).join("、")}。`,
    ok:
      data.indexConfig &&
      ["SAP", "PNE", "BCI", "GIP", "HSD"].every((key) =>
        Object.prototype.hasOwnProperty.call(data.indexConfig, key)
      ),
  });

  checks.push({
    title: "胶图目标",
    desc: `当前读取到 ${Object.keys(data.gelTargets ?? {}).length} 个胶图检测对象，预期为 6 个。`,
    ok: data.gelTargets && Object.keys(data.gelTargets).length === 6,
  });

  checks.push({
    title: "胶图矩阵状态",
    desc: hasGelMatrix
      ? `${currentClassName} 已导入教师核对胶图 0/1 矩阵。`
      : getMissingGelMatrixMessage(),
    ok: hasGelMatrix,
    warnOnly: !hasGelMatrix,
  });

  const ids = Array.isArray(data.samples) ? data.samples.map((sample) => sample.id) : [];
  const uniqueIds = new Set(ids);

  checks.push({
    title: "匿名编码唯一性",
    desc: `当前读取到 ${uniqueIds.size} 个唯一匿名编码。`,
    ok: uniqueIds.size === data.samples.length,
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
    panel.appendChild(item);
    await sleep(65);
  }
}
