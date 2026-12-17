<script lang="ts">
  import { t } from '../lib/store.svelte';
  let { title }: { title: string } = $props();
</script>

<h1>{title}</h1>
<p>{t('soon')}</p>

<style>
  h1 {
    font-size: 26px;
    font-weight: 800;
    margin: 0 0 8px;
  }
  p {
    color: var(--muted);
  }
</style>
