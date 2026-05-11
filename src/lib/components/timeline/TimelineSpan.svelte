<script>
	// import edtf, { parse } from 'edtf';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	// import { getDateFromDateTime } from '$lib/utils/timeline.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { getTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	import { parseEdtfDate, parseIntervalWidth, parseTotalWidth } from './timelineUtils.js';
	import { IsInViewport } from 'runed';
	import TimelineSpanDate from './TimeLineSpanDate.svelte';
	import TimelineSpanInterval from './TimelineSpanInterval.svelte';
	import TimeLineSpanDate from './TimeLineSpanDate.svelte';
	import TimelineLabel from './TimelineLabel.svelte';
	const { event } = $props();

	const timelineStore = getTimelineStoreContext();
	const timelineArrowsStore = getTimelineArrowsStoreContext(event.objectId);
	const parsedEDTF = $derived.by(() => {
		return parseEdtfDate(event);
	});

	const intervalWidth = $derived.by(() => {
		return parseIntervalWidth(parsedEDTF, timelineStore.scale);
	});
	const totalWidth = $derived.by(() => {
		return parseTotalWidth(parsedEDTF, timelineStore.scale);
	});
	let targetNode = $state();
	let containerNode = $state();
	const inViewport = new IsInViewport(() => targetNode, {
		root: timelineStore.root
	});
	const eventDatePhrase = $derived.by(() => getEventDatePhrase(event.eventDateEdtf));
	const width = $derived(timelineStore.range[1]);
	$effect(() => {
		if (timelineArrowsStore) {
			if (inViewport.current) {
				timelineArrowsStore.updateValue(event.id, true);
			} else {
				timelineArrowsStore.updateValue(event.id, false);
			}
		}
	});
</script>

<div class="timelineSpanContainer my-1 position-relative" style="width:{width}px;">
	<div
		title={eventDatePhrase}
		class="position-absolute d-flex top-0 h-100 align-items-center"
		style="inset-inline-start: {totalWidth.start}px;"
		bind:this={targetNode}
	>
		{#if parsedEDTF.values}
			{#if parsedEDTF.type === 'Interval'}
				{#if parsedEDTF.values[0] && parsedEDTF.values[0] !== Infinity}
					<TimelineSpanDate
						{event}
						valueParsed={parsedEDTF.valuesParsed[0]}
						uncertain={parsedEDTF.values[0].uncertain}
						approximate={parsedEDTF.values[0].approximate}
						unspecified={parsedEDTF.values[0].unspecified}
						position="start"
					/>
				{/if}
				<TimelineSpanInterval {event} {intervalWidth} />

				{#if parsedEDTF.values[1] && parsedEDTF.values[1] !== Infinity}
					<TimelineSpanDate
						{event}
						valueParsed={parsedEDTF.valuesParsed[1]}
						uncertain={parsedEDTF.values[1].uncertain}
						approximate={parsedEDTF.values[1].approximate}
						unspecified={parsedEDTF.values[1].unspecified}
						position="end"
					/>
				{/if}
			{:else}
				<TimelineSpanDate
					{event}
					valueParsed={parsedEDTF.valuesParsed[0]}
					uncertain={parsedEDTF.uncertain}
					approximate={parsedEDTF.approximate}
					unspecified={parsedEDTF.unspecified}
				/>
			{/if}
		{/if}
	</div>
	<TimelineLabel category={event.eventType} {totalWidth} />
</div>

<style>
	.timelineSpanContainer {
		height: 20px;
	}
</style>
