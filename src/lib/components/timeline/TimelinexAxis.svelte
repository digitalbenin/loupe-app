<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';
	import { timeYear } from 'd3-time';
	import { MARGIN } from './timelineUtils';

	const timelineStore = getTimelineStoreContext();
	const xScale = timelineStore.scale;
	const width = $derived(timelineStore.scale.range()[1]);
	const height = 30;
	const xAxis = $derived(axisTop(timelineStore.scale).tickPadding(4).tickSize(16));
	const xAxisYears = $derived(
		axisTop(timelineStore.scale)
			.ticks(timeYear.every(10))
			.tickSize(8)
			.tickFormat(() => '')
	);
	const xAxisYearsGrid = $derived(
		axisTop(timelineStore.scale)
			.ticks(timeYear.every(10))
			.tickSize(-timelineStore.root?.clientHeight || 0)
			.tickFormat(() => '')
	);
	function renderAxis(scale, axis) {
		return (element) => {
			select(element).call(axis);
		};
	}
</script>

<div style="margin: 0 {MARGIN}px;">
	<svg {width} {height} overflow="visible">
		<!-- <g
			class="grid"
			transform={`translate(0, ${height})`}
			{@attach renderAxis(xScale, xAxisYearsGrid)}
		/> -->
		<g
			class="years"
			transform={`translate(0, ${height})`}
			{@attach renderAxis(xScale, xAxisYears)}
		/>
		<g class="axis" transform={`translate(0, ${height})`} {@attach renderAxis(xScale, xAxis)} />
	</svg>
</div>

<style>
	.grid :global(.domain),
	.years :global(.domain) {
		display: none;
	}

	.years :global(.tick line),
	.axis :global(.tick line),
	.axis :global(.domain) {
		stroke: var(--bs-border-color);
	}

	.grid :global(.tick line) {
		stroke: var(--bs-gray-200);
	}

	.axis :global(.tick text) {
		font-size: 0.85rem;
	}
</style>
