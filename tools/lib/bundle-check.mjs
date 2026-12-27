import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const MIB = 1024 * 1024;
const KIB = 1024;
export const mb = (bytes) => (bytes / MIB).toFixed(2);
export const kb = (bytes) => (bytes / KIB).toFixed(0);

const NAME_OK = /^[A-Za-z0-9_\-.]+$/;
const ABSOLUTE_REF = /\b(?:src|href)=["'](?:\/(?!\/)[^"']*|https?:\/\/[^"']*)/g;

export function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else
      out.push({
        path: relative(dir, join(dir, entry.name)),
        abs: full,
        size: statSync(full).size,
      });
  }
  return out;
}

function checkHtml(html, sdk) {
  const errors = [];
  const sdkAt = html.search(sdk.pattern);
  const moduleAt = html.search(/<script[^>]+type=["']module["']/);
  if (sdkAt < 0) errors.push(`index.html does not load the ${sdk.label} script`);
  else if (moduleAt >= 0 && moduleAt < sdkAt)
    errors.push(`The ${sdk.label} script must come before game code`);
  const absolute = (html.match(ABSOLUTE_REF) ?? []).filter((m) => !m.includes(sdk.host));
  if (absolute.length > 0) errors.push(`index.html uses absolute paths: ${absolute.join(', ')}`);
  return errors;
}

function checkFile(f, rules, out) {
  const { limits } = rules;
  const bad = f.path.split(/[\\/]/).find((part) => !NAME_OK.test(part));
  if (rules.strictNames && bad)
    out.errors.push(`File name "${bad}" has characters outside A-Z a-z 0-9 _ - .`);
  if (limits.fileMust && f.size >= limits.fileMust)
    out.errors.push(`${f.path} is ${mb(f.size)} MiB (over the file limit)`);
  else if (limits.fileShould && f.size > limits.fileShould) {
    out.warnings.push(`${f.path} is ${kb(f.size)} KiB (recommended < ${kb(limits.fileShould)})`);
  }
}

function checkTotals(files, total, limits, out) {
  if (limits.files && files.length > limits.files)
    out.errors.push(`${files.length} files (max ${limits.files})`);
  if (limits.totalMust && total >= limits.totalMust)
    out.errors.push(`Total size ${mb(total)} MiB (max ${mb(limits.totalMust)})`);
  // Everything a plain web game loads before it is interactive counts as initial load.
  if (limits.initialMust && total >= limits.initialMust)
    out.errors.push(`Initial load ${mb(total)} MiB (max ${mb(limits.initialMust)})`);
  else if (limits.initialShould && total > limits.initialShould) {
    out.warnings.push(`Initial load ${mb(total)} MiB (recommended < ${mb(limits.initialShould)})`);
  }
}

function checkRequired(rules, files, texts, out) {
  for (const req of rules.requiredFiles) {
    if (!files.some((f) => f.path === req.path))
      out.errors.push(`${req.path} is missing at the bundle root`);
    else {
      const problem = req.validate(texts[req.path] ?? '');
      if (problem) out.errors.push(`${req.path} ${problem}`);
    }
  }
}

/**
 * Check a built bundle against one platform's `rules` (see platforms.mjs). `files` is
 * [{ path, size }] relative to the bundle root, `indexHtml` the text of index.html and `texts`
 * maps required file paths to their contents. Returns { errors, warnings, totalBytes }.
 */
export function checkBundle(files, indexHtml, rules, texts = {}) {
  const out = { errors: checkHtml(indexHtml, rules.sdk), warnings: [] };
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (!files.some((f) => f.path === 'index.html'))
    out.errors.push('index.html is missing at the bundle root');
  checkTotals(files, total, rules.limits, out);
  checkRequired(rules, files, texts, out);
  for (const f of files) checkFile(f, rules, out);
  return { ...out, totalBytes: total };
}

const readText = (dir, path) => {
  try {
    return readFileSync(join(dir, path), 'utf8');
  } catch {
    return '';
  }
};

export function checkBundleDir(dir, rules) {
  const files = listFiles(dir);
  const texts = Object.fromEntries(rules.requiredFiles.map((r) => [r.path, readText(dir, r.path)]));
  return { files, ...checkBundle(files, readText(dir, 'index.html'), rules, texts) };
}
