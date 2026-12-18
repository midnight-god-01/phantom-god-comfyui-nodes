# Phantom God ComfyUI Nodes

A ComfyUI custom-node pack that adds graph-arrangement commands to the canvas.

**Current version:** 1.8.0  
**Latest verified ComfyUI release:** 0.49.0 (15 December 2026)  
**Latest verified ComfyUI frontend package:** 1.61.21  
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

The latest release explicitly audited for this update is ComfyUI **0.49.0**, released on 15 December 2026. Its requirements pin `comfyui-frontend-package==1.61.21`. The official frontend's current extension types still expose `getCanvasMenuItems(canvas)`, and the graph implementation retains `computeExecutionOrder(only_onExecute, set_level?)`, `links` as a Map, and canvas dirty-state methods.

The package's declared minimum remains ComfyUI 0.46.0 and Python 3.10. The existing minimum was retained rather than raised because this frontend-only extension uses APIs already present at that baseline. The latest release audit is source/API verification; the project does not claim that a live ComfyUI 0.49.0 runtime was launched in CI.

The extension uses the active canvas graph supplied to ComfyUI's `getCanvasMenuItems` hook. It does not cache a graph globally or use the deprecated `ComfyApp.graph` getter, so the commands operate on the currently active workflow or subgraph.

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
