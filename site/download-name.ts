/** Use portable, readable names without carrying paths or control characters into downloads. */
export function downloadName(
  kind: string,
  identity: readonly (string | null | undefined)[],
  extension: "csv" | "json",
) {
  const slug = (value: string) =>
    value
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
      .replace(/^-+|-+$/g, "");
  const parts = [
    slug(kind) || "cosmetics",
    ...identity.map((value) => slug(value ?? "")).filter(Boolean),
  ];
  const encoder = new TextEncoder();
  let stem = "",
    bytes = 0;
  for (const character of parts.join("-")) {
    const size = encoder.encode(character).length;
    if (bytes + size > 150) break;
    stem += character;
    bytes += size;
  }
  stem = stem.replace(/-+$/g, "");
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) stem = "cosmetics-" + stem;
  return `${stem}.${extension}`;
}
