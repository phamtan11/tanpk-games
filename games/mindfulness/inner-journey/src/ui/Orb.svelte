<!--
  The light that breathes, for when there's no river to hang it over: River Breathing from the
  title, and in a browser that can't draw the world. With less motion it keeps its size, and
  brightens and dims.
-->
<script lang="ts">
  let { full, motion }: { full: number; motion: boolean } = $props();
</script>

<div class="air" aria-hidden="true">
  <div
    class="orb"
    style:transform="scale({motion ? 0.36 + 0.64 * full : 0.76})"
    style:opacity={motion ? 0.86 + 0.14 * full : 0.4 + 0.6 * full}
  ></div>
</div>

<style>
  .air {
    grid-area: 1 / 1;
    display: grid;
    place-items: center;
    padding-bottom: 14vh;
    /* Dusk around it, so the light has something to shine in. */
    background: radial-gradient(
      ellipse 75% 90% at 50% 43%,
      rgb(16 41 47 / 62%) 0%,
      rgb(16 41 47 / 56%) 45%,
      rgb(16 41 47 / 72%) 100%
    );
  }
  .orb {
    width: min(46vmin, 380px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(
      circle at 50% 46%,
      #fffbee 0%,
      #fdf0cf 34%,
      #f7d99a 66%,
      #f2c46d 92%,
      #eab75f 100%
    );
    box-shadow:
      0 0 40px 10px rgb(242 196 109 / 48%),
      0 0 140px 56px rgb(242 196 109 / 24%),
      0 0 260px 120px rgb(185 162 232 / 16%);
  }
  @media (forced-colors: active) {
    .air {
      background: Canvas;
    }
    .orb {
      border: 4px solid CanvasText;
      background: Highlight;
      forced-color-adjust: none;
    }
  }
</style>
