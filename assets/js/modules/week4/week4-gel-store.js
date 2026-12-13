/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Week4 胶图 IndexedDB 存储。只负责存取，学生页面不显示任何技术细节。
 *
 * 打开数据库用 core/storage.js 的 openObjectStoreDb；makeWeek4GelImageStorageKey 的班级与
 * 组号由调用方传入（控制器里取当前班级与组号），这样本模块不依赖页面状态。
 */

import { openObjectStoreDb } from "../../core/storage.js";

const _GEL_DB_NAME = "ET_Week4_GelImages";
const _GEL_DB_VER  = 1;
const _GEL_STORE   = "gelImages";

function openWeek4ImageDB() {
  return openObjectStoreDb({
    name: _GEL_DB_NAME,
    version: _GEL_DB_VER,
    storeName: _GEL_STORE,
  });
}

export function saveWeek4GelImageToDB(key, dataUrl) {
  return openWeek4ImageDB().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(_GEL_STORE, "readwrite");
    tx.objectStore(_GEL_STORE).put(dataUrl, key);
    tx.oncomplete = () => resolve();
    tx.onerror    = (e) => reject(e.target.error);
  }));
}

export function loadWeek4GelImageFromDB(key) {
  return openWeek4ImageDB().then((db) => new Promise((resolve, reject) => {
    const req = db.transaction(_GEL_STORE, "readonly")
                  .objectStore(_GEL_STORE).get(key);
    req.onsuccess = (e) => resolve(e.target.result || null);
    req.onerror   = (e) => reject(e.target.error);
  }));
}

/** 生成与当前班级/组号绑定的稳定 key，避免不同组覆盖 */
export function makeWeek4GelImageStorageKey(classId, groupId) {
  const cls = classId || "default";
  const grp = groupId || "nogroup";
  return `week4_gel_${cls}_${grp}`;
}
