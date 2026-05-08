<script>
	// import edtf, { parse } from 'edtf';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	// import { getDateFromDateTime } from '$lib/utils/timeline.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';
	import { parseEdtfDate, parseIntervalWidth, parseTotalWidth } from './timelineUtils.js';
	import { IsInViewport } from 'runed';
	import TimelineSpanDate from './TimeLineSpanDate.svelte';
	import TimelineSpanInterval from './TimelineSpanInterval.svelte';
	const { event } = $props();

	const timelineStore = getTimelineStoreContext();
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
</script>

<div class="timelineSpanContainer mx-4 my-1 position-relative" style="width:{width}px;">
	<div
		title={eventDatePhrase}
		class="position-absolute d-flex top-0"
		style="height: 100%;inset-inline-start: {totalWidth.start}px;"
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
				<!-- <div
					class=" interval h-100 border-start border-end border-white"
					style="
				--color-type:{getEventTypeColor(event.eventType)};
                
                width: {intervalWidth.width}px;
            "
					class:open-start={intervalWidth.type === 'open' && intervalWidth.position === 'start'}
					class:open-end={intervalWidth.type === 'open' && intervalWidth.position === 'end'}
					class:unknown-start={intervalWidth.type === 'unknown' &&
						intervalWidth.position === 'start'}
					class:unknown-end={intervalWidth.type === 'unknown' && intervalWidth.position === 'end'}
					class:defined={intervalWidth.type === 'defined'}
				></div> -->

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
</div>

<style>
	.timelineSpanContainer {
		height: 20px;
	}

	.interval {
		box-sizing: border-box;
		overflow: visible;
		flex: 0 0 auto;
	}

	.open-start {
		background-color: var(--color-type);
		clip-path: polygon(20% 0%, 100% 0%, 100% 100%, 20% 100%, 0% 50%);
	}

	.open-end {
		background-color: var(--color-type);
		clip-path: polygon(0% 0%, 80% 0%, 100% 50%, 80% 100%, 0% 100%);
	}

	.unknown-start {
		background: linear-gradient(
			-90deg,
			rgb(from var(--color-type) r g b / 1),
			rgb(from var(--color-type) r g b / 0)
		);
	}

	.unknown-end {
		background: linear-gradient(
			90deg,
			rgb(from var(--color-type) r g b / 1),
			rgb(from var(--color-type) r g b / 0)
		);
	}

	.defined {
		background-color: var(--color-type);
	}
	.span {
		background-color: var(--color-type);

		box-sizing: border-box;
		flex: 0 0 auto;
	}
	.approximate {
		background-color: rgb(from var(--color-type) r g b / 0.5) !important;
		border: 0.5px solid var(--color-type);
	}
	.uncertain {
		background-color: var(--color-type) !important;
		filter: blur(2px);
	}
	.unspecified {
		border: 1px solid var(--color-type);
		background: repeating-linear-gradient(
			to right,
			var(--color-type),
			var(--color-type) 5px,
			white 5px,
			white 10px
		) !important;
	}

	.simpleView {
		background-color: rgb(from var(--color-type) r g b / 0.5) !important;
		border: 0.5px solid var(--color-type);
	}
</style>
