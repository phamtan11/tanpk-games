<!--
  Military (screen specifications, "Military"): the war table with the threats and the
  garrisons, the army against what the threats need, the season's army spending, and the
  Marshal's standing advice.
-->
<script lang="ts">
  import type { ThreatId } from '../content/types.ts';
  import { advisor, armyNeed, capital, signed, threats, whenText } from '../logic/present.ts';
  import type { ReignState } from '../logic/reign.ts';
  import { ARMY_DELAY, ARMY_LEVELS, ARMY_PAY, type ArmyLevel } from '../logic/season.ts';
  import Icon from './art/Icon.svelte';
  import type { IconName } from './art/icons.ts';
  import { ABOVE, below, REGION_FILLS, REGION_PATHS } from './art/map.ts';
  import Portrait from './art/Portrait.svelte';
  import { focusIf } from './focus.ts';
  import NextCard from './NextCard.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  const k = $derived(reign.kingdom);
  const strength = $derived(k.measures.military);
  const need = $derived(armyNeed(k));
  const list = $derived(threats(k));
  const ended = $derived(reign.phase === 'ended' || reign.phase === 'year');
  const levies = $derived(reign.pending.filter((p) => p.from === 'army'));

  const ICON: Record<ThreatId, IconName> = { raids: 'swords', pirates: 'ship', border: 'tower' };
  const WHERE: Record<ThreatId, string> = {
    raids: 'the raids in Northmarch',
    pirates: 'the pirates off Saltmere',
    border: "Kerrowan's army on the border",
  };
  const TREND: Record<string, string> = { rising: 'Rising', falling: 'Falling', steady: 'Steady' };

  const summary = $derived(
    k.threats[need.worst] >= 2
      ? `Strength ${strength} against ${WHERE[need.worst]}.`
      : `Strength ${strength}. The borders are quiet.`,
  );

  /** Where the soldiers stand: half at the castle, the rest spread over the fort and the towns. */
  const garrisons = $derived.by(() => {
    const castle = Math.round(strength / 2);
    const fort = Math.round(strength / 4);
    const salt = Math.round(strength / 6);
    return [
      { id: 'castle', name: 'Crown Vale castle', short: 'Castle', n: castle },
      { id: 'fort', name: 'Northmarch fort', short: 'Fort', n: fort },
      { id: 'saltmere', name: 'Saltmere', short: 'Saltmere', n: salt },
      {
        id: 'riverholds',
        name: 'Riverholds',
        short: 'Riverholds',
        n: Math.max(0, strength - castle - fort - salt),
      },
    ];
  });

  const cap = $derived(
    `The war table. ${list.map((t) => `${t.name}: ${t.word.toLowerCase()}, ${t.level} of 5.`).join(' ')} ${strength} soldiers in four garrisons.`,
  );

  /** An army level's effect, against the level set now. */
  function armyChips(level: ArmyLevel) {
    const cur = ARMY_PAY[reign.policy.army];
    const pay = ARMY_PAY[level];
    const gold = pay.gold - cur.gold;
    const chips: { tone: 'up' | 'down' | 'later'; text: string; later?: boolean }[] = [];
    if (gold) chips.push({ tone: gold > 0 ? 'up' : 'down', text: `${signed(gold)} gold` });
    if (pay.military)
      chips.push({
        tone: pay.military > 0 ? 'up' : 'down',
        text: `${signed(pay.military)} military`,
      });
    if (pay.military) chips.push({ tone: 'later', text: whenText(ARMY_DELAY), later: true });
    return chips;
  }

  const brenna = advisor('brenna');
  const standing = $derived(
    need.short > 0
      ? `Raise the spending. We are ${need.short} spears short of what the threats need, and new levies take two seasons to train.`
      : 'Raise the spending anyway. Peace never lasts, and spears take two seasons to train.',
  );
</script>

<div class="content" id="v-military">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved}>Military</h2>
    <p>{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <div class="screen">
    <figure class="wartable" aria-labelledby="war-{id}">
      <div class="mapframe war">
        <div class="map">
          <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own art, never player text -->
            {@html below(`w-${id}`)}
            {#each Object.entries(REGION_PATHS) as [region, d] (region)}
              <path class="region" fill={REGION_FILLS[region as keyof typeof REGION_FILLS]} {d} />
            {/each}
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own art, never player text -->
            {@html ABOVE}
          </svg>
          {#each list as t (t.id)}
            <span class="threat w-{t.id}" class:t3={t.level >= 3}>
              <Icon name={ICON[t.id]} /><span>{t.word}</span><span class="pips5" aria-hidden="true">
                {#each { length: 5 }, i (i)}<i class:on={i < t.level}></i>{/each}
              </span>
            </span>
          {/each}
          {#each garrisons as g (g.id)}
            <span class="garrison gs-{g.id}"><b>{g.n}</b> {g.short}</span>
          {/each}
        </div>
      </div>
      <figcaption id="war-{id}" class="vh">{cap}</figcaption>
    </figure>
    <div class="armyrow">
      <section class="army" aria-labelledby="army-{id}">
        <h3 id="army-{id}">The army</h3>
        <dl class="armystats">
          <div>
            <dt>Strength</dt>
            <dd class="big">{strength}</dd>
          </div>
          <div>
            <dt>Cost</dt>
            <dd>{-ARMY_PAY[session.draft.army].gold} gold a season</dd>
          </div>
          <div>
            <dt>Needed</dt>
            <dd>About {need.need}</dd>
          </div>
        </dl>
        <ul class="garrisons" aria-label="Garrisons">
          {#each garrisons as g (g.id)}<li><span>{g.name}</span><b>{g.n}</b></li>{/each}
        </ul>
        <p class="need">
          <Icon name="swords" /><span>
            {#if need.short > 0}The threats need about <b>{need.need}</b> soldiers to hold off. The
              army is
              {need.short} short, and the raids will cost gold and goodwill.{:else}The threats need
              about
              <b>{need.need}</b> soldiers to hold off. The army is enough.{/if}
          </span>
        </p>
        {#each levies as p, i (i)}
          {@const wait = p.due - reign.season}
          <p class="coming">
            <Icon name="later" /><span>
              {(p.effects.military ?? 0) > 0 ? 'New levies' : 'Soldiers leaving'}:
              <b>{signed(p.effects.military ?? 0)}</b>
              {wait <= 0 ? 'at the end of the season' : whenText(wait)}
            </span>
          </p>
        {/each}
      </section>
      <section class="dark spend" aria-labelledby="spend-{id}">
        <h3 id="spend-{id}">Spending</h3>
        {#if ended}
          <p class="plede">The policy is set again when the next season begins.</p>
        {:else}
          <p class="plede">Part of the season's policy. It takes effect when the season ends.</p>
          <fieldset class="pol">
            <legend class="vh">Army spending</legend>
            {#each ARMY_LEVELS as level (level)}
              {@const chips = armyChips(level)}
              <label class="po">
                <input
                  type="radio"
                  name="army-{id}"
                  value={level}
                  checked={session.draft.army === level}
                  onchange={() => session.setArmy(level)}
                /><span class="pt">
                  {capital(level)}{#if reign.policy.army === level}
                    <span class="cur">now</span>{/if}
                </span><span class="pc">
                  {#if chips.length}{#each chips as c, i (i)}<span class="chip {c.tone}">
                        {#if c.later}<Icon name="later" />{/if}{c.text}
                      </span>{/each}{:else}<span class="nochg">No change</span>{/if}
                </span>{#if level === 'raise'}<span class="pb">
                    <span class="med" aria-hidden="true">B</span>Backed by {brenna.name}
                  </span>{/if}
              </label>
            {/each}
          </fieldset>
        {/if}
      </section>
    </div>
  </div>
  <aside class="side" aria-label="Threats and the Marshal">
    <section class="dark threats" aria-labelledby="threats-{id}">
      <h3 id="threats-{id}">Threats</h3>
      <ul class="tlist">
        {#each list as t (t.id)}
          <li class:hot={t.level >= 3}>
            <span class="tic"><Icon name={ICON[t.id]} /></span>
            <div>
              <b class="tn">{t.name}</b>
              <span class="tlv">
                <span class="pips5" aria-hidden="true">
                  {#each { length: 5 }, i (i)}<i class:on={i < t.level}></i>{/each}
                </span>{t.word}, {t.level} of 5
              </span>
              <span class="tsrc">{t.source}</span>
              <span class="trend" class:falling-bad={t.trend === 'rising'}>
                <Icon name={t.trend} />{TREND[t.trend]}{t.trend !== 'steady'
                  ? `: ${t.why.charAt(0).toLowerCase()}${t.why.slice(1, -1)}`
                  : ''}
              </span>
            </div>
          </li>
        {/each}
      </ul>
    </section>
    <ul class="advisors standing" aria-label="The Marshal's standing advice">
      <li class="adv lit" data-id="brenna">
        <div class="portrait"><Portrait who="brenna" /></div>
        <blockquote><p>{standing}</p></blockquote>
        <div class="plate">
          <cite>{brenna.name}<span>{brenna.role}</span></cite>
          <span class="wants"><Icon name="key" />Wants: {brenna.wants}</span>
        </div>
      </li>
    </ul>
  </aside>
</div>
