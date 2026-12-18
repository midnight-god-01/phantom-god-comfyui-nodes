# Phantom God ComfyUI Nodes

[![Validate](https://github.com/midnight-god-01/phantom-god-comfyui-nodes/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/midnight-god-01/phantom-god-comfyui-nodes/actions/workflows/validate.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A lightweight, **client-side-only ComfyUI extension** that adds graph-arrangement commands to the canvas. It does not add workflow nodes and has no extra Python runtime dependencies.

**Current version:** 1.8.2

## Features

Right-click an empty area of the workflow canvas to access two commands:

| Command | Behavior |
| --- | --- |
| **Arrange (float left)** | Uses ComfyUI's native graph arrangement. |
| **Arrange (float right)** | Groups nodes by execution level, right-aligns nodes within columns, moves upstream nodes toward their earliest downstream use, and prioritizes Save Image and Preview Image nodes. |

The commands act on the active canvas graph, including an open subgraph. They change node positions in the current workflow; they do not change node inputs, links, or execution logic.

## Requirements and compatibility

- ComfyUI **0.46.0 or newer**
- Python **3.10 or newer**
- No separate pip install, npm install, model download, or third-party Python package is required.

| Compatibility baseline | ComfyUI frontend package | Status |
| --- | --- | --- |
| ComfyUI 0.46.0 | 1.59.6 | Minimum supported baseline |
| ComfyUI 0.49.0 | 1.61.21 | Latest stable release audited on 18 December 2026 |
| ComfyUI `master` snapshot | 1.62.3 | Development baseline audited on 18 December 2026 |

The extension APIs used by this pack were checked against the exact frontend tags listed above: `getCanvasMenuItems(canvas)`, the active `canvas.graph`, Map-based graph links and their `origin_id`/`target_id` endpoints, `computeExecutionOrder(false, true)`, `node.setPos(x, y)`, `graph.setDirtyCanvas(true, true)`, and native `graph.arrange()`.

The development branch is a moving target; its listed version is a dated source audit, not a promise that every later development commit is compatible. Automated tests do not launch a live ComfyUI server, so the source/API audit should not be interpreted as end-to-end runtime certification.

## Installation

### Git installation

1. Open a terminal in your ComfyUI `custom_nodes` directory.
2. Clone the repository:

   ```bash
   git clone https://github.com/midnight-god-01/phantom-god-comfyui-nodes.git
   ```

3. Restart ComfyUI.
4. Refresh the browser interface. If the extension does not appear, hard-refresh with **Ctrl + Shift + R**.

Do not run `pip install -r requirements.txt`: this extension has no additional Python dependencies.

### Updating

From the custom-node directory:

```bash
cd phantom-god-comfyui-nodes
git pull
```

Restart ComfyUI and hard-refresh the browser interface after updating.

### Uninstalling

Delete the `phantom-god-comfyui-nodes` directory from `ComfyUI/custom_nodes`, then restart ComfyUI and refresh the browser.

## Troubleshooting

**The arrange commands are missing**

- Confirm the repository is inside `ComfyUI/custom_nodes/phantom-god-comfyui-nodes`.
- Restart the ComfyUI server.
- Hard-refresh the browser.
- Check the ComfyUI terminal and browser developer console for extension-loading errors.

**The commands appear but do not move nodes**

- Right-click an empty area of the canvas, not a node.
- Confirm that the active workflow contains nodes.
- Check the browser developer console for errors from `PhantomGod.AutoArrangeGraph`.

**A frontend compatibility problem appears**

Report the ComfyUI version and the installed `comfyui-frontend-package` version. Include the browser console error and a minimal workflow or repeatable set of steps. See [Reporting a bug](.github/ISSUE_TEMPLATE/bug_report.yml).

## Development

This repository intentionally stays small: Python exposes the frontend directory to ComfyUI, while the JavaScript extension implements the canvas commands.

Run the local checks from the repository root:

```bash
python -m compileall -q __init__.py features tests scripts
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
git diff --check
```

To validate the actual Comfy Registry archive, install the official Comfy CLI and run:

```bash
python -m pip install comfy-cli
comfy node pack
python scripts/verify_package.py node.zip
```

The packaging check confirms that required runtime files are present and development-only files are excluded. GitHub Actions runs the Python and JavaScript tests and builds/verifies the Comfy Registry package.

See [CONTRIBUTING.md](CONTRIBUTING.md) for change guidelines. Registry publishing is configured to run only when a GitHub Release is published; see [the publishing workflow](.github/workflows/publish-registry.yml).

## Project contents

- `__init__.py` — ComfyUI package entry point and frontend directory registration.
- `features/` — automatic Python feature registration for future backend nodes.
- `web/js/graphArrange.js` — canvas context-menu extension.
- `tests/` — Python registration and JavaScript behavior tests.
- `scripts/verify_package.py` — checks the Comfy Registry archive.
- `.comfyignore` — excludes development-only files from published packages.
- `.github/workflows/` — validation and controlled Registry publishing.

## Attribution and license

The Auto Arrange Graph implementation is adapted from the graph-arrangement feature in [pythongosssss/ComfyUI-Custom-Scripts](https://github.com/pythongosssss/ComfyUI-Custom-Scripts/blob/609f3afaa74b2f88ef9ce8d939626065e3247469/web/js/graphArrange.js), Copyright (c) 2023 pythongosssss. The upstream MIT attribution is retained in [LICENSE](LICENSE).

The Phantom God project is distributed under the MIT License. See [LICENSE](LICENSE).
