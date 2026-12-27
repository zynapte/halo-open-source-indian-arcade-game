import type { Rect } from '@halo/game-utils';
import { CONFIG, JOBS, PURPOSES } from '../config';
import type { Applicant } from '../logic/types';
import { label, panel } from './kit';

type Ctx = CanvasRenderingContext2D;
const C = CONFIG.colors;

interface Row {
  name: string;
  value: string;
  color: string;
}

/** Colour each fact by how worrying it is, so a careful player can read the risk at a glance. */
export function rowsFor(a: Applicant): Row[] {
  const scoreColor = a.score >= 700 ? C.good : a.score >= 550 ? C.gold : C.bad;
  const debtColor = a.debt <= 30 ? C.good : a.debt <= 45 ? C.gold : C.bad;
  const asks = a.amount / (a.income * 12);
  const askColor = asks <= 0.5 ? C.good : asks <= 0.9 ? C.gold : C.bad;
  return [
    { name: 'Monthly income', value: `${a.income}k`, color: C.text },
    { name: 'Credit score', value: String(a.score), color: scoreColor },
    { name: 'Existing debt', value: `${a.debt}% of income`, color: debtColor },
    { name: 'Years in the job', value: String(a.years), color: a.years >= 3 ? C.text : C.gold },
    { name: 'Loan asked', value: `${a.amount}k`, color: askColor },
    { name: 'Purpose', value: PURPOSES[a.purpose] ?? '', color: C.text },
  ];
}

/** The applicant's file: name and job on top, then one row per fact, then the fraud flag if the papers do not match. */
export function drawFile(g: Ctx, card: Rect, a: Applicant): void {
  panel(g, card, C.panel);
  label(g, a.name, { x: card.x + 18, y: card.y + 30 }, { font: '800 22px', color: C.text });
  label(
    g,
    JOBS[a.job]?.name ?? '',
    { x: card.x + 18, y: card.y + 54 },
    { font: '600 14px', color: C.muted },
  );
  const rows = rowsFor(a);
  const top = card.y + 84;
  const step = Math.min(44, (card.h - 84 - (a.fraud ? 52 : 12)) / rows.length);
  rows.forEach((row, i) => {
    const y = top + i * step + step / 2;
    label(g, row.name, { x: card.x + 18, y }, { font: '600 14px', color: C.muted });
    label(
      g,
      row.value,
      { x: card.x + card.w - 18, y },
      { font: '800 17px', color: row.color, align: 'right' },
    );
  });
  if (!a.fraud) return;
  const flag: Rect = { x: card.x + 14, y: card.y + card.h - 48, w: card.w - 28, h: 34 };
  panel(g, flag, 'rgba(255,85,119,0.2)', 10);
  label(
    g,
    'Papers do not match',
    { x: flag.x + flag.w / 2, y: flag.y + flag.h / 2 },
    { font: '800 15px', color: C.bad, align: 'center' },
  );
}
