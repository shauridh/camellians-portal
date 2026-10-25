// Collects every class name that appears on any element during a session.
// Injected once per page load; survives SPA navigation (no reload).
(() => {
  if (window.__clsSeen) return "already";
  const seen = new Set();
  window.__clsSeen = seen;
  const scan = (root) => {
    for (const el of root.querySelectorAll("*")) {
      for (const c of el.classList) seen.add(c);
    }
  };
  window.__clsScan = () => scan(document);
  scan(document);
  new MutationObserver(() => scan(document)).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  return "watching";
})();
