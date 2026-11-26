export const workspaceRoutes = [
  "home",
  "start",
  "compare",
  "lab",
  "lotions",
  "balms",
  "scents",
  "ingredients",
  "library",
  "production",
  "experiments",
  "practice",
  "glossary",
  "audit",
  "sources",
] as const;

export type WorkspaceRoute = (typeof workspaceRoutes)[number];
/** Screen slugs are independent of material IDs and formula-library detail links. */
export const workspaceScreens = {
  scents: {
    planner: "scent-planner",
  },
  ingredients: {
    library: "ingredient-library",
    comparison: "ingredient-comparison",
    workbench: "ingredient-workbench",
  },
  lotions: {
    recipes: "lotion-recipes",
    calculator: "lotion-calculator",
    comparison: "lotion-comparison",
    observations: "lotion-observation-panel",
    research: "lotion-evidence",
  },
  balms: {
    recipes: "balm-recipes",
    calculator: "balm-calculator",
    comparison: "balm-comparison",
    observations: "balm-observation-panel",
    research: "balm-evidence",
  },
  production: {
    batches: "production-batches",
    overview: "production-overview",
    plan: "production-recipe",
    weighing: "production-weigh",
    fragrance: "production-fragrance",
    costs: "production-costs",
    process: "production-process",
    files: "production-files",
  },
  experiments: {
    design: "experiment-design",
    recipes: "experiment-compositions",
    materials: "experiment-budget-panel",
    order: "experiment-run-panel",
    results: "experiment-result-panel",
    files: "experiment-files",
  },
  practice: {
    production: "practice-production",
    ingredients: "practice-ingredients",
    comparisons: "practice-comparisons",
    scents: "practice-scents",
    calculations: "practice-calculations",
  },
  library: {
    formulas: "library-collection",
    detail: "library-detail",
    files: "library-files",
  },
} as const;

const screenEntries = Object.entries(workspaceScreens).flatMap(([route, screens]) =>
  Object.entries(screens).map(([slug, target]) => ({ path: `${route}/${slug}`, target })),
);
export type WorkspacePositions = Partial<Record<string, number>>;

export function screenPath(target: string) {
  return screenEntries.find((entry) => entry.target === target)?.path ?? null;
}

/** Unknown details open the default screen without treating them as screen names. */
export function navigationKey(hash: string) {
  hash = canonicalWorkspaceHash(hash);
  const route = workspaceRoute(hash),
    path = hash.replace(/^#/, "");
  const screen = route === "production" ? path.split("/").slice(0, 2).join("/") : path;
  if (
    route === "library" &&
    path.includes("/") &&
    !screenEntries.some((entry) => entry.path === path)
  )
    return "library/detail";
  return (
    screenEntries.find((entry) => entry.path === screen)?.path ??
    screenEntries.find((entry) => entry.path.startsWith(`${route}/`))?.path ??
    route
  );
}

/** Record addresses identify browser-local data, never a shared or remotely stored batch. */
export function productionRecordId(hash: string): string | null {
  const [route, slug, id, extra] = hash.replace(/^#/, "").split("/");
  return route === "production" &&
    slug !== "batches" &&
    screenEntries.some((entry) => entry.path === `${route}/${slug}`) &&
    id !== undefined &&
    extra === undefined &&
    /^[-a-zA-Z0-9_]{1,80}$/.test(id)
    ? id
    : null;
}

export function workspaceRoute(hash: string): WorkspaceRoute {
  const name = canonicalWorkspaceHash(hash).replace(/^#/, "").split("/")[0];
  return workspaceRoutes.find((route) => route === name) ?? "home";
}

/** Previously published scent reading links follow the material into the research area. */
export function canonicalWorkspaceHash(hash: string) {
  return ["scents/ideas", "scents/testing"].includes(hash.replace(/^#/, ""))
    ? "#practice/scents"
    : hash;
}

/** Browsing positions are optional preferences, never part of a research backup. */
export function parseWorkspacePositions(value: unknown): WorkspacePositions | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = value as Record<string, unknown>;
  return Object.fromEntries(
    [...workspaceRoutes, ...screenEntries.map((entry) => entry.path)].flatMap((route) => {
      const top = entries[route];
      return typeof top === "number" && Number.isFinite(top) && top >= 0 && top <= 10_000_000
        ? [[route, top]]
        : [];
    }),
  );
}
