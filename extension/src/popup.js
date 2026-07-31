/* global chrome */

const resultsNode = document.querySelector("#results");
const emptyNode = document.querySelector("#empty");
const countNode = document.querySelector("#count");
const hostnameNode = document.querySelector("#hostname");
const statusNode = document.querySelector("#status");
const faviconNode = document.querySelector("#favicon");

const escapeText = (value) => {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
};

const syncPopupHeight = () => {
  requestAnimationFrame(() => {
    const height = Math.ceil(document.body.scrollHeight);
    document.documentElement.style.height = `${height}px`;
    document.body.style.height = `${height}px`;
  });
};

const renderLoading = () => {
  resultsNode.replaceChildren();
  emptyNode.hidden = true;

  for (let index = 0; index < 3; index += 1) {
    const row = document.createElement("div");
    row.className = "technology is-loading";
    row.setAttribute("role", "listitem");
    row.setAttribute("aria-hidden", "true");
    row.innerHTML = `
      <div class="logo">&nbsp;</div>
      <div class="technology-details">
        <span class="loading-line"></span>
        <span class="loading-line"></span>
      </div>
      <div class="confidence"></div>
      <div class="signal"></div>
    `;
    resultsNode.append(row);
  }

  syncPopupHeight();
};

const render = (data) => {
  const detections = data.detections || [];
  countNode.textContent = `${String(detections.length).padStart(2, "0")} signals`;
  statusNode.textContent = detections.length
    ? "Detection complete"
    : "Nothing identifiable yet";
  resultsNode.replaceChildren();
  emptyNode.hidden = Boolean(detections.length);

  for (const technology of detections) {
    const row = document.createElement("div");
    row.className = "technology";
    row.setAttribute("role", "listitem");
    const evidence = (technology.evidence || []).join(" · ");
    const confidence = Math.max(0, Math.min(100, Number(technology.confidence) || 0));
    row.style.setProperty("--technology-color", technology.color || "#68707d");
    row.style.setProperty("--confidence", `${confidence}%`);
    row.title = evidence;
    row.innerHTML = `
      <div class="logo" aria-hidden="true">
        ${escapeText(technology.name.slice(0, 1))}
      </div>
      <div class="technology-details">
        <div class="technology-name">${escapeText(technology.name)}</div>
        <div class="evidence">${escapeText(technology.category)} · ${escapeText(evidence)}</div>
      </div>
      <div class="confidence" aria-label="${confidence}% confidence">
        <strong>${confidence}</strong><span>%</span>
      </div>
      <div class="signal" aria-hidden="true"></div>
    `;
    resultsNode.append(row);
  }

  syncPopupHeight();
};

const load = async (requestScan = false) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  try {
    const url = new URL(tab.url);
    hostnameNode.textContent = url.hostname || "Current page";
    faviconNode.src = tab.favIconUrl || "";
  } catch {
    hostnameNode.textContent = tab.title || "Current page";
  }

  if (requestScan) {
    statusNode.textContent = "Scanning…";
    await chrome.tabs.reload(tab.id);
    window.close();
    return;
  }

  const data = await chrome.runtime.sendMessage({
    type: "GET_DETECTIONS",
    tabId: tab.id,
    url: tab.url
  });
  render(data);
};

document.querySelector("#rescan").addEventListener("click", () => load(true));

if (globalThis.chrome?.tabs && globalThis.chrome?.runtime) {
  renderLoading();
  load();
} else {
  hostnameNode.textContent = "example.com";
  statusNode.textContent = "Detection complete";
  render({
    detections: [
      {
        name: "Cloudflare",
        category: "CDN",
        color: "#f38020",
        confidence: 90,
        evidence: ["server: cloudflare", "cf-ray: a20cdb19e919cb93-LAX"]
      },
      {
        name: "Google Analytics",
        category: "Analytics",
        color: "#f9ab00",
        confidence: 75,
        evidence: ["Google measurement ID"]
      },
      {
        name: "Tailwind CSS",
        category: "CSS framework",
        color: "#06b6d4",
        confidence: 45,
        evidence: ["Tailwind-style utility classes"]
      }
    ]
  });
}
