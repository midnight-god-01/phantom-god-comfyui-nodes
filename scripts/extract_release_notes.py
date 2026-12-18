"""Extract the current project's changelog entry for a Comfy Registry release."""

from __future__ import annotations

import re
import sys
from pathlib import Path


def read_project_version(project_text: str) -> str:
    match = re.search(
        r'^version\s*=\s*"([0-9]+\.[0-9]+\.[0-9]+)"\s*$',
        project_text,
        re.MULTILINE,
    )
    if not match:
        raise ValueError("pyproject.toml does not declare a static semantic project version.")
    return match.group(1)


def extract_release_notes(changelog_text: str, version: str) -> str:
    """Extract one version section without its heading or older release notes."""
    heading = re.compile(
        rf"^## {re.escape(version)}(?:\s+[—–-].*)?\s*$",
        re.MULTILINE,
    )
    match = heading.search(changelog_text)
    if not match:
        raise ValueError(f"CHANGELOG.md has no release heading for version {version}.")

    remainder = changelog_text[match.end():]
    next_heading = re.search(r"^##\s+", remainder, re.MULTILINE)
    section = remainder[: next_heading.start()] if next_heading else remainder
    notes = section.strip()
    if not notes:
        raise ValueError(f"CHANGELOG.md release section {version} is empty.")
    return notes


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    try:
        version = read_project_version((root / "pyproject.toml").read_text(encoding="utf-8"))
        changelog = (root / "CHANGELOG.md").read_text(encoding="utf-8")
        notes = extract_release_notes(changelog, version)
    except (OSError, UnicodeError, ValueError) as error:
        print(f"Could not extract release notes: {error}", file=sys.stderr)
        return 1

    print(notes)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
