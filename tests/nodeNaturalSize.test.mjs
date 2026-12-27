import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = await readFile(new URL("../web/js/graphArrange.js", import.meta.url), "utf8");
const entryImport = /^import\s+\{\s*app\s*\}\s+from\s+["']\.\.\/\.\.\/scripts\/app\.js["'];?\s*/m;

function loadExtension({ defaultPadding = false, exposeSettings = true } = {}) {
    const script = source.replace(entryImport, "");
    assert.notEqual(script, source, "expected to find and replace the ComfyUI app import");

    const extensions = [];
    const app = {
        registerExtension(extension) {
            extensions.push(extension);
        },
    };
    if (exposeSettings) {
        app.ui = {
            settings: {
                getSettingValue(name) {
                    assert.equal(name, "LiteGraph.Node.DefaultPadding");
                    return defaultPadding;
                },
            },
        };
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

test("uses initial minimum dimensions and the default padding when settings are unavailable", () => {
    const extension = loadExtension({ exposeSettings: false });
    const node = {
        size: [600, 400],
        widgets: [{ value: "keep this value" }],
        _initialMinSize: { width: 420, height: 260 },
        computeSize() { return [300, 180]; },
        setSize(size) { this.size = [...size]; },
        graph: { setDirtyCanvas() {} },
    };

    const [restore] = extension.getNodeMenuItems(node);
    restore.callback();

    assert.deepEqual(Array.from(node.size), [420, 260]);
    assert.equal(node.widgets[0].value, "keep this value");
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
