# Phantom God ComfyUI Nodes

[![Validation](https://github.com/midnight-god-01/phantom-god-comfyui-nodes/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/midnight-god-01/phantom-god-comfyui-nodes/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A lightweight **frontend-only ComfyUI extension** that adds graph-arrangement commands to the canvas and a natural-size restore action to node context menus.

> This package does not add executable workflow nodes. It extends the ComfyUI canvas UI and currently has no Python, PyTorch, npm, or model-file dependencies.

| Project baseline | Version |
| --- | --- |
| Phantom God ComfyUI Nodes | **1.10.0** |
| Latest verified stable ComfyUI | 0.50.0 |
| Frontend bundled with stable ComfyUI | 1.62.3 |
| Latest standalone frontend release | 1.63.0 |
| Development frontend snapshot | 1.63.0 (`main`, checked 28 December 2026) |
| Minimum supported ComfyUI | 0.46.0 |
| Minimum Python | 3.10 |

## Features

Right-click an empty area of the graph canvas to access:

| Command | Behavior |
| --- | --- |
| **Arrange (float left)** | Uses ComfyUI's native graph arrangement. |
| **Arrange (float right)** | Places nodes by dependency level, right-aligns nodes within each column, and moves upstream nodes toward their earliest downstream use. Save Image and Preview Image nodes are prioritized within their columns. |

Right-click an individual node to access:

| Command | Behavior |
| --- | --- |
| **Restore natural size** | Restores the natural dimensions of the node under the pointer. When multiple nodes are selected, restores every selected node. Uses ComfyUI's initial sizing behavior with `computeSize()` and `setSize()`, including the configurable 60 px widget-value width allowance (disabled by **Always shrink new nodes**). Only width and height change; widget values (including text), node properties, connections, and workflow execution data are not rewritten. |

The actions operate on the active graph, including an open subgraph. They do not modify node definitions or workflow execution behavior.

## Installation

### Git installation

1. Close ComfyUI.
2. Open a terminal in `ComfyUI/custom_nodes`.
3. Clone this repository:

   ```bash
   git clone https://github.com/midnight-god-01/phantom-god-comfyui-nodes.git
   ```

4. Start ComfyUI.
5. Right-click an empty area of the canvas to access the two **Arrange** commands. Right-click a node to access **Restore natural size**.

No dependency installation command is required.

### ComfyUI Registry

The project includes Comfy Registry metadata in `pyproject.toml`. After a version has been published to the Registry, it can be installed with:

```bash
comfy node install phantom-god-comfyui-nodes
```

Until a Registry version is available to users, use the Git installation method above.

## Updating

From the custom node directory:

```bash
cd phantom-god-comfyui-nodes
git pull
```

Restart ComfyUI and hard-refresh the browser interface (usually **Ctrl + Shift + R**) so the frontend extension reloads.

## Uninstalling

1. Close ComfyUI.
2. Remove the `ComfyUI/custom_nodes/phantom-god-comfyui-nodes` directory.
3. Start ComfyUI again.

The package does not install separate Python dependencies or download model files.

## Compatibility

The extension's frontend API contract has been source-checked against the minimum, current stable, and development frontend baselines:

| ComfyUI baseline | Frontend package | Role |
| --- | --- | --- |
| 0.46.0 | 1.59.6 | Minimum supported release |
| 0.50.0 | 1.62.3 | Latest stable ComfyUI release (23 December 2026) |
| `master` | 1.62.4 | Development backend's frontend pin, checked 28 December 2026 |

The latest standalone frontend release is 1.63.0 (21 December 2026). The frontend `main` branch currently reports 1.63.0. ComfyUI's development backend currently pins 1.62.4, so the development backend pin and latest standalone frontend release are checked independently.

The audit checks the official `getCanvasMenuItems(canvas)` and `getNodeMenuItems(node)` hooks, `computeSize()` and `setSize()`, active canvas graph, selected canvas items, Map-based graph links and endpoints, execution-order calculation, native arrangement, node positioning, and canvas redraw APIs.

The development branch changes independently of stable releases. A scheduled upstream compatibility workflow checks the current minimum, latest stable release, and development branch. It verifies source/API compatibility; it does not launch a live ComfyUI server.

## Troubleshooting

**The menu commands do not appear**

- Confirm the folder is named `phantom-god-comfyui-nodes` and is inside `ComfyUI/custom_nodes`.
- Restart the ComfyUI server.
- Hard-refresh the browser.
- Check the ComfyUI terminal and browser developer console for extension-loading errors.

**The commands appear but do not arrange the graph**

- Try the command on a standard workflow before reporting a problem.
- Include a minimal workflow that reproduces the issue, if possible.
- Include the ComfyUI version, frontend package version, operating system, browser, and relevant console output.
- Remove private paths, tokens, and other sensitive information from logs before sharing them.

## Development

### Requirements

- Python 3.10 or newer
- Node.js 26 for the JavaScript test suite
- A Git checkout
- A ComfyUI installation is optional for unit tests

The shipped extension has no runtime dependencies beyond ComfyUI itself. The repository intentionally does not include a `requirements.txt` or `install.py`.

### Local checks

Run from the repository root:

```bash
python -m py_compile __init__.py features/*.py scripts/*.py
python -m unittest discover -s tests -p 'test_*.py' -v
npm run check:js
npm test
```

For Registry metadata and package validation, install the Comfy CLI and Ruff:

```bash
python -m pip install comfy-cli ruff
comfy node validate
comfy node pack
```

To check the latest upstream frontend API contract manually:

```bash
python scripts/check_upstream_compat.py
```

GitHub Actions runs the unit tests, JavaScript checks, Comfy Registry validation, and package-content verification. A separate scheduled workflow checks upstream ComfyUI compatibility.

Automated tests use ComfyUI-compatible node fixtures; they do not launch ComfyUI or a browser. For live validation against Classic LiteGraph and Nodes 2.0, follow [the ComfyUI smoke-test checklist](tests/COMFYUI_SMOKE_TEST.md).

## Versioning and publishing

Versions use semantic versioning. Keep the version synchronized in:

- `pyproject.toml`
- `package.json`
- `web/js/graphArrange.js`
- `README.md`
- `CHANGELOG.md`

See [PUBLISHING.md](PUBLISHING.md) for the release checklist and manual Registry publishing workflow. Registry versions are immutable, so validate the package before publishing.

## Project layout

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   ├── config.yml
│   │   └── feature_request.yml
│   ├── workflows/
│   │   ├── publish-registry.yml
│   │   ├── release.yml
│   │   ├── upstream-compatibility.yml
│   │   └── validate.yml
│   ├── dependabot.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── features/
│   └── __init__.py                # Automatic Python feature registry
├── scripts/
│   ├── __init__.py
│   ├── check_upstream_compat.py   # Live upstream frontend API audit
│   └── extract_release_notes.py   # Current Registry release notes
├── tests/
│   ├── graphArrange.test.mjs
│   ├── nodeNaturalSize.test.mjs
│   ├── COMFYUI_SMOKE_TEST.md
│   ├── test_feature_registry.py
│   ├── test_registration.py
│   ├── test_release_notes.py
│   └── test_upstream_compat.py
├── web/js/graphArrange.js          # ComfyUI frontend extension
├── .comfyignore                    # Registry archive exclusions
├── .editorconfig
├── .gitattributes
├── .gitignore
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── PUBLISHING.md
├── README.md
├── SECURITY.md
├── SUPPORT.md
├── __init__.py
├── package.json
└── pyproject.toml
```

## Attribution and license

The Auto Arrange Graph implementation is adapted from [pythongosssss/ComfyUI-Custom-Scripts](https://github.com/pythongosssss/ComfyUI-Custom-Scripts/blob/609f3afaa74b2f88ef9ce8d939626065e3247469/web/js/graphArrange.js). The upstream MIT copyright attribution is retained in [LICENSE](LICENSE).

The original Phantom God project code is Copyright (c) 2026 midnight-god-01. This project is distributed under the MIT License.
