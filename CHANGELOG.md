# Changelog

## 1.8.0 — 2026-12-18

- Update compatibility documentation after auditing the latest ComfyUI v0.49.0 release and its bundled frontend package 1.61.21.
- Confirm the official canvas context-menu extension hook, graph execution-order method, link Map, and canvas redraw APIs against current ComfyUI frontend sources.
- Clarify the distinction between source/API verification and a live runtime test; no ComfyUI server is launched by the package CI.
- Harden float-right column sizing by measuring nodes after output-priority sorting, ensuring each node retains its own width and height.
- Align README, Python package, npm package, extension, and changelog versions at 1.8.0.

## 1.7.1 — 2026-12-13

- Fix float-right arrangement to use a real topological order instead of the priority-sorted execution list when moving upstream nodes.
- Keep cyclic graph components from being assigned negative or invalid layout columns.
- Correct the README repository tree and remove obsolete enhancer development guidance.
- Align editor indentation settings, package versions, frontend version checks, and regression coverage.

## 1.7.0 — 2026-12-13

- Remove Prompt Adherence Enhancer Pro, its architecture adapters, math and detection helpers, frontend display extension, and feature-specific tests.
- Retain Auto Arrange Graph and remove enhancer documentation, attribution notice, and the PyTorch-only CI dependency.
- Update package metadata and validation checks for the reduced node pack.

## 1.6.4 — 2026-12-09

- Add the required Comfy Registry publisher identifier and display name to [tool.comfy] metadata.
- Declare the frontend JavaScript asset directory for Registry packaging while retaining the existing WEB_DIRECTORY runtime export.
- Correct the PEP 621 license declaration to use the SPDX-compatible file reference format.
- Align package, README, changelog, and CI metadata at 1.6.4.

## 1.6.3 — 2026-12-08

- Audit the Python model-patcher wrapper integration against ComfyUI 0.47.2.
- Audit the canvas menu hook and Nodes 2.0 renderer integration against the current ComfyUI frontend API.
- Declare ComfyUI 0.47.2 as the tested compatibility baseline while retaining backward compatibility with the existing 0.46.0 minimum.
- Add CI coverage for the supported Python range and ComfyUI compatibility metadata.
- Update installation, compatibility, and validation documentation.

## 1.6.2 — 2026-11-22

- Fix Classic LiteGraph detection-panel positioning when resizing Prompt Adherence Enhancer Pro.
- Include the detection panel in the node's computed minimum dimensions so manual resizing cannot compress it over the final widgets.
- Anchor the panel directly below the measured widget stack so enlarging the node does not move the information display.
- Add frontend regression tests for minimum-height enforcement and stable panel positioning.

## 1.6.1 — 2026-11-22

- Fix Prompt Adherence Enhancer Pro detection display in Classic LiteGraph with a canvas-rendered panel; retain read-only widgets in Nodes 2.0.
- Read the active renderer setting through ComfyUI's UI settings facade and rebuild the display when the renderer is switched.
- Keep the detection result in node properties so both renderers can restore the last result after workflow loading.

## 1.6.0 — 2026-11-22

- Add Prompt Adherence Enhancer Pro as an automatically discovered MODEL-only workflow node.
- Support structural model detection and architecture-specific adapters for Krea 2, Anima, MOSS-Image, Qwen-Image 2.1, and Z-Image.

## 1.5.9 — 2026-11-20

- Re-check current ComfyUI core and frontend sources and correct the compatibility notes.
- Align package and extension version metadata at 1.5.9.

## 1.5.8 — 2026-11-20

- Audit Auto Arrange Graph against ComfyUI 0.46.0 and bundled frontend 1.59.6.
- Remove the deprecated ComfyApp.graph fallback and use the active graph supplied by the canvas-menu hook.
- Require ComfyUI 0.46.0 and Python 3.10 or newer.

## 1.5.7 — 2026-11-20

- Remove Concatenate Text, Environment Manager, and Multi LoRA Loader, including their Python modules, frontend extensions, and feature-specific tests.
- Retain Auto Arrange Graph as the only shipped feature.

## 1.5.6 — 2026-11-18

- Improve frontend widget lifecycle diagnostics and backend node registration checks.
- Expand compatibility and regression coverage for ComfyUI custom-node functionality.

## 1.5.5 — 2026-11-18

- Audit every feature against current ComfyUI core and frontend source.
- Improve nested-subgraph prompt handling, package prerequisite checks, and frontend node lifecycle behavior.

## 1.5.4 — 2026-11-18

- Improve Multi LoRA content sizing and frontend regression coverage.

## 1.5.3 — 2026-11-18

- Keep Environment Manager checks user-initiated.
- Tighten GPU and CUDA compatibility checks.

## 1.5.2 — 2026-11-18

- Audit the feature pack and add regression coverage for frontend layout and workflow behavior.

## 1.5.1 — 2026-11-18

- Fix dynamic node widget sizing and state handling.

## 1.5.0 — 2026-11-18

- Rebuild Concatenate Text and Multi LoRA frontend controls for responsive sizing.

## 1.4.0 — 2026-11-18

- Add Environment Manager compatibility checks and install/update controls.

## 1.3.1 — 2026-11-18

- Harden Multi LoRA file handling and improve project documentation.

## 1.3.0 — 2026-11-18

- Add Multi LoRA Loader (Model Only).

## 1.2.1 — 2026-11-18

- Fix dynamic backend input schema lookup and workflow value restoration.

## 1.2.0 — 2026-11-17

- Add Concatenate Text and automatic Python feature discovery.

## 1.1.0 — 2026-11-17

- Audit the extension against ComfyUI v0.45.0 and retain the official canvas context-menu hook.

## 1.0.0 — 2026-11-17

- Initial Phantom God ComfyUI Nodes release.
- Includes the Auto Arrange Graph canvas-menu feature.
