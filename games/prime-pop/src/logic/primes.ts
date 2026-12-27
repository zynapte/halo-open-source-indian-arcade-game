/** Trial division by 6k±1; fast enough for any sum on this board. */
export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

export function findNearestPrimes(n: number): { lower: number | null; higher: number } {
  let lower: number | null = null;
  for (let i = n - 1; i >= 2 && lower === null; i--) if (isPrime(i)) lower = i;
  let higher = n + 1;
  while (!isPrime(higher)) higher++;
  return { lower, higher };
}

/** Bigger primes are worth more per tile. */
export function getPrimeMultiplier(prime: number): number {
  if (prime <= 7) return 1;
  if (prime <= 19) return 1.5;
  if (prime <= 31) return 2;
  if (prime <= 47) return 3;
  return 5;
}

const COMBO_STEP = 0.25;

export function calculateScore(prime: number, tileCount: number, combo: number): number {
  const base = prime * tileCount * getPrimeMultiplier(prime);
  return Math.round(base * (1 + (combo - 1) * COMBO_STEP));
}
