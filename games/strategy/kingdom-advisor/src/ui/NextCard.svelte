<!--
  The next step card (design system, "Next step card"): the season's next step and its primary
  button, the same on every screen. The council, then the season's policy, then the end of the
  season; at the end of a year, the next year.
-->
<script lang="ts">
  import { advisor, list, policyLines, seasonLabel } from '../logic/present.ts';
  import { eventById, SEASONS, type ReignState } from '../logic/reign.ts';
  import Icon from './art/Icon.svelte';
  import Seal from './art/Seal.svelte';
  import type { Session } from './session.svelte.ts';
  import ViewLink from './ViewLink.svelte';
  import { yearOf } from '../logic/season.ts';
  import { kindIcon } from './kinds.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  const matters = $derived(
    reign.phase === 'council' ? reign.plan.slice(reign.index).map(eventById) : [],
  );
  const sealedNow = $derived(reign.decisions.filter((d) => d.season === reign.season));
  const lines = $derived(policyLines(session.draft, reign.kingdom));
  const then = $derived(
    reign.season === SEASONS - 1
      ? 'Then the reign ends.'
      : reign.season % 4 === 3
        ? 'Then the year ends.'
        : `Then ${seasonLabel(reign.season + 1)
            .split(',')[0]!
            .toLowerCase()} begins.`,
  );
</script>

<section class="paper nextcard" aria-labelledby="next-{id}">
  {#if reign.phase === 'council'}
    <h3 id="next-{id}">The council awaits</h3>
    <ul
      class="matters"
      aria-label="{matters.length === 1 ? 'One matter' : 'Two matters'} this season"
    >
      {#each matters as event (event.id)}
        <li>
          <span class="kind"><Icon name={kindIcon(event)} /></span><span class="t">
            {event.title}
          </span>
          <span class="speakers">
            {#each event.advice as a (a.who)}<span class="med" aria-hidden="true">
                {advisor(a.who).name[0]}
              </span>{/each}<span>
              {list(event.advice.map((a) => advisor(a.who).name))}
              <span class="ws">will speak</span>
            </span>
          </span>
        </li>
      {/each}
    </ul>
    <button type="button" class="primary" onclick={() => session.go('council')}>
      <Icon name="crown" />Convene the council
    </button>
    <p class="then">Then set the season's policy.</p>
  {:else if reign.phase === 'policy' && !session.policyStep}
    <h3 id="next-{id}">The season's policy</h3>
    {#if sealedNow.length}
      <ul class="matters" aria-label="Sealed this season">
        {#each sealedNow as d (d.event)}
          <li>
            <span class="kind"><Seal small /></span><span class="t">
              {eventById(d.event).title}
            </span><span class="speakers">Sealed</span>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="lede">No matters before the council this season. Set the policy.</p>
    {/if}
    <button type="button" class="primary" onclick={() => session.toPolicy()}>
      <Icon name="treasury" />Set the season's policy
    </button>
    <p class="then">Then end the season.</p>
  {:else if reign.phase === 'policy'}
    <h3 id="next-{id}">The season's policy</h3>
    <ul class="matters" aria-label="This season's policy">
      <li>
        <span class="kind"><Icon name="gold" /></span><span class="t">Taxes: {lines.taxes}</span>
        <span class="speakers">
          <ViewLink {session} to="treasury">Change in the Treasury</ViewLink>
        </span>
      </li>
      <li>
        <span class="kind"><Icon name="trade" /></span><span class="t">Trade: {lines.trade}</span>
        <span class="speakers">
          <ViewLink {session} to="treasury">Change in the Treasury</ViewLink>
        </span>
      </li>
      <li>
        <span class="kind"><Icon name="swords" /></span><span class="t">
          The army: {lines.army}
        </span>
        <span class="speakers">
          <ViewLink {session} to="military">Change in Military</ViewLink>
        </span>
      </li>
    </ul>
    <button type="button" class="primary" onclick={() => session.endSeason()}>
      <Icon name="leaf" />End the season
    </button>
    <p class="then">{then}</p>
  {:else if reign.phase === 'year'}
    <h3 id="next-{id}">The year is over</h3>
    <p class="lede">
      Year {yearOf(reign.season)} is in the Chronicle.
      <button type="button" class="vlink" onclick={() => session.openDialog('year')}>
        Read the year's page
      </button>
    </p>
    <button type="button" class="primary" onclick={() => session.nextYear()}>
      <Icon name="leaf" />Begin year {yearOf(reign.season) + 1}
    </button>
  {:else}
    <h3 id="next-{id}">The reign is over</h3>
    <button type="button" class="primary" onclick={() => session.go('reign')}>
      <Icon name="crown" />See the end of the reign
    </button>
  {/if}
</section>
