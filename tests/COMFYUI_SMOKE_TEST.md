# Live ComfyUI smoke-test checklist

This checklist requires a running ComfyUI installation and a browser. These are manual integration checks; the automated unit tests do not launch ComfyUI or a browser.

## Test environment

Record the ComfyUI version, bundled frontend version, browser, operating system, and renderer being tested. Install the branch or release under test, restart ComfyUI, and hard-refresh the browser.

Run the cases separately for **Classic LiteGraph** and **Nodes 2.0**, where both renderers are available in the installed ComfyUI version. Switch renderers through the current ComfyUI settings UI; do not assume a setting name from an older frontend.

## Restore natural size and multi-selection

1. Create a workflow with a multiline text/prompt widget, a negative-prompt field, numeric controls, a combo box, and at least one connected input and output.
2. Record the exact text including line breaks, numeric values, combo selection, and connected sockets. Save the workflow.
3. Manually resize the node substantially wider and taller, then right-click it and select **Restore natural size**.
4. Confirm that only the node dimensions change. Text (including whitespace and newlines), numeric values, combo selection, node properties, and links must remain unchanged.
5. Select two or more nodes, manually enlarge each, then right-click one of the selected nodes and choose **Restore natural size**. Confirm that every selected node is resized, while an unselected node is unchanged.
6. Include a mixed selection containing a node and a group or reroute, if supported. Confirm that only selected nodes are resized.
7. Save and reload the workflow. Confirm that all values and links remain intact.
8. Repeat with a node that has no widgets. It must not receive the extra widget-value width allowance.

## Initial-size setting behavior

Repeat the widget-bearing node test with ComfyUI's **Always shrink new nodes** setting both disabled and enabled.

- Disabled: restored width should include ComfyUI's 60 px widget-value allowance.
- Enabled: restored width should use the measured content width without that allowance.
- Height should respect the node's initial minimum height in either case.

Also repeat when the settings getter is unavailable or throws. Resizing should still work using ComfyUI's documented default value (`false`).

## Arrange commands

1. Test **Arrange (float left)** and **Arrange (float right)** on a workflow with several dependency levels and image output nodes.
2. Verify that links remain connected, nodes are not removed, and output nodes remain easy to locate.
3. Open a subgraph and repeat both actions. Confirm that the commands affect the active subgraph, not the root workflow.

## Record results

For each renderer, record Pass/Fail and attach:

- ComfyUI and frontend versions.
- A minimal workflow that reproduces any failure, with private paths and credentials removed.
- Browser console output and a screenshot of the affected node before and after the action.

Do not use a production workflow containing private prompts, credentials, or sensitive assets for these checks.
