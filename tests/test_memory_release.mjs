import assert from "node:assert/strict";
import test from "node:test";

import { fetchJson, formatBytes, hasAccelerator, queueIsBusy, requestMemoryRelease, vramFreeBytes } from "../web/js/memory_release.js";

test("queueIsBusy reports running and pending prompts", () => {
    assert.equal(queueIsBusy({ queue_running: [], queue_pending: [] }), false);
    assert.equal(queueIsBusy({ queue_running: [[1]], queue_pending: [] }), true);
    assert.equal(queueIsBusy({ queue_running: [], queue_pending: [[1]] }), true);
});

test("VRAM snapshot sums every reported device", () => {
    const stats = {
        devices: [
            { vram_total: 8_000, vram_free: 1_500 },
            { vram_total: 16_000, vram_free: 2_500 },
        ],
    };
    assert.equal(vramFreeBytes(stats), 4_000);
    assert.equal(hasAccelerator(stats), true);
    assert.equal(hasAccelerator({ devices: [{ vram_total: 0, vram_free: 0 }] }), false);
});

test("formats VRAM release deltas", () => {
    assert.equal(formatBytes(0), "0 B");
    assert.equal(formatBytes(1024), "1.0 KB");
    assert.equal(formatBytes(1024 ** 3 * 2.5), "2.5 GB");
});

test("fetchJson rejects failed ComfyUI requests", async () => {
    await assert.rejects(
        fetchJson(async () => ({ ok: false, status: 503 }), "/free", { method: "POST" }),
        /503/
    );
});

test("requestMemoryRelease preserves the canonical empty-response request", async () => {
    let request;
    await requestMemoryRelease(async (path, options) => {
        request = { path, options };
        return { ok: true, status: 200 };
    });
    assert.equal(request.path, "/free");
    assert.equal(request.options.body, '{"free_memory":true}');
});
