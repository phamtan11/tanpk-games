<!--
  The treasury (screen specifications, "Treasury"): the ledger, last season's and the one
  expected under the policy being set, gold and food over the reign, and the season's taxes and
  trade.
-->
<script lang="ts">
  import { NEIGHBOUR_IDS, type NeighbourId } from '../content/types.ts';
  import { relationWord } from '../logic/kingdom.ts';
  import {
    amount,
    capital,
    fmt,
    harvestRange,
    neighbour,
    plural,
    signed,
    TAX_WORDS,
    ARMY_WORDS,
  } from '../logic/present.ts';
  import type { ReignState } from '../logic/reign.ts';
  import {
    HIGH_TAX_UNHAPPY,
    ledger,
    seasonName,
    TAX_RATES,
    TAXES,
    tradeIncome,
    willTrade,
    type Tax,
  } from '../logic/season.ts';
  import { applyEffects } from '../logic/kingdom.ts';
  import Icon from './art/Icon.svelte';
  import Chart from './Chart.svelte';
  import { focusIf } from './focus.ts';
  import NextCard from './NextCard.svelte';
  import type { Session } from './session.svelte.ts';
  import ViewLink from './ViewLink.svelte';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  const k = $derived(reign.kingdom);
  const draft = $derived(session.draft);
  const last = $derived(reign.seasons.at(-1));
  const book = $derived(ledger(k, draft, reign.season));
  const now = $derived(capital(seasonName(reign.season)));
  const lastName = $derived(last ? capital(seasonName(last.season)) : '');
  const harvest = $derived(harvestRange(reign.season));
  const ended = $derived(reign.phase === 'ended' || reign.phase === 'year');
  const cols = $derived(1 + (last ? 1 : 0) + (ended ? 0 : 1));

  const tradeRows = $derived(
    NEIGHBOUR_IDS.filter((n) => draft.trade[n] || k.trade[n] || (last?.ledger.trade[n] ?? 0) > 0),
  );
  const summary = $derived.by(() => {
    const gold = `${amount(k.measures.gold)} crowns.`;
    if (book.total < 0) return `${gold} Spending outruns income by ${fmt(book.total)} a season.`;
    if (book.total > 0) return `${gold} Income outruns spending by ${fmt(book.total)} a season.`;
    return `${gold} Income and spending are even.`;
  });

  const cls = (n: number) => (n < 0 ? 'n neg' : n > 0 ? 'n pos' : 'n');

  /** A tax rate's effect each season, against the rate set now. */
  function taxChips(tax: Tax): { tone: 'up' | 'down' | 'unk'; text: string }[] {
    const cur = TAX_RATES[reign.policy.tax];
    const rate = TAX_RATES[tax];
    const chips: { tone: 'up' | 'down' | 'unk'; text: string }[] = [];
    const gold = rate.gold - cur.gold;
    const happiness = rate.happiness - cur.happiness;
    if (happiness)
      chips.push({ tone: happiness > 0 ? 'up' : 'down', text: `${signed(happiness)} happiness` });
    if (gold) chips.push({ tone: gold > 0 ? 'up' : 'down', text: `${signed(gold)} gold` });
    if (tax === 'high' && k.measures.happiness < HIGH_TAX_UNHAPPY.below + 6)
      chips.push({ tone: 'unk', text: '? stability' });
    return chips;
  }

  /** What a trade switch does, or why it can't change. */
  function tradeNote(n: NeighbourId): {
    chip?: { tone: 'up' | 'down'; text: string };
    why?: string;
  } {
    const name = neighbour(n).name;
    if (session.tradeInCouncil(n))
      return { why: `Decided in the council this ${seasonName(reign.season)}.` };
    if (k.trade[n]) {
      const chip = { tone: 'up' as const, text: `+${tradeIncome(k, n)} gold a season` };
      return draft.trade[n] ? { chip } : { chip, why: `Closing it costs ${name}'s goodwill.` };
    }
    if (!willTrade(k, n))
      return {
        why: `${name} is ${relationWord(k.relations[n]).toLowerCase()}: it won't trade until it's friendly.`,
      };
    const income = tradeIncome(applyEffects(k, { trade: { [n]: true } }), n);
    return {
      chip: { tone: 'up', text: `+${income} gold a season` },
      why: `${name} is ${relationWord(k.relations[n]).toLowerCase()}, and will agree.`,
    };
  }
</script>

<div class="content" id="v-treasury">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved && !session.policyStep}>Treasury</h2>
    <p>{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <div class="screen">
    <section class="paper ledger" aria-labelledby="ledger-{id}">
      <h3 id="ledger-{id}">The ledger</h3>
      <table class="ltable">
        <caption>Gold, in crowns</caption>
        <thead>
          <tr>
            <th scope="col">Line</th>
            {#if last}<th scope="col" class="n">{lastName}</th>{/if}
            {#if !ended}<th scope="col" class="n">{now}, expected</th>{/if}
          </tr>
        </thead>
        <tbody>
          <tr class="grp"><th scope="rowgroup" colspan={cols}>Income</th></tr>
          <tr>
            <th scope="row">Taxes, {TAX_WORDS[draft.tax]}</th>
            {#if last}<td class="n">{amount(last.ledger.tax)}</td>{/if}
            {#if !ended}<td class="n">{amount(book.tax)}</td>{/if}
          </tr>
          {#each tradeRows as n (n)}
            <tr>
              <th scope="row">Trade with {neighbour(n).name}</th>
              {#if last}<td class="n">
                  {last.ledger.trade[n] ? amount(last.ledger.trade[n]) : '—'}
                </td>{/if}
              {#if !ended}<td class="n">{book.trade[n] ? amount(book.trade[n]) : '—'}</td>{/if}
            </tr>
          {/each}
          <tr>
            <th scope="row">Tolls and markets</th>
            {#if last}<td class="n">{amount(last.ledger.markets)}</td>{/if}
            {#if !ended}<td class="n">{amount(book.markets)}</td>{/if}
          </tr>
          <tr class="grp"><th scope="rowgroup" colspan={cols}>Spending</th></tr>
          <tr>
            <th scope="row">The army, {ARMY_WORDS[draft.army]}</th>
            {#if last}<td class="n neg">{amount(last.ledger.army)}</td>{/if}
            {#if !ended}<td class="n neg">{amount(book.army)}</td>{/if}
          </tr>
          <tr>
            <th scope="row">The court</th>
            {#if last}<td class="n neg">{amount(last.ledger.court)}</td>{/if}
            {#if !ended}<td class="n neg">{amount(book.court)}</td>{/if}
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">The season</th>
            {#if last}<td class={cls(last.ledger.total)}>{amount(last.ledger.total)}</td>{/if}
            {#if !ended}<td class={cls(book.total)}>{amount(book.total)}</td>{/if}
          </tr>
        </tfoot>
      </table>
      <table class="ltable food">
        <caption>Food, in months of stores</caption>
        <thead>
          <tr>
            <th scope="col">Line</th>
            {#if last}<th scope="col" class="n">{lastName}</th>{/if}
            {#if !ended}<th scope="col" class="n">{now}, expected</th>{/if}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">The harvest</th>
            {#if last}<td class="n">{last.harvest}</td>{/if}
            {#if !ended}<td class="n">
                <span class="q">? {harvest[0]} to {harvest[1]}</span>
              </td>{/if}
          </tr>
          <tr>
            <th scope="row">Eaten</th>
            {#if last}<td class="n neg">{amount(last.ledger.eaten)}</td>{/if}
            {#if !ended}<td class="n neg">{amount(book.eaten)}</td>{/if}
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">The season</th>
            {#if last}<td class={cls(last.harvest + last.ledger.eaten)}>
                {amount(last.harvest + last.ledger.eaten)}
              </td>{/if}
            {#if !ended}<td class="n">
                <span class="q">
                  ? {amount(harvest[0] + book.eaten)} to {amount(harvest[1] + book.eaten)}
                </span>
              </td>{/if}
          </tr>
        </tfoot>
      </table>
      {#if !ended}
        <p class="lnote">
          <Icon name="unk" /><span>
            {now} is expected with this season's policy. Decrees add to it when they're sealed, and the
            harvest is uncertain. The stores hold {plural(k.measures.food, 'month')} of food.
          </span>
        </p>
      {/if}
    </section>
    <section class="dark charts" aria-labelledby="charts-{id}">
      <h3 id="charts-{id}">Over the reign</h3>
      <div class="chartrow">
        <Chart
          measure="gold"
          values={reign.history.map((m) => m.gold)}
          now="{amount(k.measures.gold)} now"
          start="{amount(reign.history[0]!.gold)} at the start"
          toCome
        />
        <Chart
          measure="food"
          values={reign.history.map((m) => m.food)}
          now="{plural(k.measures.food, 'month')} now"
          start="{reign.history[0]!.food} at the start"
          toCome
        />
      </div>
    </section>
  </div>
  <aside class="side" aria-label="The season's policy">
    <section class="dark policy" aria-labelledby="policy-{id}">
      <h3 id="policy-{id}" tabindex="-1" use:focusIf={session.moved && session.policyStep}>
        The season's policy
      </h3>
      {#if ended}
        <p class="plede">The policy is set again when the next season begins.</p>
      {:else}
        <p class="plede">It takes effect when the season ends. You can change it until then.</p>
        <fieldset class="pol">
          <legend>Taxes</legend>
          {#each TAXES as tax (tax)}
            {@const chips = taxChips(tax)}
            <label class="po">
              <input
                type="radio"
                name="tax-{id}"
                value={tax}
                checked={draft.tax === tax}
                onchange={() => session.setTax(tax)}
              /><span class="pt">
                {capital(tax)}{#if reign.policy.tax === tax}
                  <span class="cur">now</span>{/if}
              </span><span class="pc">
                {#if chips.length}{#each chips as c, i (i)}<span class="chip {c.tone}">
                      {c.text}
                    </span>{/each}{:else}<span class="nochg">No change</span>{/if}
              </span>
            </label>
          {/each}
        </fieldset>
        <fieldset class="pol">
          <legend>Trade</legend>
          {#each NEIGHBOUR_IDS as n (n)}
            {@const note = tradeNote(n)}
            {@const can = session.canTrade(n)}
            <label class="sw" class:dis={!can}>
              <input
                type="checkbox"
                role="switch"
                value={n}
                checked={can ? draft.trade[n] : k.trade[n]}
                disabled={!can}
                aria-describedby="tr-{id}-{n}"
                onchange={(e) => session.setTrade(n, e.currentTarget.checked)}
              /><span class="st">Trade with {neighbour(n).name}</span><span
                class="pc"
                id="tr-{id}-{n}"
              >
                {#if note.chip}<span class="chip {note.chip.tone}">
                    {note.chip.text}
                  </span>{/if}{#if note.why}<span class="why">{note.why}</span>{/if}
              </span>
            </label>
          {/each}
        </fieldset>
        <p class="pnote">
          Army spending is set in <ViewLink {session} to="military">Military</ViewLink>.
        </p>
      {/if}
    </section>
  </aside>
</div>
