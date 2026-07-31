const collectDetections = () => {
  const detections = [];

  if (window.__NEXT_DATA__ || document.querySelector("#__next")) {
    detections.push({
      name: "Next.js",
      category: "Framework",
      confidence: 98,
      color: "#111111",
      evidence: ["__NEXT_DATA__ or #__next"]
    });
  }

  if (window.__NUXT__ || document.querySelector("#__nuxt")) {
    detections.push({
      name: "Nuxt",
      category: "Framework",
      confidence: 97,
      color: "#00dc82",
      evidence: ["__NUXT__ or #__nuxt"]
    });
  }

  if (window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
    detections.push({
      name: "React",
      category: "Library",
      confidence: 90,
      color: "#149eca",
      evidence: ["__REACT_DEVTOOLS_GLOBAL_HOOK__"]
    });
  }

  if (window.__VUE_DEVTOOLS_GLOBAL_HOOK__) {
    detections.push({
      name: "Vue",
      category: "Framework",
      confidence: 90,
      color: "#42b883",
      evidence: ["__VUE_DEVTOOLS_GLOBAL_HOOK__"]
    });
  }

  if (window.angular || document.querySelector("[ng-version]")) {
    detections.push({
      name: "Angular",
      category: "Framework",
      confidence: 94,
      color: "#dd0031",
      evidence: ["window.angular or ng-version"]
    });
  }

  if (window.__svelte || window.__SVELTEKIT_APP__ || document.querySelector("astro-island")) {
    detections.push({
      name: "Svelte",
      category: "Framework",
      confidence: 90,
      color: "#ff3e00",
      evidence: ["Svelte globals or markers"]
    });
  }

  window.postMessage({
    type: "RUNS_WITH_PAGE_PROBE",
    detections
  }, "*");
};

collectDetections();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", collectDetections, { once: true });
}
