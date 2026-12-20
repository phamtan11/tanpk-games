// Box art: a 3 × 3 grid with the middle piece missing. See the `art` field in GameManifest.
export default `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 250">
<g class="overprint" fill="var(--blue)">
<rect x="308" y="33" width="56" height="56"/><rect x="372" y="33" width="56" height="56"/><rect x="436" y="33" width="56" height="56"/>
<rect x="308" y="97" width="56" height="56"/><rect x="436" y="97" width="56" height="56"/>
<rect x="308" y="161" width="56" height="56"/><rect x="372" y="161" width="56" height="56"/><rect x="436" y="161" width="56" height="56"/>
<rect x="112" y="150" width="40" height="40"/><rect x="664" y="54" width="40" height="40"/>
</g>
<rect x="372" y="97" width="56" height="56" fill="none" stroke="var(--ink)" stroke-width="3" stroke-dasharray="6 5"/>
<rect class="overprint" x="470" y="128" width="56" height="56" fill="var(--yellow)"/>
</svg>`;
