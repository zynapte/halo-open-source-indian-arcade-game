import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const ALLOWED = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MPL-2.0',
  'Zlib',
  'Unlicense',
  'CC0-1.0',
  '0BSD',
  'OFL-1.1',
  'CC-BY-4.0',
  'BlueOak-1.0.0',
  'Python-2.0',
]);

/** Run a command; a non-zero exit fails the whole script (no silent passes). */
function run(label, command, cwd = process.cwd()) {
  console.log(label);
  try {
    execSync(command, { cwd, stdio: 'inherit' });
  } catch {
    console.error(`Licence check failed: ${label}`);
    process.exit(1);
  }
}

/** A licence expression passes when every AND part is allowed (an OR needs just one allowed). */
function isAllowed(expression) {
  const cleaned = expression.replace(/[()]/g, '');
  if (cleaned.includes(' OR ')) {
    return cleaned.split(' OR ').some((part) => ALLOWED.has(part.trim()));
  }
  return cleaned.split(' AND ').every((part) => ALLOWED.has(part.trim()));
}

function checkNpmLicences() {
  console.log('2. npm production dependency licences (pnpm licenses)');
  const raw = execSync('pnpm licenses list --prod --json', {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  const bad = Object.entries(JSON.parse(raw)).filter(([licence]) => !isAllowed(licence));
  if (bad.length === 0) return;
  for (const [licence, packages] of bad) {
    console.error(`Disallowed licence ${licence}: ${packages.map((p) => p.name).join(', ')}`);
  }
  process.exit(1);
}

run(
  '1. Rust crate licences (cargo deny)',
  'cargo deny check licenses',
  resolve(process.cwd(), 'src-tauri'),
);
checkNpmLicences();
console.log('Licence checks passed.');
