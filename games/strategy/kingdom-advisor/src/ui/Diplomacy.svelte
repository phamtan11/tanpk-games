<!--
  Diplomacy (screen specifications, "Diplomacy"): a letter from each neighbour. Its character,
  where relations stand and where they're going, the last four seasons, what's in force, and
  the last decree that touched it.
-->
<script lang="ts">
  import { neighbours, TREND_WORDS } from '../logic/present.ts';
  import { eventById, type ReignState } from '../logic/reign.ts';
  import type { NeighbourId } from '../content/types.ts';
  import Arms from './art/Arms.svelte';
  import Icon from './art/Icon.svelte';
  import type { IconName } from './art/icons.ts';
  import { focusIf } from './focus.ts';
  import NextCard from './NextCard.svelte';
  import type { Session } from './session.svelte.ts';
  import ViewLink from './ViewLink.svelte';

  let { session, reign }: { session: Session; reign: ReignState } = $props();

  const list = $derived(neighbours(reign));
  const REL_ICON: Record<string, IconName> = {
    Allied: 'rel-allied',
    Friendly: 'rel-friendly',
    Wary: 'rel-wary',
    Hostile: 'swords',
  };
  const WORDS = ['no', 'one', 'two', 'three'];
  const summary = $derived.by(() => {
    const count = (r: string) => list.filter((n) => n.relation === r).length;
    const parts = ['Allied', 'Friendly', 'Wary', 'Hostile']
      .filter((r) => count(r) > 0)
      .map((r) => `${WORDS[count(r)]} ${r.toLowerCase()}`);
    if (parts.length === 1) return `Three neighbours, all ${parts[0]!.split(' ')[1]}.`;
    return `Three neighbours: ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}.`;
  });

  /** A matter before the council this season concerns the neighbour. */
  const inCouncil = (id: NeighbourId) =>
    reign.phase === 'council' &&
    reign.plan
      .slice(reign.index)
      .some((e) =>
        eventById(e).options.some((o) =>
          [o.now, o.ifTrue, o.ifFalse, o.later?.effects].some(
            (x) => x?.relations?.[id] !== undefined || x?.trade?.[id] !== undefined,
          ),
        ),
      );
</script>

<div class="content wide" id="v-diplomacy">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved}>Diplomacy</h2>
    <p>{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <p class="lead-note">
    Offers and requests come to the council. Trade is set in the <ViewLink {session} to="treasury">
      Treasury
    </ViewLink>.
  </p>
  <div class="screen">
    <ul class="letters" aria-label="The neighbours">
      {#each list as n (n.id)}
        <li class="letter" aria-labelledby="let-{n.id}">
          <span class="lseal"><Arms of={n.id} class="larms" /></span>
          <h3 id="let-{n.id}">{n.name}</h3>
          <p class="char">{n.character}</p>
          <p class="lrel">
            <span class="relw">
              <Icon name={REL_ICON[n.relation] ?? 'rel-wary'} />{n.relation}
            </span><span class="trend {n.trend}">
              <Icon name={n.trend} />{TREND_WORDS[n.trend]}
            </span>
          </p>
          <h4>The last four seasons</h4>
          {#if n.history.length}
            <ol class="timeline">
              {#each n.history as h, i (i)}
                <li class:cur-s={h.now}>
                  <span class="ti"><Icon name={REL_ICON[h.relation] ?? 'rel-wary'} /></span><span
                    class="tw"
                  >
                    <b>{h.season}</b>{h.relation}
                  </span>
                </li>
              {/each}
            </ol>
          {:else}
            <p class="asked">The reign has just begun.</p>
          {/if}
          <h4>In force</h4>
          <ul class="force">
            {#each n.inForce as f, i (i)}<li>{f}</li>{:else}<li>
                Nothing. No agreement binds you.
              </li>{/each}
          </ul>
          <h4>Last decree</h4>
          <p class="asked">
            {n.last ?? 'None yet this reign.'}
            {#if inCouncil(n.id)}
              <ViewLink {session} to="council">Hear it in the council</ViewLink>
            {/if}
          </p>
        </li>
      {/each}
    </ul>
  </div>
</div>
