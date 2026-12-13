import unittest
from pathlib import Path

from features import NODE_CLASS_MAPPINGS, NODE_DISPLAY_NAME_MAPPINGS


class RegistrationTests(unittest.TestCase):
    def test_pack_does_not_register_workflow_nodes(self):
        self.assertEqual({}, NODE_CLASS_MAPPINGS)
        self.assertEqual({}, NODE_DISPLAY_NAME_MAPPINGS)

    def test_frontend_directory_remains_registered(self):
        root = Path(__file__).resolve().parents[1]
        package_init = (root / "__init__.py").read_text()
        self.assertIn('WEB_DIRECTORY = "./web/js"', package_init)
        self.assertTrue((root / "web/js/graphArrange.js").is_file())
        self.assertFalse(any("prompt_adherence_enhancer" in path.name for path in (root / "web/js").glob("*.js")) )


if __name__ == "__main__":
    unittest.main()
