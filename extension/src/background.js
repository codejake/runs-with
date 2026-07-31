/* global chrome */

const state = new Map();
const headerSignals = new Map([
  ["server", [
    { test: (value) => /cloudflare/i.test(value), name: "Cloudflare", category: "CDN", confidence: 90, color: "#f38020" },
    { test: (value) => /\bexpress\b/i.test(value), name: "Express", category: "Web framework", confidence: 82, color: "#000000" },
    { test: (value) => /\bphp\b/i.test(value), name: "PHP", category: "Language", confidence: 76, color: "#777bb3" },
    { test: (value) => /\basp\.net\b/i.test(value), name: "ASP.NET", category: "Framework", confidence: 82, color: "#512bd4" },
    { test: (value) => /\bvercel\b/i.test(value), name: "Vercel", category: "Hosting", confidence: 90, color: "#000000" },
    { test: (value) => /\bnetlify\b/i.test(value), name: "Netlify", category: "Hosting", confidence: 90, color: "#00c7b7" }
  ]],
  ["x-powered-by", [
    { test: (value) => /\bexpress\b/i.test(value), name: "Express", category: "Web framework", confidence: 78, color: "#000000" },
    { test: (value) => /\bphp\b/i.test(value), name: "PHP", category: "Language", confidence: 74, color: "#777bb3" },
    { test: (value) => /\basp\.net\b/i.test(value), name: "ASP.NET", category: "Framework", confidence: 80, color: "#512bd4" },
    { test: (value) => /\bnext\.js\b/i.test(value), name: "Next.js", category: "Framework", confidence: 92, color: "#111111" }
  ]],
  ["set-cookie", [
    { test: (value) => /(?:^|;\s*)PHPSESSID=/i.test(value), name: "PHP", category: "Language", confidence: 90, color: "#777bb3" }
  ]],
  ["cf-cache-status", [
    { test: (value) => /.+/.test(value), name: "Cloudflare", category: "CDN", confidence: 90, color: "#f38020" }
  ]],
  ["x-vercel-id", [
    { test: (value) => /.+/.test(value), name: "Vercel", category: "Hosting", confidence: 96, color: "#000000" }
  ]],
  ["x-netlify", [
    { test: (value) => /.+/.test(value), name: "Netlify", category: "Hosting", confidence: 96, color: "#00c7b7" }
  ]],
  ["x-shopify-stage", [
    { test: (value) => /.+/.test(value), name: "Shopify", category: "Commerce platform", confidence: 95, color: "#96bf48" }
  ]]
]);

const pickBestHeaderSignals = (headers = []) => {
  const detections = [];

  for (const header of headers) {
    const name = String(header.name || "").toLowerCase();
    const value = String(header.value || "");
    const candidates = headerSignals.get(name);
    if (!candidates) continue;
    for (const candidate of candidates) {
      if (candidate.test(value)) {
        detections.push({
          name: candidate.name,
          category: candidate.category,
          confidence: candidate.confidence,
          color: candidate.color,
          evidence: [`${header.name.toLowerCase()}: ${value}`]
        });
        break;
      }
    }
  }

  return detections;
};

const normalizeUrl = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return url || "";
  }
};

chrome.webRequest.onCompleted.addListener(
  (details) => {
    const origin = normalizeUrl(details.url);
    if (!origin) return;

    const existing = state.get(origin) || { detections: [] };
    const detections = pickBestHeaderSignals(details.responseHeaders || []);
    if (!detections.length) return;

    state.set(origin, {
      detections: mergeDetections(existing.detections, detections)
    });
  },
  { urls: ["<all_urls>"] },
  ["responseHeaders"]
);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "PAGE_DETECTIONS") {
    const origin = normalizeUrl(message.url || sender?.tab?.url || "");
    if (!origin) return;
    const existing = state.get(origin) || { detections: [] };
    state.set(origin, {
      detections: mergeDetections(existing.detections, message.detections || [])
    });
    return;
  }

  if (message?.type === "GET_DETECTIONS") {
    const origin = normalizeUrl(message.url);
    const cached = state.get(origin)?.detections || [];
    Promise.resolve(chrome.tabs.sendMessage(message.tabId, { type: "COLLECT_DETECTIONS" }))
      .then((pageDetections) => {
        const merged = mergeDetections(cached, pageDetections?.detections || []);
        const sorted = sortDetections(merged);
        const response = { detections: sorted };
        state.set(origin, response);
        sendResponse(response);
      })
      .catch(() => {
        sendResponse({ detections: sortDetections(cached) });
      });
    return true;
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;
  const origin = normalizeUrl(tab.url);
  const response = state.get(origin) || { detections: [] };
  await chrome.action.setBadgeBackgroundColor({ color: "#ff5c35" });
  await chrome.action.setBadgeText({
    text: response.detections.length ? String(response.detections.length) : ""
  });
});

function mergeDetections(a, b) {
  const byName = new Map();
  for (const detection of [...a, ...b]) {
    const current = byName.get(detection.name);
    if (!current) {
      byName.set(detection.name, { ...detection });
      continue;
    }
    current.confidence = Math.max(current.confidence, detection.confidence);
    current.evidence = Array.from(new Set([...(current.evidence || []), ...(detection.evidence || [])]));
    if (!current.color && detection.color) current.color = detection.color;
    if (!current.category && detection.category) current.category = detection.category;
  }
  return Array.from(byName.values());
}

function sortDetections(detections) {
  return [...detections].sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name));
}
