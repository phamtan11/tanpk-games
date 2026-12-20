/**
 * The first scene of the Engineering Manager Simulator, playable on the portal's home page.
 * Content only: the portal renders it. Deltas are meter changes, shown with a sign and a word.
 */
export interface TeaserChoice {
  key: string;
  label: string;
  /** What it costs, shown under the choice. */
  hint: string;
  result: {
    /** When the consequence lands. */
    when: string;
    text: string;
    deltas: { meter: string; change: number }[];
    note: string;
  };
}

export interface Teaser {
  /** Day and time the scene starts. */
  when: string;
  prompt: string;
  choices: TeaserChoice[];
}

const teaser: Teaser = {
  when: 'Monday, 9:40',
  prompt:
    'Linh, your strongest engineer, has missed two stand-ups and her code reviews have slowed down. Sprint review is on Friday. What do you do first?',
  choices: [
    {
      key: 'one-to-one',
      label: 'Book a 1:1 with her today',
      hint: 'Costs an hour of your day',
      result: {
        when: 'Wednesday',
        text: "Linh tells you her father is in hospital. You agree on a lighter load for two weeks. Friday's demo loses one feature, and the team sees you notice people.",
        deltas: [
          { meter: 'Trust', change: 2 },
          { meter: 'Delivery', change: -1 },
        ],
        note: "Raise a change in someone's work privately and early, and ask before you diagnose.",
      },
    },
    {
      key: 'reassign',
      label: 'Quietly move her tickets to someone else',
      hint: 'Costs nothing today',
      result: {
        when: 'Wednesday',
        text: 'The tickets move, but Linh notices and takes it as a verdict on her. She goes quiet in planning and starts to look elsewhere.',
        deltas: [
          { meter: 'Trust', change: -2 },
          { meter: 'Delivery', change: 1 },
        ],
        note: 'Fixing the work without talking to the person solves this week and costs you the next ten.',
      },
    },
    {
      key: 'stand-up',
      label: "Bring it up at tomorrow's stand-up",
      hint: 'Costs nothing today',
      result: {
        when: 'Wednesday',
        text: 'The room goes silent. Linh apologises in front of everyone, then asks you for a 1:1 on her own terms.',
        deltas: [
          { meter: 'Trust', change: -3 },
          { meter: 'Delivery', change: 0 },
        ],
        note: 'Stand-ups are for the work. Concerns about a person belong in a private conversation.',
      },
    },
  ],
};

export default teaser;
