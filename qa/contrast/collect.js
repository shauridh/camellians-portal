(() => {
  function selectorFor(el) {
    let path = el.tagName.toLowerCase();
    if (el.id) path += "#" + el.id;
    if (typeof el.className === "string" && el.className.trim()) {
      path += "." + el.className.trim().split(/\s+/).slice(0, 3).join(".");
    }
    return path;
  }

  const scope = document.querySelector('[role="dialog"]') ?? document.body;
  const elements = [];
  for (const el of scope.querySelectorAll("*")) {
    if (["SCRIPT", "STYLE", "LINK", "META"].includes(el.tagName)) continue;
    if (el.closest('[aria-hidden="true"], [inert]')) continue;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
      continue;
    }

    let text = Array.from(el.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent.trim())
      .filter(Boolean)
      .join(" ");
    let color = style.color;

    if (!text) {
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        const placeholder = el.getAttribute("placeholder");
        if (!placeholder) continue;
        text = "Placeholder: " + placeholder;
        color = getComputedStyle(el, "::placeholder").color;
      } else if (el instanceof HTMLSelectElement) {
        const selected = el.options[el.selectedIndex];
        if (!selected || !selected.text.trim()) continue;
        text = "Pilihan: " + selected.text.trim();
      } else {
        continue;
      }
    }

    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;

    elements.push({
      selector: selectorFor(el),
      text: text.slice(0, 90),
      color,
      fontSize: parseFloat(style.fontSize),
      fontWeight: style.fontWeight,
      x: rect.x + scrollX,
      y: rect.y + scrollY,
      w: rect.width,
      h: rect.height,
      pageHeight: document.documentElement.scrollHeight,
      pageWidth: document.documentElement.scrollWidth,
    });
  }

  const style = document.createElement("style");
  style.id = "contrast-audit-hide";
  style.textContent = [
    "html * { color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; }",
    "html input::placeholder, html textarea::placeholder { color: transparent !important; opacity: 0 !important; }",
  ].join("\n");
  document.head.append(style);

  return elements;
})()
