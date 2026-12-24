<!--
  The next step card (design system, "Next step card"): the season's next step and its primary
  button, the same on every screen. The council, then the season's policy, then the end of the
  season; at the end of a year, the next year.
-->
<script lang="ts">
  import { advisor, list, policyLines } from '../logic/present.ts';
  import { eventById, SEASONS, type ReignState } from '../logic/reign.ts';
  import Icon from './art/Icon.svelte';
  import Seal from './art/Seal.svelte';
  import type { Session } from './session.svelte.ts';
  import ViewLink from './ViewLink.svelte';
  import { yearOf } from '../logic/season.ts';
  import { kindIcon } from './kinds.ts';
  import { seasonWord } from '../logic/words.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  const matters = $derived(
    reign.phase === 'council' ? reign.plan.slice(reign.index).map(eventById) : [],
  );
  const sealedNow = $derived(reign.decisions.filter((d) => d.season === reign.season));
  const lines = $derived(policyLines(session.draft, reign.kingdom));
  const then = $derived(
    reign.season === SEASONS - 1
      ? 'Sau đó triều đại khép lại.'
      : reign.season % 4 === 3
        ? 'Sau đó hết năm.'
        : `Sau đó mùa ${seasonWord(reign.season + 1)} bắt đầu.`,
  );
</script>

<section class="paper nextcard" aria-labelledby="next-{id}">
  {#if reign.phase === 'council'}
    <h3 id="next-{id}">Hội đồng đang chờ</h3>
    <ul class="matters" aria-label="{matters.length === 1 ? 'Một việc' : 'Hai việc'} mùa này">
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
              <span class="ws">sẽ lên tiếng</span>
            </span>
          </span>
        </li>
      {/each}
    </ul>
    <button type="button" class="primary" onclick={() => session.go('council')}>
      <Icon name="crown" />Họp hội đồng
    </button>
    <p class="then">Sau đó đặt chính sách cho mùa.</p>
  {:else if reign.phase === 'policy' && !session.policyStep}
    <h3 id="next-{id}">Chính sách mùa này</h3>
    {#if sealedNow.length}
      <ul class="matters" aria-label="Đã đóng dấu mùa này">
        {#each sealedNow as d (d.event)}
          <li>
            <span class="kind"><Seal small /></span><span class="t">
              {eventById(d.event).title}
            </span><span class="speakers">Đã đóng dấu</span>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="lede">Mùa này không có việc gì đưa ra hội đồng. Hãy đặt chính sách.</p>
    {/if}
    <button type="button" class="primary" onclick={() => session.toPolicy()}>
      <Icon name="treasury" />Đặt chính sách
    </button>
    <p class="then">Sau đó kết thúc mùa.</p>
  {:else if reign.phase === 'policy'}
    <h3 id="next-{id}">Chính sách mùa này</h3>
    <ul class="matters" aria-label="Chính sách mùa này">
      <li>
        <span class="kind"><Icon name="gold" /></span><span class="t">Thuế: {lines.taxes}</span>
        <span class="speakers">
          <ViewLink {session} to="treasury">Đổi ở Ngân khố</ViewLink>
        </span>
      </li>
      <li>
        <span class="kind"><Icon name="trade" /></span><span class="t">
          Giao thương: {lines.trade}
        </span>
        <span class="speakers">
          <ViewLink {session} to="treasury">Đổi ở Ngân khố</ViewLink>
        </span>
      </li>
      <li>
        <span class="kind"><Icon name="swords" /></span><span class="t">
          Quân đội: {lines.army}
        </span>
        <span class="speakers">
          <ViewLink {session} to="military">Đổi ở Quân sự</ViewLink>
        </span>
      </li>
    </ul>
    <button type="button" class="primary" onclick={() => session.endSeason()}>
      <Icon name="leaf" />Kết thúc mùa
    </button>
    <p class="then">{then}</p>
  {:else if reign.phase === 'year'}
    <h3 id="next-{id}">Năm đã hết</h3>
    <p class="lede">
      Năm {yearOf(reign.season)} đã vào Sử ký.
      <button type="button" class="vlink" onclick={() => session.openDialog('year')}>
        Đọc trang của năm
      </button>
    </p>
    <button type="button" class="primary" onclick={() => session.nextYear()}>
      <Icon name="leaf" />Bắt đầu năm {yearOf(reign.season) + 1}
    </button>
  {:else}
    <h3 id="next-{id}">Triều đại đã kết thúc</h3>
    <button type="button" class="primary" onclick={() => session.go('reign')}>
      <Icon name="crown" />Xem hồi kết triều đại
    </button>
  {/if}
</section>
