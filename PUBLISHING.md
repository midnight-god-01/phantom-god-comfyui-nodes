# Publishing

This repository supports two separate publishing destinations: GitHub Releases and the Comfy Registry. A GitHub Release does not automatically publish a version to the Comfy Registry.

## Before releasing

1. Make and review the change on a branch.
2. Update the version in `pyproject.toml`, `package.json`, `web/js/graphArrange.js`, `README.md`, and `CHANGELOG.md`.
3. Run the test suite and Registry checks:

   ```bash
   python -m py_compile __init__.py features/*.py scripts/*.py
   python -m unittest discover -s tests -p 'test_*.py' -v
   npm run check:js
   npm test
   python -m pip install comfy-cli ruff
   comfy node validate
   comfy node pack
   ```

4. Inspect `node.zip`. It should contain runtime files only; `.comfyignore` excludes tests and maintainer documentation.
5. Merge the reviewed change into `main`.

## GitHub Release

After the version is merged, create and push a matching version tag:

```bash
git checkout main
git pull
git tag vX.Y.Z
git push origin vX.Y.Z
```

The `GitHub Release` workflow verifies that the tag matches package metadata, runs Comfy Registry validation, builds the Registry package, and creates a GitHub Release with generated notes and `node.zip`.

## Comfy Registry

The project metadata currently declares publisher ID `midnight-god-01` in `pyproject.toml`. Confirm that this exact publisher exists in the Comfy Registry and create a Registry publishing API key before publishing.

For a manual local publish:

```bash
comfy node validate
python scripts/extract_release_notes.py > release-notes.md
comfy node publish --changelog-file release-notes.md
```

The repository also includes a **manual-only** GitHub Actions workflow named `Publish to Comfy Registry`. Add the Registry API key as the repository Actions secret `REGISTRY_ACCESS_TOKEN`, then dispatch the workflow from `main` and explicitly confirm the publish operation. The workflow does not publish automatically on pushes, merges, or tags.

Registry versions are immutable. The helper script extracts only the current version's changelog section, and the publish command sends that text to the Registry Updates section. Confirm the package version, changelog, publisher, and archive contents before publishing. Never add the Registry key to source files or commit it to Git.
