/**
 * Renders the Simulator's content as Markdown for reviewers who don't read TypeScript:
 * content/scenes.md, made by `pnpm --filter @tanpk-games/em-simulator scenes` and checked
 * by test/render.test.ts.
 */
import { CAST, ENDINGS, FOCUSES, FRIDAY_RULES, PRINCIPLES, SCENES } from '../src/content/index.ts';
import {
  METERS,
  STEP_SIZES,
  type Act,
  type Choice,
  type Condition,
  type Effects,
  type Meter,
  type Scene,
} from '../src/content/types.ts';
import { ENERGY_PER_WEEK, SCENES_PER_WEEK, START_METERS, WEEKS } from '../src/logic/run.ts';

const METER_NAMES: Record<Meter, string> = {
  trust: 'Trust',
  delivery: 'Delivery',
  morale: 'Morale',
  stakeholder: 'Stakeholder',
};

const ACT_NAMES: Record<Act, string> = {
  'one-to-one': '1:1 action',
  focus: 'cuts meetings',
  stakeholder: 'stakeholder action',
};

const signed = (value: number) => (value > 0 ? `+${value}` : `−${Math.abs(value)}`);
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function conditionText(condition: Condition, nested = false): string {
  const wrap = (text: string) => (nested ? `(${text})` : text);
  if ('all' in condition) {
    if (condition.all.length === 0) return 'always';
    return wrap(condition.all.map((c) => conditionText(c, true)).join(' and '));
  }
  if ('any' in condition)
    return wrap(condition.any.map((c) => conditionText(c, true)).join(' or '));
  if ('not' in condition) return `not ${conditionText(condition.not, true)}`;
  if ('flag' in condition) {
    const times =
      condition.atLeast && condition.atLeast > 1 ? ` set ${condition.atLeast}+ times` : '';
    return `\`${condition.flag}\`${times}`;
  }
  if ('trait' in condition) {
    const [person, trait] = condition.trait.split(':') as [keyof typeof CAST, string];
    return `${CAST[person].name} is ${trait}`;
  }
  if ('meter' in condition) {
    const parts = [];
    if (condition.atLeast !== undefined)
      parts.push(`${METER_NAMES[condition.meter]} ≥ ${condition.atLeast}`);
    if (condition.below !== undefined)
      parts.push(`${METER_NAMES[condition.meter]} < ${condition.below}`);
    return parts.join(' and ');
  }
  return `${Math.round(condition.chance * 100)}% chance`;
}

export function effectsText(effects: Effects): string {
  const meters = METERS.flatMap((m) => {
    const value = effects.meters[m];
    return value === undefined ? [] : [`${METER_NAMES[m]} ${signed(value)}`];
  });
  const parts = [meters.length > 0 ? meters.join(', ') : 'No meter change'];
  if (effects.set.length > 0) parts.push(`sets ${effects.set.map((f) => `\`${f}\``).join(', ')}`);
  if (effects.clear.length > 0)
    parts.push(`clears ${effects.clear.map((f) => `\`${f}\``).join(', ')}`);
  return `${parts.join('; ')}.`;
}

function choiceLines(choice: Choice, index: number): string[] {
  const acts = (choice.acts ?? []).map((act) => ` · ${ACT_NAMES[act]}`).join('');
  const lines = [
    `${index + 1}. **${choice.label}**  `,
    `   ${choice.cost} energy · ${capitalise(choice.style)} · ${PRINCIPLES[choice.principle].title}${acts}`,
    `   - ${effectsText(choice.effects)} ${choice.outcome}`,
  ];
  for (const variant of choice.variants ?? []) {
    const changes = [
      variant.cost !== undefined ? `costs ${variant.cost}` : '',
      variant.effects ? effectsText(variant.effects) : '',
      variant.outcome ?? '',
    ].filter(Boolean);
    lines.push(`   - _If ${conditionText(variant.when)}:_ ${changes.join(' ')}`);
  }
  lines.push(`   - Coach: ${choice.note}`);
  return lines;
}

function sceneLines(scene: Scene): string[] {
  const cast = scene.cast.map((id) => CAST[id].name).join(', ');
  const draw = scene.pin
    ? 'drawn every run'
    : scene.when
      ? `drawn when ${conditionText(scene.when)}`
      : 'drawn at random';
  const lines = [
    `### ${scene.id} ${scene.title}`,
    '',
    `_${scene.time} · ${scene.place} · ${cast} · ${scene.tags.join(', ')} · ${draw} · ${scene.status}_`,
    '',
    scene.setup,
    '',
    ...scene.choices.flatMap(choiceLines),
  ];
  if (scene.then) {
    lines.push('', `**Then:** ${scene.then.setup}`, '', ...scene.then.choices.flatMap(choiceLines));
  }
  lines.push('', `**Coach's note:** ${scene.note}`, '');
  return lines;
}

export function renderScenes(): string {
  const meters = METERS.map((m) => `${METER_NAMES[m]} ${START_METERS[m]}`).join(', ');
  const lines = [
    '# Engineering Manager Simulator: scenes in full (draft)',
    '',
    '<!-- Made by `pnpm --filter @tanpk-games/em-simulator scenes` from src/content. Edit the TypeScript, not this file. -->',
    '',
    'Every scene, choice and number in the game, for review. The outlines and the questions for the reviewer are in [scene-outlines.md](scene-outlines.md).',
    '',
    '## Rules',
    '',
    `- **Run:** ${WEEKS} weeks. Each week: a Monday focus, ${SCENES_PER_WEEK} scenes, then the Friday retro.`,
    `- **Meters** start at ${meters}, and stay within 0–100. A small change (+) is ${STEP_SIZES[1]}, a large one (++) ${STEP_SIZES[2]}, a very large one (+++) ${STEP_SIZES[3]}.`,
    `- **Energy:** ${ENERGY_PER_WEEK} a week. A choice the player can't afford is shown but can't be picked. Every decision has a free choice.`,
    '- **Drawing scenes:** scenes "drawn every run" and scenes whose condition holds are always in the week. The rest of the week is drawn at random.',
    '- **Monday focus:**',
    ...FOCUSES.map((focus) => `  - ${focus.label}: ${focus.effect}`),
    '',
    ...[1, 2, 3].flatMap((week) => [
      `## Week ${week}`,
      '',
      ...SCENES.filter((scene) => scene.weeks[0] === week).flatMap(sceneLines),
    ]),
    '## Friday',
    '',
    'Every Friday, each rule whose condition holds applies once, and the retro shows its text.',
    '',
    ...FRIDAY_RULES.map((rule) => {
      const weeks = rule.weeks ? ` (week ${rule.weeks[0]} only)` : '';
      return `- **When ${conditionText(rule.when)}${weeks}:** ${effectsText(rule.effects)} "${rule.text}"`;
    }),
    '',
    '## Endings',
    '',
    'Checked in this order after the last Friday. The first that holds is the ending.',
    '',
    ...ENDINGS.flatMap((ending, i) => [
      `${i + 1}. **${ending.title}** (${conditionText(ending.when)})  `,
      `   ${ending.text}`,
    ]),
  ];
  return lines.join('\n');
}
