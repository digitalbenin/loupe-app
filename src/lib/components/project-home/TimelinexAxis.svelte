<script>
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';

	const { xScale, width, ticksHeigth } = $props();

	const height = 30;
	function renderAxis(scale) {
		return (element) => {
			const xAxis = axisTop(scale).tickSize(-ticksHeigth).tickSizeOuter(0);
			select(element).call(xAxis);
		};
	}
</script>

<div class="w-100 bg-white">
	<svg {width} {height} class="overflow-visible">
		<g class="axis" transform={`translate(0, ${height - 1})`} {@attach renderAxis(xScale)} />
	</svg>
</div>

<style>
	:global(.axis .tick line) {
		stroke: var(--bs-gray-300);
	}
</style>
