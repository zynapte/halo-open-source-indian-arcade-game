import { statSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB budget per NF-4

const target = process.argv[2];
if (!target || !existsSync(target)) {
  console.log(`Checking build size: no artifact specified or file does not exist: ${target}`);
  process.exit(0);
}

const size = statSync(resolve(target)).size;
const sizeMb = (size / (1024 * 1024)).toFixed(2);

console.log(`Artifact size: ${sizeMb} MB (Budget: 25.00 MB)`);

if (size > MAX_BYTES) {
  console.error(`Error: Build size exceeded budget: ${sizeMb} MB > 25 MB`);
  process.exit(1);
} else {
  console.log('Build size check passed!');
}
