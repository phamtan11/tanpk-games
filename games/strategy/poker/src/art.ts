// Box art: the oval table from above, five seats, a stack of chips and the dealer button as a
// triangle. No playing cards (docs/poker-concept.md, Legal and brand). See the `art` field in
// GameManifest.
export default `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 250">
<ellipse class="overprint" cx="400" cy="125" rx="235" ry="84" fill="var(--green)"/>
<ellipse cx="400" cy="125" rx="190" ry="56" fill="none" stroke="var(--ink)" stroke-width="4"/>
<g fill="var(--ink)">
<circle cx="241" cy="44" r="17"/><circle cx="559" cy="44" r="17"/>
<circle cx="143" cy="156" r="17"/><circle cx="657" cy="156" r="17"/>
</g>
<circle class="overprint" cx="400" cy="225" r="19" fill="var(--yellow)"/>
<circle cx="400" cy="225" r="19" fill="none" stroke="var(--ink)" stroke-width="4"/>
<g fill="var(--yellow)" stroke="var(--ink)" stroke-width="4">
<ellipse cx="420" cy="140" rx="40" ry="13"/><ellipse cx="420" cy="126" rx="40" ry="13"/><ellipse cx="420" cy="112" rx="40" ry="13"/>
<polygon points="318,98 336,128 300,128"/>
</g>
</svg>`;
