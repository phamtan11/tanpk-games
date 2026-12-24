/**
 * The hand's history in words, as the table shows it and the live region says it:
 * "Dũng raises to 60", "You call 40", "Mai calls 380 and is all in".
 */
import type { PublicAction } from './hand.ts';
import { SEATS, YOU } from './players.ts';

const fmt = (n: number) => n.toLocaleString('en');

export function actionText(action: PublicAction): string {
  const you = action.seat === YOU;
  const who = SEATS[action.seat]?.name ?? `Seat ${action.seat + 1}`;
  const verb = (base: string) => (you ? base : `${base}s`);
  const allIn = action.allIn ? ', all in' : '';
  switch (action.move) {
    case 'small-blind':
    case 'big-blind':
      return `${who} ${verb('post')} ${fmt(action.put)}${allIn}`;
    case 'fold':
      return `${who} ${verb('fold')}`;
    case 'check':
      return `${who} ${verb('check')}`;
    case 'call':
      return `${who} ${verb('call')} ${fmt(action.put)}${action.allIn ? ` and ${you ? 'are' : 'is'} all in` : ''}`;
    case 'bet':
      return `${who} ${verb('bet')} ${fmt(action.put)}${allIn}`;
    case 'raise':
      return `${who} ${verb('raise')} to ${fmt(action.to)}${allIn}`;
  }
}

/** A seat's last action, under its name at the table: "Raised to 60", "Called 120, all in". */
export function tagText(action: PublicAction): string {
  const allIn = action.allIn ? ', all in' : '';
  switch (action.move) {
    case 'small-blind':
    case 'big-blind':
      return `Posted ${fmt(action.put)}${allIn}`;
    case 'fold':
      return 'Folded';
    case 'check':
      return 'Checked';
    case 'call':
      return `Called ${fmt(action.put)}${allIn}`;
    case 'bet':
      return `Bet ${fmt(action.put)}${allIn}`;
    case 'raise':
      return `Raised to ${fmt(action.to)}${allIn}`;
  }
}
