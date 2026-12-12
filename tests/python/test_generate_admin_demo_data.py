"""scripts/generate_admin_demo_data.py 的单元测试（需要 openpyxl）。

运行：python3 -m unittest discover -s tests/python -p "test_*.py"
"""

from __future__ import annotations

import importlib.util
import json
import os
import subprocess
import sys
import unittest
from pathlib import Path

try:
    import openpyxl
except ImportError:  # pragma: no cover
    openpyxl = None

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCRIPT = os.path.join(REPO_ROOT, "scripts", "generate_admin_demo_data.py")
DEMO_DIR = os.path.join(REPO_ROOT, "docs", "demo-data")
TEMP_DIR = os.path.join(REPO_ROOT, ".cache", "demo-tests")


def _load(name: str, path: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


@unittest.skipUnless(openpyxl is not None, "需要 openpyxl")
class AdminDemoDataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.demo = _load("generate_admin_demo_data", SCRIPT)
        cls.data = cls.demo.load_week4_data()
        cls.outputs = cls.demo.build_outputs()
        cls.generated = json.loads(cls.outputs[cls.demo.JSON_NAME])

    def test_committed_files_match_generator_output(self):
        completed = subprocess.run([sys.executable, SCRIPT, "--check"], capture_output=True, text=True, cwd=REPO_ROOT)
        self.assertEqual(completed.returncode, 0, completed.stdout + completed.stderr)

    def test_check_detects_an_edited_cell(self):
        os.makedirs(TEMP_DIR, exist_ok=True)
        original_output_dir = self.demo.OUTPUT_DIR
        self.demo.OUTPUT_DIR = Path(TEMP_DIR)
        try:
            for name, content in self.outputs.items():
                if isinstance(content, self.demo.Workbook):
                    content.save(self.demo.OUTPUT_DIR / name)
                else:
                    (self.demo.OUTPUT_DIR / name).write_text(content, encoding="utf-8")
            self.assertEqual(self.demo.check_outputs(self.outputs), [])

            from openpyxl import load_workbook

            path = self.demo.OUTPUT_DIR / self.demo.XLSX_NAME
            workbook = load_workbook(path)
            workbook["students"].cell(row=2, column=4).value = "EDITED"
            workbook.save(path)
            self.assertEqual(self.demo.check_outputs(self.outputs), [self.demo.XLSX_NAME])
        finally:
            self.demo.OUTPUT_DIR = original_output_dir
            for name in os.listdir(TEMP_DIR):
                os.remove(os.path.join(TEMP_DIR, name))
            os.rmdir(TEMP_DIR)

    def test_every_synthetic_class_is_covered(self):
        classes = list(self.data["meta"]["availableClasses"])
        self.assertEqual(list(self.generated["classes"]), classes)
        for class_name in classes:
            source = self.data["classes"][class_name]["samples"]
            demo = self.generated["classes"][class_name]["samples"]
            self.assertEqual(len(demo), len(source), class_name)
            for source_sample, demo_sample in zip(source, demo):
                expected = dict(source_sample)
                expected.update({
                    "datasetId": self.demo.DATASET_META["datasetId"],
                    "datasetVersion": self.demo.DATASET_META["datasetVersion"],
                    "courseYear": self.demo.DATASET_META["courseYear"],
                    "compatibleGroup": self.demo.DATASET_META["compatibleGroup"],
                })
                self.assertEqual(demo_sample, expected, f"{class_name} {source_sample['id']}")

    def test_demo_keeps_the_synthetic_data_notice(self):
        self.assertEqual(self.generated["meta"]["dataNotice"], self.data["meta"]["dataNotice"])
        self.assertIn("合成示例数据", self.generated["meta"]["dataDescription"])
        self.assertTrue(self.generated["meta"]["version"].endswith("-generated-demo"))
        self.assertIn("window.ET_WEEK4_DATA = WEEK4_DATA;", self.outputs[self.demo.JS_NAME])

    def test_workbook_sheets_match_the_samples(self):
        from openpyxl import load_workbook

        workbook = load_workbook(DEMO_DIR + "/" + self.demo.XLSX_NAME)
        titles = [sheet.title for sheet in workbook.worksheets]
        self.assertEqual(
            titles,
            ["使用说明", "course_config", "students", "question_config", "questionnaire_data", "index_config", "target_config", "gel_matrix"],
        )

        students = list(workbook["students"].iter_rows(values_only=True))
        self.assertEqual(students[0], ("班级", "组号", "组内序号", "匿名编码"))
        rows = [(row[0], row[1], row[2], row[3]) for row in students[1:]]
        expected = [(s["className"], s["group"], s["memberRank"], s["id"]) for name in self.data["meta"]["availableClasses"] for s in self.data["classes"][name]["samples"]]
        self.assertEqual(rows, expected)

        questionnaire = list(workbook["questionnaire_data"].iter_rows(values_only=True))
        question_keys = list(self.data["questionLabels"])
        self.assertEqual(questionnaire[0], ("匿名编码", "班级", *question_keys))
        by_id = {s["id"]: s for name in self.data["meta"]["availableClasses"] for s in self.data["classes"][name]["samples"]}
        for row in questionnaire[1:]:
            sample = by_id[row[0]]
            self.assertEqual(row[1], sample["className"])
            self.assertEqual(list(row[2:]), [sample[q] for q in question_keys], row[0])

        gel = list(workbook["gel_matrix"].iter_rows(values_only=True))
        gel_keys = list(self.data["gelTargets"])
        self.assertEqual(gel[0], ("匿名编码", "班级", *[key.replace("gel_", "") for key in gel_keys]))
        for row in gel[1:]:
            self.assertEqual(list(row[2:]), [by_id[row[0]][key] for key in gel_keys], row[0])

    def test_usage_sheet_lists_every_class(self):
        from openpyxl import load_workbook

        usage = list(load_workbook(DEMO_DIR + "/" + self.demo.XLSX_NAME)["使用说明"].iter_rows(values_only=True))
        source_row = next(row for row in usage if row[0] == "demo 来源")
        for class_name in self.data["meta"]["availableClasses"]:
            self.assertIn(class_name, source_row[1])
        self.assertIn("合成示例数据", source_row[1])


if __name__ == "__main__":
    unittest.main()
