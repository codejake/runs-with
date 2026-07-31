const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const extensionRoot = path.join(root, "extension");
const manifest = JSON.parse(fs.readFileSync(path.join(extensionRoot, "manifest.json"), "utf8"));
const popupCss = fs.readFileSync(path.join(extensionRoot, "src/popup.css"), "utf8");
const pageProbe = fs.readFileSync(path.join(extensionRoot, "src/page-probe.js"), "utf8");

assert.ok(!fs.existsSync(path.join(root, "manifest.json")));
assert.ok(!fs.existsSync(path.join(root, "src")));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.version, "0.1.3");
assert.equal(manifest.background.service_worker, "src/background.js");
assert.ok(manifest.host_permissions.includes("<all_urls>"));
assert.match(popupCss, /html\s*\{[^}]*width:\s*400px[^}]*min-width:\s*400px/s);
assert.match(popupCss, /body\s*\{[^}]*width:\s*400px[^}]*min-width:\s*400px/s);
assert.match(popupCss, /body\s*\{[^}]*overflow:\s*visible/s);
assert.match(popupCss, /body\s*\{[^}]*min-height:\s*378px/s);
assert.match(popupCss, /\.technology\.is-loading/s);
assert.doesNotMatch(popupCss, /max-width:\s*100vw/);
assert.doesNotMatch(popupCss, /body\s*\{[^}]*overflow-x:\s*hidden/s);
assert.doesNotMatch(pageProbe, /chrome\.runtime/);
assert.match(popupCss, /grid-template-columns:\s*40px minmax\(0,\s*1fr\) auto/);
assert.match(popupCss, /\.technology-details\s*\{[^}]*min-width:\s*0/s);
assert.match(popupCss, /\.signal\s*\{[^}]*grid-column:\s*2\s*\/\s*4/s);

for (const relativePath of [
  "src/background.js",
  "src/content.js",
  "src/page-probe.js",
  "src/popup.js",
  "src/technologies.js"
]) {
  new vm.Script(fs.readFileSync(path.join(extensionRoot, relativePath), "utf8"), {
    filename: relativePath
  });
}

const runDetector = ({ html = "", generator = "", scripts = [], assets = [], classes = [], selectors = [], url = "https://example.com/", cookie = "" }) => {
  let sentMessage;
  const scriptNodes = scripts.map((value) => ({
    src: value.startsWith("http") || value.startsWith("/") ? value : "",
    textContent: value
  }));
  const linkNodes = assets.map((href) => ({ href }));
  const classNodes = classes.map((value) => ({
    getAttribute: (name) => name === "class" ? value : null
  }));
  const selectorSet = new Set(selectors);

  const document = {
    readyState: "complete",
    cookie,
    location: { href: url },
    scripts: scriptNodes,
    documentElement: { outerHTML: html },
    querySelector(selector) {
      if (selector === 'meta[name="generator" i]') {
        return generator ? { content: generator } : null;
      }
      return selectorSet.has(selector) ? {} : null;
    },
    querySelectorAll(selector) {
      if (selector === "link[href]") return linkNodes;
      if (selector === "img[src]") return [];
      if (selector === "[class]") return classNodes;
      if (selector === "*") return [];
      return [];
    },
    addEventListener() {}
  };

  const context = vm.createContext({
    console,
    document,
    location: { href: url },
    window: { addEventListener() {} },
    chrome: {
      runtime: {
        onMessage: {
          addListener() {}
        },
        sendMessage(message) {
          sentMessage = message;
          return Promise.resolve();
        }
      }
    },
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    setTimeout() { return 1; },
    clearTimeout() {}
  });
  context.globalThis = context;

  vm.runInContext(fs.readFileSync(path.join(extensionRoot, "src/technologies.js"), "utf8"), context);
  vm.runInContext(fs.readFileSync(path.join(extensionRoot, "src/content.js"), "utf8"), context);

  return sentMessage.detections;
};

const frameworkResults = runDetector({
  html: '<html><body><div id="__next"></div></body></html>',
  scripts: ["/_next/static/chunks/main.js", "https://cdn.example.com/jquery-3.7.1.min.js"],
  selectors: ["#__next"]
});
assert.equal(
  Array.from(frameworkResults, ({ name }) => name).sort().join(","),
  "Next.js,jQuery"
);

const cmsResults = runDetector({
  generator: "WordPress 6.8",
  assets: ["https://example.com/wp-content/themes/site/style.css"],
  classes: ["container-fluid row", "col-md-6 btn-primary"]
});
assert.equal(
  Array.from(cmsResults, ({ name }) => name).sort().join(","),
  "Bootstrap,WordPress"
);

const astroResults = runDetector({
  html: "<astro-island></astro-island>",
  selectors: ["astro-island"]
});
assert.equal(astroResults[0].name, "Astro");
assert.equal(astroResults[0].confidence, 98);

const phpUrlResults = runDetector({
  url: "https://example.com/catalog/product.php?id=42"
});
assert.equal(phpUrlResults[0].name, "PHP");
assert.equal(phpUrlResults[0].confidence, 82);

const phpSourceResults = runDetector({
  html: '<form action="/contact.php"><button>Send</button></form>'
});
assert.equal(phpSourceResults[0].name, "PHP");

const phpCookieResults = runDetector({
  cookie: "PHPSESSID=abc123"
});
assert.equal(phpCookieResults[0].name, "PHP");

console.log("All Runs With checks passed.");
