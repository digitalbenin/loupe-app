<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';
	import { MARGIN, OBJECT_PREVIEW_WIDTH } from './timelineUtils';

	const timelineStore = getTimelineStoreContext();
	const xScale = timelineStore.scale;
	const width = $derived(timelineStore.scale.range()[1]);
	const totalHeight = $derived(timelineStore.rootScrollHeight);

	const xAxisYearsGrid = $derived(
		axisTop(timelineStore.scale)
			.ticks(timelineStore.realTicksCount)
			.tickSize(-totalHeight)
			.tickFormat(() => '')
	);
	function renderAxis(axis) {
		return (element) => {
			select(element).call(axis);
		};
	}
</script>

<div
	class="position-absolute pe-none"
	style="left: {OBJECT_PREVIEW_WIDTH}px; width: {width}px;margin: 0 {MARGIN}px; height: {totalHeight}px; top:30px;"
>
	<svg {width} height={totalHeight} overflow="visible">
		<g class="grid" {@attach renderAxis(xAxisYearsGrid)} />
	</svg>
</div>

<style>
	.grid :global(.domain) {
		display: none;
	}

	.grid :global(.tick line) {
		stroke: var(--bs-border-color);
	}
</style>
