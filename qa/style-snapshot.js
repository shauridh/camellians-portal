// Returns a JSON snapshot of computed styles for every visible element.
// Keys are structural paths so the same element lines up before and after a refactor.
(() => {
  const PROPS = [
    "fontSize",
    "fontWeight",
    "lineHeight",
    "letterSpacing",
    "color",
    "backgroundColor",
    "backgroundImage",
    "borderTopWidth",
    "borderTopColor",
    "borderTopLeftRadius",
    "paddingTop",
    "paddingLeft",
    "marginTop",
    "marginBottom",
    "boxShadow",
    "backdropFilter",
    "display",
    "gap",
    "opacity",
  ];
  const out = [];
  const path = (el) => {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      const parent = node.parentElement;
      const idx = parent ? [...parent.children].indexOf(node) : 0;
      parts.unshift(`${node.tagName.toLowerCase()}[${idx}]`);
      node = parent;
    }
    return parts.join(">");
  };
  for (const el of document.querySelectorAll("body *")) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    const cs = getComputedStyle(el);
    const row = { k: path(el), c: typeof el.className === "string" ? el.className : "" };
    for (const p of PROPS) row[p] = cs[p];
    out.push(row);
  }
  return JSON.stringify({ url: location.pathname + location.search, rows: out });
})();
