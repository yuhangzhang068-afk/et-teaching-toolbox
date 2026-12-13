#!/usr/bin/env python3
"""去敏检查：扫描仓库，发现疑似个人信息或不应公开的数据文件时以非零状态退出。

设计要点
- 只用 Python 标准库，不需要安装任何依赖。
- 默认输出会把命中内容打码，所以报告和 CI 日志本身不会再泄露被命中的内容。
  本地排查需要看原文时加 --show。
- 规则写在本文件的 RULES 里；放行条件写在同目录的 privacy_allowlist.txt，
  每行「规则 id | 正则 | 理由」，没有理由的白名单不应合并。

已知局限
- 8 位数字若恰好是合法日期（YYYYMMDD）会被当作日期放行。
- 图片、压缩包等二进制文件无法按内容扫描，只按所在目录和大小限制。
- 中文姓名无法用正则可靠识别，仍需人工审阅。

用法
    python3 scripts/check_no_personal_data.py
    python3 scripts/check_no_personal_data.py --show
"""

from __future__ import annotations

import argparse
import os
import re
import string
import sys
from dataclasses import dataclass
from datetime import datetime

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_ROOT = os.path.dirname(SCRIPT_DIR)
DEFAULT_ALLOWLIST = os.path.join(SCRIPT_DIR, "privacy_allowlist.txt")

# 不扫描的目录：第三方依赖和测试、构建产物。
SKIP_DIRS = {
    ".git",
    "node_modules",
    "dist",
    "test-results",
    "playwright-report",
    "__pycache__",
    ".cache",
    ".venv",
}
# 不扫描的目录（按相对仓库根的路径）：自托管的第三方库。
# assets/vendor 里是 html2canvas / jsPDF / JSZip 的压缩版，内容与 npm 包、jsDelivr 上的同名文件
# 逐字节一致（见 docs/THIRD_PARTY.md）。压缩代码里的数字串和邮箱样字符串会被规则大量误报，
# 所以和 node_modules 一样跳过；用路径而不是目录名，避免误伤其他叫 vendor 的目录。
SKIP_PATHS = {
    "assets/vendor",
}
# 不扫描的文件：系统文件，以及只在本地使用的交接文件。
# HANDOFF.md 已写进 .git/info/exclude，不会入库；它记录的是本机路径和交接说明，
# 扫描它只会让本地提交被永远不会入库的内容挡住。
SKIP_FILES = {".DS_Store", "Thumbs.db", "HANDOFF.md", "HANDOFF_DOUBAO.md", "TODO.md", "PROGRESS.md"}

# 出现即视为不应入库的目录。
FORBIDDEN_DIR_PREFIXES = (
    "release/",
    "outputs/",
    ".claude/",
    ".vscode/",
    ".idea/",
)

# 只允许出现在白名单目录里的文件类型。
DATA_FILE_EXTS = {
    ".xlsx", ".xls", ".xlsm", ".xlsb", ".csv", ".tsv",
    ".zip", ".7z", ".rar", ".numbers",
}
IMAGE_FILE_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".pdf"}
BINARY_ALLOW_PREFIXES = ("tests/fixtures/", "docs/images/")
# 白名单目录之外唯一允许入库的数据文件：由 scripts/generate_admin_demo_data.py 从合成数据生成的演示 Excel。
# 它的内容无法按文本检查，靠该脚本的 --check 校验与生成结果一致。
BINARY_ALLOW_EXACT = ("docs/demo-data/admin_demo_from_current_week4_data.xlsx",)
LARGE_FILE_BYTES = 2 * 1024 * 1024

# 检查脚本自身、白名单和它的测试文件里写着规则样本，不扫描。
EXEMPT_FILES = {
    "scripts/check_no_personal_data.py",
    "scripts/privacy_allowlist.txt",
    "tests/python/test_check_no_personal_data.py",
}

LOCKFILES = {"package-lock.json"}
LOCKFILE_SKIPPED_RULES = {"code_upper_short", "code_upper_long", "code_mixed_case"}

_UPPER = set(string.ascii_uppercase)
_LOWER = set(string.ascii_lowercase)
_DIGIT = set(string.digits)

# 候选词元：前后不是字母、数字、# . % / \ 的 1–8 位字母数字串。
# 排除 # 是为了跳过 CSS 颜色，排除 . 和 % 是为了跳过版本号片段和 URL 编码。
# 不排除下划线，这样「前缀_编码_后缀」里的编码也能被查到。
_TOKEN = re.compile(r"(?<![A-Za-z0-9#.%/\\])[A-Za-z0-9]{1,8}(?![A-Za-z0-9])")


def _is_upper_digit_mix(token: str) -> bool:
    has_upper = any(char in _UPPER for char in token)
    has_digit = any(char in _DIGIT for char in token)
    only_upper_digit = all(char in _UPPER or char in _DIGIT for char in token)
    return has_upper and has_digit and only_upper_digit


def _shape_upper_short(token: str) -> bool:
    return len(token) <= 3 and _is_upper_digit_mix(token)


def _shape_upper_long(token: str) -> bool:
    # 字母开头、以数字为主，中间最多再插一个字母，例如「两字母 + 两位数字」或「字母 + 三位数字」。
    return 4 <= len(token) <= 8 and re.fullmatch(r"[A-Z]{1,3}\d{1,5}(?:[A-Z]\d{1,4})?", token) is not None


def _shape_mixed_case(token: str) -> bool:
    if not 2 <= len(token) <= 3:
        return False
    return (
        any(char in _UPPER for char in token)
        and any(char in _LOWER for char in token)
        and any(char in _DIGIT for char in token)
    )


def _find_by_shape(shape):
    def find(text: str):
        for match in _TOKEN.finditer(text):
            if shape(match.group(0)):
                yield match.start(), match.end(), match.group(0)

    return find


def _is_yyyymmdd(text: str) -> bool:
    if len(text) != 8:
        return False
    try:
        datetime.strptime(text, "%Y%m%d")
    except ValueError:
        return False
    return True


def _find_student_id_like(text: str):
    # 前面紧跟小数点的数字串是小数的整数部分之后的小数位，不算。
    for match in re.finditer(r"(?<![A-Za-z0-9.])\d{8,12}(?![A-Za-z0-9])", text):
        if not _is_yyyymmdd(match.group(0)):
            yield match.start(), match.end(), match.group(0)


def _find_regex(pattern: str):
    compiled = re.compile(pattern)

    def find(text: str):
        for match in compiled.finditer(text):
            yield match.start(), match.end(), match.group(0)

    return find


@dataclass(frozen=True)
class Rule:
    id: str
    reason: str
    find: object


RULES = (
    # 邮箱本地部分限定 64 个字符以内（RFC 上限）。不加上限的话，一行很长的字母数字串
    # （例如压缩过的第三方库）会让回溯变成平方级，整个检查卡死。
    Rule("email", "邮箱地址", _find_regex(r"[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")),
    # 手机号和身份证号形态：前面紧跟小数点的数字串是小数位（例如统计量的浮点数），不算。
    Rule("phone_cn", "手机号", _find_regex(r"(?<![A-Za-z0-9.])1[3-9]\d{9}(?![A-Za-z0-9])")),
    Rule("id_card_cn", "身份证号形态", _find_regex(r"(?<![A-Za-z0-9.])\d{17}[\dXx](?![A-Za-z0-9])")),
    Rule("student_id_like", "学号形态的长数字（8–12 位，合法日期除外）", _find_student_id_like),
    Rule("abs_path", "本机绝对路径", _find_regex(r"/Users/[^/\s\"'`<>]+|[A-Za-z]:\\Users\\")),
    Rule(
        "class_name_real",
        "真实班名形态（数字班、汉字班、暑期研学）",
        # 数字班名前面不能是字母或数字（排除 Week4 班级）；汉字班名前面不能是「同一班级」这类泛指。
        _find_regex(r"(?<![A-Za-z0-9])\d+\s*班|(?<![同这每各该本全整])[一二三四五六七八九十]班|暑期|研学"),
    ),
    Rule("internal_term", "内部问卷数据文件名关键词", _find_regex(r"生活输入|答卷数据")),
    Rule("code_upper_short", "三位以内的大写字母数字混合编码", _find_by_shape(_shape_upper_short)),
    Rule("code_upper_long", "字母开头的 4–8 位大写字母数字编码", _find_by_shape(_shape_upper_long)),
    Rule("code_mixed_case", "同时含大小写和数字的三位以内编码", _find_by_shape(_shape_mixed_case)),
    Rule(
        "secret",
        "密钥或令牌形态",
        _find_regex(
            r"-----BEGIN [A-Z ]*PRIVATE KEY-----"
            r"|\bAKIA[0-9A-Z]{16}\b"
            r"|\bgh[pousr]_[A-Za-z0-9]{30,}\b"
            r"|\bsk-[A-Za-z0-9]{20,}\b"
            r"|\bxox[baprs]-[A-Za-z0-9-]{10,}\b"
        ),
    ),
)

PATH_RULES = {
    "forbidden_dir": "不应入库的目录",
    "binary_outside_allowlist": "数据或图片文件只能放在 tests/fixtures/ 或 docs/images/（docs/demo-data/ 里由脚本生成的演示 Excel 除外）",
    "large_file": "超过 2 MB 的文件",
    "binary_file": "无法按内容检查的二进制文件",
    "encoding": "不是 UTF-8 文本，无法按内容检查",
}


@dataclass(frozen=True)
class Finding:
    path: str
    line: int
    rule: str
    reason: str
    snippet: str


def load_allowlist(path: str) -> dict[str, list[tuple[re.Pattern, str]]]:
    """读取白名单。格式有问题时直接报错，避免带着失效的白名单通过检查。"""
    allowlist: dict[str, list[tuple[re.Pattern, str]]] = {}
    with open(path, encoding="utf-8") as handle:
        for lineno, raw_line in enumerate(handle, 1):
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = [part.strip() for part in line.split("|")]
            if len(parts) != 3 or not all(parts):
                raise ValueError(f"白名单格式错误：{path}:{lineno}（应为「规则 id | 正则 | 理由」）")
            rule_id, pattern, reason = parts
            if rule_id not in {rule.id for rule in RULES}:
                raise ValueError(f"白名单引用了不存在的规则：{path}:{lineno}")
            allowlist.setdefault(rule_id, []).append((re.compile(pattern), reason))
    return allowlist


def _is_allowed(allowlist: dict[str, list[tuple[re.Pattern, str]]], rule_id: str, matched: str) -> bool:
    return any(pattern.fullmatch(matched) for pattern, _reason in allowlist.get(rule_id, []))


def _path_findings(rel_path: str, size: int) -> tuple[list[tuple[str, str]], bool]:
    findings: list[tuple[str, str]] = []
    if rel_path.startswith(FORBIDDEN_DIR_PREFIXES):
        findings.append(("forbidden_dir", PATH_RULES["forbidden_dir"]))
    ext = os.path.splitext(rel_path)[1].lower()
    is_limited_type = ext in DATA_FILE_EXTS or ext in IMAGE_FILE_EXTS
    if is_limited_type and not rel_path.startswith(BINARY_ALLOW_PREFIXES) and rel_path not in BINARY_ALLOW_EXACT:
        findings.append(("binary_outside_allowlist", PATH_RULES["binary_outside_allowlist"]))
    if size > LARGE_FILE_BYTES:
        findings.append(("large_file", PATH_RULES["large_file"]))
    return findings, is_limited_type


def scan_text(text: str, allowlist: dict[str, list[tuple[re.Pattern, str]]]) -> dict[int, list[tuple[str, str, str]]]:
    """返回 {行号: [(规则 id, 理由, 命中内容)]}。"""
    hits: dict[int, list[tuple[str, str, str]]] = {}
    for lineno, line in enumerate(text.splitlines(), 1):
        for rule in RULES:
            for _start, _end, matched in rule.find(line):
                if _is_allowed(allowlist, rule.id, matched):
                    continue
                hits.setdefault(lineno, []).append((rule.id, rule.reason, matched))
    return hits


def mask_line(line: str) -> str:
    """把一行里所有规则形态的内容替换成 ‹…›，用于安全地打印上下文。"""
    spans: list[tuple[int, int]] = []
    for rule in RULES:
        spans.extend((start, end) for start, end, _matched in rule.find(line))
    spans.sort()
    pieces: list[str] = []
    position = 0
    for start, end in spans:
        if start < position:
            continue
        pieces.append(line[position:start])
        pieces.append("‹…›")
        position = end
    pieces.append(line[position:])
    return "".join(pieces)


def _snippet(line: str, show: bool) -> str:
    text = line.strip()
    if not show:
        text = mask_line(text)
    return text if len(text) <= 120 else text[:120] + "…"


def iter_files(root: str):
    for dirpath, dirnames, filenames in os.walk(root):
        rel_dir = os.path.relpath(dirpath, root).replace(os.sep, "/")

        def keep(name: str) -> bool:
            if name in SKIP_DIRS:
                return False
            relative = name if rel_dir == "." else f"{rel_dir}/{name}"
            return relative not in SKIP_PATHS

        dirnames[:] = sorted(name for name in dirnames if keep(name))
        for name in sorted(filenames):
            if name in SKIP_FILES:
                continue
            full_path = os.path.join(dirpath, name)
            yield os.path.relpath(full_path, root).replace(os.sep, "/"), full_path


def scan(root: str, allowlist: dict[str, list[tuple[re.Pattern, str]]]) -> tuple[list[Finding], int]:
    findings: list[Finding] = []
    scanned = 0
    for rel_path, full_path in iter_files(root):
        if rel_path in EXEMPT_FILES:
            continue
        size = os.path.getsize(full_path)
        path_findings, is_limited_type = _path_findings(rel_path, size)
        findings.extend(
            Finding(rel_path, 0, rule_id, reason, "")
            for rule_id, reason in path_findings
        )
        if is_limited_type:
            continue
        with open(full_path, "rb") as handle:
            raw = handle.read()
        if b"\0" in raw:
            findings.append(Finding(rel_path, 0, "binary_file", PATH_RULES["binary_file"], ""))
            continue
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            findings.append(Finding(rel_path, 0, "encoding", PATH_RULES["encoding"], ""))
            continue
        scanned += 1
        lines = text.splitlines()
        # 依赖锁文件由 npm 生成，只含依赖的名称、版本、下载地址和校验值。校验值是 base64 字符串，
        # 其中会随机出现像匿名编码的片段，所以这类文件只跳过“编码形态”规则，其余规则照常检查。
        skipped_rules = LOCKFILE_SKIPPED_RULES if os.path.basename(rel_path) in LOCKFILES else frozenset()
        for lineno, hits in scan_text(text, allowlist).items():
            for rule_id, reason, _matched in hits:
                if rule_id in skipped_rules:
                    continue
                findings.append(Finding(rel_path, lineno, rule_id, reason, lines[lineno - 1] if lineno <= len(lines) else ""))
    return findings, scanned


def format_report(findings: list[Finding], scanned: int, show: bool) -> str:
    if not findings:
        return f"去敏检查：通过（扫描 {scanned} 个文本文件，0 处命中）"
    counts: dict[str, int] = {}
    lines = [f"去敏检查：发现 {len(findings)} 处（扫描 {scanned} 个文本文件）"]
    for finding in findings:
        counts[finding.rule] = counts.get(finding.rule, 0) + 1
        location = f"{finding.path}:{finding.line}" if finding.line else finding.path
        lines.append(f"  {location}  [{finding.rule}] {finding.reason}")
        if finding.snippet:
            lines.append(f"      {_snippet(finding.snippet, show)}")
    lines.append("按规则统计：")
    lines.extend(f"  {rule_id}: {count}" for rule_id, count in sorted(counts.items()))
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="去敏检查")
    parser.add_argument("--root", default=DEFAULT_ROOT, help="要扫描的目录（默认：仓库根目录）")
    parser.add_argument("--allowlist", default=DEFAULT_ALLOWLIST, help="白名单文件")
    parser.add_argument("--show", action="store_true", help="显示未打码的命中内容（仅本地排查用）")
    args = parser.parse_args(argv)

    try:
        allowlist = load_allowlist(args.allowlist)
    except (OSError, ValueError) as error:
        print(f"去敏检查：无法运行 — {error}", file=sys.stderr)
        return 2

    findings, scanned = scan(args.root, allowlist)
    print(format_report(findings, scanned, args.show))
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
