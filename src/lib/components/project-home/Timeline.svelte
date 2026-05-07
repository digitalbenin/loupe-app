<script>
	import { mapEDTF } from '$lib/utils/timeline.js';
	import TimelineSpan from './TimelineSpan.svelte';
	import { getEventTypeColor } from '$lib/config/event-types.js';

	const { events = [], xScale, simple, root } = $props();
</script>

<div>
	{#each events as event, i (event.id)}
		<div
			style="width:{xScale.range()[1]}px; height: 20px;"
			class="position-relative mb-2 overflow-visible"
		>
			<TimelineSpan {event} {xScale} {simple} {root} />
		</div>
	{/each}
</div>
