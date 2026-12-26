import { toolName } from "./home-model.ts";
import { navigationKey, workspaceScreens } from "./navigation-model.ts";

export interface ToolDestination {
  path: string;
  title: string;
  group: string;
  target?: string;
}

// Use the same names as Recent tools, with tab labels for file and research screens.
const screenLabels: Record<string, string> = {
  "library/files": "Backup & import",
  "production/files": "Batch files",
  "production/weighing": "Weigh ingredients",
  "production/process": "Making notes & fills",
  "experiments/files": "Comparison files",
  "experiments/recipes": "Test recipes",
  "experiments/order": "Run sheet",
  "lotions/research": "Lotion findings",
  "balms/research": "Balm findings",
  "practice/ingredients": "Ingredient origins",
  "practice/comparisons": "Comparisons & weighing",
  "practice/scents": "Scent formulation",
  "practice/calculations": "Calculation notes",
};

const taskWords: Record<string, string> = {
  "library/files": "workspace backups restore export",
  "production/weighing": "scale weights supplier lots",
  "production/costs": "prices",
  "production/files": "download print csv json",
  "experiments/files": "download csv json",
  "ingredients/comparison": "side-by-side",
  "practice/calculations": "calculations",
};

const screens = Object.entries(workspaceScreens).flatMap(([route, sections]) =>
  Object.entries(sections).flatMap(([slug, target]) => {
    const path = `${route}/${slug}`;
    const title = screenLabels[path] ?? toolName(path);
    // The first tab already has a sidebar link. A version detail needs a selected formula.
    if (!title || path === "library/detail" || path === navigationKey(route)) return [];
    return [{ path, title, target, route }];
  }),
);

/** Search worksheets without mounting their tools or reading saved work. */
export function findTools(tools: ToolDestination[], query: string): ToolDestination[] {
  const words = query.trim().toLowerCase().split(/\s+/);
  if (!words[0]) return tools;
  const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  const pages: ToolDestination[] = [];
  const worksheets: ToolDestination[] = [];
  for (const tool of tools) {
    const main = `${tool.title} ${tool.group} ${toolName(navigationKey(tool.path)) ?? ""}`;
    if (matches(main)) {
      pages.push(tool);
      continue;
    }
    for (const screen of screens) {
      if (screen.route !== tool.path) continue;
      const { path, title, target } = screen;
      const text = `${title} ${toolName(path) ?? ""} ${tool.title} ${taskWords[path] ?? ""}`;
      if (matches(text)) worksheets.push({ path, title, target, group: tool.title });
    }
  }
  // Pressing Enter on a sidebar name should still open that page first.
  return [...pages, ...worksheets];
}
