<script>
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';
	import { MARGIN } from './timelineUtils';

	const timelineStore = getTimelineStoreContext();
	const xScale = timelineStore.scale;
	const width = $derived(timelineStore.scale.range()[1]);
	const height = 30;
	function renderAxis(scale) {
		return (element) => {
			const xAxis = axisTop(timelineStore.scale);
			select(element).call(xAxis);
		};
	}
</script>

<div style="margin: 0 {MARGIN}px;">
	<svg {width} {height}>
		<g transform={`translate(0, ${height})`} {@attach renderAxis(xScale)} />
	</svg>
</div>
