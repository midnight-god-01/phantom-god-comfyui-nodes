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

    def test_registry_metadata_is_complete_and_dependency_free(self):
        project = (ROOT / "pyproject.toml").read_text()
        self.assertIn('name = "phantom-god-comfyui-nodes"', project)
        self.assertIn('description = "Client-side ComfyUI canvas commands', project)
        self.assertIn('requires-python = ">=3.10"', project)
        self.assertIn("dependencies = []", project)
        self.assertIn('Repository = "https://github.com/midnight-god-01/phantom-god-comfyui-nodes"', project)
        self.assertIn('PublisherId = "midnight-god-01"', project)
        self.assertIn('DisplayName = "Phantom God ComfyUI Nodes"', project)
        self.assertIn('includes = ["web/js"]', project)
        self.assertIn('requires-comfyui = ">=0.46.0"', project)

    def test_comfyignore_keeps_runtime_and_excludes_development_files(self):
        patterns = {
            line.strip()
            for line in (ROOT / ".comfyignore").read_text().splitlines()
            if line.strip() and not line.lstrip().startswith("#")
        }
        for required in (
            ".github/",
            "tests/",
            "scripts/",
            "CHANGELOG.md",
            "CONTRIBUTING.md",
            "SECURITY.md",
            "package.json",
            "*.zip",
            ".env*",
            "*.pem",
            "*.safetensors",
        ):
            self.assertIn(required, patterns)

        for runtime_path in ("__init__.py", "features/", "web/", "web/js/"):
            self.assertNotIn(runtime_path, patterns)

    def test_readme_documents_all_frontend_compatibility_baselines(self):
        readme = (ROOT / "README.md").read_text()
        self.assertIn("| ComfyUI 0.46.0 | 1.59.6 |", readme)
        self.assertIn("1.59.6", readme)
        self.assertIn("| ComfyUI 0.49.0 | 1.61.21 |", readme)
        self.assertIn("1.61.21", readme)
        self.assertIn("| ComfyUI `master` snapshot | 1.62.3 |", readme)
        self.assertIn("1.62.3", readme)
        self.assertIn("Automated tests do not launch a live ComfyUI server", readme)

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
