<script>
	import { IsInViewport } from 'runed';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { getTimelineArrowsStoreContext } from './timelineArrows.store.svelte.js';
	import {
		parseEdtfDate,
		parseIntervalWidth,
		parseTotalWidth,
		isInterval,
		edtfToHumanReadable,
		formatParsedEdtfDate,
		safeParseEDTF,
		EVENT_SPAN_HEIGHT,
		OBJECT_PREVIEW_WIDTH
	} from './timelineUtils.js';
	import TimelineSpanDate from './TimeLineSpanDate.svelte';
	import TimelineSpanInterval from './TimelineSpanInterval.svelte';
	import TimelineLabel from './TimelineLabel.svelte';
	import Tooltip from '$lib/components/base/Tooltip.svelte';
	const { event } = $props();
	// $inspect(event);
	const timelineStore = getTimelineStoreContext();
	const timelineArrowsStore = getTimelineArrowsStoreContext(event.objectId);
	const parsedEDTF = $derived.by(() => {
		return parseEdtfDate(event);
	});

	const parsedDate = $derived.by(() => {
		return safeParseEDTF(event.eventDateEdtf);
	});

	const formattedDate = $derived(parsedDate ? formatParsedEdtfDate(parsedDate) : undefined);

	const isIntervalEDTF = $derived.by(() => {
		return isInterval(parsedDate);
	});

	const intervalWidth = $derived.by(() => {
		return parseIntervalWidth(formattedDate, isIntervalEDTF, timelineStore.scale);
	});
	const totalWidth = $derived.by(() => {
		return parseTotalWidth(formattedDate, isIntervalEDTF, timelineStore.scale);
	});
	let targetNode = $state();
	let containerNode = $state();
	const inViewport = new IsInViewport(() => targetNode, {
		root: timelineStore.root,
		rootMargin: `0px 0px 0px -${OBJECT_PREVIEW_WIDTH}px`
	});
	const eventDatePhrase = $derived.by(() => getEventDatePhrase(event.eventDateEdtf));
	const width = $derived(timelineStore.scale.range()[1]);

	const hiddenSide = $derived.by(() => {
		const scroll = timelineStore.rootScrollLeft;
		if (!targetNode || !timelineStore.root) return;
		const elRect = targetNode.getBoundingClientRect();
		const containerRect = timelineStore.root.getBoundingClientRect();
		if (elRect.right < containerRect.left + OBJECT_PREVIEW_WIDTH) {
			return 'left';
		} else if (elRect.left > containerRect.right) {
			return 'right';
		} else {
			return null;
		}
	});

	$effect(() => {
		if (timelineArrowsStore) {
			timelineArrowsStore.updateValue(event.id, 'element', targetNode);
		}
	});

	$effect(() => {
		if (timelineArrowsStore) {
			timelineArrowsStore.updateValue(event.id, 'direction', hiddenSide);
		}
	});

	$effect(() => {
		if (timelineArrowsStore) {
			if (inViewport.current) {
				timelineArrowsStore.updateValue(event.id, 'current', true);
			} else {
				timelineArrowsStore.updateValue(event.id, 'current', false);
			}
		}
	});
</script>

<div
	class="my-1 position-relative"
	class:bg-body-secondary={timelineStore.selected?.id === event.id}
	class:bg-dark-subtle={timelineStore.selected?.id === event.id &&
		timelineStore.selected?.objectId === event.objectId}
	style:width="{width}px"
	style:height="{EVENT_SPAN_HEIGHT}px"
>
	<Tooltip>
		{#snippet trigger(props)}
			<div
				class="position-absolute d-flex top-0 h-100 align-items-center"
				style="inset-inline-start: {totalWidth.start}px;"
				bind:this={targetNode}
				{...props}
				onclick={() => (timelineStore.selected = event)}
			>
				{#if formattedDate}
					{#if isIntervalEDTF}
						{#if parsedDate.values[0] && parsedDate.values[0] !== Infinity}
							<TimelineSpanDate
								{event}
								valueParsed={formattedDate[0]}
								uncertain={parsedDate.values[0].uncertain.value}
								approximate={parsedDate.values[0].approximate.value}
								unspecified={parsedDate.values[0].unspecified.value}
								position="start"
							/>
						{/if}
						{#if intervalWidth}
							<TimelineSpanInterval {event} {intervalWidth} {parsedDate} />
						{/if}

						{#if parsedDate.values[1] && parsedDate.values[1] !== Infinity}
							<TimelineSpanDate
								{event}
								valueParsed={formattedDate[1]}
								uncertain={parsedDate.values[1].uncertain.value}
								approximate={parsedDate.values[1].approximate.value}
								unspecified={parsedDate.values[1].unspecified.value}
								position="end"
							/>
						{/if}
					{:else}
						<TimelineSpanDate
							{event}
							valueParsed={formattedDate[0]}
							uncertain={parsedDate.uncertain.value}
							approximate={parsedDate.approximate.value}
							unspecified={parsedDate.unspecified.value}
						/>
					{/if}
				{:else}
					<span class="badge text-bg-secondary" aria-label="Date unavailable">?</span>
				{/if}
			</div>
		{/snippet}
		<div class="fw-bold text-capitalize">{event.eventType}</div>
		<div>{edtfToHumanReadable(event.eventDateEdtf)}</div>
	</Tooltip>
	<TimelineLabel category={event.eventType} {totalWidth} />
</div>
