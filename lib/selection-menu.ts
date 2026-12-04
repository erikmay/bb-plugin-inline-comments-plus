import { CITE_LABEL } from "./cite-selection";
import { QUOTE_MASK, maskIcon } from "./icons";

// bb's selection menu on agent replies also offers Add to chat and every other
// plugin's selection action. Where Cite is offered, the menu keeps only Cite,
// so a selection has one obvious next step, and shows its key. bb draws the
// menu, so its items are hidden here; if bb changes the menu's markup nothing
// matches and the menu stays as bb draws it.
const MENU_SELECTOR = '[role="group"][aria-label="Selection actions"]';
const HIDDEN = "data-inline-comments-hidden";
const CITE = "data-inline-comments-cite";

const STYLE = `
  [${HIDDEN}] { display: none !important; }
  [${CITE}] > span[aria-hidden="true"] { display: none !important; }
  ${MENU_SELECTOR}:has([${CITE}]) {
    border-radius: 9999px !important;
    padding: 2px !important;
  }
  [${CITE}] button {
    align-items: center;
    gap: 6px;
    border-radius: 9999px;
    padding: 4px 6px 4px 10px;
    font-size: 13px;
    font-weight: 500;
  }
  [${CITE}] button > svg { display: none; }
  [${CITE}] button::before { ${maskIcon(QUOTE_MASK, 14)} }
  @media not (pointer: coarse) {
    [${CITE}] button::after {
      content: "C";
      display: inline-grid;
      place-items: center;
      min-width: 16px;
      height: 16px;
      padding: 0 3px;
      border-radius: 4px;
      border: 1px solid var(--border);
      color: var(--muted-foreground);
      font: 500 10px/1 ui-sans-serif, system-ui, sans-serif;
    }
  }
  @media (pointer: coarse) {
    [${CITE}] button { padding-right: 12px; }
  }
`;

function isCite(button: HTMLButtonElement) {
  return button.textContent?.trim() === CITE_LABEL;
}

function trim(menu: Element) {
  const cite = [...menu.querySelectorAll("button")].find(isCite);
  if (!cite) return;
  for (const item of menu.children) {
    if (item.contains(cite)) item.setAttribute(CITE, "");
    else if (!item.hasAttribute(HIDDEN)) item.setAttribute(HIDDEN, "");
  }
}

export function mountSelectionMenu() {
  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.appendChild(style);

  const scan = () => {
    for (const menu of document.querySelectorAll(MENU_SELECTOR)) trim(menu);
  };
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
  scan();

  return () => {
    observer.disconnect();
    style.remove();
    for (const el of document.querySelectorAll(`[${HIDDEN}], [${CITE}]`)) {
      el.removeAttribute(HIDDEN);
      el.removeAttribute(CITE);
    }
  };
}
