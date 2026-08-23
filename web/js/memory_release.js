export function queueIsBusy(queue) {
    return (queue?.queue_running?.length ?? 0) + (queue?.queue_pending?.length ?? 0) > 0;
}

export function vramFreeBytes(stats) {
    return (stats?.devices ?? []).reduce((total, device) => total + (Number(device?.vram_free) || 0), 0);
}

export function hasAccelerator(stats) {
    return (stats?.devices ?? []).some((device) => (Number(device?.vram_total) || 0) > 0);
}

export function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** exponent).toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export async function fetchJson(fetchImpl, path, options) {
    const response = await fetchImpl(path, options);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return response.json();
}

export async function requestMemoryRelease(fetchImpl) {
    const response = await fetchImpl("/free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ free_memory: true }),
    });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
}

export async function waitForMemoryRelease(fetchImpl, before, timeoutMs = 6000, pollMs = 500) {
    const started = Date.now();
    let latest = before;
    do {
        await new Promise((resolve) => setTimeout(resolve, pollMs));
        latest = await fetchJson(fetchImpl, "/system_stats", { cache: "no-store" });
        if (vramFreeBytes(latest) > vramFreeBytes(before)) return latest;
    } while (Date.now() - started < timeoutMs);
    return latest;
}
