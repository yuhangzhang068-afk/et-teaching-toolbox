"""scripts/generate_synthetic_week4.py 的单元测试。

运行：python3 -m unittest discover -s tests/python -p "test_*.py"

测试里的“JavaScript 对照值”是在 Node v20 里运行 app-controller.js 的真实函数得到的输出；
“scipy 对照值”是 scipy 1.16.3（fisher_exact、chi2.sf）的输出。数值写死在测试里，测试本身只用标准库。
"""

from __future__ import annotations

import copy
import importlib.util
import json
import os
import subprocess
import sys
import unittest

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GENERATOR_PATH = os.path.join(REPO_ROOT, "scripts", "generate_synthetic_week4.py")
REFERENCE_PATH = os.path.join(REPO_ROOT, "tests", "fixtures", "synthetic-association-reference.json")


def load_generator():
    spec = importlib.util.spec_from_file_location("generate_synthetic_week4", GENERATOR_PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


gen = load_generator()

# app-controller.js hashStringToInt() 的输出（十六进制写法）
JS_HASH_VECTORS = {
    "WEEK4_BALANCED_MEDIAN_SPLIT": 0x41347364,
    "示例班A:1:S1:A01": 0xD040F327,
    "张": 0x2546CE7F,
    "": 2166136261,
}

# app-controller.js seededRandom() 的前 4 个输出（与 mulberry32 的公开测试向量一致）
JS_RANDOM_VECTORS = {
    0: [0.26642920868471265, 0.0003297457005828619, 0.2232720274478197, 0.1462021479383111],
    1: [0.6270739405881613, 0.002735721180215478, 0.5274470399599522, 0.9810509674716741],
    2166136261: [0.6112444521859288, 0.4935242917854339, 0.7740248835179955, 0.4122861116193235],
    4294967295: [0.8964226141106337, 0.189478256739676, 0.7156526781618595, 0.9440599093213677],
}

# scipy.stats.fisher_exact([[a, b], [c, d]], alternative="two-sided").pvalue
SCIPY_FISHER = {
    (7, 19, 1, 24): 0.0496056578659833,
    (3, 1, 1, 3): 0.485714285714286,
    (8, 2, 2, 8): 0.0230141375652212,
    (10, 20, 30, 20): 0.0368348330762231,
    (16, 10, 8, 17): 0.0504721826095644,
    (21, 5, 9, 16): 0.00170533691702645,
    (7, 19, 17, 8): 0.00500586116523252,
    (9, 17, 2, 23): 0.0384516003333545,
    (13, 13, 13, 12): 1.0,
    (0, 5, 5, 0): 0.00793650793650794,
    (5, 0, 0, 5): 0.00793650793650794,
    (1, 1, 1, 1): 1.0,
    (12, 14, 3, 22): 0.0128304372037853,
}

# 卡方统计量（精确计算）和 scipy.stats.chi2.sf(stat, 1)。网页的 P 值用 erf 近似，误差约 1e-7。
SCIPY_CHI_SQUARE = {
    (16, 10, 8, 17): (4.46358974358975, 0.0346246604732286),
    (21, 5, 9, 16): (10.5463516483516, 0.00116417655163165),
    (13, 13, 13, 12): (0.0204000000000001, 0.886425573935238),
    (26, 0, 0, 25): (51.0, 9.23659661717401e-13),
    (12, 14, 13, 12): (0.174305325443787, 0.676313534030732),
    (20, 6, 15, 10): (1.69532967032967, 0.192899888744653),
}


class SeededRandomTests(unittest.TestCase):
    def test_hash_matches_javascript(self):
        for text, expected in JS_HASH_VECTORS.items():
            with self.subTest(text=text):
                self.assertEqual(gen.hash_string_to_int(text), expected)

    def test_seeded_random_matches_javascript(self):
        for seed, expected in JS_RANDOM_VECTORS.items():
            with self.subTest(seed=seed):
                next_random = gen.seeded_random(seed)
                self.assertEqual([next_random() for _ in expected], expected)

    def test_long_run_stays_in_unit_interval(self):
        next_random = gen.seeded_random(12345)
        values = [next_random() for _ in range(100000)]
        self.assertTrue(all(0 <= value < 1 for value in values))
        self.assertGreater(len(set(values)), 99900)

    def test_shuffle_is_deterministic_and_keeps_every_item(self):
        items = list(range(60))
        first = gen.seeded_shuffle(items, "seed text")
        self.assertEqual(first, gen.seeded_shuffle(items, "seed text"))
        self.assertNotEqual(first, gen.seeded_shuffle(items, "another seed"))
        self.assertEqual(sorted(first), items)
        self.assertEqual(items, list(range(60)), "原数组不应被改动")


class StatsMirrorTests(unittest.TestCase):
    def test_fisher_matches_scipy(self):
        for table, expected in SCIPY_FISHER.items():
            with self.subTest(table=table):
                self.assertAlmostEqual(gen.fisher_exact_two_sided(*table), expected, delta=1e-10)

    def test_chi_square_matches_scipy(self):
        for table, (statistic, p_value) in SCIPY_CHI_SQUARE.items():
            with self.subTest(table=table):
                result = gen.chi_square_test(*table)
                self.assertAlmostEqual(result["chiSquare"], statistic, delta=1e-9)
                self.assertAlmostEqual(result["pValue"], p_value, delta=max(2e-7, 1e-5 * p_value))

    def test_method_rule_boundaries(self):
        # 40 人、理论频数与观察频数都不小于 5：Pearson
        self.assertEqual(gen.association_method(40, [10, 10, 10, 10], [10, 10, 10, 10]), gen.PEARSON)
        # 总样本量 39：Fisher
        self.assertEqual(gen.association_method(39, [9.75, 9.75, 9.75, 9.75], [10, 10, 10, 9]), gen.FISHER)
        # 某个理论频数小于 5：(6, 20, 5, 20) 的理论频数约为 5.5 / 20.5 / 5.5 / 20.5，仍为 Pearson；
        # (5, 21, 5, 20) 的理论频数约为 5.0 / 21.0 / 5.0 / 20.0，仍为 Pearson；(5, 22, 5, 19) 降到 5 以下。
        self.assertEqual(gen.association_method(*self._rule_args(6, 20, 5, 20)), gen.PEARSON)
        self.assertEqual(gen.association_method(*self._rule_args(5, 22, 5, 19)), gen.FISHER)
        # 某个观察频数小于 5：Fisher
        self.assertEqual(gen.association_method(*self._rule_args(4, 22, 10, 15)), gen.FISHER)

    @staticmethod
    def _rule_args(a, b, c, d):
        observed = [a, b, c, d]
        return sum(observed), gen.expected_counts(a, b, c, d), observed

    def test_median(self):
        self.assertEqual(gen.median([3, 1, 2]), 2)
        self.assertEqual(gen.median([4, 1, 3, 2]), 2.5)
        self.assertEqual(gen.median([2.5]), 2.5)


class GeneratedDataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(REFERENCE_PATH, encoding="utf-8") as handle:
            cls.committed = json.load(handle)
        cls.seed = cls.committed["seed"]
        cls.data, cls.reference = gen.build_data(cls.seed)
        cls.samples = [s for cls_ in cls.data["classes"].values() for s in cls_["samples"]]

    def test_committed_files_match_generator_output(self):
        completed = subprocess.run(
            [sys.executable, GENERATOR_PATH, "--check"],
            capture_output=True, text=True, cwd=REPO_ROOT,
        )
        self.assertEqual(completed.returncode, 0, completed.stdout + completed.stderr)

    def test_seed_search_reproduces_committed_seed(self):
        self.assertEqual(gen.find_seed(gen.BASE_SEED), self.seed)

    def test_generation_is_deterministic(self):
        again_data, again_reference = gen.build_data(self.seed)
        self.assertEqual(again_data, self.data)
        self.assertEqual(again_reference, self.reference)
        other_data, _other_reference = gen.build_data(self.seed + 1)
        self.assertNotEqual(other_data["classes"], self.data["classes"])

    def test_class_layout_ids_and_groups(self):
        self.assertEqual(self.reference["sampleCount"], 51)
        ids = [s["id"] for s in self.samples]
        self.assertEqual(len(ids), len(set(ids)), "匿名编码不应重复")
        for class_name, letter, group_sizes in gen.CLASS_LAYOUT:
            with self.subTest(class_name=class_name):
                entry = self.data["classes"][class_name]
                members = entry["samples"]
                self.assertEqual(len(members), sum(group_sizes))
                self.assertEqual(entry["meta"]["className"], class_name)
                self.assertEqual(entry["meta"]["sampleCount"], len(members))
                self.assertTrue(all(s["id"].startswith(letter) for s in members))
                self.assertEqual(list(entry["groups"]), [str(number) for number in range(1, len(group_sizes) + 1)])
                for group_number, size in enumerate(group_sizes, start=1):
                    self.assertEqual(len(entry["groups"][str(group_number)]), size)
                for sample in members:
                    self.assertIn(sample["id"], entry["groups"][sample["group"]])
        self.assertEqual(self.data["meta"]["availableClasses"], [name for name, _letter, _sizes in gen.CLASS_LAYOUT])
        self.assertEqual(self.data["meta"]["className"], gen.DEFAULT_CLASS)
        self.assertEqual(self.data["samples"], self.data["classes"][gen.DEFAULT_CLASS]["samples"])

    def test_every_sample_has_all_fields(self):
        # 字段顺序与教师端处理流程一致：名单字段 → 问卷原始分 → 指数 → 胶图结果
        base = ["id", "className", "group", "memberRank"]
        tail = list(gen.QUESTIONS) + [f"{index}_raw" for index in gen.INDICES] + list(gen.INDICES) + list(gen.GEL_TARGETS)
        for sample in self.samples:
            self.assertEqual(list(sample), base + tail, sample["id"])
            self.assertTrue(all(0 <= sample[q] <= 4 for q in gen.QUESTIONS), sample["id"])
            self.assertTrue(all(sample[g] in (0, 1) for g in gen.GEL_TARGETS), sample["id"])

    def test_class_metadata_is_limited_to_meaningful_fields(self):
        expected = {"className", "sampleCount", "dataSource", "questionnaireSourceSheet", "hasGelMatrix", "gelMatrixStatus", "gelMatrixSource"}
        for class_name, entry in self.data["classes"].items():
            self.assertEqual(set(entry["meta"]), expected, class_name)
            self.assertEqual(set(entry), {"meta", "groups", "samples"}, class_name)

    def test_index_values_follow_the_sum_scaled_formula(self):
        for sample in self.samples:
            for index, (_name, _full, questions, _note) in gen.INDICES.items():
                raw = sum(sample[q] for q in questions)
                self.assertEqual(sample[f"{index}_raw"], raw, f"{sample['id']} {index}_raw")
                expected = gen._scale(raw, len(questions))
                self.assertEqual(sample[index], expected, f"{sample['id']} {index}")
                self.assertAlmostEqual(sample[index], raw / (len(questions) * 4) * 100, delta=0.00005)

    def test_question_scores_are_integers_after_json_round_trip(self):
        # week4-data.js 以 JSON 文本发布，要保证读回来和内存里的对象完全一样
        restored = json.loads(json.dumps(self.data, ensure_ascii=False))
        self.assertEqual(restored, self.data)

    def test_data_file_text_is_generated_form(self):
        with open(gen.DATA_JS_PATH, encoding="utf-8") as handle:
            content = handle.read()
        self.assertEqual(content, gen.render_data_js(self.data, self.seed))
        self.assertIn("export const WEEK4_DATA = {", content)
        self.assertIn("window.ET_WEEK4_DATA = WEEK4_DATA;", content)
        self.assertIn("不含任何真实学生信息", content)

    def test_reference_file_matches_generator(self):
        with open(REFERENCE_PATH, encoding="utf-8") as handle:
            self.assertEqual(handle.read(), gen.render_reference(self.reference))

    def test_schema_file_has_no_sample_values(self):
        with open(gen.SCHEMA_PATH, encoding="utf-8") as handle:
            schema = handle.read()
        self.assertEqual(schema, gen.render_schema(self.data))
        for sample in self.samples[:3]:
            for question in ("Q2", "Q9", "SAP"):
                self.assertNotIn(f": {sample[question]}\n", schema.replace(f"[0].{question}: int", ""))

    def test_reference_covers_every_variable_and_target(self):
        self.assertEqual(list(self.reference["variables"]), list(gen.INDICES) + list(gen.QUESTIONS))
        for variable, result in self.reference["variables"].items():
            with self.subTest(variable=variable):
                self.assertEqual(list(result["targets"]), gen.TESTED_GEL_KEYS)
                self.assertNotIn("gel_16S", result["targets"])
                self.assertEqual(result["lowN"] + result["highN"], 51)
                self.assertEqual(sorted(result["lowIds"] + result["highIds"]), sorted(s["id"] for s in self.samples))
                for target in result["targets"].values():
                    table = [target["highPositive"], target["highNegative"], target["lowPositive"], target["lowNegative"]]
                    self.assertEqual(sum(table), 51)
                    self.assertEqual(target["significant"], target["pValue"] < 0.05)
                    self.assertEqual(target["method"], gen.association_method(51, target["expected"], table))
                    self.assertTrue(0 <= target["pValue"] <= 1)

    def test_committed_data_passes_acceptance(self):
        self.assertEqual(gen.acceptance_issues(self.data, self.reference), [])

    def test_data_notice_is_present(self):
        notice = self.data["meta"]["dataNotice"]
        self.assertIn("合成示例数据", notice)
        self.assertIn("不含任何真实学生信息", notice)
        self.assertIn("合成示例数据", self.data["meta"]["dataSource"])


class AcceptanceRuleTests(unittest.TestCase):
    """验收条件本身要能拦住不合适的数据。"""

    @classmethod
    def setUpClass(cls):
        with open(REFERENCE_PATH, encoding="utf-8") as handle:
            cls.seed = json.load(handle)["seed"]

    def setUp(self):
        self.data, self.reference = gen.build_data(self.seed)

    def _target(self, variable, gel):
        return self.reference["variables"][variable]["targets"][gel]

    def test_clean_data_has_no_issues(self):
        self.assertEqual(gen.acceptance_issues(self.data, self.reference), [])

    def test_p_value_displayed_as_0_050_is_rejected(self):
        for raw_p in (0.0496, 0.05):
            with self.subTest(raw_p=raw_p):
                reference = copy.deepcopy(self.reference)
                target = reference["variables"]["SAP"]["targets"]["gel_Ss"]
                target["pValue"] = raw_p
                target["significant"] = raw_p < 0.05
                issues = gen.acceptance_issues(self.data, reference)
                self.assertTrue(any("显示为 0.050" in issue and "SAP × gel_Ss" in issue for issue in issues), issues)
        reference = copy.deepcopy(self.reference)
        reference["variables"]["SAP"]["targets"]["gel_Ss"]["pValue"] = 0.045
        self.assertFalse(any("显示为 0.050" in issue for issue in gen.acceptance_issues(self.data, reference)))

    def test_designed_group_without_significant_result_is_rejected(self):
        reference = copy.deepcopy(self.reference)
        for index, gel, _more in gen.DESIGNED_ASSOCIATION_GROUPS[1]:
            reference["variables"][index]["targets"][gel].update({"pValue": 0.5, "significant": False})
        issues = gen.acceptance_issues(self.data, reference)
        self.assertTrue(any("没有一个显著" in issue and "PNE × gel_N" in issue for issue in issues), issues)

    def test_significant_result_in_wrong_direction_is_rejected(self):
        reference = copy.deepcopy(self.reference)
        target = reference["variables"]["PNE"]["targets"]["gel_N"]
        target.update({
            "highPositive": 2, "highNegative": 24, "lowPositive": 28, "lowNegative": -2,
        })
        issues = gen.acceptance_issues(self.data, reference)
        self.assertTrue(any("方向不符" in issue and "PNE × gel_N" in issue for issue in issues), issues)

    def test_too_few_fisher_or_significant_results_is_rejected(self):
        reference = copy.deepcopy(self.reference)
        for index in gen.INDICES:
            for target in reference["variables"][index]["targets"].values():
                target.update({"pValue": 0.5, "significant": False})
        issues = gen.acceptance_issues(self.data, reference)
        self.assertTrue(any("显著结果应为 3–9 个" in issue for issue in issues), issues)
        self.assertTrue(sum("没有一个显著" in issue for issue in issues) == len(gen.DESIGNED_ASSOCIATION_GROUPS), issues)

    def test_control_gene_without_negatives_is_rejected(self):
        data = copy.deepcopy(self.data)
        for entry in data["classes"].values():
            for sample in entry["samples"]:
                sample["gel_16S"] = 1
        issues = gen.acceptance_issues(data, self.reference)
        self.assertTrue(any("16S 内参未检出" in issue for issue in issues), issues)

    def test_rejected_seed_reports_issues(self):
        data, reference = gen.build_data(self.seed + 1)
        self.assertTrue(gen.acceptance_issues(data, reference), "下一个种子应当不满足验收条件，否则测试覆盖不到报错路径")


if __name__ == "__main__":
    unittest.main()
