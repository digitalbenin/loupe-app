<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	let { children } = $props();

	const timeLineStore = getTimelineStoreContext();
</script>

<div
	class="overflow-x-auto overflow-y-auto position-relative border border-bottom-0 vh-100"
	bind:this={timeLineStore.root}
	bind:clientWidth={timeLineStore.rootClientWidth}
>
	{@render children?.()}
</div>
