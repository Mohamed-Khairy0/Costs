export function initializeAccessibilityCleanup() {
  if (typeof document === "undefined") return;

  const markDecorativeGraphics = (root: ParentNode = document) => {
    root.querySelectorAll("svg, canvas").forEach((element) => {
      if (element.getAttribute("role") === "img" || element.hasAttribute("aria-label")) return;
      element.setAttribute("aria-hidden", "true");
      element.setAttribute("focusable", "false");
      element.setAttribute("tabindex", "-1");
    });
  };

  markDecorativeGraphics();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof Element) {
          if (node.matches("svg, canvas")) {
            markDecorativeGraphics(node.parentNode ?? document);
            return;
          }
          markDecorativeGraphics(node);
        }
      });
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
}
