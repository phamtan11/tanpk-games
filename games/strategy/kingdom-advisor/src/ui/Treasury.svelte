<!--
  The treasury (screen specifications, "Treasury"): the ledger, last season's and the one
  expected under the policy being set, gold and food over the reign, and the season's taxes and
  trade.
-->
<script lang="ts">
  import { NEIGHBOUR_IDS, type NeighbourId } from '../content/types.ts';
  import {
    amount,
    capital,
    fmt,
    harvestRange,
    neighbour,
    signed,
    TAX_WORDS,
    ARMY_WORDS,
  } from '../logic/present.ts';
  import type { ReignState } from '../logic/reign.ts';
  import {
    HIGH_TAX_UNHAPPY,
    ledger,
    TAX_RATES,
    TAXES,
    tradeIncome,
    willTrade,
    type Tax,
  } from '../logic/season.ts';
  import { applyEffects } from '../logic/kingdom.ts';
  import { relationLabel, seasonWord } from '../logic/words.ts';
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
  const now = $derived(capital(seasonWord(reign.season)));
  const lastName = $derived(last ? capital(seasonWord(last.season)) : '');
  const harvest = $derived(harvestRange(reign.season));
  const ended = $derived(reign.phase === 'ended' || reign.phase === 'year');
  const cols = $derived(1 + (last ? 1 : 0) + (ended ? 0 : 1));

  const tradeRows = $derived(
    NEIGHBOUR_IDS.filter((n) => draft.trade[n] || k.trade[n] || (last?.ledger.trade[n] ?? 0) > 0),
  );
  const summary = $derived.by(() => {
    const gold = `${amount(k.measures.gold)} đồng vàng.`;
    if (book.total < 0) return `${gold} Chi vượt thu ${fmt(book.total)} mỗi mùa.`;
    if (book.total > 0) return `${gold} Thu vượt chi ${fmt(book.total)} mỗi mùa.`;
    return `${gold} Thu chi cân bằng.`;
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
      chips.push({ tone: happiness > 0 ? 'up' : 'down', text: `${signed(happiness)} lòng dân` });
    if (gold) chips.push({ tone: gold > 0 ? 'up' : 'down', text: `${signed(gold)} vàng` });
    if (tax === 'high' && k.measures.happiness < HIGH_TAX_UNHAPPY.below + 6)
      chips.push({ tone: 'unk', text: '? ổn định' });
    return chips;
  }

  /** What a trade switch does, or why it can't change. */
  function tradeNote(n: NeighbourId): {
    chip?: { tone: 'up' | 'down'; text: string };
    why?: string;
  } {
    const name = neighbour(n).name;
    if (session.tradeInCouncil(n))
      return { why: `Hội đồng sẽ quyết định trong mùa ${seasonWord(reign.season)} này.` };
    if (k.trade[n]) {
      const chip = { tone: 'up' as const, text: `+${tradeIncome(k, n)} vàng mỗi mùa` };
      return draft.trade[n]
        ? { chip }
        : { chip, why: `Ngừng buôn bán sẽ mất thiện cảm của ${name}.` };
    }
    if (!willTrade(k, n))
      return {
        why: `${name} đang ${relationLabel(k.relations[n]).toLowerCase()}: chưa thân thiện thì chưa chịu buôn bán.`,
      };
    const income = tradeIncome(applyEffects(k, { trade: { [n]: true } }), n);
    return {
      chip: { tone: 'up', text: `+${income} vàng mỗi mùa` },
      why: `${name} đang ${relationLabel(k.relations[n]).toLowerCase()}, và sẽ đồng ý.`,
    };
  }
</script>

<div class="content" id="v-treasury">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved && !session.policyStep}>Ngân khố</h2>
    <p>{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <div class="screen">
    <section class="paper ledger" aria-labelledby="ledger-{id}">
      <h3 id="ledger-{id}">Sổ ngân khố</h3>
      <table class="ltable">
        <caption>Vàng, tính bằng đồng</caption>
        <thead>
          <tr>
            <th scope="col">Khoản</th>
            {#if last}<th scope="col" class="n">{lastName}</th>{/if}
            {#if !ended}<th scope="col" class="n">{now}, dự kiến</th>{/if}
          </tr>
        </thead>
        <tbody>
          <tr class="grp"><th scope="rowgroup" colspan={cols}>Thu</th></tr>
          <tr>
            <th scope="row">Thuế, {TAX_WORDS[draft.tax]}</th>
            {#if last}<td class="n">{amount(last.ledger.tax)}</td>{/if}
            {#if !ended}<td class="n">{amount(book.tax)}</td>{/if}
          </tr>
          {#each tradeRows as n (n)}
            <tr>
              <th scope="row">Giao thương với {neighbour(n).name}</th>
              {#if last}<td class="n">
                  {last.ledger.trade[n] ? amount(last.ledger.trade[n]) : '—'}
                </td>{/if}
              {#if !ended}<td class="n">{book.trade[n] ? amount(book.trade[n]) : '—'}</td>{/if}
            </tr>
          {/each}
          <tr>
            <th scope="row">Thuế cầu đường và chợ</th>
            {#if last}<td class="n">{amount(last.ledger.markets)}</td>{/if}
            {#if !ended}<td class="n">{amount(book.markets)}</td>{/if}
          </tr>
          <tr class="grp"><th scope="rowgroup" colspan={cols}>Chi</th></tr>
          <tr>
            <th scope="row">Quân đội, {ARMY_WORDS[draft.army]}</th>
            {#if last}<td class="n neg">{amount(last.ledger.army)}</td>{/if}
            {#if !ended}<td class="n neg">{amount(book.army)}</td>{/if}
          </tr>
          <tr>
            <th scope="row">Triều đình</th>
            {#if last}<td class="n neg">{amount(last.ledger.court)}</td>{/if}
            {#if !ended}<td class="n neg">{amount(book.court)}</td>{/if}
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Cả mùa</th>
            {#if last}<td class={cls(last.ledger.total)}>{amount(last.ledger.total)}</td>{/if}
            {#if !ended}<td class={cls(book.total)}>{amount(book.total)}</td>{/if}
          </tr>
        </tfoot>
      </table>
      <table class="ltable food">
        <caption>Lương thực, tính bằng tháng dự trữ</caption>
        <thead>
          <tr>
            <th scope="col">Khoản</th>
            {#if last}<th scope="col" class="n">{lastName}</th>{/if}
            {#if !ended}<th scope="col" class="n">{now}, dự kiến</th>{/if}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Vụ mùa</th>
            {#if last}<td class="n">{last.harvest}</td>{/if}
            {#if !ended}<td class="n">
                <span class="q">? {harvest[0]} đến {harvest[1]}</span>
              </td>{/if}
          </tr>
          <tr>
            <th scope="row">Đã ăn</th>
            {#if last}<td class="n neg">{amount(last.ledger.eaten)}</td>{/if}
            {#if !ended}<td class="n neg">{amount(book.eaten)}</td>{/if}
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Cả mùa</th>
            {#if last}<td class={cls(last.harvest + last.ledger.eaten)}>
                {amount(last.harvest + last.ledger.eaten)}
              </td>{/if}
            {#if !ended}<td class="n">
                <span class="q">
                  ? {amount(harvest[0] + book.eaten)} đến {amount(harvest[1] + book.eaten)}
                </span>
              </td>{/if}
          </tr>
        </tfoot>
      </table>
      {#if !ended}
        <p class="lnote">
          <Icon name="unk" /><span>
            Số dự kiến của mùa {seasonWord(reign.season)} tính theo chính sách đang đặt. Sắc lệnh được
            cộng thêm khi đóng dấu, còn vụ mùa thì chưa chắc. Kho đang có {k.measures.food} tháng lương
            thực.
          </span>
        </p>
      {/if}
    </section>
    <section class="dark charts" aria-labelledby="charts-{id}">
      <h3 id="charts-{id}">Qua triều đại</h3>
      <div class="chartrow">
        <Chart
          measure="gold"
          values={reign.history.map((m) => m.gold)}
          now="{amount(k.measures.gold)} hiện tại"
          start="{amount(reign.history[0]!.gold)} lúc đầu"
          toCome
        />
        <Chart
          measure="food"
          values={reign.history.map((m) => m.food)}
          now="{k.measures.food} tháng hiện tại"
          start="{reign.history[0]!.food} lúc đầu"
          toCome
        />
      </div>
    </section>
  </div>
  <aside class="side" aria-label="Chính sách mùa này">
    <section class="dark policy" aria-labelledby="policy-{id}">
      <h3 id="policy-{id}" tabindex="-1" use:focusIf={session.moved && session.policyStep}>
        Chính sách mùa này
      </h3>
      {#if ended}
        <p class="plede">Chính sách sẽ được đặt lại khi mùa sau bắt đầu.</p>
      {:else}
        <p class="plede">Có hiệu lực khi hết mùa. Trước đó bạn đổi được.</p>
        <fieldset class="pol">
          <legend>Thuế</legend>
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
                {capital(TAX_WORDS[tax])}{#if reign.policy.tax === tax}
                  <span class="cur">hiện tại</span>{/if}
              </span><span class="pc">
                {#if chips.length}{#each chips as c, i (i)}<span class="chip {c.tone}">
                      {c.text}
                    </span>{/each}{:else}<span class="nochg">Không đổi</span>{/if}
              </span>
            </label>
          {/each}
        </fieldset>
        <fieldset class="pol">
          <legend>Giao thương</legend>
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
              /><span class="st">Buôn bán với {neighbour(n).name}</span><span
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
          Chi cho quân đội đặt ở <ViewLink {session} to="military">Quân sự</ViewLink>.
        </p>
      {/if}
    </section>
  </aside>
</div>
