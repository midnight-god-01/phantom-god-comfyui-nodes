import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = await readFile(new URL("../web/js/graphArrange.js", import.meta.url), "utf8");
const entryImport = /^import\s+\{\s*app\s*\}\s+from\s+["']\.\.\/\.\.\/scripts\/app\.js["'];?\s*/m;

function loadExtension({ defaultPadding = false, exposeSettings = true, settingsError = null, canvas = null } = {}) {
    const script = source.replace(entryImport, "");
    assert.notEqual(script, source, "expected to find and replace the ComfyUI app import");

    const extensions = [];
    const app = {
        canvas,
        registerExtension(extension) {
            extensions.push(extension);
        },
    };
    if (exposeSettings) {
        const settings = {
            getSettingValue(name) {
                assert.equal(this, settings, "settings getter must retain its receiver");
                assert.equal(name, "LiteGraph.Node.DefaultPadding");
                if (settingsError) throw settingsError;
                return defaultPadding;
            },
        };
        app.ui = { settings };
    }
    const context = {
        app,
        LiteGraph: { NODE_TITLE_HEIGHT: 30 },
        console: { info() {}, warn() {}, error() {} },
    };

    runInNewContext(script, context, { filename: "graphArrange.js" });
    assert.equal(extensions.length, 1);
    return extensions[0];
}

test("adds Restore natural size to the individual node context menu", () => {
    const extension = loadExtension();
    const dirtyCalls = [];
    const node = {
        size: [520, 340],
        computeSize() { return [220, 136]; },
        setSize(size) { this.size = [...size]; },
        graph: {
            setDirtyCanvas(...args) { dirtyCalls.push(args); },
        },
    };

    const items = extension.getNodeMenuItems(node);
    assert.equal(items.length, 1);
    assert.equal(items[0].content, "Restore natural size");

    items[0].callback();

    assert.deepEqual(Array.from(node.size), [220, 136]);
    assert.deepEqual(dirtyCalls, [[true, true]]);
});

test("changes only node dimensions and preserves every widget value", () => {
    const extension = loadExtension();
    const originalValues = [
        "A detailed positive prompt that must remain exactly as entered.",
        "negative prompt contents",
        0.75,
        "euler",
    ];
    const widgets = originalValues.map((value) => ({ value }));
    const properties = { seed: 123456, mode: "custom" };
    const node = {
        size: [640, 480],
        widgets,
        properties,
        computeSize() { return [300, 210]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };

    const [restore] = extension.getNodeMenuItems(node);
    restore.callback();

    assert.deepEqual(Array.from(node.size), [360, 210]);
    assert.deepEqual(widgets.map((widget) => widget.value), originalValues);
    assert.equal(node.widgets, widgets);
    assert.deepEqual(properties, { seed: 123456, mode: "custom" });
});

test("matches ComfyUI's initial widget padding setting", () => {
    for (const scenario of [
        { defaultPadding: false, expectedWidth: 360 },
        { defaultPadding: true, expectedWidth: 300 },
    ]) {
        const extension = loadExtension({ defaultPadding: scenario.defaultPadding });
        const node = {
            size: [600, 400],
            widgets: [{ value: "do not modify this text" }],
            computeSize() { return [300, 180]; },
            setSize(size) { this.size = [...size]; },
            graph: { setDirtyCanvas() {} },
        };

        const [restore] = extension.getNodeMenuItems(node);
        restore.callback();

        assert.deepEqual(Array.from(node.size), [scenario.expectedWidth, 180]);
        assert.equal(node.widgets[0].value, "do not modify this text");
    }
});

test("uses default padding and valid initial minimum dimensions when settings are unavailable", () => {
    const extension = loadExtension({ exposeSettings: false });
    const node = {
        size: [600, 400],
        widgets: [{ value: "keep this value" }],
        _initialMinSize: { width: 320, height: 260 },
        computeSize() { return [300, 180]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };

    const [restore] = extension.getNodeMenuItems(node);
    restore.callback();

    assert.deepEqual(Array.from(node.size), [360, 260]);
    assert.equal(node.widgets[0].value, "keep this value");
});

test("continues resizing when the settings getter throws", () => {
    const extension = loadExtension({ settingsError: new Error("settings store unavailable") });
    const node = {
        size: [600, 400],
        widgets: [{ value: "unchanged prompt" }],
        computeSize() { return [300, 180]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };

    const [restore] = extension.getNodeMenuItems(node);
    assert.doesNotThrow(() => restore.callback());
    assert.deepEqual(Array.from(node.size), [360, 180]);
    assert.equal(node.widgets[0].value, "unchanged prompt");
});

test("ignores invalid initial minimum dimensions instead of allowing zero-size nodes", () => {
    const extension = loadExtension();
    const node = {
        size: [600, 400],
        _initialMinSize: { width: null, height: -5 },
        computeSize() { return [300, 180]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };

    const [restore] = extension.getNodeMenuItems(node);
    restore.callback();
    assert.deepEqual(Array.from(node.size), [300, 180]);
});

test("preserves widget data for Classic LiteGraph and Nodes 2.0-shaped nodes", () => {
    const cases = [
        {
            renderer: "Classic LiteGraph",
            widgets: [
                { name: "positive", value: "Line one\\nLine two: keep this exact prompt." },
                { name: "negative", value: "do not rewrite" },
                { name: "steps", value: 32 },
            ],
            widgets_values: ["Line one\\nLine two: keep this exact prompt.", "do not rewrite", 32],
            domWidget: null,
        },
        {
            renderer: "Nodes 2.0",
            widgets: [
                { name: "positive", value: "Nodes 2.0 prompt\\nwith multiple lines" },
                { name: "preview", value: undefined },
            ],
            widgets_values: ["Nodes 2.0 prompt\\nwith multiple lines", 0.5],
            domWidget: { element: { nodeName: "DIV" }, value: "read-only DOM widget" },
        },
    ];

    for (const scenario of cases) {
        const extension = loadExtension();
        const widgets = scenario.widgets;
        const widgetValues = widgets.map((widget) => widget.value);
        const serializedValues = [...scenario.widgets_values];
        const domWidget = scenario.domWidget;
        const node = {
            size: [700, 500],
            widgets,
            widgets_values: serializedValues,
            domWidget,
            properties: { keep: scenario.renderer },
            computeSize() { return [280, 190]; },
            setSize(size) { this.size = [...size]; },
            graph: { setDirtyCanvas() {} },
        };

        const [restore] = extension.getNodeMenuItems(node);
        restore.callback();

        assert.deepEqual(Array.from(node.size), [340, 190], scenario.renderer);
        assert.deepEqual(widgets.map((widget) => widget.value), widgetValues, scenario.renderer);
        assert.deepEqual(node.widgets_values, serializedValues, scenario.renderer);
        assert.equal(node.domWidget, domWidget, scenario.renderer);
        assert.deepEqual(node.properties, { keep: scenario.renderer }, scenario.renderer);
    }
});
test("does not resize or redraw when computeSize returns invalid dimensions", () => {
    const extension = loadExtension();
    const node = {
        size: [400, 260],
        computeSize() { return [Number.NaN, 120]; },
        setSize() { throw new Error("setSize must not run for invalid dimensions"); },
        graph: { setDirtyCanvas() { throw new Error("invalid sizes must not trigger redraw"); } },
    };

    const [restore] = extension.getNodeMenuItems(node);
    assert.doesNotThrow(() => restore.callback());
    assert.deepEqual(Array.from(node.size), [400, 260]);
});

test("restores natural size for every selected node from the node context menu", () => {
    const dirtyCalls = [];
    const createNode = (id, computeWidth, hasWidgets = false) => ({
        id,
        size: [700, 500],
        widgets: hasWidgets ? [{ value: `preserve prompt ${id}` }] : [],
        properties: { id, keep: true },
        computeSize() { return [computeWidth, 180 + id]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas(...args) { dirtyCalls.push([id, ...args]); } },
    });
    const sharedGraph = { setDirtyCanvas(...args) { dirtyCalls.push(["graph", ...args]); } };
    const first = createNode(1, 250, true);
    const second = createNode(2, 310, false);
    first.graph = sharedGraph;
    second.graph = sharedGraph;
    const ignored = { id: 3, title: "not a node" };
    const canvas = { selectedItems: new Set([first, second, ignored]) };
    const extension = loadExtension({ canvas });
    const [restore] = extension.getNodeMenuItems(first);

    restore.callback();

    assert.deepEqual(Array.from(first.size), [310, 181]);
    assert.deepEqual(Array.from(second.size), [310, 182]);
    assert.deepEqual(dirtyCalls, [["graph", true, true]]);
    assert.equal(first.widgets[0].value, "preserve prompt 1");
    assert.deepEqual(first.properties, { id: 1, keep: true });
    assert.deepEqual(second.properties, { id: 2, keep: true });
});

test("falls back to the context node when only one node is selected", () => {
    const fallback = {
        size: [500, 300],
        computeSize() { return [240, 130]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };
    const other = {
        size: [500, 300],
        computeSize() { return [300, 140]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };
    const canvas = { selectedItems: new Set([other]) };
    const extension = loadExtension({ canvas });
    const [restore] = extension.getNodeMenuItems(fallback);

    restore.callback();

    assert.deepEqual(Array.from(fallback.size), [240, 130]);
    assert.deepEqual(Array.from(other.size), [500, 300]);
});

test("supports legacy selected_nodes selection collections", () => {
    const nodeA = {
        size: [600, 400],
        computeSize() { return [200, 120]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };
    const nodeB = {
        size: [600, 400],
        computeSize() { return [300, 140]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };
    const canvas = { selected_nodes: { 1: nodeA, 2: nodeB } };
    const extension = loadExtension({ canvas });
    const [restore] = extension.getNodeMenuItems(nodeA);

    restore.callback();

    assert.deepEqual(Array.from(nodeA.size), [200, 120]);
    assert.deepEqual(Array.from(nodeB.size), [300, 140]);
});

test("handles unsupported selected objects and redraws the context node graph", () => {
    let redraws = 0;
    const fallback = {
        size: [500, 300],
        computeSize() { return [240, 130]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() { redraws += 1; } },
    };
    const canvas = { selectedItems: new Set([{ title: "group" }, { title: "reroute" }]) };
    const extension = loadExtension({ canvas });
    const [restore] = extension.getNodeMenuItems(fallback);

    restore.callback();

    assert.deepEqual(Array.from(fallback.size), [240, 130]);
    assert.equal(redraws, 1);
});
