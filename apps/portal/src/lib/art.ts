/**
 * Box art is SVG markup from each game's manifest. Before inlining it, the portal makes it
 * fill its panel (cropping, like CSS object-fit: cover) and hides it from assistive tech:
 * the box's title already names the game.
 */
export function prepareArt(svg: string): string {
  const trimmed = svg.trim();
  if (!trimmed.startsWith('<svg')) throw new Error('Box art must start with <svg');
  return trimmed.replace(
    /^<svg\b/,
    '<svg preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" class="art-svg"',
  );
}
