import { currentLocale } from '../i18n';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const MONTH_MS = 30 * DAY_MS;

const UNITS: [number, Intl.NumberFormatOptions['unit']][] = [
  [MONTH_MS, 'month'],
  [WEEK_MS, 'week'],
  [DAY_MS, 'day'],
  [HOUR_MS, 'hour'],
  [MINUTE_MS, 'minute'],
];

/** "30 minutes", "3 hours", "1 week" in the player's language (the biggest unit that divides evenly). */
export function formatDuration(ms: number): string {
  const [size, unit] = UNITS.find(([s]) => ms >= s && ms % s === 0) ?? UNITS[UNITS.length - 1]!;
  try {
    return new Intl.NumberFormat(currentLocale(), {
      style: 'unit',
      unit,
      unitDisplay: 'long',
    }).format(Math.round(ms / size));
  } catch {
    return `${Math.round(ms / size)} ${unit}`;
  }
}

/** A short countdown for time left: "2d 4h", "3h 10m", "12m". */
export function formatLeft(ms: number): string {
  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / HOUR_MS);
  const minutes = Math.ceil((ms % HOUR_MS) / MINUTE_MS);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}
