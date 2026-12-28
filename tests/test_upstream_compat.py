import unittest
from unittest.mock import patch

from scripts.check_upstream_compat import (
    extract_frontend_package_version,
    get_latest_stable_frontend_tag,
    validate_frontend_sources,
)


class UpstreamCompatibilityTests(unittest.TestCase):
    def test_extracts_stable_comfyui_frontend_pin(self):
        requirements = """
        torch
        comfyui-frontend-package==1.62.3
        numpy>=1.24
        """
        self.assertEqual(
            "1.62.3",
            extract_frontend_package_version(requirements, "ComfyUI v0.50.0 fixture"),
        )

    def test_extracts_development_backend_frontend_pin(self):
        requirements = """
        torch
        comfyui-frontend-package==1.62.4
        numpy>=1.24
        """
        self.assertEqual(
            "1.62.4",
            extract_frontend_package_version(requirements, "ComfyUI master fixture"),
        )

    def test_rejects_missing_or_ambiguous_frontend_pins(self):
        with self.assertRaisesRegex(ValueError, "found 0"):
            extract_frontend_package_version("numpy>=1.24", "missing pin")

        with self.assertRaisesRegex(ValueError, "found 2"):
            extract_frontend_package_version(
                "comfyui-frontend-package==1.62.3\n"
                "comfyui-frontend-package==1.62.4",
                "duplicate pins",
            )

    @patch(
        "scripts.check_upstream_compat.fetch_text",
        return_value='{"tag_name":"v1.63.0"}',
    )
    def test_reads_latest_standalone_frontend_release_tag(self, fetch_text):
        self.assertEqual("v1.63.0", get_latest_stable_frontend_tag())
        fetch_text.assert_called_once_with(
            "https://api.github.com/repos/Comfy-Org/ComfyUI_frontend/releases/latest"
        )

    @patch(
        "scripts.check_upstream_compat.fetch_text",
        return_value='{"name":"missing tag"}',
    )
    def test_rejects_latest_frontend_release_without_tag(self, _fetch_text):
        with self.assertRaisesRegex(RuntimeError, "latest stable frontend"):
            get_latest_stable_frontend_tag()

    def test_validates_required_frontend_api_fragments(self):
        fragments = {
            "src/types/comfy.ts": (
                "getCanvasMenuItems?(canvas: LGraphCanvas) "
                "getNodeMenuItems?(node: LGraphNode)"
            ),
            "src/lib/litegraph/src/LGraphCanvas.ts": (
                "graph: LGraph "
                "get selectedItems(): Set<Positionable> "
                "get selected_nodes(): Dictionary<LGraphNode>"
            ),
            "src/lib/litegraph/src/LGraph.ts": (
                "links: Map<LinkId, LLink> "
                "computeExecutionOrder( arrange( setDirtyCanvas("
            ),
            "src/lib/litegraph/src/LGraphNode.ts": (
                "setPos(x: number, y: number): void "
                "setSize(size: Size): void computeSize(out?: Size): Size"
            ),
            "src/lib/litegraph/src/LLink.ts": "get origin_id() get target_id()",
        }
        validate_frontend_sources(fragments, "1.63.0", "latest standalone frontend fixture")

    def test_reports_missing_frontend_api(self):
        fragments = {
            "src/types/comfy.ts": "no canvas hook",
        }
        with self.assertRaisesRegex(RuntimeError, "getCanvasMenuItems"):
            validate_frontend_sources(fragments, "1.63.0", "latest standalone frontend fixture")


if __name__ == "__main__":
    unittest.main()
