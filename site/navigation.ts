import { element, required } from "./dom.ts";
import {
  parseWorkspacePositions,
  navigationKey,
  screenPath,
  workspaceRoute,
  productionRecordId,
  type WorkspacePositions,
} from "./navigation-model.ts";
import { readTabState, tabStateKey, tabStorage, writeTabState } from "./tab-state.ts";

let requestedFocus: HTMLElement | null = null;

export function scrollToSection(target: HTMLElement) {
  target.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    block: "start",
  });
}

/** Let each workspace keep its place; explicit research links still reveal their destination. */
export function initWorkspaceNavigation({
  showView,
  focusDetail,
  onNavigate,
}: {
  showView: () => HTMLElement;
  focusDetail: () => void;
  onNavigate: () => void;
}) {
  const storage = tabStorage(),
    key = tabStateKey("scroll-positions");
  const positions = readTabState<WorkspacePositions>(storage, key, {}, parseWorkspacePositions);
  history.scrollRestoration = "manual";
  showView();
  let current = navigationKey(location.hash);
  let currentRecord = productionRecordId(location.hash);
  const remember = () => {
    positions[current] = Math.max(0, window.scrollY);
  };
  const persist = () => writeTabState(storage, key, positions);
  // Restore after the initial view renders, including a reload of an unfinished draft.
  const initialFrame = requestAnimationFrame(() => {
    // A requested detail takes priority, including views with their own reveal callback.
    if (!location.hash.slice(1).split("/")[1] || screenPathForHash())
      window.scrollTo({ top: positions[current] ?? 0, behavior: "instant" });
    focusDetail();
  });
  window.addEventListener("hashchange", () => {
    cancelAnimationFrame(initialFrame);
    const navigationSelect = document.activeElement?.closest<HTMLElement>(
      ".screen-select select, .workspace-select select",
    );
    remember();
    onNavigate();
    const destination = showView();
    const next = navigationKey(location.hash);
    const nextRecord = productionRecordId(location.hash);
    const recordChanged = nextRecord !== null && nextRecord !== currentRecord;
    const changed = next !== current || recordChanged;
    current = next;
    currentRecord = nextRecord;
    if (changed) {
      const heading =
        destination.querySelector<HTMLElement>(".tool-screen:not([hidden]) h2") ??
        destination.querySelector<HTMLElement>("h1");
      if (heading && !navigationSelect) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      window.scrollTo({ top: recordChanged ? 0 : (positions[current] ?? 0), behavior: "instant" });
    }
    if (requestedFocus?.isConnected && destination.contains(requestedFocus)) {
      requestedFocus.focus({ preventScroll: true });
      requestedFocus.scrollIntoView({ block: "center", behavior: "instant" });
    }
    requestedFocus = null;
    focusDetail();
    persist();
  });
  window.addEventListener("scroll", remember, { passive: true });
  window.addEventListener("pagehide", () => {
    remember();
    persist();
  });
}

/** Each destination is a screen; sibling content between its heading and the next belongs to it. */
export function screenNavigation(label: string, sections: readonly (readonly [string, string])[]) {
  return `<nav class="page-screens" aria-label="${label}"><label class="field screen-select">Screen<select>${sections.map(([id, title]) => `<option value="#${required(screenPath(id))}">${title}</option>`).join("")}</select></label><div class="screen-links">${sections.map(([id, title]) => `<a href="#${required(screenPath(id))}" data-screen-target="${id}">${title}</a>`).join("")}</div></nav>`;
}

function screenPathForHash() {
  const path = location.hash.slice(1);
  return [...document.querySelectorAll<HTMLAnchorElement>(".page-screens a")].some(
    (link) => link.hash.slice(1) === path,
  );
}

/** Keep controls mounted so changing screens never discards values or event listeners. */
export function updateScreenNavigation(root: HTMLElement) {
  for (const nav of root.querySelectorAll<HTMLElement>(".page-screens")) {
    const links = [...nav.querySelectorAll<HTMLAnchorElement>("a[data-screen-target]")];
    if (!nav.dataset.prepared) {
      const targets = links.map((link) => element(required(link.dataset.screenTarget)));
      if (targets.some((target) => target.parentElement !== targets[0]?.parentElement))
        throw new Error("Screen content boundaries must be siblings.");
      for (const [index, target] of targets.entries()) {
        const wrapper = document.createElement("section");
        wrapper.className = "tool-screen";
        wrapper.dataset.screenTarget = target.id;
        wrapper.setAttribute("aria-label", required(links[index].textContent));
        const end = targets[index + 1];
        target.before(wrapper);
        let node: ChildNode | null = target;
        while (node && node !== end) {
          const next: ChildNode | null = node.nextSibling;
          // The dedicated printable record is independent of the selected screen.
          if (node instanceof HTMLElement && node.classList.contains("print-only")) break;
          wrapper.append(node);
          node = next;
        }
      }
      nav.dataset.prepared = "true";
    }
    const available = links.filter((link) => {
      const enabled = !element(required(link.dataset.screenTarget)).hidden;
      link.hidden = !enabled;
      return enabled;
    });
    const active =
      available.find((link) => navigationKey(link.hash) === navigationKey(location.hash)) ??
      available[0];
    const select = required(nav.querySelector<HTMLSelectElement>("select"));
    for (const option of select.options) {
      option.disabled = !available.some((link) => link.hash === option.value);
      option.hidden = option.disabled;
    }
    select.value = active?.hash ?? "";
    for (const link of links) {
      const selected = link === active;
      if (selected) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
      const target = element(required(link.dataset.screenTarget));
      const wrapper = required(target.closest<HTMLElement>(".tool-screen"));
      wrapper.hidden = !selected;
      if (selected && target instanceof HTMLDetailsElement) target.open = true;
    }
  }
}

export function openScreen(targetId: string) {
  const previous = location.hash;
  const path = required(screenPath(targetId));
  const root = element("view-" + workspaceRoute(`#${path}`));
  const link = [...root.querySelectorAll<HTMLAnchorElement>(".page-screens a")].find(
    (candidate) => candidate.dataset.screenTarget === targetId,
  );
  location.hash = link?.hash ?? path;
  updateScreenNavigation(root);
  return location.hash !== previous;
}

/** Validation can reveal an invalid field even when it belongs to another screen. */
export function revealScreen(control: HTMLElement) {
  const screen = control.closest<HTMLElement>(".tool-screen");
  if (screen?.dataset.screenTarget) {
    if (openScreen(screen.dataset.screenTarget)) requestedFocus = control;
  }
}

export function centerWorkspaceNavigation() {
  const nav = required(document.querySelector<HTMLElement>(".sidebar nav"));
  const active = nav.querySelector<HTMLElement>("a.active");
  element<HTMLSelectElement>("workspace-select").value = active?.getAttribute("href") ?? "#home";
  if (active && nav.scrollWidth > nav.clientWidth) {
    const offset =
      active.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    nav.scrollLeft = offset - (nav.clientWidth - active.offsetWidth) / 2;
  }
  if (active && nav.scrollHeight > nav.clientHeight) {
    const item = active.getBoundingClientRect(),
      bounds = nav.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom)
      nav.scrollTop += item.top - bounds.top - (nav.clientHeight - item.height) / 2;
  }
}

export function initScreenNavigation() {
  const workspaceSelect = element<HTMLSelectElement>("workspace-select");
  workspaceSelect.replaceChildren(
    ...[...document.querySelectorAll<HTMLElement>(".sidebar .nav-group")].map((section) => {
      const group = document.createElement("optgroup");
      group.label = required(section.dataset.navGroup);
      group.append(
        ...[...section.querySelectorAll<HTMLAnchorElement>("a")].map(
          (link) => new Option(required(link.textContent).trim().replace(/\s+/g, " "), link.hash),
        ),
      );
      return group;
    }),
  );
  workspaceSelect.addEventListener("change", () => {
    location.hash = workspaceSelect.value;
  });
  document.addEventListener("change", (event) => {
    const select = event.target;
    if (select instanceof HTMLSelectElement && select.closest(".screen-select"))
      location.hash = select.value;
  });
  document.addEventListener("focusin", (event) => {
    const control = event.target;
    if (!(control instanceof HTMLElement)) return;
    const scroll = control.closest<HTMLElement>(".weighing-scroll");
    const cell = control.closest<HTMLElement>("td");
    const pinned = cell?.parentElement?.firstElementChild;
    if (!scroll || !(pinned instanceof HTMLElement) || cell === pinned) return;
    requestAnimationFrame(() => {
      if (
        !control.isConnected ||
        document.activeElement !== control ||
        getComputedStyle(pinned).position !== "sticky"
      )
        return;
      const left = pinned.getBoundingClientRect().right + 6;
      const right = scroll.getBoundingClientRect().right - 6;
      const bounds = control.getBoundingClientRect();
      const desired =
        bounds.left < left
          ? left
          : bounds.right > right
            ? Math.max(left, right - bounds.width)
            : bounds.left;
      scroll.scrollLeft += bounds.left - desired;
    });
  });
  new ResizeObserver(centerWorkspaceNavigation).observe(
    required(document.querySelector(".sidebar nav")),
  );
}
