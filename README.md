# Phantom God ComfyUI Nodes

A ComfyUI custom-node pack for graph arrangement.

**Current version:** 1.7.0
**Tested ComfyUI version:** 0.47.2
**Requirements:** ComfyUI 0.46.0 or newer; Python 3.10 or newer

## Features

### Auto Arrange Graph

Adds two commands to the graph canvas context menu:

- **Arrange (float left)** uses ComfyUI's native graph arrangement.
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

Restart the ComfyUI server after updating, then hard-refresh the browser interface with **Ctrl + Shift + R** so the frontend extensions reload.

## Compatibility

The package retains a minimum requirement of ComfyUI 0.46.0 and Python 3.10 or newer. Version 1.7.0 has been audited against ComfyUI 0.47.2 and its current frontend APIs.

Auto Arrange Graph uses ComfyUI's `getCanvasMenuItems` extension hook and the active canvas graph. It reads links from the graph's Map-based link collection and does not use the deprecated `ComfyApp.graph` getter. The current frontend types continue to expose this hook.

## Troubleshooting

- **The arrange commands are not visible:** Right-click an empty area of the graph canvas rather than a node.
- **The browser extension does not load:** Confirm the repository is located at `ComfyUI/custom_nodes/phantom-god-comfyui-nodes`, restart the ComfyUI server, and hard-refresh the browser.
- **The package fails during startup:** Check the ComfyUI terminal for Python import errors and confirm the installed ComfyUI version meets the minimum requirement.

## Development

The repository keeps backend feature modules, frontend extensions, and tests separate:

```text
.
├── __init__.py
├── features/
│   ├── __init__.py
├── web/
│   └── js/
│       ├── graphArrange.js
├── tests/
│   ├── graphArrange.test.mjs
│   ├── test_feature_registry.py
│   └── test_registration.py
├── .editorconfig
├── .gitattributes
├── .github/workflows/validate.yml
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json
└── pyproject.toml
```

Comfy Registry metadata declares the `midnight-god-01` publisher, package display name, and `web/js` frontend asset directory. The repository remains installable directly in `ComfyUI/custom_nodes` by Git clone; the `WEB_DIRECTORY` export remains the runtime loader entry point.

The `features` package automatically discovers Python node modules that do not start with an underscore. The pack currently provides frontend canvas actions and does not register workflow nodes.

Run validation commands from the repository root:

```bash
python -m py_compile __init__.py features/*.py
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
git diff --check
```

GitHub Actions validates the Python package, frontend JavaScript, and Node.js tests on Python 3.10, 3.12, and 3.13.

## Attribution and licensing

The Auto Arrange Graph implementation is adapted from the graph-arrangement feature in [pythongosssss/ComfyUI-Custom-Scripts](https://github.com/pythongosssss/ComfyUI-Custom-Scripts/blob/609f3afaa74b2f88ef9ce8d939626065e3247469/web/js/graphArrange.js), Copyright (c) 2023 pythongosssss. The upstream project's MIT copyright attribution is retained in `LICENSE`.

The original Phantom God project code is Copyright (c) 2026 midnight-god-01. The project is distributed under the MIT License; see `LICENSE` for details.
