<!--
  The end of the reign (screen specifications, "Chronicle: the end of the reign"): the ruler's
  title, the kingdom over the reign, the advice followed and how it held up, and each
  advisor's record. A reign that ended early says why first.
-->
<script lang="ts">
  import { MEASURES } from '../content/types.ts';
  import { stabilityWord } from '../logic/kingdom.ts';
  import {
    advisor,
    amount,
    followedView,
    plural,
    principleName,
    recordLine,
  } from '../logic/present.ts';
  import { SEASONS, type ReignState } from '../logic/reign.ts';
  import { seasonName, yearOf } from '../logic/season.ts';
  import { mainPrinciple, resolved, title } from '../logic/summary.ts';
  import Icon from './art/Icon.svelte';
  import Chart from './Chart.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  const t = $derived(title(reign));
  const seasons = $derived(reign.seasons.length);
  const last = $derived(reign.seasons.at(-1)!.season);
  const WORDS = [
    'No',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
  ];
  const span = $derived(
    `${WORDS[seasons]} ${seasons === 1 ? 'season' : 'seasons'}, from the spring of year 1 to the ${seasonName(last)} of year ${yearOf(last)}`,
  );
  const reason = $derived(
    reign.end === 'revolt'
      ? `The reign ended early, in the ${seasonName(last)} of year ${yearOf(last)}: stability fell to nothing, and the people rose.`
      : reign.end === 'bankrupt'
        ? `The reign ended early, in the ${seasonName(last)} of year ${yearOf(last)}: two seasons in debt, and the bankers called in the crown.`
        : `A full reign of ${SEASONS} seasons.`,
  );
  const f = $derived(followedView(reign));
  const followedCount = $derived(f.byAdvisor.reduce((n, r) => n + r.followed, 0));
  const most = $derived(Math.max(1, ...f.byAdvisor.map((r) => r.followed)));
  const principle = $derived(mainPrinciple(resolved(reign)));
  const k = $derived(reign.kingdom.measures);
  const NOW = $derived({
    gold: `${amount(k.gold)} crowns`,
    food: plural(k.food, 'month'),
    military: String(k.military),
    happiness: String(k.happiness),
    stability: `${k.stability}, ${stabilityWord(k.stability)}`,
  });
</script>

<div class="content wide" id="v-reign">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={true}>The end of the reign</h2>
    <p>{reason}</p>
  </div>
  <div class="screen">
    <section class="paper titlepage" aria-labelledby="rt-{id}">
      <p class="rk">Here ends the reign of Halvorne's ruler,</p>
      <h3 id="rt-{id}">{t.name}</h3>
      <p class="rspan">{span}</p>
      <p class="epitaph">“{t.epitaph}”</p>
    </section>
    <section class="dark charts reigncharts" aria-labelledby="rch-{id}">
      <h3 id="rch-{id}">
        The kingdom over {WORDS[seasons]!.toLowerCase()}
        {seasons === 1 ? 'season' : 'seasons'}
      </h3>
      <div class="chartrow five">
        {#each MEASURES as m (m)}
          <Chart measure={m} values={reign.history.map((h) => h[m])} now={NOW[m]} />
        {/each}
      </div>
    </section>
    <div class="reignrow">
      <section class="paper" aria-labelledby="rf-{id}">
        <h3 id="rf-{id}">The advice you followed</h3>
        <p class="bignum"><b>{followedCount}</b> of {plural(f.heard, 'piece')} of advice</p>
        {#if f.followed}
          <div class="stack" aria-hidden="true">
            <i class="s-right" style:flex-grow={f.tally.right}></i><i
              class="s-mixed"
              style:flex-grow={f.tally.mixed}
            ></i><i class="s-wrong" style:flex-grow={f.tally.wrong}></i>
          </div>
          <ul class="stackkey">
            <li class="right"><Icon name="right" />{f.tally.right} held up</li>
            <li class="mixed">
              <Icon name="mixed" />{f.tally.mixed}
              {f.tally.mixed === 1 ? 'was' : 'were'} mixed
            </li>
            <li class="wrong"><Icon name="wrong" />{f.tally.wrong} didn't</li>
          </ul>
        {/if}
        {#if f.byAdvisor.length}
          <h4 class="fbh">Whose advice you followed</h4>
          <ul class="fbars">
            {#each [...f.byAdvisor].sort((a, b) => b.followed - a.followed) as r (r.who)}
              <li>
                <span class="fb-n">{advisor(r.who).name}</span><span
                  class="fb-bar"
                  aria-hidden="true"
                >
                  <i style:width="{(r.followed / most) * 100}%"></i>
                </span><span class="fb-c">{r.followed} of {r.heard}</span>
              </li>
            {/each}
          </ul>
        {/if}
        {#if principle}
          <p class="principle">
            <Icon name="lamp" /><span>
              The principle that came up most: <b>{principleName(principle).toLowerCase()}.</b>
            </span>
          </p>
        {/if}
      </section>
      <section class="paper" aria-labelledby="rr-{id}">
        <h3 id="rr-{id}">The council's record</h3>
        <ul class="rrec">
          {#each f.byAdvisor as r (r.who)}
            {@const a = advisor(r.who)}
            <li>
              <span class="med" aria-hidden="true">{a.name[0]}</span><span>
                <b>{a.name}, {a.role}.</b>
                {recordLine(reign, r.who)}
              </span>
            </li>
          {/each}
        </ul>
      </section>
    </div>
    <div class="reignend">
      <button type="button" class="primary" onclick={() => session.newReign()}>
        <Icon name="crown" />Begin a new reign
      </button>
      <button type="button" class="secondary dk" onclick={() => session.go('chronicle')}>
        Back to the Chronicle
      </button>
    </div>
  </div>
</div>
