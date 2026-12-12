#!/usr/bin/env python3
"""生成 Week4 合成示例数据。

输出：
- assets/js/data/week4-data.js   网站读取的数据文件（export const WEEK4_DATA，并挂到 window.ET_WEEK4_DATA）
- docs/week4-data.schema.txt     数据结构骨架（仅键名、类型、数组长度）
- tests/fixtures/synthetic-association-reference.json   关联分析参考值，供测试比对

原则：
- 所有取值都由固定种子的伪随机数模拟得到。脚本不读取、不复制任何真实教学数据。
- 班级为示例班A–D，样本编号为 A01–D05，题目选项文字是示意文案，不是课程实际问卷。
- 问卷赋分和胶图 0/1 结果带有预设的内在结构：每人有 5 个潜变量（糖酸暴露、植物摄入、
  菌斑控制、牙龈问题、宿主状态），题目由“潜变量 + 噪声”得到，胶图按逻辑斯蒂模型生成。
  这样页面的关联分析既能走到 Pearson 分支，也能走到 Fisher 分支，并且显著与不显著的结果都有。

种子：
- 默认从 BASE_SEED 开始依次尝试，取第一个满足验收条件（见 acceptance_issues）的种子，
  结果可以逐字节复现。选中的种子会写进数据文件的注释。

用法：
    python3 scripts/generate_synthetic_week4.py            生成
    python3 scripts/generate_synthetic_week4.py --seed N   只用指定种子，不满足验收条件就报错退出
    python3 scripts/generate_synthetic_week4.py --check    校验已生成的文件与生成器输出一致（CI 用）

只用 Python 标准库。
"""

from __future__ import annotations

import argparse
import json
import math
import os
import random
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
DATA_JS_PATH = os.path.join(REPO_ROOT, "assets", "js", "data", "week4-data.js")
SCHEMA_PATH = os.path.join(REPO_ROOT, "docs", "week4-data.schema.txt")
REFERENCE_PATH = os.path.join(REPO_ROOT, "tests", "fixtures", "synthetic-association-reference.json")

BASE_SEED = 20261213
SEED_SEARCH_LIMIT = 5000

DATA_NOTICE = "本页面使用合成示例数据：班级、匿名编码、问卷赋分和胶图结果全部由脚本模拟生成，不含任何真实学生信息。"
PEARSON = "Pearson 卡方检验"
FISHER = "Fisher 精确检验"

# 班级名、编号前缀、各组人数（沿用原数据结构的 16 + 15 + 15 + 5 = 51 人）
CLASS_LAYOUT = [
    ("示例班A", "A", (4, 4, 4, 4)),
    ("示例班B", "B", (4, 4, 4, 3)),
    ("示例班C", "C", (3, 4, 4, 4)),
    ("示例班D", "D", (5,)),
]
DEFAULT_CLASS = "示例班C"

# 题号: (题干, 0–4 分对应的选项文字, 潜变量, 阈值偏移)
QUESTIONS = {
    "Q2": ("含糖饮料频率", ["几乎不喝", "每周 1–2 次", "每周 3–5 次", "每天 1 次", "每天 2 次及以上"], "sugar", 0.0),
    "Q3": ("甜食/含糖零食频率", ["几乎不吃", "每周 1–2 次", "每周 3–5 次", "每天 1 次", "每天 2 次及以上"], "sugar", 0.0),
    "Q4": ("晚上刷牙后再进食/饮用含糖饮品", ["从不", "很少（每月不到 1 次）", "有时（每月 1–3 次）", "经常（每周 1–2 次）", "几乎每天"], "sugar", 0.0),
    "Q5": ("酸性饮料频率", ["几乎不喝", "每周 1–2 次", "每周 3–5 次", "每天 1 次", "每天 2 次及以上"], "sugar", 0.0),
    "Q6": ("深绿色叶菜摄入频率", ["几乎不吃", "每周 1–2 次", "每周 3–5 次", "每天 1 次", "每天 2 次及以上"], "plant", 0.0),
    "Q7": ("甜菜根/蔬菜汁/生食蔬菜或沙拉频率", ["几乎不吃", "每周 1–2 次", "每周 3–5 次", "每天 1 次", "每天 2 次及以上"], "plant", 0.0),
    "Q8": ("加工肉/腌制肉摄入频率", ["几乎不吃", "每周 1–2 次", "每周 3–5 次", "每天 1 次", "每天 2 次及以上"], "none", -0.2),
    "Q9": ("每天刷牙频率", ["少于每天 1 次", "每天 1 次", "每天 2 次", "每天 3 次", "每天 3 次以上"], "hygiene", 0.0),
    "Q10": ("每次刷牙时长", ["不到 1 分钟", "1–2 分钟", "2–3 分钟", "3–4 分钟", "4 分钟以上"], "hygiene", 0.0),
    "Q11": ("牙线/齿间刷使用频率", ["从不", "偶尔（每月不到 1 次）", "有时（每月 1–3 次）", "经常（每周 1–3 次）", "每天"], "hygiene", 0.0),
    "Q12": ("进食或加餐后清水漱口频率", ["从不", "偶尔", "有时", "经常", "每次进食后都漱口"], "hygiene", 0.0),
    "Q13": ("舌苔清洁频率", ["从不", "偶尔（每月不到 1 次）", "有时（每月 1–3 次）", "经常（每周 1–3 次）", "每天"], "hygiene", 0.0),
    "Q14": ("刷牙或牙线时牙龈出血频率", ["从不", "很少", "有时", "经常", "几乎每次"], "gum", 0.0),
    "Q15": ("牙龈肿胀、发红或按压不适", ["从未", "很少", "有时", "经常", "持续存在"], "gum", 0.0),
    "Q16": ("明显口气或被他人提醒", ["从未", "很少", "有时", "经常", "几乎每天"], "gum", 0.0),
    "Q17": ("平均每晚睡眠时长", ["8 小时及以上", "7–8 小时", "6–7 小时", "5–6 小时", "不足 5 小时"], "host", 0.0),
    "Q18": ("较晚入睡频率", ["很少（每周 0–1 天）", "偶尔（每周 2–3 天）", "有时（每周 4–5 天）", "经常（每周 6 天）", "几乎每天"], "host", 0.0),
    "Q19": ("主观压力水平", ["很低", "较低", "中等", "较高", "很高"], "host", 0.0),
    "Q20": ("口干、口呼吸或晨起口腔较干", ["从未", "很少", "有时", "经常", "几乎每天"], "host", 0.0),
    "Q21": ("过去1个月抗生素使用", ["未使用", "使用 1–2 天", "使用 3–5 天", "使用 6–10 天", "使用 10 天以上"], "none", -0.5),
    "Q22": ("连续使用抑菌型漱口水", ["未使用", "连续少于 1 周", "连续 1–2 周", "连续 3–4 周", "连续 1 个月以上"], "none", -0.5),
    "Q23": ("吸烟或电子烟情况", ["从不", "以前使用，现在不用", "偶尔使用（每周不到 1 次）", "每周使用数次", "每天使用"], "none", -0.5),
}
INDEXED_QUESTIONS = [q for q, spec in QUESTIONS.items() if spec[2] != "none"]
UNINDEXED_QUESTIONS = [q for q, spec in QUESTIONS.items() if spec[2] == "none"]

# 指数: (名称, 英文全称, 组成题目, 解释提示)。指数 = 原始分 ÷（题数 × 4）× 100，保留 4 位小数。
INDICES = {
    "SAP": ("糖酸压力指数", "Sugar-Acid Pressure Index", ["Q2", "Q3", "Q4", "Q5"], "分数越高，提示糖酸暴露压力越大。"),
    "PNE": ("植物硝酸盐暴露指数", "Plant Nitrate Exposure Index", ["Q6", "Q7"], "分数越高，提示植物来源硝酸盐底物暴露越高。"),
    "BCI": ("菌斑控制指数", "Biofilm Control Index", ["Q9", "Q10", "Q11", "Q12", "Q13"], "分数越高，提示日常菌斑控制行为越充分。"),
    "GIP": ("牙龈炎症代理指数", "Gingival Inflammation Proxy Index", ["Q14", "Q15", "Q16"], "分数越高，提示近期牙龈炎症相关症状越明显。"),
    "HSD": ("宿主状态扰动指数", "Host Status Disturbance Index", ["Q17", "Q18", "Q19", "Q20"], "分数越高，提示睡眠、压力、口干/口呼吸等宿主状态扰动越明显。"),
}

# 胶图检测对象: (短名称, 全称, 预期条带 bp)。顺序就是页面上的列顺序。
GEL_TARGETS = {
    "gel_16S": ("16S", "16S rRNA 内参", 460),
    "gel_Ss": ("S. sanguinis", "链球菌 S. sanguinis", 475),
    "gel_N": ("Neisseria", "奈瑟菌 Neisseria", 103),
    "gel_R": ("Rothia", "罗斯氏菌 Rothia", 842),
    "gel_Sm": ("S. mutans", "变形链球菌 S. mutans", 517),
    "gel_Pg": ("P. gingivalis", "牙龈卟啉单胞菌 P. gingivalis", 404),
}
TESTED_GEL_KEYS = [key for key in GEL_TARGETS if key != "gel_16S"]

# 设计上希望出现的关联，按教学主题分组：(指数, 检测对象, 高分组是否应更常检出)。
# 验收条件要求每个主题至少有一个显著且方向正确的关联。
DESIGNED_ASSOCIATION_GROUPS = [
    [("SAP", "gel_Sm", True), ("BCI", "gel_Sm", False)],  # 糖酸暴露与菌斑控制 → 变形链球菌
    [("PNE", "gel_N", True), ("PNE", "gel_R", True)],     # 植物摄入 → 奈瑟菌、罗斯氏菌
    [("GIP", "gel_Pg", True), ("HSD", "gel_Pg", True)],   # 牙龈问题与宿主状态 → 牙龈卟啉单胞菌
]


# ---------------------------------------------------------------------------
# 潜变量模型
# ---------------------------------------------------------------------------

def _logistic(x: float) -> float:
    return 1 / (1 + math.exp(-x))


def _gel_probabilities(latent: dict) -> dict:
    """每个检测对象的检出概率。

    P. gingivalis 的检出率低（约 15%），保证能走到 Fisher 分支；
    16S 内参留出约一成未检出，让页面上的“内参未检出”提示有数据可以展示。
    """
    sugar, plant, hygiene = latent["sugar"], latent["plant"], latent["hygiene"]
    gum, host = latent["gum"], latent["host"]
    return {
        "gel_16S": 0.90,
        "gel_Ss": _logistic(0.20 + 0.30 * hygiene + 0.30 * plant),
        "gel_N": _logistic(0.00 + 1.00 * plant - 0.20 * sugar),
        "gel_R": _logistic(-0.20 + 1.00 * plant + 0.10 * hygiene),
        "gel_Sm": _logistic(-0.20 + 0.90 * sugar - 0.50 * hygiene),
        "gel_Pg": _logistic(-1.70 + 0.80 * host + 0.80 * gum - 0.30 * hygiene),
    }


def build_samples(seed: int) -> list[dict]:
    rng = random.Random(seed)
    samples = []
    for class_name, letter, group_sizes in CLASS_LAYOUT:
        number = 0
        for group_number, size in enumerate(group_sizes, start=1):
            for member_number in range(1, size + 1):
                number += 1
                sugar = rng.gauss(0, 1)
                plant = rng.gauss(0, 1)
                host = rng.gauss(0, 1)
                hygiene = rng.gauss(0, 1) - 0.15 * sugar
                gum = -0.45 * hygiene + 0.89 * rng.gauss(0, 1)
                latent = {"sugar": sugar, "plant": plant, "hygiene": hygiene, "gum": gum, "host": host}
                sample = {
                    "id": f"{letter}{number:02d}",
                    "className": class_name,
                    "group": str(group_number),
                    "memberRank": f"S{member_number}",
                }
                for question, (_title, _options, source, shift) in QUESTIONS.items():
                    value = 2 + 0.9 * latent.get(source, 0.0) + 0.85 * rng.gauss(0, 1) + shift
                    sample[question] = min(4, max(0, math.floor(value + 0.5)))
                for key, probability in _gel_probabilities(latent).items():
                    sample[key] = 1 if rng.random() < probability else 0
                samples.append(sample)
    return samples


def _scale(raw: float, question_count: int):
    """与 admin-calculator.js 的 sum_scaled 一致：保留 4 位小数，整数结果写成整数。"""
    value = math.floor(raw / (question_count * 4) * 100 * 10000 + 0.5) / 10000
    return int(value) if value.is_integer() else value


def with_indices(sample: dict) -> dict:
    """字段顺序与原数据结构一致：先全部原始分，再全部标准化分。"""
    enriched = {}
    for key, value in sample.items():
        enriched[key] = value
        if key == "Q23":
            raw_scores = {
                index: sum(sample[question] for question in questions)
                for index, (_name, _full, questions, _note) in INDICES.items()
            }
            for index, raw in raw_scores.items():
                enriched[f"{index}_raw"] = raw
            for index, raw in raw_scores.items():
                enriched[index] = _scale(raw, len(INDICES[index][2]))
    return enriched


# ---------------------------------------------------------------------------
# 与网页 JavaScript 逐行对应的统计实现
# ---------------------------------------------------------------------------
# 下面几个函数刻意照抄 app-controller.js 的算法（包括同样的伪随机数和 erf 近似），
# 用来在生成数据时预知网页会显示什么，从而挑选满足验收条件的种子并输出参考值。
# 网页的真实计算以 JavaScript 为准；这些函数与 JavaScript 是否一致，
# 由 tests/python/test_generate_synthetic_week4.py 用 Node 运行 JavaScript 得到的对照值来验证。

def hash_string_to_int(text: str) -> int:
    value = 2166136261
    for char in text:
        value ^= ord(char)
        value = (value * 16777619) & 0xFFFFFFFF
    return value


def seeded_random(seed_int: int):
    value = seed_int & 0xFFFFFFFF

    def next_random() -> float:
        nonlocal value
        value = (value + 0x6D2B79F5) & 0xFFFFFFFF
        t = value
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return next_random


def seeded_shuffle(items: list, seed_text: str) -> list:
    copied = list(items)
    next_random = seeded_random(hash_string_to_int(seed_text))
    for i in range(len(copied) - 1, 0, -1):
        j = math.floor(next_random() * (i + 1))
        copied[i], copied[j] = copied[j], copied[i]
    return copied


def stable_key(sample: dict) -> str:
    return ":".join(str(sample.get(field, "")) for field in ("className", "group", "memberRank", "id"))


def median(values: list) -> float:
    ordered = sorted(values)
    count = len(ordered)
    middle = count // 2
    if count % 2 == 1:
        return ordered[middle]
    return (ordered[middle - 1] + ordered[middle]) / 2


def balanced_split(variable_key: str, samples: list) -> dict:
    scored = [{"sample": s, "value": float(s[variable_key])} for s in samples]
    values = [item["value"] for item in scored]
    median_value = median(values)
    target_low_n = len(scored) // 2
    signature = "|".join(f"{s.get('className', '')}:{s.get('id', '')}" for s in samples)
    seed_text = "|".join(["WEEK4_BALANCED_MEDIAN_SPLIT", variable_key, str(len(scored)), signature])

    def ordered(items, direction):
        return sorted(items, key=lambda item: (item["value"] * direction, stable_key(item["sample"])))

    below = [item for item in scored if item["value"] < median_value]
    at_median = [item for item in scored if item["value"] == median_value]
    low_items = (ordered(below, 1) + seeded_shuffle(at_median, seed_text))[:target_low_n]
    low_keys = {stable_key(item["sample"]) for item in low_items}
    high_items = ordered([item for item in scored if stable_key(item["sample"]) not in low_keys], -1)
    tie_count = len(at_median)
    unique_count = len(set(values))
    return {
        "medianValue": median_value,
        "uniqueCount": unique_count,
        "tieAtMedianCount": tie_count,
        # 与 splitSamplesByVariable() 的判定一致：取值太少或并列太多时只适合做探索性分组
        "isWeakGrouping": unique_count <= 1 or unique_count <= 2 or tie_count >= math.ceil(len(scored) * 0.4),
        "low": [item["sample"] for item in low_items],
        "high": [item["sample"] for item in high_items],
    }


def expected_counts(a: int, b: int, c: int, d: int) -> list:
    total, row1, row2, col1, col2 = a + b + c + d, a + b, c + d, a + c, b + d
    return [row1 * col1 / total, row1 * col2 / total, row2 * col1 / total, row2 * col2 / total]


def normal_cdf(x: float) -> float:
    sign = -1 if x < 0 else 1
    abs_x = abs(x) / math.sqrt(2)
    t = 1 / (1 + 0.3275911 * abs_x)
    a1, a2, a3, a4, a5 = 0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429
    erf = sign * (1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * math.exp(-abs_x * abs_x)))
    return 0.5 * (1 + erf)


def chi_square_test(a: int, b: int, c: int, d: int) -> dict:
    expected = expected_counts(a, b, c, d)
    chi_square = sum(
        (observed - exp) ** 2 / exp
        for observed, exp in zip((a, b, c, d), expected)
        if exp != 0
    )
    return {"pValue": max(0.0, min(1.0, 2 * (1 - normal_cdf(math.sqrt(chi_square))))), "chiSquare": chi_square}


def fisher_exact_two_sided(a: int, b: int, c: int, d: int) -> float:
    row1, row2, col1 = a + b, c + d, a + c
    total = row1 + row2
    min_a = max(0, row1 - (total - col1))
    max_a = min(row1, col1)
    col2 = total - col1

    def log_factorial(n: int) -> float:
        # 与网页一样逐项累加，不用 lgamma，避免临界情况下的舍入差异。
        return sum(math.log(i) for i in range(2, n + 1))

    def log_combination(n: int, k: int) -> float:
        if k < 0 or k > n:
            return float("-inf")
        kk = min(k, n - k)
        return log_factorial(n) - log_factorial(kk) - log_factorial(n - kk)

    def probability(x: int) -> float:
        return math.exp(
            log_combination(col1, x) + log_combination(col2, row1 - x) - log_combination(total, row1)
        )

    observed_p = probability(a)
    p_value = sum(
        probability_x for x in range(min_a, max_a + 1)
        if (probability_x := probability(x)) <= observed_p + 1e-12
    )
    return min(p_value, 1.0)


def association_method(total: int, expected: list, observed: list) -> str:
    if total >= 40 and min(expected) >= 5 and min(observed) >= 5:
        return PEARSON
    return FISHER


def analyze(variable_key: str, samples: list) -> dict:
    """与 analyzeVariableGelAssociation() 对应：返回每个检测对象的四格表、方法和 P 值。"""
    split = balanced_split(variable_key, samples)
    targets = {}
    for gel_key in TESTED_GEL_KEYS:
        high_positive = sum(1 for s in split["high"] if float(s[gel_key]) == 1)
        low_positive = sum(1 for s in split["low"] if float(s[gel_key]) == 1)
        high_negative, low_negative = len(split["high"]) - high_positive, len(split["low"]) - low_positive
        expected = expected_counts(high_positive, high_negative, low_positive, low_negative)
        observed = [high_positive, high_negative, low_positive, low_negative]
        method = association_method(sum(observed), expected, observed)
        if method == PEARSON:
            result = chi_square_test(high_positive, high_negative, low_positive, low_negative)
            p_value, chi_square = result["pValue"], result["chiSquare"]
        else:
            p_value, chi_square = fisher_exact_two_sided(high_positive, high_negative, low_positive, low_negative), None
        targets[gel_key] = {
            "highPositive": high_positive,
            "highNegative": high_negative,
            "lowPositive": low_positive,
            "lowNegative": low_negative,
            "expected": expected,
            "method": method,
            "pValue": p_value,
            "chiSquare": chi_square,
            "significant": p_value < 0.05,
        }
    return {
        "medianValue": split["medianValue"],
        "uniqueCount": split["uniqueCount"],
        "tieAtMedianCount": split["tieAtMedianCount"],
        "isWeakGrouping": split["isWeakGrouping"],
        "highN": len(split["high"]),
        "lowN": len(split["low"]),
        "lowIds": [s["id"] for s in split["low"]],
        "highIds": [s["id"] for s in split["high"]],
        "targets": targets,
    }


# ---------------------------------------------------------------------------
# 组装数据对象
# ---------------------------------------------------------------------------

def build_data(seed: int) -> tuple[dict, dict]:
    samples = [with_indices(sample) for sample in build_samples(seed)]

    classes = {}
    for class_name, _letter, _group_sizes in CLASS_LAYOUT:
        members = [s for s in samples if s["className"] == class_name]
        groups = {}
        for sample in members:
            groups.setdefault(sample["group"], []).append(sample["id"])
        classes[class_name] = {
            "meta": {
                "className": class_name,
                "sampleCount": len(members),
                "dataSource": "合成示例数据",
                "questionnaireSourceSheet": f"合成问卷数据（{class_name}）",
                "hasGelMatrix": True,
                "gelMatrixStatus": "available",
                "gelMatrixSource": "合成胶图 0/1 矩阵",
            },
            "groups": dict(sorted(groups.items())),
            "samples": members,
        }

    total = len(samples)
    data = {
        "meta": {
            "project": "《ET创新实验》教学工具箱 · Week4 人体口腔菌群特征探究（合成示例数据）",
            "version": "4.4.0-synthetic",
            "className": DEFAULT_CLASS,
            "defaultClassName": DEFAULT_CLASS,
            "availableClasses": [name for name, _letter, _sizes in CLASS_LAYOUT],
            "sampleCount": len(classes[DEFAULT_CLASS]["samples"]),
            "dataSource": "合成示例数据：由 scripts/generate_synthetic_week4.py 以固定随机种子生成，不含任何真实学生信息",
            "gelResultSheet": "合成胶图 0/1 矩阵（生成器模拟）",
            "gelResultUpdatedSampleCount": total,
            "hasGelMatrix": True,
            "gelMatrixStatus": "available",
            "gelMatrixSource": "合成胶图 0/1 矩阵（生成器模拟）",
            "combinedSampleCount": total,
            "groupingMethod": "balanced_median_seeded_tie_split",
            "associationMethodRule": "总样本量 ≥ 40、所有理论频数 ≥ 5 且所有观察频数 ≥ 5 时使用 Pearson 卡方检验；否则使用 Fisher 精确检验。",
            "dataNotice": DATA_NOTICE,
        },
        "classes": classes,
        "groups": classes[DEFAULT_CLASS]["groups"],
        "samples": classes[DEFAULT_CLASS]["samples"],
        "questionLabels": {question: spec[0] for question, spec in QUESTIONS.items()},
        "scoreOptionLabels": {str(score): f"{letter} / {score}分" for score, letter in enumerate("ABCDE")},
        "questionOptions": {question: spec[1] for question, spec in QUESTIONS.items()},
        "indexConfig": {
            index: {"name": name, "fullName": full_name, "questions": questions, "interpretation": note}
            for index, (name, full_name, questions, note) in INDICES.items()
        },
        "gelTargets": {
            key: {"displayName": display, "fullName": full, "expectedBp": bp}
            for key, (display, full, bp) in GEL_TARGETS.items()
        },
    }

    all_variables = list(INDICES) + list(QUESTIONS)
    reference = {
        "seed": seed,
        "sampleCount": total,
        "note": "由 scripts/generate_synthetic_week4.py 输出的关联分析参考值，供测试与页面显示结果比对。",
        "variables": {variable: analyze(variable, samples) for variable in all_variables},
    }
    return data, reference


# ---------------------------------------------------------------------------
# 验收条件
# ---------------------------------------------------------------------------

def acceptance_issues(data: dict, reference: dict) -> list:
    """合成数据要满足的条件。不满足时换下一个种子；用 --seed 指定种子时不满足就报错。"""
    samples = [s for cls in data["classes"].values() for s in cls["samples"]]
    issues = []
    if len(samples) != 51:
        issues.append(f"样本数应为 51，实际 {len(samples)}")

    control_negative = sum(1 for s in samples if s["gel_16S"] == 0)
    if not 2 <= control_negative <= 6:
        issues.append(f"16S 内参未检出的样本应为 2–6 个，实际 {control_negative}")

    index_results = [reference["variables"][index]["targets"][gel] for index in INDICES for gel in TESTED_GEL_KEYS]
    methods = [result["method"] for result in index_results]
    if methods.count(PEARSON) < 15:
        issues.append(f"指数变量的 25 次检验中 Pearson 分支太少：{methods.count(PEARSON)}")
    if methods.count(FISHER) < 3:
        issues.append(f"指数变量的 25 次检验中 Fisher 分支太少：{methods.count(FISHER)}")
    significant = sum(1 for result in index_results if result["significant"])
    if not 3 <= significant <= 9:
        issues.append(f"指数变量的显著结果应为 3–9 个，实际 {significant}")

    # 页面把 P 值保留三位小数显示（贴近 0.05 时会多保留一位）。原始 P 落在 0.0495–0.0505 之间时，
    # 显示出来正好是判定线上的数值（0.050 或 0.0496*），课堂讨论容易被舍入问题带偏，所以不让它
    # 出现在示例数据里。这是对示例数据的要求，不是页面的显示规则。
    borderline = [
        f"{variable} × {gel}"
        for variable, result in reference["variables"].items()
        for gel, target in result["targets"].items()
        if 0.0495 <= target["pValue"] < 0.0505
    ]
    if borderline:
        issues.append("以下检验的 P 值会显示为 0.050：" + "、".join(borderline))

    def direction_correct(result: dict, high_more: bool) -> bool:
        high_rate = result["highPositive"] / (result["highPositive"] + result["highNegative"])
        low_rate = result["lowPositive"] / (result["lowPositive"] + result["lowNegative"])
        return (high_rate > low_rate) == high_more

    for group in DESIGNED_ASSOCIATION_GROUPS:
        hits = 0
        for index, gel, high_more in group:
            result = reference["variables"][index]["targets"][gel]
            if result["significant"]:
                if direction_correct(result, high_more):
                    hits += 1
                else:
                    issues.append(f"预设关联方向不符：{index} × {gel}")
        if hits == 0:
            issues.append("以下预设关联里没有一个显著：" + "、".join(f"{index} × {gel}" for index, gel, _more in group))

    for question in INDEXED_QUESTIONS:
        counts = [sum(1 for s in samples if s[question] == score) for score in range(5)]
        if min(counts) < 2:
            issues.append(f"{question} 的选项分布太集中：{counts}")
    for question in UNINDEXED_QUESTIONS:
        counts = [sum(1 for s in samples if s[question] == score) for score in range(5)]
        if sum(1 for c in counts if c) < 3 or max(counts) > 0.75 * len(samples):
            issues.append(f"{question} 的取值缺少变化：{counts}")

    for index in INDICES:
        median_value = reference["variables"][index]["medianValue"]
        ties = sum(1 for s in samples if float(s[index]) == median_value)
        if ties >= math.ceil(len(samples) * 0.4):
            issues.append(f"{index} 在中位数处并列的样本过多：{ties}")
        if reference["variables"][index]["isWeakGrouping"]:
            issues.append(f"{index} 被页面标为弱分组")

    weak_questions = [question for question in QUESTIONS if reference["variables"][question]["isWeakGrouping"]]
    if len(weak_questions) > 8:
        issues.append(f"被标为弱分组的单题过多（{len(weak_questions)} 道）：{'、'.join(weak_questions)}")
    return issues


def find_seed(start: int) -> int:
    for seed in range(start, start + SEED_SEARCH_LIMIT):
        data, reference = build_data(seed)
        if not acceptance_issues(data, reference):
            return seed
    raise SystemExit(f"从 {start} 起尝试了 {SEED_SEARCH_LIMIT} 个种子，都没有满足验收条件。")


# ---------------------------------------------------------------------------
# 输出
# ---------------------------------------------------------------------------

DATA_JS_TAIL = """

if (typeof window !== "undefined") {
  window.ET_WEEK4_DATA = WEEK4_DATA;
}
"""


def render_data_js(data: dict, seed: int) -> str:
    body = json.dumps(data, ensure_ascii=False, indent=2)
    return f"""/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Week4 合成示例数据 —— 不含任何真实学生信息。
 * 班级、匿名编码、问卷赋分和胶图结果全部由脚本模拟得到；题目选项文字是示意文案。
 *
 * 本文件由 scripts/generate_synthetic_week4.py 生成（随机种子 {seed}），请勿手工编辑。
 * 需要调整时请修改生成器后重新运行：python3 scripts/generate_synthetic_week4.py
 */

// 合成示例数据
export const WEEK4_DATA = {body};{DATA_JS_TAIL}"""


def _type_name(value) -> str:
    if isinstance(value, bool):
        return "bool"
    if isinstance(value, int):
        return "int"
    if isinstance(value, float):
        return "float"
    if isinstance(value, str):
        return "str"
    raise TypeError(f"不支持的字段类型：{type(value)!r}")


def render_schema(data: dict) -> str:
    lines = [
        "# 结构骨架（仅键名、类型、数组长度）",
        "# 由 scripts/generate_synthetic_week4.py 从合成示例数据导出，不含任何样本取值。",
    ]
    # 各班的 samples 以及顶层的 samples 结构相同，字段清单只写一次
    listed_dict_lists = set()

    def emit(path: str, value) -> None:
        if isinstance(value, dict):
            for key, child in value.items():
                emit(f"{path}.{key}" if path else key, child)
        elif isinstance(value, list):
            if value and isinstance(value[0], dict):
                lines.append(f"{path}: list[{len(value)}] of dict，每项字段：")
                marker = tuple(value[0])
                if marker not in listed_dict_lists:
                    listed_dict_lists.add(marker)
                    for key, child in value[0].items():
                        lines.append(f"  {key}: {_type_name(child)}")
            else:
                kind = _type_name(value[0]) if value else "str"
                lines.append(f"{path}: list[{len(value)}] of '{kind}'")
        else:
            lines.append(f"{path}: {_type_name(value)}")

    emit("", data)
    lines += ["", "# 数据文件在对象之后的其余部分：", DATA_JS_TAIL.strip().lstrip(";").strip()]
    return "\n".join(lines) + "\n"


def render_reference(reference: dict) -> str:
    return json.dumps(reference, ensure_ascii=False, indent=2) + "\n"


def generate(seed: int) -> dict:
    data, reference = build_data(seed)
    issues = acceptance_issues(data, reference)
    if issues:
        raise SystemExit("种子不满足验收条件：\n- " + "\n- ".join(issues))
    data_js = render_data_js(data, seed)
    return {
        DATA_JS_PATH: data_js,
        SCHEMA_PATH: render_schema(data),
        REFERENCE_PATH: render_reference(reference),
    }


def print_summary(reference: dict) -> None:
    print("关联分析预览（指数 × 检测对象；P 为未校正的原始值，* 表示 P < 0.05）：")
    for index in INDICES:
        for gel in TESTED_GEL_KEYS:
            result = reference["variables"][index]["targets"][gel]
            method = "Pearson" if result["method"] == PEARSON else "Fisher"
            p_text = "<0.001" if result["pValue"] < 0.001 else f"{result['pValue']:.3f}"
            print(
                f"  {index:3s} × {gel.replace('gel_', ''):<4s} {method:7s}"
                f" 高组 {result['highPositive']:2d}/{result['highNegative']:2d}"
                f" 低组 {result['lowPositive']:2d}/{result['lowNegative']:2d}"
                f"  P = {p_text}{' *' if result['significant'] else ''}"
            )
    print("（“高组 阳性/阴性”是四格表的上行；统计口径与网页第 5 步一致）")


def main(argv: list | None = None) -> int:
    parser = argparse.ArgumentParser(description="生成 Week4 合成示例数据")
    parser.add_argument("--seed", type=int, help="只使用指定种子，不满足验收条件就报错退出")
    parser.add_argument("--check", action="store_true", help="校验已生成的文件与生成器输出一致，不写文件")
    args = parser.parse_args(argv)

    seed = args.seed if args.seed is not None else find_seed(BASE_SEED)
    outputs = generate(seed)

    if args.check:
        stale = [path for path, content in outputs.items() if not os.path.exists(path) or open(path, encoding="utf-8").read() != content]
        if stale:
            print("以下文件与生成器输出不一致，请重新运行 python3 scripts/generate_synthetic_week4.py：")
            for path in stale:
                print(f"  {os.path.relpath(path, REPO_ROOT)}")
            return 1
        print(f"合成数据校验通过：种子 {seed}，3 个文件与生成器输出一致。")
        return 0

    for path, content in outputs.items():
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(content)
        print(f"已生成 {os.path.relpath(path, REPO_ROOT)}")
    print(f"随机种子：{seed}")
    _data, reference = build_data(seed)
    print_summary(reference)
    return 0


if __name__ == "__main__":
    sys.exit(main())
