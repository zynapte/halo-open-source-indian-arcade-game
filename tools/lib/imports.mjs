const STATEMENT =
  /(?:^|[\n;])\s*(import|export)\s+(type\s+)?(?:[\s\S]*?\sfrom\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

/** Every module specifier a source file imports, with its line and whether it is `import type`. */
export function extractImports(source) {
  const found = [];
  for (const match of source.matchAll(STATEMENT)) {
    const specifier = match[3] ?? match[4] ?? match[5];
    if (!specifier) continue;
    const line = source.slice(0, match.index + match[0].length).split('\n').length;
    found.push({ specifier, line, typeOnly: Boolean(match[2]) });
  }
  return found;
}
