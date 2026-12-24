<!--
  Diplomacy (screen specifications, "Diplomacy"): a letter from each neighbour. Its character,
  where relations stand and where they're going, the last four seasons, what's in force, and
  the last decree that touched it.
-->
<script lang="ts">
  import { list as joined, neighbours, TREND_WORDS } from '../logic/present.ts';
  import { numberWord, RELATION_LABELS } from '../logic/words.ts';
  import { eventById, type ReignState } from '../logic/reign.ts';
  import type { Relation } from '../logic/kingdom.ts';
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
  const summary = $derived.by(() => {
    const count = (r: Relation) => list.filter((n) => n.relation === r).length;
    const held = (['Allied', 'Friendly', 'Wary', 'Hostile'] as const).filter((r) => count(r) > 0);
    const word = (r: Relation) => RELATION_LABELS[r].toLowerCase();
    if (held.length === 1) return `Ba láng giềng, đều ${word(held[0]!)}.`;
    return `Ba láng giềng: ${joined(held.map((r) => `${numberWord(count(r))} ${word(r)}`))}.`;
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
    <h2 tabindex="-1" use:focusIf={session.moved}>Ngoại giao</h2>
    <p>{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <p class="lead-note">
    Đề nghị và thỉnh cầu được đưa ra hội đồng. Giao thương đặt ở <ViewLink {session} to="treasury">
      Ngân khố
    </ViewLink>.
  </p>
  <div class="screen">
    <ul class="letters" aria-label="Các láng giềng">
      {#each list as n (n.id)}
        <li class="letter" aria-labelledby="let-{n.id}">
          <span class="lseal"><Arms of={n.id} class="larms" /></span>
          <h3 id="let-{n.id}">{n.name}</h3>
          <p class="char">{n.character}</p>
          <p class="lrel">
            <span class="relw">
              <Icon name={REL_ICON[n.relation] ?? 'rel-wary'} />{RELATION_LABELS[n.relation]}
            </span><span class="trend {n.trend}">
              <Icon name={n.trend} />{TREND_WORDS[n.trend]}
            </span>
          </p>
          <h4>Bốn mùa gần nhất</h4>
          {#if n.history.length}
            <ol class="timeline">
              {#each n.history as h, i (i)}
                <li class:cur-s={h.now}>
                  <span class="ti"><Icon name={REL_ICON[h.relation] ?? 'rel-wary'} /></span><span
                    class="tw"
                  >
                    <b>{h.season}</b>{RELATION_LABELS[h.relation]}
                  </span>
                </li>
              {/each}
            </ol>
          {:else}
            <p class="asked">Triều đại vừa mới bắt đầu.</p>
          {/if}
          <h4>Đang hiệu lực</h4>
          <ul class="force">
            {#each n.inForce as f, i (i)}<li>{f}</li>{:else}<li>
                Không có. Chưa thoả thuận nào ràng buộc bạn.
              </li>{/each}
          </ul>
          <h4>Sắc lệnh gần nhất</h4>
          <p class="asked">
            {n.last ?? 'Chưa có trong triều đại này.'}
            {#if inCouncil(n.id)}
              <ViewLink {session} to="council">Nghe tại hội đồng</ViewLink>
            {/if}
          </p>
        </li>
      {/each}
    </ul>
  </div>
</div>
