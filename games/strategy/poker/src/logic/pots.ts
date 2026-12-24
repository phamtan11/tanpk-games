/**
 * The main pot and side pots, and how a pot is shared (docs/poker-concept.md, The table).
 */

export interface Pot {
  readonly amount: number;
  /** Seats that can win it: still in the hand, and in for at least its level. */
  readonly eligible: readonly number[];
  /** Seats whose chips are in it, folded or not. */
  readonly contributors: readonly number[];
}

/**
 * Splits what each seat put in this hand into pots. Each all-in caps a pot at what that player
 * could match. The first pot is the main pot. A pot with one eligible seat is an uncalled bet
 * coming back, or chips no one else could match.
 */
export function pots(totals: readonly number[], folded: readonly boolean[]): Pot[] {
  const live = totals.map((_, i) => i).filter((i) => !folded[i]);
  const levels = [...new Set(live.map((i) => totals[i]!))]
    .filter((l) => l > 0)
    .sort((a, b) => a - b);
  const out: Pot[] = [];
  let below = 0;
  for (const level of levels) {
    let amount = 0;
    const contributors: number[] = [];
    totals.forEach((total, i) => {
      const part = Math.min(total, level) - Math.min(total, below);
      if (part > 0) {
        amount += part;
        contributors.push(i);
      }
    });
    out.push({ amount, eligible: live.filter((i) => totals[i]! >= level), contributors });
    below = level;
  }
  // A folded seat can't have put in more than every seat still in, but if it ever did, its
  // extra chips join the last pot rather than vanish.
  const counted = out.reduce((sum, p) => sum + p.amount, 0);
  const total = totals.reduce((sum, t) => sum + t, 0);
  const last = out[out.length - 1];
  if (!last && total > 0) {
    const contributors = totals.map((t, i) => (t > 0 ? i : -1)).filter((i) => i >= 0);
    return [{ amount: total, eligible: live, contributors }];
  }
  if (last && total > counted) {
    const extra = totals.map((t, i) => (t > below ? i : -1)).filter((i) => i >= 0);
    out[out.length - 1] = {
      ...last,
      amount: last.amount + total - counted,
      contributors: [...new Set([...last.contributors, ...extra])].sort((a, b) => a - b),
    };
  }
  return out;
}

/**
 * Shares `amount` among `winners`. Odd chips go one at a time to the winners in seat order,
 * starting left of the button. Returns each winner's share, in the order given.
 */
export function share(
  amount: number,
  winners: readonly number[],
  button: number,
  seatCount: number,
): number[] {
  if (winners.length === 0) return [];
  const base = Math.floor(amount / winners.length);
  let odd = amount - base * winners.length;
  const fromButton = (seat: number) => (seat - button - 1 + seatCount) % seatCount;
  const order = [...winners].sort((a, b) => fromButton(a) - fromButton(b));
  const extra = new Map<number, number>();
  for (const seat of order) {
    if (odd === 0) break;
    extra.set(seat, 1);
    odd--;
  }
  return winners.map((seat) => base + (extra.get(seat) ?? 0));
}
