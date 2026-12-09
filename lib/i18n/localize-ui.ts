import { LABEL_ATTRIBUTES, type Messages, translateLabel } from "./messages";

const EXCLUDED = '[translate="no"], [contenteditable], pre, code, svg, script, style, option:not([value])';
type Translation = { source: string; localized: string };

// Only exact matches in the shipped UI catalog are translated. Keep the
// original nodes so React can continue reconciling an open tool workspace.
export function localizeUi(root: HTMLElement, messages: Messages) {
  const textNodes = new WeakMap<Text, Translation>();
  const attributes = new WeakMap<Element, Map<string, Translation>>();

  function translate(current: string, previous?: Translation) {
    const source = previous?.localized === current ? previous.source : current;
    return { source, localized: translateLabel(messages, source) };
  }

  function visitText(node: Text) {
    if (!node.parentElement || node.parentElement.closest(EXCLUDED + ", textarea")) return;
    const translation = translate(node.data, textNodes.get(node));
    if (translation.localized === translation.source) textNodes.delete(node);
    else textNodes.set(node, translation);
    if (node.data !== translation.localized) node.data = translation.localized;
  }

  function visitAttribute(element: Element, name: string) {
    const current = element.getAttribute(name);
    if (current === null || element.closest(EXCLUDED)) return;
    const existing = attributes.get(element);
    const translation = translate(current, existing?.get(name));
    if (translation.localized === translation.source) existing?.delete(name);
    else {
      const labels = existing ?? new Map<string, Translation>();
      labels.set(name, translation);
      attributes.set(element, labels);
    }
    if (current !== translation.localized) element.setAttribute(name, translation.localized);
  }

  function visit(node: Node) {
    if (node instanceof Text) {
      visitText(node);
      return;
    }
    if (!(node instanceof Element) || node.closest(EXCLUDED)) return;
    for (const name of LABEL_ATTRIBUTES) visitAttribute(node, name);
    for (const child of node.childNodes) visit(child);
  }

  visit(root);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (!root.contains(record.target)) continue;
      if (record.type === "attributes" && record.target instanceof Element && record.attributeName) {
        visitAttribute(record.target, record.attributeName);
      } else if (record.type === "characterData" && record.target instanceof Text) {
        visitText(record.target);
      } else {
        for (const node of record.addedNodes) if (root.contains(node)) visit(node);
      }
    }
  });
  observer.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...LABEL_ATTRIBUTES],
  });

  return () => {
    observer.disconnect();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node instanceof Text) {
        const entry = textNodes.get(node);
        if (entry && node.data === entry.localized) node.data = entry.source;
      } else if (node instanceof Element) {
        for (const [name, entry] of attributes.get(node) ?? []) {
          if (node.getAttribute(name) === entry.localized) node.setAttribute(name, entry.source);
        }
      }
    }
  };
}
