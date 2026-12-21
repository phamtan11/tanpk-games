import type { CharacterId, FocusId, PrincipleId } from './types.ts';

export interface Character {
  readonly name: string;
  readonly role: string;
}

/** The Atlas team and the two people it answers to. Nobody here is a villain. */
export const CAST: Record<CharacterId, Character> = {
  linh: { name: 'Linh', role: 'Senior engineer' },
  minh: { name: 'Minh', role: 'Mid-level engineer' },
  trang: { name: 'Trang', role: 'QA engineer' },
  huy: { name: 'Huy', role: 'Junior engineer' },
  sarah: { name: 'Sarah', role: 'Product manager, client side' },
  nam: { name: 'Nam', role: 'Your director' },
};

export interface Principle {
  readonly title: string;
  /** One sentence for the retro. */
  readonly summary: string;
}

export const PRINCIPLES: Record<PrincipleId, Principle> = {
  sbi: {
    title: 'Situation, behaviour, impact (SBI)',
    summary:
      'Describe when it happened, what the person did and what it caused, and leave out judgements of who they are.',
  },
  grow: {
    title: 'GROW coaching',
    summary:
      'Ask about the goal, the reality, the options and the way forward, so the person finds the next step.',
  },
  situational: {
    title: 'Situational leadership',
    summary:
      'Give more direction to someone new to a task and more freedom to someone experienced in it.',
  },
  delegation: {
    title: 'Delegation levels',
    summary:
      'Agree how much is being handed over, from "do as I say" to "decide and tell me later", and the next check-in.',
  },
  hom: {
    title: 'High Output Management',
    summary:
      "A manager's output is the team's output: spend your time where it changes the most, and make trade-offs visible.",
  },
  candor: {
    title: 'Radical Candor',
    summary: 'Care personally and challenge directly: praise in public, criticise in private.',
  },
  incident: {
    title: 'Incident command',
    summary:
      'In an incident, one person leads the fix and another handles communication, and a blameless review follows.',
  },
  pace: {
    title: 'Sustainable pace',
    summary: 'Overtime borrows from next week. Use it rarely, on purpose, and never as the plan.',
  },
  'one-to-ones': {
    title: '1:1s',
    summary:
      'Regular 1:1s are where you hear about problems while they are still small: they belong to the other person.',
  },
};

export interface Focus {
  readonly id: FocusId;
  readonly label: string;
  /** What it changes this week. */
  readonly effect: string;
}

/** Picked every Monday. See logic/resolve.ts for the rules. */
export const FOCUSES: readonly Focus[] = [
  { id: 'one-to-ones', label: 'Invest in 1:1s', effect: '1:1 actions cost 1 less.' },
  {
    id: 'focus-time',
    label: 'Protect focus time',
    effect:
      'Actions that cut meetings or interruptions cost 1 less, and actions with stakeholders cost 1 more.',
  },
  {
    id: 'push',
    label: 'Push for the date',
    effect: 'Delivery gains are larger, and so are Morale losses.',
  },
];
