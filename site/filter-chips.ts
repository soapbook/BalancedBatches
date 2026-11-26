/** Keep active browsing constraints visible and let each be removed independently. */
export function initFilterChips(
  root: HTMLElement,
  filters: {
    control: HTMLInputElement | HTMLSelectElement;
    label: string;
    reset: string;
  }[],
  onChange: () => void,
) {
  root.classList.add("filter-chips");
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", "Active filters");
  return function render() {
    root.replaceChildren();
    for (const { control, label, reset } of filters) {
      if (control.value.trim() === reset) continue;
      const value =
        control instanceof HTMLSelectElement
          ? (control.selectedOptions[0]?.textContent ?? control.value)
          : control.value.trim();
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip";
      button.setAttribute("aria-label", `Remove filter: ${label}: ${value}`);
      const text = document.createElement("span");
      text.textContent = `${label}: ${value}`;
      const remove = document.createElement("span");
      remove.textContent = "×";
      remove.setAttribute("aria-hidden", "true");
      button.append(text, remove);
      button.addEventListener("click", () => {
        control.value = reset;
        onChange();
        // Advanced filters can be folded away while their chips remain visible.
        for (let parent = control.parentElement; parent; parent = parent.parentElement) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
        }
        control.focus({ preventScroll: true });
      });
      root.append(button);
    }
    root.hidden = root.childElementCount === 0;
  };
}
