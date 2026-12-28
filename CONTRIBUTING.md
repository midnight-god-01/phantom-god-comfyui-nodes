# Contributing

Thank you for helping improve Phantom God ComfyUI Nodes. Keep changes focused and preserve the existing canvas behavior unless a change explicitly replaces it.

## Project scope

This is currently a **frontend-only ComfyUI extension**. It adds canvas context-menu commands and does not register executable workflow nodes. Do not add Python, PyTorch, npm, or model dependencies unless a new feature genuinely requires them.

## Development environment

- Python 3.10 or newer
- Node.js 26
- Git
- A ComfyUI installation is optional for automated tests

Run the full local test suite from the repository root:

```bash
python -m py_compile __init__.py features/*.py scripts/*.py
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
git diff --check
```

For Registry validation and packaging:

```bash
python -m pip install comfy-cli ruff
comfy node validate
comfy node pack
python scripts/extract_release_notes.py > release-notes.md
```

The package archive should contain runtime files only. The root `.comfyignore` file excludes tests and maintainer-only files from the Comfy Registry archive.

## Live GUI checks

Automated frontend tests use ComfyUI-compatible node fixtures; they do not launch ComfyUI or a browser. Before changing canvas hooks, sizing, or renderer-dependent behavior, run the manual checklist in `tests/COMFYUI_SMOKE_TEST.md` against Classic LiteGraph and Nodes 2.0 where both are available. Record the tested ComfyUI/frontend versions in the pull request.

## Frontend guidelines

- Keep shipped JavaScript under `web/js/`; ComfyUI serves this directory through `WEB_DIRECTORY`.
- Use the official extension hooks. Do not monkey-patch ComfyUI prototypes or cache a workflow graph globally.
- Resolve the graph from the active canvas passed to the hook. This matters when users switch workflows or enter subgraphs.
- Use public graph and node APIs. Avoid deprecated application graph getters and legacy numeric indexing of graph links.
- Preserve native ComfyUI behavior where possible. The float-left command delegates to the native `graph.arrange()` method.
- Add regression tests for ordinary graphs, branching graphs, multiple links, empty graphs, malformed inputs, and cycles when changing arrangement logic.

The frontend API contract is checked against frontend package 1.59.6 (ComfyUI 0.46.0 minimum), 1.62.3 (ComfyUI 0.50.0 stable), 1.62.4 (ComfyUI development backend pin checked 28 December 2026), and standalone frontend 1.63.0 (released 21 December 2026). The scheduled upstream audit checks the minimum, latest stable, development, and latest standalone-release baselines. Treat development branches as moving targets and record snapshot dates in documentation.

## Python guidelines

Future backend node modules belong in `features/`. Each module should export `NODE_CLASS_MAPPINGS` and, when needed, `NODE_DISPLAY_NAME_MAPPINGS`. Private helper modules should start with an underscore. Duplicate node IDs and malformed mappings must fail clearly rather than silently overwrite entries.

## Versioning

Use semantic versioning. When changing the package version, update all of the following together:

- `pyproject.toml`
- `package.json`
- `web/js/graphArrange.js`
- `README.md`
- `CHANGELOG.md`

Add user-visible changes to the top of `CHANGELOG.md`. Registry versions are immutable; run `comfy node validate` and `comfy node pack` before publishing.

## Pull requests

Include:

- A clear description of the change and its user impact.
- The ComfyUI and frontend API baselines inspected, where relevant.
- Tests run and any known limitations.
- A changelog entry for user-visible changes.

Do not commit model weights, private checkpoints, API keys, user workflows, generated caches, or environment-specific configuration.
