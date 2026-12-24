// Box art: a crown made of a row of triangles over a bar, and the yellow wax seal pressed on its
// corner (docs/design/kingdom-artwork-manifest.md, S09). See the `art` field in GameManifest.
export default `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 250">
<g class="overprint" fill="var(--green)">
<polygon points="280,150 304,84 328,150"/><polygon points="328,150 352,64 376,150"/><polygon points="376,150 400,40 424,150"/><polygon points="424,150 448,64 472,150"/><polygon points="472,150 496,84 520,150"/>
<rect x="280" y="150" width="240" height="40"/>
<polygon points="118,186 142,144 166,186"/><polygon points="642,92 666,50 690,92"/>
</g>
<g fill="var(--ink)"><circle cx="340" cy="170" r="7"/><circle cx="400" cy="170" r="7"/><circle cx="460" cy="170" r="7"/></g>
<circle class="overprint" cx="526" cy="196" r="32" fill="var(--yellow)"/>
<circle cx="526" cy="196" r="32" fill="none" stroke="var(--ink)" stroke-width="4"/>
</svg>`;
