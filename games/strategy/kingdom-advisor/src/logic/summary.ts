/**
 * What the Chronicle shows at the end of a year and at the end of the reign: which advice held
 * up, whose advice was followed, the principle behind it, and the reign's title.
 */
import { ADVISORS, PRINCIPLES, TITLES } from '../content/index.ts';
import type { AdvisorId, Domain, PrincipleId, Title, TitleId } from '../content/types.ts';
import { eventById, SEASONS, type Decision, type ReignState } from './reign.ts';
import { seasonName, yearOf } from './season.ts';
import type { Verdict } from './verdict.ts';

export interface Tally {
  right: number;
  mixed: number;
  wrong: number;
}
const emptyTally = (): Tally => ({ right: 0, mixed: 0, wrong: 0 });
export const heldOf = (t: Tally) => t.right + t.mixed + t.wrong;

/** Decisions whose facts are known. */
export const resolved = (state: ReignState) => state.decisions.filter((d) => d.fact !== undefined);

/** How each advisor's advice turned out, over some decisions. */
export function advisorTallies(decisions: readonly Decision[]): Record<AdvisorId, Tally> {
  const out = Object.fromEntries(ADVISORS.map((a) => [a.id, emptyTally()])) as Record<
    AdvisorId,
    Tally
  >;
  for (const d of decisions) {
    for (const [who, v] of Object.entries(d.verdicts ?? {}) as [AdvisorId, Verdict][])
      out[who][v]++;
  }
  return out;
}

/** The principle named most often over some decisions: the first one, if tied. */
export function mainPrinciple(decisions: readonly Decision[]): PrincipleId | null {
  const counts = new Map<PrincipleId, number>();
  for (const d of decisions) {
    const p = eventById(d.event).principle;
    counts.set(p, (counts.get(p) ?? 0) + 1);
  }
  let best: PrincipleId | null = null;
  for (const p of PRINCIPLES) {
    if ((counts.get(p.id) ?? 0) > (best ? counts.get(best)! : 0)) best = p.id;
  }
  return best;
}

export interface YearSummary {
  readonly year: number;
  readonly decisions: readonly Decision[];
  readonly advisors: Record<AdvisorId, Tally>;
  readonly principle: PrincipleId | null;
  /** The lesson of the year's first decision under that principle. */
  readonly lesson: string | null;
}

export function yearSummary(state: ReignState, year: number): YearSummary {
  const decisions = resolved(state).filter((d) => yearOf(d.season) === year);
  const principle = mainPrinciple(decisions);
  const first = decisions.find((d) => eventById(d.event).principle === principle);
  return {
    year,
    decisions,
    advisors: advisorTallies(decisions),
    principle,
    lesson: first ? eventById(first.event).lesson : null,
  };
}

/** The advice the player followed: the lines that backed the option they chose. */
export function followed(decisions: readonly Decision[]) {
  const tally = emptyTally();
  const byAdvisor = Object.fromEntries(ADVISORS.map((a) => [a.id, 0])) as Record<AdvisorId, number>;
  let heard = 0;
  for (const d of decisions) {
    for (const h of d.heard) {
      heard++;
      if (h.backs !== d.option) continue;
      byAdvisor[h.who]++;
      const v = d.verdicts?.[h.who];
      if (v) tally[v]++;
    }
  }
  return { heard, tally, byAdvisor };
}

/** Each advisor's record by domain: how often their advice held up. */
export function records(decisions: readonly Decision[]) {
  const out = Object.fromEntries(
    ADVISORS.map((a) => [a.id, {} as Partial<Record<Domain, { right: number; of: number }>>]),
  ) as Record<AdvisorId, Partial<Record<Domain, { right: number; of: number }>>>;
  for (const d of decisions) {
    const domain = eventById(d.event).domain;
    for (const [who, v] of Object.entries(d.verdicts ?? {}) as [AdvisorId, Verdict][]) {
      const cell = (out[who][domain] ??= { right: 0, of: 0 });
      cell.of++;
      if (v === 'right') cell.right++;
    }
  }
  return out;
}

/** The share of followed advice that held up, from 0 to 1, or 0 with none. */
export function heldUpShare(state: ReignState): number {
  const { tally } = followed(resolved(state));
  return heldOf(tally) ? tally.right / heldOf(tally) : 0;
}

/** How each title is earned. The reign takes the first in the order of TITLES that fits. */
export const EARNED: Record<TitleId, (state: ReignState) => boolean> = {
  overthrown: (s) => s.end === 'revolt',
  bankrupt: (s) => s.end === 'bankrupt',
  golden: (s) => s.kingdom.measures.gold >= 2500,
  beloved: (s) => s.kingdom.measures.happiness >= 70,
  iron: (s) => s.kingdom.measures.military >= 80,
  peacemaker: (s) =>
    Object.values(s.kingdom.relations).every((r) => r >= 50) && s.kingdom.threats.raids <= 1,
  prudent: (s) => heldUpShare(s) >= 0.6 && s.kingdom.measures.stability >= 55,
  steady: (s) => s.kingdom.measures.stability >= 50,
  lucky: () => true,
};

/** The reign's title, from how it ended, the kingdom it left, and how the player used advice. */
export function title(state: ReignState): Title {
  return TITLES.find((t) => EARNED[t.id](state))!;
}

/** The shelf's line: "Year 2, summer, stability 64", or "12 seasons, the Prudent". */
export function shelfSummary(state: ReignState): string {
  if (state.phase === 'ended') {
    const seasons = state.seasons.length;
    return `${seasons} season${seasons === 1 ? '' : 's'}, ${title(state).name}`;
  }
  return `Year ${yearOf(state.season)}, ${seasonName(state.season)}, stability ${state.kingdom.measures.stability}`;
}

/** Whether the reign is over, and lasted all twelve seasons. */
export const completed = (state: ReignState) =>
  state.end === 'complete' && state.seasons.length === SEASONS;
