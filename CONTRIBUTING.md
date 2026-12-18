# Contributing

## Project scope

Phantom God ComfyUI Nodes is currently a client-side-only extension. It adds canvas context-menu actions and does not register workflow nodes or install Python runtime dependencies. Keep the package lightweight; do not add dependencies or installation scripts unless a feature genuinely requires them.

The JavaScript extension is loaded from `web/js/` through `WEB_DIRECTORY` in the package entry point. Resolve the graph from the canvas passed to the extension hook; do not cache a workflow graph globally.

## Development setup

Use Python 3.10 or newer and Node.js 26 for the full local test suite. A running ComfyUI server is not required for unit tests.

Run checks from the repository root:

```bash
python -m compileall -q __init__.py features tests scripts
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
git diff --check
```

To verify the same archive format used by the Comfy Registry:

```bash
python -m pip install comfy-cli
comfy node pack
python scripts/verify_package.py node.zip
```

## Frontend compatibility

The extension contract is audited against:

- Frontend 1.59.6 — ComfyUI 0.46.0, the minimum supported baseline.
- Frontend 1.61.21 — ComfyUI 0.49.0, the latest stable baseline audited on 18 December 2026.
- Frontend 1.62.3 — ComfyUI `master` development snapshot audited on 18 December 2026.

When changing ComfyUI integration, inspect the exact upstream source tags for all three baselines. Treat the development branch as a moving target and date every development snapshot audit. Source inspection and mocked tests are not live runtime tests; record live ComfyUI testing separately when it has actually been performed.

## Coding and testing guidelines

- Use official ComfyUI extension hooks rather than patching global prototypes.
- Use the active canvas graph supplied to the extension hook.
- Keep frontend files under `web/js/`.
- Add regression tests for ordinary graphs, branched graphs, multiple outputs, disconnected nodes, empty graphs, and cyclic or malformed graphs where relevant.
- Keep Python imports lightweight. Do not import ComfyUI internals in tests unless the test specifically covers an integration boundary.
- Preserve the MIT attribution for adapted upstream code.
- Keep README, compatibility documentation, tests, `package.json`, `pyproject.toml`, and the extension version synchronized when making a release.
- Keep `.comfyignore` aligned with the runtime file set. The package verifier must pass after any packaging change.

## Pull requests

Keep pull requests focused. Include:

1. What behavior or repository workflow changed.
2. How the change was tested.
3. ComfyUI and frontend versions used for any live testing.
4. Known limitations or unverified behavior.

Do not commit model weights, private checkpoints, generated archives, credentials, caches, or environment-specific configuration.

## Releases and Registry publishing

Use semantic versioning. Update the version in `pyproject.toml`, `package.json`, `web/js/graphArrange.js`, README, tests, and the top changelog entry together.

After the release is reviewed and merged, create a GitHub Release with a tag matching the package version (for example, `v1.8.2`). The Registry publishing workflow runs only for a published, non-prerelease GitHub Release and verifies that its tag matches `pyproject.toml`.

To enable Registry publishing, configure the repository Actions secret `REGISTRY_ACCESS_TOKEN` with a Comfy Registry publisher token. Publishing is not triggered by ordinary pushes or pull requests.
