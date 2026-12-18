import tempfile
import unittest
import zipfile
from pathlib import Path

from scripts.verify_package import inspect_archive


class PackageVerifierTests(unittest.TestCase):
    def _make_archive(self, root: Path, files: dict[str, str]) -> Path:
        archive_path = root / "node.zip"
        with zipfile.ZipFile(archive_path, "w") as archive:
            for name, content in files.items():
                archive.writestr(name, content)
        return archive_path

    def _valid_files(self) -> dict[str, str]:
        return {
            "README.md": "**Current version:** 1.8.2\n",
            "LICENSE": "MIT License\n",
            "pyproject.toml": '[project]\nversion = "1.8.2"\n',
            "__init__.py": "WEB_DIRECTORY = './web/js'\n",
            "features/__init__.py": "NODE_CLASS_MAPPINGS = {}\n",
            "web/js/graphArrange.js": 'const VERSION = "1.8.2";\n',
        }

    def test_accepts_a_complete_runtime_archive(self):
        with tempfile.TemporaryDirectory() as directory:
            archive = self._make_archive(Path(directory), self._valid_files())
            errors, version, file_count = inspect_archive(archive)

            self.assertEqual([], errors)
            self.assertEqual("1.8.2", version)
            self.assertEqual(6, file_count)

    def test_rejects_missing_runtime_files(self):
        with tempfile.TemporaryDirectory() as directory:
            files = self._valid_files()
            del files["web/js/graphArrange.js"]
            archive = self._make_archive(Path(directory), files)
            errors, _, _ = inspect_archive(archive)

            self.assertTrue(any("Missing runtime files" in error for error in errors))

    def test_rejects_development_files(self):
        with tempfile.TemporaryDirectory() as directory:
            files = self._valid_files()
            files["tests/test_example.py"] = "pass\n"
            files[".github/workflows/validate.yml"] = "name: Validate\n"
            archive = self._make_archive(Path(directory), files)
            errors, _, _ = inspect_archive(archive)

            self.assertTrue(any("Development files unexpectedly packaged" in error for error in errors))

    def test_rejects_secrets_and_model_artifacts(self):
        with tempfile.TemporaryDirectory() as directory:
            files = self._valid_files()
            files[".env.production"] = "TOKEN=not-a-real-token\\n"
            files["models/checkpoint.safetensors"] = "model data\\n"
            archive = self._make_archive(Path(directory), files)
            errors, _, _ = inspect_archive(archive)

            self.assertTrue(any("Development files unexpectedly packaged" in error for error in errors))

    def test_rejects_version_mismatches(self):
        with tempfile.TemporaryDirectory() as directory:
            files = self._valid_files()
            files["web/js/graphArrange.js"] = 'const VERSION = "1.8.1";\n'
            archive = self._make_archive(Path(directory), files)
            errors, _, _ = inspect_archive(archive)

            self.assertTrue(any("does not match" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
