<!--
  The end of the reign (screen specifications, "Chronicle: the end of the reign"): the ruler's
  title, the kingdom over the reign, the advice followed and how it held up, and each
  advisor's record. A reign that ended early says why first.
-->
<script lang="ts">
  import { MEASURES } from '../content/types.ts';
  import { advisor, amount, followedView, principleName, recordLine } from '../logic/present.ts';
  import { SEASONS, type ReignState } from '../logic/reign.ts';
  import { yearOf } from '../logic/season.ts';
  import { capital } from '../logic/present.ts';
  import { numberWord, seasonWord, stabilityLabel } from '../logic/words.ts';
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
  const span = $derived(
    `${capital(numberWord(seasons))} mùa, từ mùa xuân năm 1 đến mùa ${seasonWord(last)} năm ${yearOf(last)}`,
  );
  const reason = $derived(
    reign.end === 'revolt'
      ? `Triều đại kết thúc sớm vào mùa ${seasonWord(last)} năm ${yearOf(last)}: ổn định tan tành, và dân chúng nổi dậy.`
      : reign.end === 'bankrupt'
        ? `Triều đại kết thúc sớm vào mùa ${seasonWord(last)} năm ${yearOf(last)}: hai mùa mắc nợ, và các chủ ngân hàng đòi lấy vương miện.`
        : `Một triều đại trọn ${SEASONS} mùa.`,
  );
  const f = $derived(followedView(reign));
  const followedCount = $derived(f.byAdvisor.reduce((n, r) => n + r.followed, 0));
  const most = $derived(Math.max(1, ...f.byAdvisor.map((r) => r.followed)));
  const principle = $derived(mainPrinciple(resolved(reign)));
  const k = $derived(reign.kingdom.measures);
  const NOW = $derived({
    gold: `${amount(k.gold)} đồng`,
    food: `${k.food} tháng`,
    military: String(k.military),
    happiness: String(k.happiness),
    stability: `${k.stability}, ${stabilityLabel(k.stability)}`,
  });
</script>

<div class="content wide" id="v-reign">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={true}>Hồi kết triều đại</h2>
    <p>{reason}</p>
  </div>
  <div class="screen">
    <section class="paper titlepage" aria-labelledby="rt-{id}">
      <p class="rk">Khép lại triều đại của người trị vì Halvorne, được sử sách gọi là</p>
      <h3 id="rt-{id}">{t.name}</h3>
      <p class="rspan">{span}</p>
      <p class="epitaph">“{t.epitaph}”</p>
    </section>
    <section class="dark charts reigncharts" aria-labelledby="rch-{id}">
      <h3 id="rch-{id}">
        Vương quốc qua {numberWord(seasons)} mùa
      </h3>
      <div class="chartrow five">
        {#each MEASURES as m (m)}
          <Chart measure={m} values={reign.history.map((h) => h[m])} now={NOW[m]} />
        {/each}
      </div>
    </section>
    <div class="reignrow">
      <section class="paper" aria-labelledby="rf-{id}">
        <h3 id="rf-{id}">Lời khuyên bạn đã làm theo</h3>
        <p class="bignum"><b>{followedCount}</b> trên {f.heard} lời khuyên</p>
        {#if f.followed}
          <div class="stack" aria-hidden="true">
            <i class="s-right" style:flex-grow={f.tally.right}></i><i
              class="s-mixed"
              style:flex-grow={f.tally.mixed}
            ></i><i class="s-wrong" style:flex-grow={f.tally.wrong}></i>
          </div>
          <ul class="stackkey">
            <li class="right"><Icon name="right" />{f.tally.right} đúng</li>
            <li class="mixed">
              <Icon name="mixed" />{f.tally.mixed} đúng một phần
            </li>
            <li class="wrong"><Icon name="wrong" />{f.tally.wrong} không đúng</li>
          </ul>
        {/if}
        {#if f.byAdvisor.length}
          <h4 class="fbh">Bạn đã nghe theo ai</h4>
          <ul class="fbars">
            {#each [...f.byAdvisor].sort((a, b) => b.followed - a.followed) as r (r.who)}
              <li>
                <span class="fb-n">{advisor(r.who).name}</span><span
                  class="fb-bar"
                  aria-hidden="true"
                >
                  <i style:width="{(r.followed / most) * 100}%"></i>
                </span><span class="fb-c">{r.followed}/{r.heard}</span>
              </li>
            {/each}
          </ul>
        {/if}
        {#if principle}
          <p class="principle">
            <Icon name="lamp" /><span>
              Nguyên tắc xuất hiện nhiều nhất: <b>{principleName(principle).toLowerCase()}.</b>
            </span>
          </p>
        {/if}
      </section>
      <section class="paper" aria-labelledby="rr-{id}">
        <h3 id="rr-{id}">Thành tích hội đồng</h3>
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
        <Icon name="crown" />Bắt đầu triều đại mới
      </button>
      <button type="button" class="secondary dk" onclick={() => session.go('chronicle')}>
        Về Sử ký
      </button>
    </div>
  </div>
</div>
