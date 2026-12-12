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
