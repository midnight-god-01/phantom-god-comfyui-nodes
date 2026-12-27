import unittest

from scripts.check_upstream_compat import (
    extract_frontend_package_version,
    validate_frontend_sources,
)


class UpstreamCompatibilityTests(unittest.TestCase):
    def test_extracts_exact_frontend_package_pin(self):
        requirements = """
        torch
        comfyui-frontend-package==1.62.3
        numpy>=1.24
        """
        self.assertEqual(
            "1.62.3",
            extract_frontend_package_version(requirements, "test requirements"),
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

    def test_validates_required_frontend_api_fragments(self):
        fragments = {
            "src/types/comfy.ts": (
                "getCanvasMenuItems?(canvas: LGraphCanvas) "
                "getNodeMenuItems?(node: LGraphNode)"
            ),
            "src/lib/litegraph/src/LGraphCanvas.ts": "graph: LGraph",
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
        validate_frontend_sources(fragments, "1.62.4", "test baseline")

    def test_reports_missing_frontend_api(self):
        fragments = {
            "src/types/comfy.ts": "no canvas hook",
        }
        with self.assertRaisesRegex(RuntimeError, "getCanvasMenuItems"):
            validate_frontend_sources(fragments, "1.62.4", "test baseline")


if __name__ == "__main__":
    unittest.main()
