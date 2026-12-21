/**
 * Words and numbers the screens share: meter names, days of the week, the style profile, and
 * how a meter change reads. Kept apart from the components so they can be unit-tested.
 */
import { METERS, type Meter, type Meters, type Style } from '../content/types.ts';
import type { Mode } from '../logic/run.ts';

export const METER_LABELS: Record<Meter, string> = {
  trust: 'Team trust',
  delivery: 'Delivery',
  morale: 'Morale',
  stakeholder: 'Stakeholders',
};

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

/** The day a scene happens, as an index into DAYS, from its time ("Wednesday, 18:10"). */
export function dayOf(time: string): number {
  const day = DAYS.findIndex((name) => time.startsWith(name));
  return day === -1 ? 0 : day;
}

/** A number with its sign, and a real minus sign: "+10", "−5". */
export const signed = (value: number) => (value < 0 ? `−${-value}` : `+${value}`);

export interface Chip {
  readonly label: string;
  readonly tone: 'positive' | 'negative' | 'neutral';
}

/** A meter change as chips, in the meters' order: "Team trust +10". Never colour alone. */
export function changeChips(change: Partial<Meters>, energy = 0): Chip[] {
  const chips: Chip[] = METERS.flatMap((meter) => {
    const value = change[meter];
    if (!value) return [];
    return [
      {
        label: `${METER_LABELS[meter]} ${signed(value)}`,
        tone: value > 0 ? 'positive' : 'negative',
      },
    ];
  });
  if (energy > 0) chips.push({ label: `Energy −${energy}`, tone: 'neutral' });
  return chips;
}

export const percent = (probability: number) => `${Math.round(probability * 100)}%`;

export const energyText = (cost: number) => (cost === 0 ? 'Free' : `${cost} energy`);

export const MODE_TEXT: Record<Mode, { name: string; note: string }> = {
  mentor: {
    name: 'Mentor',
    note: "The coach's note after every decision, and how your Monday focus changes costs.",
  },
  real: { name: 'Real', note: 'No hints. The notes wait for the Friday retro.' },
};

/** The style profile describes, and never judges. */
export const STYLE_TEXT: Record<Style, { name: string; note: string }> = {
  coach: { name: 'Coach', note: '1:1s and questions that help people find their own answer.' },
  director: { name: 'Director', note: 'Deciding, assigning and setting clear direction.' },
  shield: { name: 'Shield', note: 'Protecting the team from pressure and interruptions.' },
  driver: { name: 'Driver', note: 'Pushing for pace and for the date.' },
};
