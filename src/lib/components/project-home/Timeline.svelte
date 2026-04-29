<script>
	import edtf, { parse } from 'edtf';
	import { extent } from 'd3-array';
	import { scaleTime } from 'd3-scale';
	import { mapEDTF } from '$lib/utils/timeline.js';
	import TimelineSpan from './TimelineSpan.svelte';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	const { events = [], xScale } = $props();
</script>

<div>
	{#each events as event, i (event.id)}
		<div
			style="width:{xScale.range()[1]}px; height: 20px;"
			class="position-relative mb-2 overflow-hidden"
		>
			<div
				style="
				background-color: {getEventTypeColor(event.eventType)};
                left: {xScale(mapEDTF(edtf(event.eventDateEdtf)).beginOfTheBegin)}px;
                width: {xScale(mapEDTF(edtf(event.eventDateEdtf)).endOfTheEnd) -
					xScale(mapEDTF(edtf(event.eventDateEdtf)).beginOfTheBegin)}px;
            "
				class="position-absolute h-100"
				title={event.eventTitle}
			></div>
			<TimelineSpan {event} {xScale} />
		</div>
	{/each}
</div>
