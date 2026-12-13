import json
import re
import unittest
from pathlib import Path

from features import NODE_CLASS_MAPPINGS, NODE_DISPLAY_NAME_MAPPINGS


ROOT = Path(__file__).resolve().parents[1]


class FeatureRegistryTests(unittest.TestCase):
    def test_pack_registers_no_workflow_nodes(self):
        self.assertEqual({}, NODE_CLASS_MAPPINGS)
        self.assertEqual({}, NODE_DISPLAY_NAME_MAPPINGS)

    def test_auto_arrange_extension_is_present(self):
        self.assertTrue((ROOT / "web/js/graphArrange.js").is_file())

    def test_prompt_adherence_enhancer_files_are_absent(self):
        removed_paths = (
            "features/prompt_adherence_enhancer_pro.py",
            "features/_paa_architecture_adapters.py",
            "features/_paa_enhancer_math.py",
            "features/_paa_model_detection_info.py",
            "web/js/prompt_adherence_enhancer_pro.js",
            "tests/promptAdherenceEnhancer.test.mjs",
            "tests/test_architecture_adapters.py",
            "tests/test_enhancer_math.py",
            "NOTICE-PROMPT-ADHERENCE.md",
        )
        self.assertTrue(all(not (ROOT / path).exists() for path in removed_paths))

    def test_package_versions_are_consistent(self):
        package_version = json.loads((ROOT / "package.json").read_text())["version"]
        project_text = (ROOT / "pyproject.toml").read_text()
        project_version = re.search(r'^version = "([^"]+)"', project_text, re.MULTILINE).group(1)
        readme_version = re.search(r'^\*\*Current version:\*\* ([0-9]+\.[0-9]+\.[0-9]+)',
                                   (ROOT / "README.md").read_text(), re.MULTILINE).group(1)
        changelog_version = re.search(r"^## ([^ ]+)", (ROOT / "CHANGELOG.md").read_text(), re.MULTILINE).group(1)
        self.assertEqual(package_version, project_version)
        self.assertEqual(package_version, readme_version)
        self.assertEqual(package_version, changelog_version)
        self.assertEqual(package_version, "1.7.0")


if __name__ == "__main__":
    unittest.main()
