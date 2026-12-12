/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

export function safeJsonParse(value, fallback = null) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function readLocalJson(key, fallback = null) {
  return safeJsonParse(localStorage.getItem(key), fallback);
}

export function writeLocalJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function removeLocal(key) {
  localStorage.removeItem(key);
}

export function openObjectStoreDb({ name, version, storeName }) {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("indexeddb-unavailable"));
      return;
    }
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(storeName)) {
        db.createObjectStore(storeName);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
