# Phantom God ComfyUI Nodes

A ComfyUI custom-node pack that adds graph-arrangement commands to the canvas.

**Current version:** 1.8.2
**Latest verified ComfyUI release:** 0.49.0 (15 December 2026)
**Latest verified ComfyUI frontend package:** 1.61.21
**ComfyUI development-branch frontend snapshot:** 1.62.3 (master checked 18 December 2026)
**Minimum requirements:** ComfyUI 0.46.0 or newer; Python 3.10 or newer

## Features

### Auto Arrange Graph

Adds two commands to the graph canvas context menu:

- **Arrange (float left)** delegates to ComfyUI's native graph arrangement.
- **Arrange (float right)** arranges nodes by execution order, right-aligns nodes within columns, and moves upstream nodes toward their earliest downstream use. Save Image and Preview Image nodes are prioritized within each column.

To access the commands, right-click an empty area of the graph canvas. These are canvas actions, not workflow nodes.

## Installation

1. Close ComfyUI.
2. Open a terminal in the ComfyUI `custom_nodes` directory.
3. Clone this repository:

```bash
git clone https://github.com/midnight-god-01/phantom-god-comfyui-nodes.git
```

4. Start ComfyUI again and refresh the browser interface.

No separate pip or npm installation is required for normal ComfyUI use.

## Updating

From the custom node directory:

```bash
cd phantom-god-comfyui-nodes
git pull
```

Restart the ComfyUI server after updating, then hard-refresh the browser interface with **Ctrl + Shift + R** so the frontend extension reloads.

## Compatibility

The latest stable release audited for this update is ComfyUI **0.49.0**, released on 15 December 2026. Its requirements pin `comfyui-frontend-package==1.61.21`. The declared minimum, ComfyUI **0.46.0**, pins frontend package `1.59.6`. The ComfyUI `master` development branch currently pins frontend package `1.62.3` (snapshot checked on 18 December 2026); this is a moving development baseline, not a stable ComfyUI release.

The frontend contract was checked against the exact frontend package tags **1.59.6**, **1.61.21**, and **1.62.3**. All three expose the official `getCanvasMenuItems(canvas)` extension hook, the active `canvas.graph`, Map-based `graph.links` with `origin_id` and `target_id` link endpoints, `computeExecutionOrder(false, true)`, `node.setPos(x, y)`, and `graph.setDirtyCanvas(true, true)`. The native `graph.arrange()` method is also present at all three baselines.

The package minimum remains ComfyUI 0.46.0 and Python 3.10; it has not been raised because the frontend APIs used by this extension are present at that minimum. The stable compatibility audit uses the exact ComfyUI 0.49.0 requirements and frontend tag 1.61.21. The additional development audit uses the exact frontend tag 1.62.3 pinned by ComfyUI `master` at the date shown above. CI runs the package's automated regression tests and checks these documented baselines, but does not launch a live ComfyUI server or fetch moving upstream branches on every run.

The extension uses the active graph supplied by ComfyUI's `getCanvasMenuItems` hook. It does not cache a workflow graph globally or use the deprecated `ComfyApp.graph` getter, so commands operate on the currently active workflow or subgraph.

## Troubleshooting

- **The arrange commands are not visible:** Right-click an empty area of the graph canvas rather than a node.
- **The browser extension does not load:** Confirm the repository is located at `ComfyUI/custom_nodes/phantom-god-comfyui-nodes`, restart the ComfyUI server, and hard-refresh the browser.
- **The package fails during startup:** Check the ComfyUI terminal for Python import errors and confirm the installed ComfyUI version meets the minimum requirement.

## Development

Repository layout:

```text
.
├── .github/
│   ├── dependabot.yml
│   └── workflows/
│       └── validate.yml
├── features/
│   └── __init__.py
├── tests/
│   ├── graphArrange.test.mjs
│   ├── test_feature_registry.py
│   └── test_registration.py
├── web/
│   └── js/
│       └── graphArrange.js
├── .editorconfig
├── .gitattributes
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── __init__.py
├── package.json
└── pyproject.toml
```

The `features` package automatically discovers future Python node modules that do not start with an underscore. This pack currently registers no workflow nodes; it provides frontend canvas actions only. `WEB_DIRECTORY` remains the ComfyUI frontend loader entry point.

Run validation commands from the repository root:

```bash
python -m py_compile __init__.py features/*.py
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
git diff --check
```

GitHub Actions checks Python 3.10, 3.12, and 3.13, plus the frontend extension using Node.js 26.

## Attribution and licensing

The Auto Arrange Graph implementation is adapted from the graph-arrangement feature in [pythongosssss/ComfyUI-Custom-Scripts](https://github.com/pythongosssss/ComfyUI-Custom-Scripts/blob/609f3afaa74b2f88ef9ce8d939626065e3247469/web/js/graphArrange.js), Copyright (c) 2023 pythongosssss. The upstream project's MIT copyright attribution is retained in `LICENSE`.

The original Phantom God project code is Copyright (c) 2026 midnight-god-01. The project is distributed under the MIT License; see `LICENSE` for details.
