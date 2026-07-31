# Runs With

Runs With is a Chrome extension that identifies the frameworks and technologies
used by the current website. It combines signals from page markup, loaded assets,
JavaScript globals, and HTTP response headers, then shows the result with the
evidence and confidence for each detection.

## Current MVP

- Detects popular web frameworks, CMSs, site builders, analytics tools, CSS
  frameworks, hosting providers, and server technologies.
- Shows detections in the extension popup.
- Displays the number of detected technologies on the toolbar badge.
- Uses transparent, data-driven rules in `extension/src/technologies.js`.
- Has no build step or third-party dependencies.

## Install for development

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the `extension/` directory.
5. Open a website and click the Runs With toolbar button.

After changing the source, click the extension's reload button on
`chrome://extensions`, then reload the website being tested.

The extension version shown on the browser extension page should match
`extension/manifest.json`. If DevTools shows old source after a reload, remove
the unpacked extension and load the `extension/` directory again.

Run the dependency-free checks with:

```sh
node tests/run-tests.js
```

## Project structure

- `extension/manifest.json` — Chrome Manifest V3 configuration.
- `extension/src/technologies.js` — declarative page-detection rules.
- `extension/src/page-probe.js` — checks JavaScript globals in the page context.
- `extension/src/content.js` — gathers page signals and evaluates detection rules.
- `extension/src/background.js` — detects response headers, merges results, and owns badge
  state.
- `extension/src/popup.*` — the popup interface.

## Detection philosophy

Every result includes evidence and a confidence score. Strong, technology-specific
markers receive high confidence; broad conventions such as CSS class patterns are
reported more cautiously. Detection is best-effort because production sites often
remove or conceal framework markers.
