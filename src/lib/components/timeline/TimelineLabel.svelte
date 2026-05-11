<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	const timelineStore = getTimelineStoreContext();

	const { category, totalWidth } = $props();

	const padding = 8;
	const start = $derived.by(() => {
		return totalWidth.start < timelineStore.range[1] / 2
			? totalWidth.start + totalWidth.width + padding
			: totalWidth.start - padding;
	});

	const position = $derived.by(() => {
		return totalWidth.start < timelineStore.range[1] / 2 ? 'start' : 'end';
	});
	$inspect(position);
</script>

<div
	class="position-absolute top-0 h-100 pe-none d-flex align-items-center"
	style="inset-inline-start: {start}px;transform: translateX({position === 'start'
		? '0%'
		: '-100%'});"
>
	<div class="fs-7">{category}</div>
</div>

<style>
	.fs-7 {
		font-size: 0.85rem;
	}
</style>
