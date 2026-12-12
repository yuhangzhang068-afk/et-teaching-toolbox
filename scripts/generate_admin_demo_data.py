#!/usr/bin/env python3
"""
Generate admin import demo files from the current Week4 dataset.
(in the public repository this dataset is synthetic)

Usage:
    python3 scripts/generate_admin_demo_data.py           regenerate the files in docs/demo-data/
    python3 scripts/generate_admin_demo_data.py --check   verify the committed files match the generator (for CI)

Requires openpyxl.
"""

from __future__ import annotations

import argparse
import json
import os
import re
from copy import deepcopy
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "assets/js/data/week4-data.js"
OUTPUT_DIR = PROJECT_ROOT / "docs/demo-data"
JSON_NAME = "admin_demo_from_current_week4_data.json"
XLSX_NAME = "admin_demo_from_current_week4_data.xlsx"
JS_NAME = "data.generated.demo.js"

DATASET_META = {
    "datasetId": "ET_WEEK4_2026_DEMO",
    "datasetVersion": "2026.demo.1",
    "courseYear": "2026",
    "schemaVersion": "4.2.0",
    "compatibleGroup": "ET_WEEK4_ORAL_MICROBIOME_V1",
    "dataDescription": "由当前 week4-data.js 回填生成的 admin 导入演示数据（公开仓库为合成示例数据）",
}

QUESTION_CONCEPT_IDS = {
    "Q2": "diet_sugar_drink_freq",
    "Q3": "diet_sweet_snack_freq",
    "Q4": "diet_after_brushing_sugar",
    "Q5": "diet_acidic_drink_freq",
    "Q6": "diet_leafy_green_freq",
    "Q7": "diet_nitrate_veg_freq",
    "Q8": "diet_processed_meat_freq",
    "Q9": "oral_brushing_freq",
    "Q10": "oral_brushing_duration",
    "Q11": "oral_floss_freq",
    "Q12": "oral_rinse_after_meal",
    "Q13": "oral_tongue_cleaning",
    "Q14": "gum_bleeding_freq",
    "Q15": "gum_swelling_discomfort",
    "Q16": "oral_halitosis_notice",
    "Q17": "host_sleep_duration",
    "Q18": "host_late_sleep_freq",
    "Q19": "host_stress_level",
    "Q20": "host_dry_mouth_breathing",
    "Q21": "medicine_antibiotics_recent",
    "Q22": "medicine_mouthwash_recent",
    "Q23": "habit_smoking_vaping",
}

INDEX_CONCEPT_IDS = {
    "SAP": "idx_sugar_acid_pressure",
    "PNE": "idx_plant_nitrate_exposure",
    "BCI": "idx_biofilm_control",
    "GIP": "idx_gingival_inflammation_proxy",
    "HSD": "idx_host_status_disturbance",
}

TARGET_CONCEPT_IDS = {
    "gel_16S": "target_16s_control",
    "gel_Ss": "target_streptococcus_sanguinis",
    "gel_N": "target_neisseria",
    "gel_R": "target_rothia",
    "gel_Sm": "target_streptococcus_mutans",
    "gel_Pg": "target_porphyromonas_gingivalis",
}


def load_week4_data() -> dict:
    text = DATA_PATH.read_text(encoding="utf-8")
    match = re.search(r"export const WEEK4_DATA = (\{.*?\n\});", text, flags=re.S)
    if not match:
      raise RuntimeError("Cannot locate WEEK4_DATA object in week4-data.js")
    return json.loads(match.group(1))


def all_samples(data: dict) -> list[dict]:
    samples = []
    for class_name in data["meta"]["availableClasses"]:
        samples.extend(data["classes"][class_name]["samples"])
    return samples


def question_keys(data: dict) -> list[str]:
    def q_sort(key: str) -> int:
        m = re.match(r"Q(\d+)$", key)
        return int(m.group(1)) if m else 9999
    return sorted(data["questionLabels"].keys(), key=q_sort)


def build_generated_data(data: dict) -> dict:
    generated = deepcopy(data)
    generated["meta"].update(DATASET_META)
    generated["meta"]["version"] = f"{DATASET_META['schemaVersion']}-generated-demo"
    generated["meta"]["generatedFrom"] = "assets/js/data/week4-data.js"

    q_config = {}
    for q in question_keys(data):
        options = data.get("questionOptions", {}).get(q, [])
        max_score = max(0, len(options) - 1)
        q_config[q] = {
            "questionKey": q,
            "conceptId": QUESTION_CONCEPT_IDS.get(q, q),
            "minScore": 0,
            "maxScore": max_score,
            "reverseScore": False,
            "scoreRange": f"0-{max_score}",
            "scoreDirection": "forward",
            "dimension": "",
            "includeInChart": True,
            "crossYearComparable": True,
            "mergeStrategy": "direct_merge",
        }
    generated["questionConfig"] = q_config

    for key, cfg in generated["indexConfig"].items():
        questions = cfg.get("questions", [])
        cfg.update({
            "indexConceptId": INDEX_CONCEPT_IDS.get(key, key),
            "formulaType": "sum_scaled",
            "weights": None,
            "reverseQuestions": [],
            "outputScale": 100,
            "highLowMethod": "median",
            "crossYearComparable": True,
            "mergeStrategy": "direct_merge",
            "formulaSignature": f"sum_scaled:{','.join(questions)}:scale100",
        })

    for key, cfg in generated["gelTargets"].items():
        cfg.update({
            "targetConceptId": TARGET_CONCEPT_IDS.get(key, key),
            "dataType": "binary_pcr",
            "detectionMethod": "endpoint_pcr_gel",
            "positiveNegativeRule": "1_vs_0_default",
            "positiveValues": ["1", "+", "阳性"],
            "negativeValues": ["0", "-", "阴性"],
            "crossYearComparable": True,
            "mergeStrategy": "direct_merge",
        })

    for class_name, class_data in generated["classes"].items():
        class_data["meta"].update(DATASET_META)
        for sample in class_data["samples"]:
            sample.update({
                "datasetId": DATASET_META["datasetId"],
                "datasetVersion": DATASET_META["datasetVersion"],
                "courseYear": DATASET_META["courseYear"],
                "compatibleGroup": DATASET_META["compatibleGroup"],
            })

    generated["samples"] = [
        deepcopy(sample)
        for sample in generated["classes"][generated["meta"]["defaultClassName"]]["samples"]
    ]
    return generated


def append_sheet(wb: Workbook, title: str, rows: list[list]) -> None:
    ws = wb.create_sheet(title)
    for row in rows:
        ws.append(row)
    header_fill = PatternFill("solid", fgColor="E8F0FA")
    for cell in ws[1]:
        cell.font = Font(bold=True)
        cell.fill = header_fill
        cell.alignment = Alignment(vertical="center")
    ws.freeze_panes = "A2"
    for col_cells in ws.columns:
        values = [str(c.value) for c in col_cells if c.value is not None]
        width = min(max([len(v) for v in values] + [10]) + 2, 48)
        ws.column_dimensions[get_column_letter(col_cells[0].column)].width = width


def build_demo_workbook(data: dict, generated: dict) -> Workbook:
    wb = Workbook()
    wb.remove(wb.active)

    append_sheet(wb, "使用说明", [
        ["使用说明", "填写要求", "常见错误"],
        ["demo 来源", f"本文件由当前 week4-data.js 自动回填生成，覆盖 {'、'.join(data['meta']['availableClasses'])}。公开仓库中的数据为合成示例数据。", "仅作 admin.html 导入和兼容性测试样例。"],
        ["跨年度字段", "datasetId、datasetVersion、courseYear、compatibleGroup、conceptId 等用于兼容性报告。", "这些字段不会触发自动合并。"],
        ["部署边界", "admin.html 只导出文件，不保存服务器、不自动发布。", "生成文件需维护者审核后部署。"],
    ])

    append_sheet(wb, "course_config", [
        ["配置项", "配置值", "说明"],
        *[[k, v, "demo metadata"] for k, v in DATASET_META.items()],
        ["courseName", "ET创新实验", "课程名称"],
        ["year", DATASET_META["courseYear"], "学年"],
        ["projectName", "人体口腔菌群特征探究", "课题名称"],
        ["defaultClass", data["meta"]["defaultClassName"], "默认显示班级"],
        ["exportPrefix", "ET_Week4_Demo", "导出前缀"],
        ["dataSource", "当前 week4-data.js 回填 demo", "数据来源"],
    ])

    samples = all_samples(data)
    append_sheet(wb, "students", [
        ["班级", "组号", "组内序号", "匿名编码"],
        *[[s["className"], s["group"], s["memberRank"], s["id"]] for s in samples],
    ])

    q_keys = question_keys(data)
    append_sheet(wb, "question_config", [
        ["题目编号", "概念编号", "题目内容", "最低分", "最高分", "是否反向计分", "维度", "是否纳入图表", "跨年可比", "合并策略"],
        *[
            [
                q,
                QUESTION_CONCEPT_IDS.get(q, q),
                data["questionLabels"][q],
                0,
                len(data.get("questionOptions", {}).get(q, [0, 1, 2, 3, 4])) - 1,
                "false",
                "",
                "true",
                "true",
                "direct_merge",
            ]
            for q in q_keys
        ],
    ])

    append_sheet(wb, "questionnaire_data", [
        ["匿名编码", "班级", *q_keys],
        *[[s["id"], s["className"], *[s.get(q) for q in q_keys]] for s in samples],
    ])

    append_sheet(wb, "index_config", [
        ["指标编号", "指标概念编号", "指标名称", "英文全称", "指标说明", "组成题目", "计算方法", "权重", "反向题目", "输出量程", "高低分组方法", "低分标签", "高分标签", "解释提示", "跨年可比", "合并策略", "公式签名"],
        *[
            [
                k,
                INDEX_CONCEPT_IDS.get(k, k),
                cfg.get("name", k),
                cfg.get("fullName", ""),
                cfg.get("interpretation", ""),
                ",".join(cfg.get("questions", [])),
                "sum_scaled",
                "",
                "",
                100,
                "median",
                "低评分组",
                "高评分组",
                cfg.get("interpretation", ""),
                "true",
                "direct_merge",
                f"sum_scaled:{','.join(cfg.get('questions', []))}:scale100",
            ]
            for k, cfg in data["indexConfig"].items()
        ],
    ])

    gel_keys = list(data["gelTargets"].keys())
    append_sheet(wb, "target_config", [
        ["菌种编号", "菌种概念编号", "短名称", "中文名称", "拉丁名", "胶图列名", "数据类型", "检测方法", "阴阳性规则", "是否参与关联分析", "阳性值", "阴性值", "预期条带bp", "跨年可比", "合并策略"],
        *[
            [
                k,
                TARGET_CONCEPT_IDS.get(k, k),
                cfg.get("displayName", k),
                cfg.get("fullName", cfg.get("displayName", k)),
                cfg.get("fullName", ""),
                k.replace("gel_", ""),
                "binary_pcr",
                "endpoint_pcr_gel",
                "1_vs_0_default",
                "false" if k == "gel_16S" else "true",
                "1,+,阳性",
                "0,-,阴性",
                cfg.get("expectedBp"),
                "true",
                "direct_merge",
            ]
            for k, cfg in data["gelTargets"].items()
        ],
    ])

    append_sheet(wb, "gel_matrix", [
        ["匿名编码", "班级", *[k.replace("gel_", "") for k in gel_keys]],
        *[[s["id"], s["className"], *[s.get(k) for k in gel_keys]] for s in samples],
    ])

    return wb


def build_outputs() -> dict:
    data = load_week4_data()
    generated = build_generated_data(data)
    js = (
        "/* Auto-generated demo data from current week4-data.js. */\n"
        f"export const WEEK4_DATA = {json.dumps(generated, ensure_ascii=False, indent=2)};\n\n"
        "if (typeof window !== \"undefined\") {\n"
        "  window.ET_WEEK4_DATA = WEEK4_DATA;\n"
        "}\n"
    )
    return {
        JSON_NAME: json.dumps(generated, ensure_ascii=False, indent=2),
        JS_NAME: js,
        XLSX_NAME: build_demo_workbook(data, generated),
    }


def _sheet_values(workbook: Workbook) -> dict:
    # 空字符串写入 Excel 后是空单元格，读回来是 None，比对时按空处理。
    def value(cell):
        return None if cell.value == "" else cell.value

    return {
        sheet.title: [[value(cell) for cell in row] for row in sheet.iter_rows()]
        for sheet in workbook.worksheets
    }


def check_outputs(outputs: dict) -> list[str]:
    """Return the names of files in docs/demo-data/ that differ from the generator output."""
    stale = []
    for name, content in outputs.items():
        path = OUTPUT_DIR / name
        if not path.exists():
            stale.append(name)
            continue
        if isinstance(content, Workbook):
            # Excel 文件带有生成时间，字节不会稳定；按单元格取值比较。
            if _sheet_values(load_workbook(path)) != _sheet_values(content):
                stale.append(name)
        elif path.read_text(encoding="utf-8") != content:
            stale.append(name)
    return stale


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate admin import demo files from the synthetic Week4 dataset")
    parser.add_argument("--check", action="store_true", help="verify the files in docs/demo-data/ without writing")
    args = parser.parse_args(argv)

    outputs = build_outputs()
    if args.check:
        stale = check_outputs(outputs)
        if stale:
            print("以下演示文件与生成器输出不一致，请重新运行 python3 scripts/generate_admin_demo_data.py：")
            for name in stale:
                print(f"  docs/demo-data/{name}")
            return 1
        print(f"演示数据校验通过：{len(outputs)} 个文件与生成器输出一致。")
        return 0

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, content in outputs.items():
        if isinstance(content, Workbook):
            content.save(OUTPUT_DIR / name)
        else:
            (OUTPUT_DIR / name).write_text(content, encoding="utf-8")
    print("Generated demo files in docs/demo-data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
