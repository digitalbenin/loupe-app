<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';
	import { timeYear } from 'd3-time';
	import { MARGIN, OBJECT_PREVIEW_WIDTH } from './timelineUtils';

	const timelineStore = getTimelineStoreContext();
	const xScale = timelineStore.scale;
	const width = $derived(timelineStore.scale.range()[1]);
	const totalHeight = $derived(timelineStore.root?.scrollHeight || 0);
	const xAxisYearsGrid = $derived(
		axisTop(timelineStore.scale)
			.ticks(timeYear.every(10))
			.tickSize(-totalHeight)
			.tickFormat(() => '')
	);
	function renderAxis(scale, axis) {
		return (element) => {
			select(element).call(axis);
		};
	}
</script>

<div
	class="position-absolute top-0 bottom-0 pe-none"
	style="left: {OBJECT_PREVIEW_WIDTH}px; width: {width}px;margin: 0 {MARGIN}px;"
>
	<svg {width} overflow="visible">
		<g class="grid" {@attach renderAxis(xScale, xAxisYearsGrid)} />
	</svg>
</div>

<style>
	.grid :global(.domain) {
		display: none;
	}

	.grid :global(.tick line) {
		stroke: var(--bs-gray-200);
	}
</style>
