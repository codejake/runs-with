/* global document */

const techHtml = () => document.documentElement?.outerHTML || "";
const techScripts = () => Array.from(document.scripts || [], (script) => `${script.src || ""} ${script.textContent || ""}`.trim());
const techClasses = () => Array.from(document.querySelectorAll("[class]"), (node) => String(node.getAttribute("class") || ""));
const techGenerator = () => document.querySelector('meta[name="generator" i]')?.content || "";
const techLocation = () => globalThis.location?.href || document.location?.href || "";
const techCookie = () => document.cookie || "";

const hasScript = (pattern) => techScripts().some((value) => pattern.test(value));
const hasHtml = (pattern) => pattern.test(techHtml());
const hasClass = (pattern) => techClasses().some((value) => pattern.test(value));
const hasSelector = (selector) => Boolean(document.querySelector(selector));
const hasGenerator = (pattern) => pattern.test(techGenerator());
const hasLocation = (pattern) => pattern.test(techLocation());
const hasCookie = (pattern) => pattern.test(techCookie());

const rule = ({ category, confidence, color, detect, evidence }) => ({
  category,
  confidence,
  color,
  detect,
  evidence
});

globalThis.__RW_TECHNOLOGIES__ = {
  "Next.js": rule({
    category: "Framework",
    confidence: 98,
    color: "#111111",
    detect: () => hasSelector("#__next") || hasHtml(/__NEXT_DATA__|_next\/static|next-data/i) || hasScript(/_next\//i),
    evidence: () => {
      if (hasSelector("#__next")) return ["#__next"];
      if (hasHtml(/__NEXT_DATA__/i)) return ["__NEXT_DATA__"];
      return ["_next static assets"];
    }
  }),
  Nuxt: rule({
    category: "Framework",
    confidence: 97,
    color: "#00dc82",
    detect: () => hasSelector("#__nuxt") || hasHtml(/__NUXT__|nuxt/i) || hasScript(/nuxt/i),
    evidence: () => (hasSelector("#__nuxt") ? ["#__nuxt"] : ["__NUXT__"])
  }),
  React: rule({
    category: "Library",
    confidence: 92,
    color: "#149eca",
    detect: () => hasHtml(/data-reactroot|data-reactid|react/i) || hasScript(/react(?:\.production|min)?\.js|react-dom/i),
    evidence: () => (hasHtml(/data-reactroot|data-reactid/i) ? ["React DOM markers"] : ["React bundle"])
  }),
  Vue: rule({
    category: "Framework",
    confidence: 92,
    color: "#42b883",
    detect: () => hasHtml(/data-v-|vue/i) || hasScript(/vue(?:\.runtime)?(?:\.production)?\.js/i),
    evidence: () => (hasHtml(/data-v-/i) ? ["scoped Vue attributes"] : ["Vue bundle"])
  }),
  Angular: rule({
    category: "Framework",
    confidence: 94,
    color: "#dd0031",
    detect: () => hasHtml(/ng-version|ng-app|ng-controller/i) || hasScript(/angular(?:\.min)?\.js/i) || hasSelector("[ng-version]"),
    evidence: () => (hasSelector("[ng-version]") ? ["ng-version"] : ["Angular markers"])
  }),
  Svelte: rule({
    category: "Framework",
    confidence: 90,
    color: "#ff3e00",
    detect: () => hasHtml(/svelte/i) || hasScript(/sveltekit|svelte/i),
    evidence: () => ["Svelte markers"]
  }),
  Astro: rule({
    category: "Framework",
    confidence: 98,
    color: "#bc52ee",
    detect: () => hasSelector("astro-island") || hasHtml(/astro-island|astro:/i) || hasScript(/astro/i),
    evidence: () => (hasSelector("astro-island") ? ["astro-island"] : ["Astro island markers"])
  }),
  Gatsby: rule({
    category: "Framework",
    confidence: 96,
    color: "#663399",
    detect: () => hasSelector("#gatsby-focus-wrapper") || hasHtml(/gatsby/i) || hasScript(/gatsby/i),
    evidence: () => (hasSelector("#gatsby-focus-wrapper") ? ["#gatsby-focus-wrapper"] : ["Gatsby markers"])
  }),
  WordPress: rule({
    category: "CMS",
    confidence: 97,
    color: "#21759b",
    detect: () => hasGenerator(/wordpress/i) || hasHtml(/wp-content|wp-includes|wp-json/i) || hasScript(/wp-(?:embed|emoji|content|includes)/i),
    evidence: () => (hasGenerator(/wordpress/i) ? [techGenerator()] : ["WordPress assets"])
  }),
  PHP: rule({
    category: "Language",
    confidence: 82,
    color: "#777bb3",
    detect: () => hasLocation(/\.php(?:[?#]|$)/i) || hasHtml(/\b(?:href|src|action)=["'][^"']+\.php(?:[?#"']|$)/i) || hasCookie(/(?:^|;\s*)PHPSESSID=/i),
    evidence: () => {
      if (hasLocation(/\.php(?:[?#]|$)/i)) return ["Current URL ends in .php"];
      if (hasCookie(/(?:^|;\s*)PHPSESSID=/i)) return ["PHPSESSID cookie"];
      return [".php URL in page source"];
    }
  }),
  Shopify: rule({
    category: "Commerce platform",
    confidence: 97,
    color: "#96bf48",
    detect: () => hasHtml(/cdn\.shopify\.com|shopify/i) || hasScript(/shopify/i) || Boolean(globalThis.Shopify),
    evidence: () => ["Shopify markers"]
  }),
  Webflow: rule({
    category: "Site builder",
    confidence: 96,
    color: "#4353ff",
    detect: () => hasHtml(/data-wf-page|webflow/i) || hasScript(/webflow/i) || Boolean(globalThis.Webflow),
    evidence: () => ["Webflow markers"]
  }),
  Tailwind: rule({
    category: "CSS framework",
    confidence: 60,
    color: "#06b6d4",
    detect: () => hasClass(/\b(?:flex|grid|gap-\d+|px-\d+|py-\d+|text-\w+|bg-\w+|rounded-\w+)\b/) || hasHtml(/tailwind/i) || hasScript(/tailwind/i),
    evidence: () => ["Tailwind-style utility classes"]
  }),
  Bootstrap: rule({
    category: "CSS framework",
    confidence: 85,
    color: "#7952b3",
    detect: () => hasClass(/\b(?:container-fluid|row|col-(?:\d+|sm|md|lg|xl)-\d+|btn-(?:primary|secondary|success|warning|danger|info|light|dark))\b/) || hasHtml(/bootstrap/i) || hasScript(/bootstrap(?:\.min)?\.js/i),
    evidence: () => ["Bootstrap utility classes"]
  }),
  jQuery: rule({
    category: "Library",
    confidence: 92,
    color: "#0769ad",
    detect: () => hasScript(/jquery(?:-\d+(?:\.\d+)*)?(?:\.min)?\.js/i) || Boolean(globalThis.jQuery) || Boolean(globalThis.$?.fn?.jquery),
    evidence: () => (hasScript(/jquery/i) ? ["jquery script"] : ["window.jQuery"])
  }),
  "Google Tag Manager": rule({
    category: "Analytics",
    confidence: 90,
    color: "#4285f4",
    detect: () => Boolean(globalThis.dataLayer) || hasHtml(/googletagmanager\.com|gtm\.js/i) || hasScript(/gtm\.js/i),
    evidence: () => ["dataLayer / GTM markers"]
  }),
  "Google Analytics": rule({
    category: "Analytics",
    confidence: 88,
    color: "#f9ab00",
    detect: () => Boolean(globalThis.gtag) || Boolean(globalThis.ga) || hasHtml(/googletagmanager\.com\/gtag\/js|google-analytics|analytics\.js/i) || hasScript(/gtag\/js|analytics\.js/i),
    evidence: () => ["Google measurement ID"]
  })
};

globalThis.__RW_DETECT_TECHNOLOGIES__ = () => {
  const detections = [];
  for (const [name, tech] of Object.entries(globalThis.__RW_TECHNOLOGIES__)) {
    if (!tech.detect()) continue;
    detections.push({
      name,
      category: tech.category,
      confidence: tech.confidence,
      color: tech.color,
      evidence: tech.evidence()
    });
  }
  return detections.sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name));
};
