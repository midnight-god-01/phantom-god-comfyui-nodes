#!/usr/bin/env python3
"""Verify that a Comfy CLI package contains runtime files only."""

from __future__ import annotations

import re
import sys
import zipfile
from pathlib import Path, PurePosixPath

REQUIRED_FILES = {
    "README.md",
    "LICENSE",
    "pyproject.toml",
    "__init__.py",
    "features/__init__.py",
    "web/js/graphArrange.js",
}

EXCLUDED_FILES = {
    ".comfyignore",
    ".editorconfig",
    ".gitattributes",
    ".gitignore",
    "CHANGELOG.md",
    "CONTRIBUTING.md",
    "package.json",
}

EXCLUDED_PREFIXES = (".github/", "tests/", "scripts/")
SENSITIVE_SUFFIXES = (".pem", ".key", ".p12", ".pfx", ".ckpt", ".safetensors", ".pt", ".pth", ".bin")


def inspect_archive(archive_path: Path) -> tuple[list[str], str | None, int]:
    """Return validation errors, package version, and packaged file count."""
    errors: list[str] = []
    if not archive_path.is_file():
        return [f"Package archive not found: {archive_path}"], None, 0

    try:
        with zipfile.ZipFile(archive_path) as archive:
            names = {
                name.rstrip("/")
                for name in archive.namelist()
                if name and not name.endswith("/")
            }

            missing = sorted(REQUIRED_FILES - names)
            if missing:
                errors.append("Missing runtime files: " + ", ".join(missing))

            excluded = sorted(
                name
                for name in names
                if name in EXCLUDED_FILES
                or name.startswith(EXCLUDED_PREFIXES)
                or "__pycache__" in PurePosixPath(name).parts
                or "node_modules" in PurePosixPath(name).parts
                or name.endswith((".pyc", ".log", ".zip") + SENSITIVE_SUFFIXES)
                or PurePosixPath(name).name.startswith(".env")
            )
            if excluded:
                errors.append(
                    "Development files unexpectedly packaged: "
                    + ", ".join(excluded)
                )

            if "pyproject.toml" not in names or "web/js/graphArrange.js" not in names:
                return errors, None, len(names)

            project_text = archive.read("pyproject.toml").decode("utf-8")
            extension = archive.read("web/js/graphArrange.js").decode("utf-8")
            readme = archive.read("README.md").decode("utf-8") if "README.md" in names else ""

            project_match = re.search(
                r'^version = "([^"]+)"', project_text, re.MULTILINE
            )
            extension_match = re.search(
                r'^const VERSION = "([^"]+)"', extension, re.MULTILINE
            )
            if not project_match:
                errors.append("Could not read the package version from pyproject.toml.")
                return errors, None, len(names)

            version = project_match.group(1)
            if not extension_match or extension_match.group(1) != version:
                errors.append(
                    "Package version does not match the frontend extension version."
                )
            if f"**Current version:** {version}" not in readme:
                errors.append("Package version does not match the README version.")

            return errors, version, len(names)
    except (OSError, zipfile.BadZipFile, UnicodeDecodeError) as error:
        return [f"Could not inspect package archive: {error}"], None, 0


def main() -> int:
    archive_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("node.zip")
    errors, version, file_count = inspect_archive(archive_path)

    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        return 1

    print(
        f"Verified {archive_path}: {file_count} files; "
        f"runtime files present, development files excluded, version {version}."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
