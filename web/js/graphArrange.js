import { app } from "../../scripts/app.js";

const EXTENSION_NAME = "PhantomGod.AutoArrangeGraph";
const VERSION = "1.10.0";
const MARGIN = 50;
const FALLBACK_TITLE_HEIGHT = 30;

function getActiveGraph(canvas) {
    // The canvas graph is authoritative, including when a subgraph is open.
    return canvas?.graph ?? null;
}

function getNodeSize(node) {
    const width = Number(node?.size?.[0]);
    const height = Number(node?.size?.[1]);

    return {
        width: Number.isFinite(width) && width > 0 ? width : 180,
        height: Number.isFinite(height) && height > 0 ? height : 100,
    };
}

function getNodeTitleHeight() {
    const titleHeight = Number(globalThis.LiteGraph?.NODE_TITLE_HEIGHT);
    return Number.isFinite(titleHeight) && titleHeight > 0
        ? titleHeight
        : FALLBACK_TITLE_HEIGHT;
}

function shouldAlwaysShrinkNewNodes() {
    const settings = app?.ui?.settings;
    if (typeof settings?.getSettingValue !== "function") {
        // ComfyUI's setting default is false: new widget-bearing nodes receive 60 px.
        return false;
    }

    try {
        return settings.getSettingValue.call(settings, "LiteGraph.Node.DefaultPadding") === true;
    } catch (error) {
        // A settings-store failure must not prevent an otherwise valid resize.
        console.warn(
            `[${EXTENSION_NAME}] Could not read "Always shrink new nodes"; using ComfyUI's default sizing.`,
            error
        );
        return false;
    }
}

function getInitialMinimumDimension(value) {
    return typeof value === "number" && Number.isFinite(value) && value > 0
        ? value
        : 1;
}
function resizeNodeToNaturalSize(node) {
    if (
        !node ||
        typeof node.computeSize !== "function" ||
        typeof node.setSize !== "function"
    ) {
        console.warn(`[${EXTENSION_NAME}] The selected node does not expose the required sizing APIs.`);
        return false;
    }

    try {
        // Measure the current node structure, then update its dimensions only.
        // Never write widget.value or node.properties: text and settings stay intact.
        const naturalSize = node.computeSize();
        const baseWidth = Number(naturalSize?.[0]);
        const baseHeight = Number(naturalSize?.[1]);

        if (!Number.isFinite(baseWidth) || baseWidth <= 0 || !Number.isFinite(baseHeight) || baseHeight <= 0) {
            console.warn(`[${EXTENSION_NAME}] The selected node returned an invalid natural size.`);
            return false;
        }

        // Match ComfyUI's setInitialSize() behavior for newly added nodes:
        // add 60 px for widget values unless "Always shrink new nodes" is enabled.
        const alwaysShrink = shouldAlwaysShrinkNewNodes();
        const widgetPadding = node.widgets?.length && !alwaysShrink ? 60 : 0;
        const initialMinSize = node._initialMinSize ?? {};
        const minWidth = getInitialMinimumDimension(initialMinSize.width);
        const minHeight = getInitialMinimumDimension(initialMinSize.height);
        const width = Math.max(minWidth, baseWidth + widgetPadding);
        const height = Math.max(minHeight, baseHeight);

        node.setSize([width, height]);
        return true;
    } catch (error) {
        console.error(`[${EXTENSION_NAME}] Restoring natural node size failed.`, error);
        return false;
    }
}

function getSelectedNodesForRestore(canvas, fallbackNode) {
    // Current ComfyUI exposes selectedItems; Classic LiteGraph versions expose
    // selected_nodes. Filter out groups, reroutes and unrelated canvas items.
    const selectedItems = canvas?.selectedItems;
    if (selectedItems && typeof selectedItems[Symbol.iterator] === "function") {
        const selectedNodes = [...selectedItems].filter((item) =>
            item && typeof item.computeSize === "function" &&
            typeof item.setSize === "function"
        );
        return selectedNodes.length > 1 ? selectedNodes : [fallbackNode];
    }

    const selectedNodes = canvas?.selected_nodes;
    if (selectedNodes && typeof selectedNodes === "object") {
        const nodes = Object.values(selectedNodes).filter((item) =>
            item && typeof item.computeSize === "function" &&
            typeof item.setSize === "function"
        );
        return nodes.length > 1 ? nodes : [fallbackNode];
    }

    return [fallbackNode];
}

function restoreNaturalSizeForSelection(canvas, node) {
    const nodes = getSelectedNodesForRestore(canvas, node);
    const resizedGraphs = new Set();

    for (const selectedNode of nodes) {
        if (resizeNodeToNaturalSize(selectedNode) && selectedNode.graph) {
            resizedGraphs.add(selectedNode.graph);
        }
    }

    // Redraw each affected graph once, after every selected node is resized.
    if (resizedGraphs.size === 0) {
        node?.graph?.setDirtyCanvas?.(true, true);
    } else {
        for (const graph of resizedGraphs) {
            graph.setDirtyCanvas?.(true, true);
        }
    }
}
function arrangeFloatLeft(canvas) {
    const graph = getActiveGraph(canvas);
    if (!graph || typeof graph.arrange !== "function") {
        console.warn(`[${EXTENSION_NAME}] The active graph does not expose arrange().`);
        return;
    }

    try {
        // Delegate to ComfyUI's native graph arrangement implementation.
        graph.arrange();
    } catch (error) {
        console.error(`[${EXTENSION_NAME}] Float-left arrangement failed.`, error);
    }
}

function getOutgoingNodeIds(graph) {
    const outgoing = new Map();
    const links = graph?.links;

    // ComfyUI's current graph model stores links in a Map. Use its public
    // iterator rather than legacy numeric indexing or slot link mirrors.
    if (!links || typeof links.values !== "function") return outgoing;

    for (const link of links.values()) {
        if (link?.origin_id == null || link?.target_id == null) continue;

        let targets = outgoing.get(link.origin_id);
        if (!targets) {
            targets = [];
            outgoing.set(link.origin_id, targets);
        }
        targets.push(link.target_id);
    }

    return outgoing;
}

function getTopologicalNodes(nodes, outgoing) {
    const nodeById = new Map(
        nodes.filter(Boolean).map((node) => [node.id, node])
    );
    const incomingCounts = new Map(
        [...nodeById.keys()].map((nodeId) => [nodeId, 0])
    );

    for (const [originId, targets] of outgoing) {
        if (!nodeById.has(originId)) continue;
        for (const targetId of targets) {
            if (!nodeById.has(targetId)) continue;
            incomingCounts.set(targetId, incomingCounts.get(targetId) + 1);
        }
    }

    // Kahn's algorithm gives a dependency order independent of ComfyUI's
    // execution-priority sort. Nodes left over belong to cycles or depend on
    // cycles; they are intentionally kept out of the level-shifting pass.
    const queue = nodes.filter(
        (node) => node && incomingCounts.get(node.id) === 0
    );
    const ordered = [];

    for (let cursor = 0; cursor < queue.length; cursor += 1) {
        const node = queue[cursor];
        ordered.push(node);

        for (const targetId of outgoing.get(node.id) ?? []) {
            if (!incomingCounts.has(targetId)) continue;
            const nextCount = incomingCounts.get(targetId) - 1;
            incomingCounts.set(targetId, nextCount);
            if (nextCount === 0) queue.push(nodeById.get(targetId));
        }
    }

    return ordered;
}

function moveNodesToFirstUseLevel(graph, orderedNodes) {
    const outgoing = getOutgoingNodeIds(graph);
    const topologicalNodes = getTopologicalNodes(orderedNodes, outgoing);
    const topologicalIds = new Set(topologicalNodes.map((node) => node.id));
    const levels = new Map(
        topologicalNodes.map((node) => [
            node.id,
            Number.isFinite(node._level) ? node._level : 1,
        ])
    );

    // computeExecutionOrder's returned array is execution-priority sorted,
    // not a safe dependency traversal order. Walk the link-derived topological
    // order backwards so consumer levels are known before producer levels.
    for (let index = topologicalNodes.length - 1; index >= 0; index -= 1) {
        const node = topologicalNodes[index];
        let firstUseLevel = Number.POSITIVE_INFINITY;

        for (const targetId of outgoing.get(node.id) ?? []) {
            if (!topologicalIds.has(targetId)) continue;
            const targetLevel = levels.get(targetId);
            if (Number.isFinite(targetLevel)) {
                firstUseLevel = Math.min(firstUseLevel, targetLevel - 1);
            }
        }

        if (Number.isFinite(firstUseLevel)) {
            levels.set(node.id, Math.max(0, firstUseLevel));
        }
    }

    for (const node of topologicalNodes) {
        node._level = levels.get(node.id);
    }
}

function arrangeFloatRight(canvas) {
    const graph = getActiveGraph(canvas);
    if (
        !graph ||
        typeof graph.computeExecutionOrder !== "function" ||
        typeof graph.setDirtyCanvas !== "function"
    ) {
        console.warn(`[${EXTENSION_NAME}] The active graph does not expose the required layout APIs.`);
        return;
    }

    try {
        // Current ComfyUI/LiteGraph returns execution-priority order and sets
        // each node's _level when the second argument is true.
        const orderedNodes = graph.computeExecutionOrder(false, true);
        if (!Array.isArray(orderedNodes) || orderedNodes.length === 0) return;

        moveNodesToFirstUseLevel(graph, orderedNodes);

        const columns = new Map();
        for (const node of orderedNodes) {
            if (!node) continue;
            const level = typeof node._level === "number" && Number.isFinite(node._level)
                ? node._level
                : 1;
            if (!columns.has(level)) columns.set(level, []);
            columns.get(level).push(node);
        }

        const titleHeight = getNodeTitleHeight();
        const sortedLevels = [...columns.keys()].sort((a, b) => a - b);
        let x = MARGIN;

        for (const level of sortedLevels) {
            const column = columns.get(level);
            if (!column?.length) continue;

            // Keep image output nodes first, then prefer nodes with fewer links.
            column.sort((a, b) => {
                const aIsOutput = a.type === "SaveImage" || a.type === "PreviewImage";
                const bIsOutput = b.type === "SaveImage" || b.type === "PreviewImage";
                const outputDifference = Number(!aIsOutput) - Number(!bIsOutput);
                if (outputDifference !== 0) return outputDifference;

                const inputDifference = (a.inputs?.length ?? 0) - (b.inputs?.length ?? 0);
                if (inputDifference !== 0) return inputDifference;

                return (a.outputs?.length ?? 0) - (b.outputs?.length ?? 0);
            });

            // Re-measure after ordering: widths must stay paired with nodes.
            const sizes = column.map(getNodeSize);
            const columnWidth = Math.max(100, ...sizes.map((size) => size.width));
            let y = MARGIN + titleHeight;

            column.forEach((node, index) => {
                const size = sizes[index];
                if (typeof node.setPos !== "function") {
                    throw new TypeError(`Node ${node.id ?? node.type ?? "unknown"} does not expose setPos().`);
                }

                node.setPos(x + columnWidth - size.width, y);
                y += size.height + MARGIN + titleHeight + index;
            });

            x += columnWidth + MARGIN;
        }

        graph.setDirtyCanvas(true, true);
    } catch (error) {
        console.error(`[${EXTENSION_NAME}] Float-right arrangement failed.`, error);
    }
}

app.registerExtension({
    name: EXTENSION_NAME,

    // Official ComfyUI extension hook for the empty-canvas context menu.
    getCanvasMenuItems(canvas) {
        return [
            {
                content: "Arrange (float left)",
                callback: () => arrangeFloatLeft(canvas),
            },
            {
                content: "Arrange (float right)",
                callback: () => arrangeFloatRight(canvas),
            },
        ];
    },

    // Official ComfyUI hook for per-node context-menu actions.
    getNodeMenuItems(node) {
        return [
            {
                content: "Restore natural size",
                callback: () => restoreNaturalSizeForSelection(app?.canvas, node),
            },
        ];
    },
});

console.info(`[Phantom God] ComfyUI canvas extension loaded (v${VERSION}).`);
