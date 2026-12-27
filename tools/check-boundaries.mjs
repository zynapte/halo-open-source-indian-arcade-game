import { checkTree } from './lib/scan.mjs';

console.log('Checking architecture boundaries...');
const { violations, scanned } = checkTree(process.cwd());

if (violations.length > 0) {
  violations.forEach((line) => console.error(`Boundary violation: ${line}`));
  console.error(`\nFailed with ${violations.length} boundary violation(s).`);
  process.exit(1);
}
console.log(`All boundary checks passed (${scanned} files scanned).`);
