<script>
	import TimelinexAxis from './TimelinexAxis.svelte';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
</script>

<div class="d-flex position-sticky top-0 z-2" style="width: fit-content">
	<div
		class="d-flex justify-content-between flex-grow-0 flex-shrink-0 position-sticky start-0 p-2 bg-body-tertiary"
		style="width: {OBJECT_PREVIEW_WIDTH}px;"
	></div>
	<div class="col-auto d-flex align-items-end border-bottom bg-body-tertiary">
		<TimelinexAxis />
	</div>
</div>
