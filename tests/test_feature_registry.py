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

    def test_only_graph_arrange_frontend_extension_is_served(self):
        extension_files = {
            path.name for path in (ROOT / "web" / "js").glob("*.js")
        }
        self.assertEqual({"graphArrange.js"}, extension_files)

    def test_removed_enhancer_files_are_absent(self):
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

    def test_package_and_frontend_versions_are_consistent(self):
        package_version = json.loads(
            (ROOT / "package.json").read_text()
        )["version"]
        project_text = (ROOT / "pyproject.toml").read_text()
        project_version = re.search(
            r'^version = "([^"]+)"', project_text, re.MULTILINE
        ).group(1)
        readme_version = re.search(
            r'^\*\*Current version:\*\* ([0-9]+\.[0-9]+\.[0-9]+)',
            (ROOT / "README.md").read_text(),
            re.MULTILINE,
        ).group(1)
        changelog_version = re.search(
            r"^## ([^ ]+)",
            (ROOT / "CHANGELOG.md").read_text(),
            re.MULTILINE,
        ).group(1)
        extension_version = re.search(
            r'^const VERSION = "([^"]+)"',
            (ROOT / "web" / "js" / "graphArrange.js").read_text(),
            re.MULTILINE,
        ).group(1)

        self.assertEqual(package_version, project_version)
        self.assertEqual(package_version, readme_version)
        self.assertEqual(package_version, changelog_version)
        self.assertEqual(package_version, extension_version)
        self.assertEqual(package_version, "1.8.2")

    def test_readme_documents_minimum_stable_and_development_frontend_baselines(self):
        readme = (ROOT / "README.md").read_text()
        self.assertIn("**Latest verified ComfyUI frontend package:** 1.61.21", readme)
        self.assertIn(
            "**ComfyUI development-branch frontend snapshot:** 1.62.3 (master checked 18 December 2026)",
            readme,
        )
        self.assertIn(
            "frontend package tags **1.59.6**, **1.61.21**, and **1.62.3**",
            readme,
        )

    def test_frontend_extension_uses_supported_comfyui_apis(self):
        source = (ROOT / "web" / "js" / "graphArrange.js").read_text()
        for supported_api in (
            "getCanvasMenuItems(canvas)",
            "canvas?.graph",
            "links.values()",
            "computeExecutionOrder(false, true)",
            "node.setPos(",
            "graph.setDirtyCanvas(true, true)",
        ):
            self.assertIn(supported_api, source)

        for removed_api in (
            "app.graph",
            "getCanvasMenuOptions",
            "LGraphCanvas.prototype",
            "graph.links[",
        ):
            self.assertNotIn(removed_api, source)


if __name__ == "__main__":
    unittest.main()
