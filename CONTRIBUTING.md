# Contributing

## Development environment

Use Python 3.10 or newer and Node.js 26 for the full local test suite. A ComfyUI installation is not required for the automated tests. The shipped feature is a frontend extension and does not require PyTorch or additional Python packages.

Run validation from the repository root:

```bash
python -m py_compile __init__.py features/*.py
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
git diff --check
```

## Extending the pack

- Keep frontend extensions under `web/js/`; ComfyUI loads this directory through `WEB_DIRECTORY`.
- Use ComfyUI's documented extension hooks instead of patching global application or graph objects.
- Resolve the active graph from the canvas passed to the relevant extension hook. Do not cache a workflow graph globally; users can switch between workflows and subgraphs.
- Add frontend regression tests for normal graphs, branched graphs, disconnected nodes, and malformed or cyclic graphs where relevant.
- Keep Python workflow-node modules under `features/`. Export `NODE_CLASS_MAPPINGS` and, when needed, `NODE_DISPLAY_NAME_MAPPINGS`. Private helper modules must start with an underscore.
- Keep the README feature list, compatibility notes, tests, and changelog aligned with the shipped code.
- Update `README.md`, `CHANGELOG.md`, `package.json`, `pyproject.toml`, and the frontend extension version together when changing the package version.

The frontend contract is checked against the minimum bundled frontend package 1.59.6 (ComfyUI 0.46.0), the latest stable bundled frontend package 1.61.21 (ComfyUI 0.49.0), and the ComfyUI `master` development snapshot 1.62.3 (checked 18 December 2026). When changing ComfyUI integration, verify the exact API against the minimum, latest stable, and current development frontend tags. Treat the development branch as a moving target and record the date of the check. Do not describe source/API verification as a live runtime test.

## Pull requests

Keep changes focused, preserve existing behavior unless the change explicitly replaces it, and describe the tests run and known limitations in the pull-request description. Do not add model weights, private checkpoints, generated caches, or environment-specific configuration to the repository.
