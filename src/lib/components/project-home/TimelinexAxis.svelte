<script>
	import { select } from 'd3-selection';
	import { axisTop } from 'd3-axis';

	const { xScale, width } = $props();

	const height = 30;
	function renderAxis(scale) {
		return (element) => {
			const xAxis = axisTop(scale);
			select(element).call(xAxis);
		};
	}
</script>

<div class="w-100">
	<svg {width} {height}>
		<g transform={`translate(0, ${height})`} {@attach renderAxis(xScale)} />
	</svg>
</div>
