"""scripts/check_no_personal_data.py 的单元测试。

运行：
    python3 -m unittest discover -s tests/python -p "test_*.python"

测试里用到的邮箱、手机号、身份证号和编码全部是编造的，只用来验证规则能否检出。
临时目录建在仓库内的 .cache/ 下（已被 .gitignore 忽略），不写系统临时目录。
"""

from __future__ import annotations

import contextlib
import importlib.util
import io
import os
import sys
import tempfile
import time
import unittest

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SCRIPT = os.path.join(REPO_ROOT, "scripts", "check_no_personal_data.py")
ALLOWLIST = os.path.join(REPO_ROOT, "scripts", "privacy_allowlist.txt")


def _load_checker():
    module_name = "check_no_personal_data"
    if module_name not in sys.modules:
        spec = importlib.util.spec_from_file_location(module_name, SCRIPT)
        module = importlib.util.module_from_spec(spec)
        sys.modules[module_name] = module
        spec.loader.exec_module(module)
    return sys.modules[module_name]


chk = _load_checker()


def _new_temp_dir() -> tempfile.TemporaryDirectory:
    parent = os.path.join(REPO_ROOT, ".cache", "privacy-tests")
    os.makedirs(parent, exist_ok=True)
    return tempfile.TemporaryDirectory(dir=parent)


class TextRuleCase(unittest.TestCase):
    def setUp(self):
        self.allow = chk.load_allowlist(ALLOWLIST)

    def rules_on(self, text: str) -> set[str]:
        hits = chk.scan_text(text, self.allow).get(1, [])
        return {rule for rule, _reason, _matched in hits}

    def assert_flagged(self, text: str, rule: str) -> None:
        self.assertIn(rule, self.rules_on(text), f"应命中 {rule}：{text!r}")

    def assert_clean(self, text: str) -> None:
        self.assertEqual(set(), self.rules_on(text), f"不应命中任何规则：{text!r}")

    def test_contact_and_id_shapes_are_flagged(self):
        self.assert_flagged("联系 someone@example.invalid", "email")
        self.assert_flagged("电话 13800138000", "phone_cn")
        self.assert_flagged("证件 11010119900307123X", "id_card_cn")
        self.assert_flagged("学号 2025123456", "student_id_like")

    def test_dates_decimals_and_known_constants_are_not_student_ids(self):
        self.assert_clean("发布于 20260730")
        self.assert_clean("系数 0.254829592")
        self.assert_clean("return ((t ^ (t >>> 14)) >>> 0) / 4294967296;")
        self.assert_clean("版本 2.5.1 和 4.4.0")

    def test_decimal_fractions_are_not_ids_or_phones(self):
        # 统计参考值的小数位可能很长，但它们是小数的一部分，不是证件号或手机号
        self.assert_clean('"pValue": 0.002735721180215478,')
        self.assert_clean('"chiSquare": 0.138001380001234,')
        self.assert_clean("x = 0.1234567890123456789012")

    def test_ids_and_phones_after_punctuation_are_flagged(self):
        # 排除小数位不能放过真正的证件号和手机号：前面不是小数点时仍然要命中
        self.assert_flagged('证件："11010119900307123X"', "id_card_cn")
        self.assert_flagged("证件110101199003071234", "id_card_cn")
        self.assert_flagged('手机号:"13800138000"', "phone_cn")
        self.assert_flagged("手机号13800138000", "phone_cn")

    def test_local_absolute_paths_are_flagged(self):
        self.assert_flagged('cd "/Users/someone/project"', "abs_path")
        self.assert_flagged(r"C:\Users\someone\project", "abs_path")
        self.assert_clean("cd ET_Teaching_Toolbox")

    def test_real_class_name_shapes_are_flagged(self):
        self.assert_flagged("切换到 15班", "class_name_real")
        self.assert_flagged("7班 和 12班", "class_name_real")
        self.assert_flagged("七班 / 12班 切换", "class_name_real")
        self.assert_flagged("暑期研学班", "class_name_real")
        self.assert_flagged("7+12+15 班，共 46 人", "class_name_real")

    def test_generic_class_words_are_not_flagged(self):
        self.assert_clean("检查首页、Week4 班级选择、组号选择")
        self.assert_clean("同一班级/组号存在多份提交")
        self.assert_clean("第4步使用三班合并问卷数据")
        self.assert_clean("班级：示例班A、示例班B、示例班C")

    def test_internal_questionnaire_file_names_are_flagged(self):
        self.assert_flagged("来源：`生活输入_实验参数_v1.xlsx`", "internal_term")
        self.assert_clean('questionnaire_data: ["questionnaire_data", "问卷数据", "答卷数据", "questionnaire"]')

    def test_anonymous_code_shapes_are_flagged(self):
        # 这些是真实编码出现过的形态：三位的大写字母数字组合，以及字母开头的四位组合
        self.assert_flagged("样本 3Z7 和 K9P", "code_upper_short")
        self.assert_flagged("编码 XQ07", "code_upper_long")
        self.assert_flagged("源编码 T7Q3", "code_upper_long")
        self.assert_flagged("编号 Ab1", "code_mixed_case")
        self.assert_flagged("前缀_3Z7_后缀", "code_upper_short")

    def test_known_teaching_tokens_are_allowed(self):
        self.assert_clean("题号 Q6 到 Q23，组内序号 S1–S5，合成编号 A01 到 D05")
        self.assert_clean("16S 内参、A4 横版 PDF、Canvas 2D、F12、V320_STEPS")
        self.assert_clean("Pair C 的 PCR Template 是 M17361")
        self.assert_clean("示例班B G4 仅 3 人")

    def test_hex_numbers_and_url_encoding_are_not_codes(self):
        self.assert_clean("color: #A1B; border: #1D4ED8;")
        self.assert_clean("const flags = 0x1F;")
        self.assert_clean(r"const text = '\u4E2D';")
        self.assert_clean("https://example.invalid/%E4%BD%A0")

    def test_secret_shapes_are_flagged(self):
        self.assert_flagged("-----BEGIN PRIVATE KEY-----", "secret")
        self.assert_flagged("token: ghp_" + "a" * 36, "secret")
        self.assert_flagged("key: AKIA" + "A" * 16, "secret")

    def test_mask_line_hides_every_rule_shape(self):
        masked = chk.mask_line("编号 3Z7，班级 15班，电话 13800138000")
        self.assertEqual("编号 ‹…›，班级 ‹…›，电话 ‹…›", masked)


class AllowlistCase(unittest.TestCase):
    def test_repository_allowlist_is_well_formed(self):
        entries = chk.load_allowlist(ALLOWLIST)
        self.assertGreater(len(entries), 0)
        for rule_id, patterns in entries.items():
            self.assertIn(rule_id, {rule.id for rule in chk.RULES})
            for _pattern, reason in patterns:
                self.assertTrue(reason.strip(), f"{rule_id} 的白名单缺少理由")

    def test_malformed_allowlist_is_rejected(self):
        with _new_temp_dir() as tmp:
            path = os.path.join(tmp, "allow.txt")
            with open(path, "w", encoding="utf-8") as handle:
                handle.write("code_upper_short | ^Q\\d$\n")
            with self.assertRaises(ValueError):
                chk.load_allowlist(path)


class ScanTreeCase(unittest.TestCase):
    def setUp(self):
        tmp = _new_temp_dir()
        self.addCleanup(tmp.cleanup)
        self.root = tmp.name
        self.allow = chk.load_allowlist(ALLOWLIST)

    def write(self, rel_path: str, content) -> str:
        path = os.path.join(self.root, rel_path)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if isinstance(content, bytes):
            with open(path, "wb") as handle:
                handle.write(content)
        else:
            with open(path, "w", encoding="utf-8") as handle:
                handle.write(content)
        return path

    def rules_in_tree(self) -> set[str]:
        findings, _scanned = chk.scan(self.root, self.allow)
        return {finding.rule for finding in findings}

    def test_clean_tree_has_no_findings(self):
        self.write("README.md", "# 示例\n题号 Q2–Q23，编号 A01–D05。\n")
        self.assertEqual(set(), self.rules_in_tree())

    def test_data_and_image_files_are_limited_to_allowlisted_dirs(self):
        self.write("data.xlsx", b"PK\x03\x04fake")
        self.write("notes.png", b"\x89PNG fake")
        self.write("tests/fixtures/submissions.csv", "id,group\nA01,1\n")
        self.write("docs/images/landing.png", b"\x89PNG fake")
        self.assertEqual({"binary_outside_allowlist"}, self.rules_in_tree())

    def test_forbidden_directories_are_flagged(self):
        self.write("release/package.zip", b"PK\x03\x04fake")
        self.write("outputs/20260101.xlsx", b"PK\x03\x04fake")
        self.write(".claude/settings.json", "{}\n")
        self.assertEqual(
            {"forbidden_dir", "binary_outside_allowlist"},
            self.rules_in_tree(),
        )

    def test_only_the_generated_demo_excel_is_allowed_outside_fixture_dirs(self):
        # docs/demo-data/ 里的 Excel 演示文件由脚本从合成数据生成；同目录下的其他数据文件仍然要报出来
        demo = "docs/demo-data/admin_demo_from_current_week4_data.xlsx"
        self.write("docs/demo-data/other.xlsx", b"PK\x03\x04fake")
        self.write(demo, b"PK\x03\x04fake")
        findings = {finding.path: finding.rule for finding in chk.scan(self.root, self.allow)[0]}
        self.assertEqual({"docs/demo-data/other.xlsx": "binary_outside_allowlist"}, findings)

    def test_lockfile_skips_only_the_code_shape_rules(self):
        # npm 锁文件里的 base64 校验值会随机出现像匿名编码的片段；只跳过编码形态规则，邮箱等照常检查
        integrity = '"integrity": "sha512-4fCk79wshMdzMp2rH06qWrJE4iolqLhCU+Ab3+' + "x" * 40 + '",'
        self.write("package-lock.json", integrity + '\n  "maintainer": "someone@example.invalid",\n')
        self.write("notes.json", integrity + "\n")
        findings, _scanned = chk.scan(self.root, self.allow)
        self.assertEqual(
            {(finding.path, finding.rule) for finding in findings},
            {("package-lock.json", "email"), ("notes.json", "code_mixed_case")},
        )

    def test_oversized_file_is_flagged(self):
        self.write("big.txt", "x" * (chk.LARGE_FILE_BYTES + 1))
        self.assertEqual({"large_file"}, self.rules_in_tree())

    def test_unscannable_binary_is_reported(self):
        self.write("dump.bin", b"abc\x00def")
        self.assertEqual({"binary_file"}, self.rules_in_tree())

    def test_long_single_line_file_scans_quickly(self):
        # 压缩过的第三方库是单行几十万字符。早期版本的邮箱规则在这种输入上回溯是平方级的，会卡死。
        chunk_base64_data_uri = "data:image/png;base64," + "AbCd12" * 60000
        self.write("vendor/lib.min.js", chunk_base64_data_uri)
        started = time.monotonic()
        findings, _scanned = chk.scan(self.root, self.allow)
        elapsed = time.monotonic() - started
        self.assertEqual([], findings)
        self.assertLess(elapsed, 20, f"扫描 36 万字符的单行文件用了 {elapsed:.1f} 秒")

    def test_self_hosted_vendor_dir_is_skipped_by_path_only(self):
        # assets/vendor 是自托管的第三方库，按路径跳过；其他位置叫 vendor 的目录照常扫描
        self.write("assets/vendor/lib.min.js", "联系 someone@example.invalid\n")
        self.write("third_party/vendor/lib.js", "联系 someone@example.invalid\n")
        findings, _scanned = chk.scan(self.root, self.allow)
        self.assertEqual(
            {finding.path for finding in findings},
            {"third_party/vendor/lib.js"},
        )

    def test_checker_own_files_are_exempt(self):
        self.write("scripts/check_no_personal_data.py", "# 含规则样本，例如 someone@example.invalid\n")
        self.assertEqual(set(), self.rules_in_tree())

    def test_cli_exit_code_and_masked_output(self):
        def run():
            buffer = io.StringIO()
            with contextlib.redirect_stdout(buffer):
                code = chk.main(["--root", self.root, "--allowlist", ALLOWLIST])
            return code, buffer.getvalue()

        code, output = run()
        self.assertEqual(0, code)
        self.assertIn("通过", output)

        self.write("docs/notes.md", "样本 3Z7 的电话是 13800138000\n")
        code, output = run()
        self.assertEqual(1, code)
        self.assertIn("发现", output)
        self.assertNotIn("3Z7", output)
        self.assertNotIn("13800138000", output)
        self.assertIn("‹…›", output)


if __name__ == "__main__":
    unittest.main()
