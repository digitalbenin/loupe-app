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

	const xAxis = $derived(
		axisTop(timelineStore.scale).ticks(timelineStore.realTicksCount).tickPadding(6).tickSize(12)
	);

	function renderAxis(axis) {
		return (element) => {
			select(element).call(axis);
		};
	}
</script>

<div style="margin: 0 {MARGIN}px;">
	<svg {width} {height} overflow="visible">
		<g class="axis" transform={`translate(0, ${height})`} {@attach renderAxis(xAxis)} />
	</svg>
</div>

<style>
	.axis :global(.domain) {
		display: none;
	}

	.axis :global(.tick line) {
		stroke: var(--bs-border-color);
	}

	.axis :global(.tick text) {
		font-size: 0.85rem;
	}
</style>
