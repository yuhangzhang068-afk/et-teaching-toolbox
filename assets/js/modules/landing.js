/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 首页与课程工具箱路由（E8 拆分：原 app-controller.js 段 16 里的 7 个函数）。
 *
 * 这个模块只管"显示哪一页、地址栏怎么写"，不碰 Week2 / Week4 的数据和渲染。切页时要顺带
 * 刷新的东西（步骤导航状态、海报清单、Week2 输出、草稿提示）仍在控制器里，由控制器在
 * bootstrapApp() 里用 configureCourseShell() 传进来；模块自己不 import 控制器，否则会循环依赖。
 * 没配置时这四个回调是空函数，模块照样能单独加载。
 */

const courseShellHooks = {
  updateStepNavStatus: () => {},
  renderPrePosterChecklist: () => {},
  renderWeek2Output: () => {},
  maybeShowWeek2DraftBanner: () => {},
};

/* 把控制器里的切页回调接上。configureCourseShell 必须在 initCourseShell 之前调用。 */
export function configureCourseShell(hooks) {
  Object.assign(courseShellHooks, hooks);
}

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
    courseShellHooks.updateStepNavStatus();
    courseShellHooks.renderPrePosterChecklist();
    window.dispatchEvent(new Event("resize"));
  }
  if (next === "week2") {
    courseShellHooks.renderWeek2Output();
    courseShellHooks.maybeShowWeek2DraftBanner();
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

export function initCourseShell() {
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
