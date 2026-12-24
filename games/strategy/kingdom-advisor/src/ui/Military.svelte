<!--
  Military (screen specifications, "Military"): the war table with the threats and the
  garrisons, the army against what the threats need, the season's army spending, and the
  Marshal's standing advice.
-->
<script lang="ts">
  import type { ThreatId } from '../content/types.ts';
  import {
    advisor,
    armyNeed,
    ARMY_WORDS,
    capital,
    signed,
    threats,
    whenText,
  } from '../logic/present.ts';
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
    raids: 'quân cướp ở Trấn Bắc',
    pirates: 'hải tặc ngoài Cảng Muối',
    border: 'quân Kerrowan ở biên giới',
  };
  const TREND: Record<string, string> = { rising: 'Tăng', falling: 'Giảm', steady: 'Không đổi' };

  const summary = $derived(
    k.threats[need.worst] >= 2
      ? `Quân lực ${strength}, đối phó với ${WHERE[need.worst]}.`
      : `Quân lực ${strength}. Biên giới yên tĩnh.`,
  );

  /** Where the soldiers stand: half at the castle, the rest spread over the fort and the towns. */
  const garrisons = $derived.by(() => {
    const castle = Math.round(strength / 2);
    const fort = Math.round(strength / 4);
    const salt = Math.round(strength / 6);
    return [
      { id: 'castle', name: 'Lâu đài Vương Cốc', short: 'Lâu đài', n: castle },
      { id: 'fort', name: 'Đồn Trấn Bắc', short: 'Đồn bắc', n: fort },
      { id: 'saltmere', name: 'Cảng Muối', short: 'Cảng Muối', n: salt },
      {
        id: 'riverholds',
        name: 'Bến Sông',
        short: 'Bến Sông',
        n: Math.max(0, strength - castle - fort - salt),
      },
    ];
  });

  const cap = $derived(
    `Bàn tác chiến. ${list.map((t) => `${t.name}: ${t.word.toLowerCase()}, ${t.level}/5.`).join(' ')} ${strength} lính ở bốn đồn.`,
  );

  /** An army level's effect, against the level set now. */
  function armyChips(level: ArmyLevel) {
    const cur = ARMY_PAY[reign.policy.army];
    const pay = ARMY_PAY[level];
    const gold = pay.gold - cur.gold;
    const chips: { tone: 'up' | 'down' | 'later'; text: string; later?: boolean }[] = [];
    if (gold) chips.push({ tone: gold > 0 ? 'up' : 'down', text: `${signed(gold)} vàng` });
    if (pay.military)
      chips.push({
        tone: pay.military > 0 ? 'up' : 'down',
        text: `${signed(pay.military)} quân lực`,
      });
    if (pay.military) chips.push({ tone: 'later', text: whenText(ARMY_DELAY), later: true });
    return chips;
  }

  const brenna = advisor('brenna');
  const standing = $derived(
    need.short > 0
      ? `Tăng chi đi. Ta đang thiếu ${need.short} tay giáo so với mức cần, mà tân binh phải luyện hai mùa.`
      : 'Cứ tăng chi. Hoà bình chẳng kéo dài đâu, mà giáo binh phải luyện hai mùa.',
  );
</script>

<div class="content" id="v-military">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved}>Quân sự</h2>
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
        <h3 id="army-{id}">Quân đội</h3>
        <dl class="armystats">
          <div>
            <dt>Quân lực</dt>
            <dd class="big">{strength}</dd>
          </div>
          <div>
            <dt>Chi phí</dt>
            <dd>{-ARMY_PAY[session.draft.army].gold} vàng mỗi mùa</dd>
          </div>
          <div>
            <dt>Cần</dt>
            <dd>Khoảng {need.need}</dd>
          </div>
        </dl>
        <ul class="garrisons" aria-label="Đồn quân">
          {#each garrisons as g (g.id)}<li><span>{g.name}</span><b>{g.n}</b></li>{/each}
        </ul>
        <p class="need">
          <Icon name="swords" /><span>
            {#if need.short > 0}Cần khoảng <b>{need.need}</b> lính để chặn các mối đe doạ. Quân ta
              đang thiếu
              {need.short}, và cướp phá sẽ làm mất vàng và lòng dân.{:else}Cần khoảng
              <b>{need.need}</b> lính để chặn các mối đe doạ. Quân ta đủ.{/if}
          </span>
        </p>
        {#each levies as p, i (i)}
          {@const wait = p.due - reign.season}
          <p class="coming">
            <Icon name="later" /><span>
              {(p.effects.military ?? 0) > 0 ? 'Tân binh' : 'Lính giải ngũ'}:
              <b>{signed(p.effects.military ?? 0)}</b>
              {wait <= 0 ? 'cuối mùa' : whenText(wait)}
            </span>
          </p>
        {/each}
      </section>
      <section class="dark spend" aria-labelledby="spend-{id}">
        <h3 id="spend-{id}">Chi quân sự</h3>
        {#if ended}
          <p class="plede">Chính sách sẽ được đặt lại khi mùa sau bắt đầu.</p>
        {:else}
          <p class="plede">Thuộc chính sách của mùa. Có hiệu lực khi hết mùa.</p>
          <fieldset class="pol">
            <legend class="vh">Chi cho quân đội</legend>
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
                  {capital(ARMY_WORDS[level])}{#if reign.policy.army === level}
                    <span class="cur">hiện tại</span>{/if}
                </span><span class="pc">
                  {#if chips.length}{#each chips as c, i (i)}<span class="chip {c.tone}">
                        {#if c.later}<Icon name="later" />{/if}{c.text}
                      </span>{/each}{:else}<span class="nochg">Không đổi</span>{/if}
                </span>{#if level === 'raise'}<span class="pb">
                    <span class="med" aria-hidden="true">B</span>{brenna.name} ủng hộ
                  </span>{/if}
              </label>
            {/each}
          </fieldset>
        {/if}
      </section>
    </div>
  </div>
  <aside class="side" aria-label="Mối đe doạ và Thống chế">
    <section class="dark threats" aria-labelledby="threats-{id}">
      <h3 id="threats-{id}">Mối đe doạ</h3>
      <ul class="tlist">
        {#each list as t (t.id)}
          <li class:hot={t.level >= 3}>
            <span class="tic"><Icon name={ICON[t.id]} /></span>
            <div>
              <b class="tn">{t.name}</b>
              <span class="tlv">
                <span class="pips5" aria-hidden="true">
                  {#each { length: 5 }, i (i)}<i class:on={i < t.level}></i>{/each}
                </span>{t.word}, {t.level}/5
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
    <ul class="advisors standing" aria-label="Lời khuyên thường trực của Thống chế">
      <li class="adv lit" data-id="brenna">
        <div class="portrait"><Portrait who="brenna" /></div>
        <blockquote><p>{standing}</p></blockquote>
        <div class="plate">
          <cite>{brenna.name}<span>{brenna.role}</span></cite>
          <span class="wants"><Icon name="key" />Muốn: {brenna.wants}</span>
        </div>
      </li>
    </ul>
  </aside>
</div>
