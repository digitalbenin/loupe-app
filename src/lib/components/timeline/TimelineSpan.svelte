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
		EVENT_SPAN_HEIGHT,
		OBJECT_PREVIEW_WIDTH
	} from './timelineUtils.js';
	import TimelineSpanDate from './TimeLineSpanDate.svelte';
	import TimelineSpanInterval from './TimelineSpanInterval.svelte';
	import TimeLineSpanDate from './TimeLineSpanDate.svelte';
	import TimelineLabel from './TimelineLabel.svelte';
	import Tooltip from '$lib/components/base/Tooltip.svelte';
	import { he } from 'zod/locales';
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

	import { watch } from 'runed';

	watch(
		() => targetNode,
		(node) => {
			if (timelineArrowsStore) {
				timelineArrowsStore.updateValue(event.id, 'element', node);
			}
		}
	);

	watch(
		() => hiddenSide,
		(side) => {
			if (timelineArrowsStore) {
				timelineArrowsStore.updateValue(event.id, 'direction', side);
			}
		}
	);

	watch(
		() => inViewport.current,
		(current) => {
			if (timelineArrowsStore) {
				timelineArrowsStore.updateValue(event.id, 'current', current);
			}
		}
	);
</script>

<div
	class="my-1 position-relative"
	class:bg-body-secondary={timelineStore.selected?.id === event.id}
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
				{#if parsedEDTF?.values}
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
		{/snippet}
		<div class="fw-bold text-capitalize">{event.eventType}</div>
		<div>{eventDatePhrase}</div>
	</Tooltip>
	<TimelineLabel category={event.eventType} {totalWidth} />
</div>
