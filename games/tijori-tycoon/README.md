# @games/tijori-tycoon

Tijori Tycoon: you run a small-town bank's loan desk. Read each applicant's file, then approve or reject the loan before the clock runs out.

## Rules

- Every applicant shows income, credit score, existing debt, years in the job, the loan asked and the purpose. A fraud flag means the papers do not match.
- Approved loans earn 18% when repaid and lose 60% of the amount when the borrower defaults. Rejecting costs nothing.
- Good calls (the right choice on the odds, not just the lucky outcome) score points and build a streak.
- The shift ends after 24 applicants, or sooner if the vault runs dry.
- Daily mode deals the same applicants to everyone today.

## Scripts

- `pnpm typecheck`: Run TypeScript type checking
- `pnpm test`: Run unit tests
