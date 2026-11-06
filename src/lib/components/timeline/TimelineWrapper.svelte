<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	let { children } = $props();

	const timeLineStore = getTimelineStoreContext();
</script>

<div
	class="overflow-x-auto overflow-y-auto position-relative border border-bottom-0"
	style="height:calc(100vh - 155px); overflow-anchor: none;"
	bind:this={timeLineStore.root}
>
	<!-- {#if timeLineStore.rootClientWidth > 0 && timeLineStore.domainEDTF.length > 0} -->

	{#if timeLineStore.rootClientWidth > 0}
		{@render children?.()}
	{/if}
</div>
