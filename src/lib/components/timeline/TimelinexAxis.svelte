<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';

	const timelineStore = getTimelineStoreContext();
	const xScale = timelineStore.scale;
	const width = $derived(timelineStore.range[1]);
	const height = 30;
	function renderAxis(scale) {
		return (element) => {
			const xAxis = axisTop(timelineStore.scale);
			select(element).call(xAxis);
		};
	}
</script>

<div class="w-100 mx-4">
	<svg {width} {height} overflow="visible">
		<g transform={`translate(0, ${height - 2})`} {@attach renderAxis(xScale)} />
	</svg>
</div>
