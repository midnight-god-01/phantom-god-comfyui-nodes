import unittest

from scripts.extract_release_notes import extract_release_notes, read_project_version


class ReleaseNotesTests(unittest.TestCase):
    def test_reads_static_semantic_project_version(self):
        self.assertEqual(
            "1.10.0",
            read_project_version('[project]\nname = "example"\nversion = "1.10.0"\n'),
        )

    def test_rejects_missing_or_non_semantic_project_version(self):
        with self.assertRaisesRegex(ValueError, "does not declare"):
            read_project_version('[project]\nname = "example"\n')
        with self.assertRaisesRegex(ValueError, "does not declare"):
            read_project_version('version = "1.8"\n')

    def test_extracts_only_the_current_release_notes(self):
        changelog = """# Changelog

## 1.10.0 — 2026-12-28

- First current note.
- Second current note.

## 1.8.2 — 2026-12-28

- Older note.
"""
        self.assertEqual(
            "- First current note.\n- Second current note.",
            extract_release_notes(changelog, "1.10.0"),
        )

    def test_rejects_missing_or_empty_release_sections(self):
        with self.assertRaisesRegex(ValueError, "no release heading"):
            extract_release_notes("# Changelog\n\n## 1.8.2 — date\n- note", "1.10.0")
        with self.assertRaisesRegex(ValueError, "section 1.10.0 is empty"):
            extract_release_notes("# Changelog\n\n## 1.10.0 — date\n\n## 1.8.2 — date\n- old", "1.10.0")


if __name__ == "__main__":
    unittest.main()
