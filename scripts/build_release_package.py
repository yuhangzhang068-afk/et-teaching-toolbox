#!/usr/bin/env python3
"""
《ET创新实验》教学工具箱 · 部署包生成脚本
Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT

用法：
    python3 scripts/build_release_package.py

功能：
    1. 生成 student-deploy-package：学生教学部署包，不含维护工具页面
    2. 生成 maintainer-toolkit-package：维护者工具包，包含 admin/diagnostics 等工具
    3. 排除不应对外交付的本地文件（.git、.claude、.DS_Store 等）
    4. 生成压缩包（zip）和 RELEASE_MANIFEST.txt

输出：
    release/ET_Teaching_Toolbox_student-deploy-package_v<VERSION>_<YYYYMMDD_HHMM>.zip
    release/ET_Teaching_Toolbox_maintainer-toolkit-package_v<VERSION>_<YYYYMMDD_HHMM>.zip
"""

import os
import sys
import shutil
import zipfile
import datetime
import re

# ── 配置 ──────────────────────────────────────────────────────────────────────

# 包版本号（自动从 index.html 读取，读取失败时使用此默认值）
PACKAGE_VERSION = "4.1.0"

# 项目根目录（脚本所在目录的上一级）
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 输出目录
RELEASE_DIR = os.path.join(PROJECT_ROOT, "release")

PACKAGE_PROFILES = [
    {
        "slug": "student-deploy-package",
        "label": "学生教学部署包",
        "include": [
            "index.html",
            "assets",
            "LICENSE",
            "LICENSE_NOTICE.txt",
            "COPYRIGHT.md",
            "README_DEPLOY.md",
        ],
        "exclude_paths": {
            "admin.html",
            "teacher-review.html",
            "diagnostics.html",
            "maintainer.html",
            "student-preview.html",
            "assets/css/admin.css",
            "assets/css/teacher-review.css",
            "assets/css/maintainer-nav.css",
            "assets/js/modules/admin",
            "assets/js/modules/teacher-review",
        },
    },
    {
        "slug": "maintainer-toolkit-package",
        "label": "维护者工具包",
        "include": [
            "index.html",
            "maintainer.html",
            "student-preview.html",
            "admin.html",
            "teacher-review.html",
            "diagnostics.html",
            "assets",
            "docs",
            "LICENSE",
            "LICENSE_NOTICE.txt",
            "COPYRIGHT.md",
            "README_DEPLOY.md",
            "README_CHANGELOG.md",
        ],
        "exclude_paths": set(),
    },
]

# 不应包含在部署包中的目录名
EXCLUDE_DIRS = {
    ".git",
    ".claude",
    "node_modules",
    "__MACOSX",
    "release",
    "scripts",
    "docs",
    ".Rproj.user",
    "__pycache__",
}

# 不应包含在部署包中的文件名或后缀
EXCLUDE_FILES = {
    ".DS_Store",
    ".Rhistory",
    ".RData",
    "Thumbs.db",
    "desktop.ini",
    "RELEASE_MANIFEST.txt",
}

EXCLUDE_SUFFIXES = {
    ".tmp",
    ".bak",
    ".log",
    ".pyc",
}

# ── 工具函数 ──────────────────────────────────────────────────────────────────

def read_version_from_html(html_path: str) -> str:
    """从 index.html 读取版本号（?v= 查询参数）。"""
    try:
        with open(html_path, "r", encoding="utf-8") as f:
            content = f.read()
        match = re.search(r"\?v=([\d.]+(?:-rc\d+)?)", content)
        if match:
            return match.group(1)
    except Exception:
        pass
    return PACKAGE_VERSION


def rel_norm(path: str) -> str:
    return os.path.relpath(path, PROJECT_ROOT).replace(os.sep, "/")


def should_exclude(path: str, name: str, extra_exclude_paths: set[str] | None = None) -> bool:
    """判断文件或目录是否应排除。"""
    rel_path = rel_norm(path)
    extra_exclude_paths = extra_exclude_paths or set()
    if rel_path in extra_exclude_paths:
        return True
    if any(rel_path.startswith(p.rstrip("/") + "/") for p in extra_exclude_paths):
        return True
    if name in EXCLUDE_DIRS:
        return True
    if name in EXCLUDE_FILES:
        return True
    for suffix in EXCLUDE_SUFFIXES:
        if name.endswith(suffix):
            return True
    return False


def copy_path(src: str, dst: str, extra_exclude_paths: set[str] | None = None) -> list[str]:
    """递归复制文件或目录，排除指定内容，返回已复制文件列表。"""
    copied = []
    if os.path.isfile(src):
        name = os.path.basename(src)
        if should_exclude(src, name, extra_exclude_paths):
            return copied
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
        copied.append(dst)
    elif os.path.isdir(src):
        for entry in os.scandir(src):
            if should_exclude(entry.path, entry.name, extra_exclude_paths):
                continue
            child_dst = os.path.join(dst, entry.name)
            copied.extend(copy_path(entry.path, child_dst, extra_exclude_paths))
    return copied


def write_manifest(manifest_path: str, version: str, timestamp: str,
                   included_files: list[str], release_root: str,
                   package_label: str, extra_exclude_paths: set[str]) -> None:
    """生成 RELEASE_MANIFEST.txt。"""
    rel_files = sorted(
        os.path.relpath(f, release_root) for f in included_files
    )
    lines = [
        "《ET创新实验》教学工具箱 · 部署包清单",
        "=" * 50,
        f"包类型：{package_label}",
        f"版本：{version}",
        f"生成时间：{timestamp}",
        f"版权所有 © 2026 Zhang Yuhang (张宇航). MIT License",
        "",
        "── 排除规则 ──────────────────────────────────",
        f"排除目录：{', '.join(sorted(EXCLUDE_DIRS))}",
        f"排除文件：{', '.join(sorted(EXCLUDE_FILES))}",
        f"排除后缀：{', '.join(sorted(EXCLUDE_SUFFIXES))}",
        f"额外排除路径：{', '.join(sorted(extra_exclude_paths)) or '无'}",
        "",
        f"── 包含文件（共 {len(rel_files)} 个）──────────────────",
    ]
    lines.extend(rel_files)
    lines += [
        "",
        "── 部署说明 ──────────────────────────────────",
        "1. 将 zip 解压至 Web 服务器静态文件目录",
        "2. 通过 HTTP/HTTPS 访问 index.html",
        "3. 学生教学部署包默认不包含 admin.html、teacher-review.html、diagnostics.html",
        "4. 维护者工具包中的工具页面仅用于本地审核与数据生成",
        "5. 详见 README_DEPLOY.md",
        "",
        "许可证：MIT，全文见包内 LICENSE 文件。",
    ]
    with open(manifest_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")


def build_package(profile: dict, version: str, timestamp: str, timestamp_display: str) -> str:
    pkg_name = f"ET_Teaching_Toolbox_{profile['slug']}_v{version}_{timestamp}"
    pkg_dir = os.path.join(RELEASE_DIR, pkg_name)
    zip_path = pkg_dir + ".zip"
    manifest_path = os.path.join(pkg_dir, "RELEASE_MANIFEST.txt")
    extra_exclude_paths = set(profile.get("exclude_paths", set()))

    print(f"\n正在生成：{profile['label']}")
    print(f"包名：      {pkg_name}.zip")

    if os.path.exists(zip_path):
        print(f"[警告] 输出文件已存在，将覆盖：{zip_path}")
    if os.path.exists(pkg_dir):
        shutil.rmtree(pkg_dir)
    os.makedirs(pkg_dir, exist_ok=True)

    all_copied = []
    missing = []
    for rel_path in profile["include"]:
        src = os.path.join(PROJECT_ROOT, rel_path)
        dst = os.path.join(pkg_dir, rel_path)
        if not os.path.exists(src):
            missing.append(rel_path)
            print(f"  [跳过] 不存在：{rel_path}")
            continue
        copied = copy_path(src, dst, extra_exclude_paths)
        all_copied.extend(copied)
        print(f"  [✓] {rel_path} ({len(copied)} 个文件)")

    if missing:
        print(f"  [注意] 以下路径不存在，已跳过：{missing}")

    write_manifest(
        manifest_path,
        version,
        timestamp_display,
        all_copied,
        pkg_dir,
        profile["label"],
        extra_exclude_paths,
    )
    all_copied.append(manifest_path)
    print(f"  [✓] 生成清单：RELEASE_MANIFEST.txt")

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        # copy_path() has already applied all source-tree exclusions. Filtering
        # again here would incorrectly remove explicitly included paths such as
        # the maintainer package's docs/ directory.
        for root, _dirs, files in os.walk(pkg_dir):
            for file in files:
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, RELEASE_DIR)
                zf.write(file_path, arcname)
    zip_size_mb = os.path.getsize(zip_path) / (1024 * 1024)
    print(f"  [✓] 压缩包：{os.path.basename(zip_path)}（{zip_size_mb:.2f} MB）")

    shutil.rmtree(pkg_dir)
    print(f"  [✓] 临时目录已清理")
    return zip_path


# ── 主流程 ────────────────────────────────────────────────────────────────────

def main() -> None:
    # 读取版本号
    html_path = os.path.join(PROJECT_ROOT, "index.html")
    version = read_version_from_html(html_path)

    # 生成时间戳
    now = datetime.datetime.now()
    timestamp = now.strftime("%Y%m%d_%H%M")
    timestamp_display = now.strftime("%Y-%m-%d %H:%M")

    print(f"\n《ET创新实验》教学工具箱 · 发布包生成")
    print(f"{'=' * 50}")
    print(f"版本：      {version}")
    print(f"生成时间：  {timestamp_display}")
    print(f"项目根目录：{PROJECT_ROOT}")
    print(f"输出目录：  {RELEASE_DIR}")
    print()
    os.makedirs(RELEASE_DIR, exist_ok=True)
    zip_paths = [
        build_package(profile, version, timestamp, timestamp_display)
        for profile in PACKAGE_PROFILES
    ]

    print(f"\n{'=' * 50}")
    print(f"发布包生成完成：")
    for path in zip_paths:
        print(f"  {path}")
    print(f"\n部署验收：")
    print(f"  1. 学生教学部署包用于正式学生访问，默认不含维护工具页面")
    print(f"  2. 维护者工具包用于本地诊断、模板生成和数据审核")
    print(f"  3. 数据文件替换后需本地回归首页、Week2、Week4")
    print()


if __name__ == "__main__":
    main()
