<!-- A character as a coloured circle with an initial (visual-design-system.md §6). -->
<script lang="ts">
  import { CAST } from '../content/index.ts';
  import type { CharacterId } from '../content/types.ts';

  let { id }: { id: CharacterId } = $props();
</script>

<span class="avatar {id}" aria-hidden="true">{CAST[id].name.slice(0, 1)}</span>

<style>
  .avatar {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: var(--sim-bg);
    font-family: var(--sim-display);
    font-size: 1.125rem;
    font-weight: 700;
  }
  .linh {
    background: var(--sim-orange);
  }
  .minh {
    background: var(--sim-blue);
  }
  .trang {
    background: var(--sim-green);
  }
  .huy {
    background: var(--sim-amber);
  }
  .sarah {
    background: #c9b8f0;
  }
  .nam {
    background: var(--sim-muted);
  }
</style>
