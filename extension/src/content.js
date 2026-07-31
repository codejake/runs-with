/* global chrome */

let pageDetections = [];
let probeDetections = [];

const mergeDetections = (groups) => {
  const byName = new Map();
  for (const detection of groups.flat()) {
    const current = byName.get(detection.name);
    if (!current) {
      byName.set(detection.name, { ...detection });
      continue;
    }
    current.confidence = Math.max(current.confidence, detection.confidence);
    current.evidence = Array.from(new Set([...(current.evidence || []), ...(detection.evidence || [])]));
  }
  return Array.from(byName.values()).sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name));
};

const publishDetections = () => {
  const pageUrl = globalThis.location?.href || document?.location?.href || "";
  chrome.runtime.sendMessage({
    type: "PAGE_DETECTIONS",
    detections: mergeDetections([pageDetections, probeDetections]),
    url: pageUrl
  });
};

const run = () => {
  pageDetections = typeof globalThis.__RW_DETECT_TECHNOLOGIES__ === "function"
    ? globalThis.__RW_DETECT_TECHNOLOGIES__()
    : [];
  publishDetections();
};

window.addEventListener("message", (event) => {
  if (event.source !== window || event.data?.type !== "RUNS_WITH_PAGE_PROBE") return;
  probeDetections = Array.isArray(event.data.detections) ? event.data.detections : [];
  publishDetections();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "COLLECT_DETECTIONS") return;
  sendResponse({
    detections: mergeDetections([pageDetections, probeDetections])
  });
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", run, { once: true });
} else {
  run();
}
