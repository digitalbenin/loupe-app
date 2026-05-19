<script>
	import { IsInViewport } from 'runed';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	let { children } = $props();

	const timeLineStore = getTimelineStoreContext();

	const inViewport = new IsInViewport(() => timeLineStore.root, {
		threshold: 1
	});
</script>

<div
	class="overflow-x-auto overflow-y-hidden position-relative border border-bottom-0 vh-100"
	bind:this={timeLineStore.root}
	bind:clientWidth={timeLineStore.rootClientWidth}
	class:overflow-y-hidden={!inViewport.current}
	class:overflow-y-auto={inViewport.current}
>
	{@render children?.()}
</div>
