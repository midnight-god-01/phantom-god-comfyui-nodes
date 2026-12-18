import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = await readFile(new URL("../web/js/graphArrange.js", import.meta.url), "utf8");
const entryImport = /^import\s+\{\s*app\s*\}\s+from\s+["']\.\.\/\.\.\/scripts\/app\.js["'];?\s*/m;

function loadExtension() {
    const script = source.replace(entryImport, "");
    assert.notEqual(script, source, "expected to find and replace the ComfyUI app import");

    const extensions = [];
    const context = {
        app: {
            get graph() {
                throw new Error("The deprecated ComfyApp.graph getter must not be accessed.");
            },
            get rootGraph() {
                throw new Error("Canvas actions must use the active canvas graph.");
            },
            registerExtension(extension) {
                extensions.push(extension);
            },
        },
        LiteGraph: { NODE_TITLE_HEIGHT: 30 },
        console: { info() {}, warn() {}, error() {} },
    };

    runInNewContext(script, context, { filename: "graphArrange.js" });
    assert.equal(extensions.length, 1, "the script should register exactly one extension");
    return extensions[0];
}

function makeNode(id, type, level, width, height, inputCount = 1, outputCount = 1) {
    let position = [0, 0];
    return {
        id,
        type,
        _level: level,
        size: [width, height],
        inputs: Array.from({ length: inputCount }),
        outputs: Array.from({ length: outputCount }),
        get pos() { return position; },
        setPos(x, y) { position = [x, y]; },
    };
}

function makeGraph(nodes, links = []) {
    const dirtyCalls = [];
    const byId = new Map(nodes.map((node) => [node.id, node]));
    return {
        links: new Map(links.map((link, index) => [index + 1, link])),
        dirtyCalls,
        computeCalls: [],
        computeExecutionOrder(onlyOnExecute, setLevel) {
            this.computeCalls.push([onlyOnExecute, setLevel]);
            return nodes;
        },
        getNodeById(id) { return byId.get(id); },
        setDirtyCanvas(...args) { dirtyCalls.push(args); },
    };
}

test("registers only the two canvas arrange commands", () => {
    const extension = loadExtension();
    const graph = { arrange() {}, computeExecutionOrder() { return []; } };
    const items = extension.getCanvasMenuItems({ graph });

    assert.deepEqual(Array.from(items, (item) => item.content), [
        "Arrange (float left)",
        "Arrange (float right)",
    ]);
    assert.ok(items.every((item) => typeof item.callback === "function"));
});


test("uses the active canvas graph without accessing deprecated app graph getters", () => {
    const extension = loadExtension();
    const activeSubgraph = {
        calls: 0,
        arrange() { this.calls += 1; },
    };
    const [floatLeft] = extension.getCanvasMenuItems({ graph: activeSubgraph });

    floatLeft.callback();

    assert.equal(activeSubgraph.calls, 1);
});

test("float-left delegates to ComfyUI's native graph arrange method", () => {
    const extension = loadExtension();
    const graph = { calls: 0, arrange() { this.calls += 1; } };
    const [floatLeft] = extension.getCanvasMenuItems({ graph });

    floatLeft.callback();
    assert.equal(graph.calls, 1);
});

test("float-right uses execution levels, output ordering, and right alignment", () => {
    const extension = loadExtension();
    const sourceNode = makeNode(1, "CheckpointLoaderSimple", 1, 180, 100, 0, 1);
    const processNode = makeNode(2, "KSampler", 2, 220, 160, 3, 1);
    const saveNode = makeNode(3, "SaveImage", 3, 120, 90, 2, 0);
    const previewNode = makeNode(4, "PreviewImage", 3, 180, 100, 1, 0);
    const nodes = [sourceNode, processNode, saveNode, previewNode];
    const graph = makeGraph(nodes);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    floatRight.callback();

    assert.deepEqual(graph.computeCalls, [[false, true]]);
    assert.ok(sourceNode.pos[0] < processNode.pos[0]);
    assert.ok(processNode.pos[0] < previewNode.pos[0]);
    assert.equal(previewNode.pos[1], 80, "the PreviewImage with fewer inputs should sort first");
    assert.ok(saveNode.pos[1] > previewNode.pos[1]);
    assert.ok(saveNode.pos[0] > previewNode.pos[0], "narrow nodes should be right-aligned");
    assert.deepEqual(Array.from(graph.dirtyCalls[0]), [true, true]);
});

test("float-right moves a node to the column of its earliest downstream use", () => {
    const extension = loadExtension();
    const branchSource = makeNode(1, "BranchSource", 4, 200, 100, 1, 2);
    const earlyConsumer = makeNode(2, "PreviewImage", 2, 150, 90, 1, 0);
    const lateConsumer = makeNode(3, "SaveImage", 5, 150, 90, 1, 0);
    const nodes = [branchSource, earlyConsumer, lateConsumer];
    const graph = makeGraph(nodes, [
        { origin_id: 1, target_id: 2 },
        { origin_id: 1, target_id: 3 },
    ]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    floatRight.callback();

    assert.equal(branchSource._level, 1, "the earliest consumer determines the upstream column");
    assert.equal(branchSource.pos[0], 50);
    assert.ok(earlyConsumer.pos[0] > branchSource.pos[0]);
    assert.ok(lateConsumer.pos[0] > branchSource.pos[0]);
});

test("float-right preserves the zero execution level created for earliest downstream use", () => {
    const extension = loadExtension();
    const upstream = makeNode(1, "Upstream", 4, 200, 100, 1, 1);
    const firstUse = makeNode(2, "PreviewImage", 1, 150, 90, 1, 0);
    const graph = makeGraph([upstream, firstUse], [
        { origin_id: 1, target_id: 2 },
    ]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    floatRight.callback();

    assert.equal(upstream._level, 0);
    assert.equal(firstUse._level, 1);
    assert.ok(upstream.pos[0] < firstUse.pos[0], "level zero must remain a separate upstream column");
});
test("float-right propagates first-use levels in dependency order, not priority order", () => {
    const extension = loadExtension();
    const input = makeNode(1, "Input", 1, 160, 80, 0, 1);
    const upstream = makeNode(2, "Upstream", 2, 160, 80, 1, 1);
    const otherInput = makeNode(3, "OtherInput", 1, 160, 80, 0, 1);
    const branchOne = makeNode(4, "BranchOne", 2, 160, 80, 1, 1);
    const branchTwo = makeNode(5, "BranchTwo", 3, 160, 80, 1, 1);
    const merge = makeNode(6, "Merge", 4, 160, 80, 2, 1);
    const sink = makeNode(7, "SaveImage", 5, 160, 80, 1, 0);

    // Deliberately priority-sorted rather than topologically sorted, matching
    // computeExecutionOrder's final execution-priority sort.
    const nodes = [sink, merge, upstream, branchTwo, branchOne, input, otherInput];
    const graph = makeGraph(nodes, [
        { origin_id: 1, target_id: 2 },
        { origin_id: 2, target_id: 6 },
        { origin_id: 3, target_id: 4 },
        { origin_id: 4, target_id: 5 },
        { origin_id: 5, target_id: 6 },
        { origin_id: 6, target_id: 7 },
    ]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    floatRight.callback();

    assert.equal(upstream._level, 3, "the upstream node should move toward its later first use");
    assert.equal(input._level, 2, "the level change should propagate back to the upstream input");
    assert.ok(input.pos[0] < upstream.pos[0]);
    assert.ok(upstream.pos[0] < merge.pos[0]);
});

test("float-right leaves cyclic components at non-negative fallback levels", () => {
    const extension = loadExtension();
    const sourceNode = makeNode(1, "Source", 1, 160, 80, 0, 1);
    const cycleA = makeNode(2, "CycleA", 2, 160, 80, 2, 1);
    const cycleB = makeNode(3, "CycleB", 3, 160, 80, 1, 1);
    const graph = makeGraph([sourceNode, cycleA, cycleB], [
        { origin_id: 1, target_id: 2 },
        { origin_id: 2, target_id: 3 },
        { origin_id: 3, target_id: 2 },
    ]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    floatRight.callback();

    assert.equal(sourceNode._level, 1);
    assert.equal(cycleA._level, 2);
    assert.equal(cycleB._level, 3);
    assert.ok([sourceNode, cycleA, cycleB].every((node) => node.pos[0] >= 50));
});

test("float-right keeps node dimensions paired after output priority sorting", () => {
    const extension = loadExtension();
    const wideNormal = makeNode(1, "WideNode", 1, 320, 80, 2, 1);
    const narrowOutput = makeNode(2, "SaveImage", 1, 120, 140, 1, 0);
    const mediumOutput = makeNode(3, "PreviewImage", 1, 200, 100, 1, 0);
    const graph = makeGraph([wideNormal, narrowOutput, mediumOutput]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    floatRight.callback();

    assert.equal(narrowOutput.pos[0], 250, "the narrow SaveImage should be right-aligned");
    assert.equal(mediumOutput.pos[0], 170, "the PreviewImage should keep its own width");
    assert.equal(wideNormal.pos[0], 50, "the wide node should define the column's left edge");
    assert.ok(narrowOutput.pos[1] < mediumOutput.pos[1]);
    assert.ok(mediumOutput.pos[1] < wideNormal.pos[1]);
});

test("float-right safely does nothing for an empty graph", () => {
    const extension = loadExtension();
    const graph = makeGraph([]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    assert.doesNotThrow(() => floatRight.callback());
    assert.equal(graph.dirtyCalls.length, 0, "an empty graph should not need a redraw");
});


test("both commands safely no-op when the canvas has no active graph", () => {
    const extension = loadExtension();
    const items = extension.getCanvasMenuItems({});

    assert.doesNotThrow(() => items[0].callback());
    assert.doesNotThrow(() => items[1].callback());
});

test("float-right ignores malformed links and handles multiple links between the same nodes", () => {
    const extension = loadExtension();
    const sourceNode = makeNode(1, "Source", 1, 180, 100, 0, 2);
    const targetNode = makeNode(2, "SaveImage", 2, 140, 90, 2, 0);
    const graph = makeGraph([sourceNode, targetNode], [
        { origin_id: null, target_id: 2 },
        { origin_id: 1, target_id: null },
        { origin_id: 1, target_id: 2 },
        { origin_id: 1, target_id: 2 },
    ]);
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    assert.doesNotThrow(() => floatRight.callback());
    assert.ok(sourceNode.pos[0] < targetNode.pos[0]);
    assert.deepEqual(Array.from(graph.dirtyCalls[0]), [true, true]);
});

test("float-right safely no-ops when required graph APIs are unavailable", () => {
    const extension = loadExtension();
    const node = makeNode(1, "Node", 1, 180, 100);
    const graph = {
        computeExecutionOrder() {
            return [node];
        },
    };
    const [, floatRight] = extension.getCanvasMenuItems({ graph });

    assert.doesNotThrow(() => floatRight.callback());
    assert.deepEqual(node.pos, [0, 0]);
});
