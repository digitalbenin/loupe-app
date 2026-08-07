<script>
	import { createTimelineStoreContext } from '$lib/components/timeline/timeline.store.svelte.js';
	import TimelineSpanInterval from '$lib/components/timeline/TimelineSpanInterval.svelte';
	import TimelineSpanDate from '$lib/components/timeline/TimeLineSpanDate.svelte';
	import {
		MARGIN,
		OBJECT_PREVIEW_WIDTH,
		parseEdtfDate,
		parseIntervalWidth,
		parseTotalWidth
	} from '$lib/components/timeline/timelineUtils.js';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import ReportSectionHeader from './ReportSectionHeader.svelte';

	let { linkedEvents = [], showHeader = true } = $props();

	// PDF layout: 177px label column + 358px bar area (matches Figma).
	// The timeline store computes its scale from `rootClientWidth` as
	// vizViewportWidth = rootClientWidth - OBJECT_PREVIEW_WIDTH - MARGIN * 2,
	// so we size the hidden root to 358 + 200 + 48 = 606 to get a 358px range.
	const LABEL_COLUMN_WIDTH = 177;
	const BAR_AREA_WIDTH = 535 - LABEL_COLUMN_WIDTH;
	const ROOT_WIDTH = BAR_AREA_WIDTH + OBJECT_PREVIEW_WIDTH + MARGIN * 2;

	// The exact same store the interactive timeline uses — domain from
	// begin/end of each event's EDTF, padded by INTERVAL_OPEN_UNKNOWN,
	// scaleTime().nice(), fit mode. This is the source of truth for the bars.
	const timelineStore = createTimelineStoreContext({
		data: () => [{ id: 'report-object', linkedEvents }]
	});

	let rootEl = $state(null);

	$effect(() => {
		if (rootEl) {
			timelineStore.root = rootEl;
		}
	});

	const ticks = $derived(timelineStore.scale.ticks(9));
	// d3-time's adaptive formatter — the same one d3-axis uses on the web
	// timeline: shows days/months/years depending on the domain span.
	const tickFormat = $derived(timelineStore.scale.tickFormat(9));
</script>

<div class="timeline-section">
	{#if showHeader}
		<ReportSectionHeader label="PROVENANCE TIMELINE" />
	{/if}

	<!-- Hidden measuring root: same width math as TimelineWrapper so the store
	     produces the exact same scale as the interactive timeline. -->
	<div
		class="timeline-root"
		bind:this={rootEl}
		bind:clientWidth={timelineStore.rootClientWidth}
		aria-hidden="true"
	></div>

	<div class="timeline">
		<div class="axis-row">
			<div class="axis-spacer"></div>
			<div class="axis">
				{#each ticks as tick (tick.getTime())}
					<span class="tick" style={`left: ${timelineStore.scale(tick)}px;`}>
						{tickFormat(tick)}
					</span>
				{/each}
			</div>
		</div>

		{#each linkedEvents as event (event.id)}
			{@const parsedEDTF = parseEdtfDate(event)}
			{@const intervalWidth = parseIntervalWidth(parsedEDTF, timelineStore.scale)}
			{@const totalWidth = parseTotalWidth(parsedEDTF, timelineStore.scale)}
			{@const color = getEventTypeColor(event?.eventType)}
			<div class="event-row">
				<div class="event-label">
					<p class="event-type" style={`color: ${color};`}>
						{event.eventType ?? '—'}
					</p>
					<p class="event-title">{event.eventTitle || 'Untitled event'}</p>
					<p class="event-date">{getEventDatePhrase(event.eventDateEdtf)}</p>
				</div>
				<div class="event-bar-area">
					{#if parsedEDTF?.values}
						<div
							class="position-absolute d-flex top-0 h-100 align-items-center"
							style={`inset-inline-start: ${totalWidth.start}px;`}
						>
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
						</div>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>

<style>
	.timeline-root {
		position: absolute;
		left: -9999px;
		width: 606px;
		visibility: hidden;
		pointer-events: none;
	}

	.timeline-section {
		width: 100%;
	}

	.timeline {
		margin-top: 14px;
		width: 100%;
	}

	.axis-row {
		display: flex;
		align-items: center;
		padding: 4px 8px;
	}

	.axis-spacer {
		flex-shrink: 0;
		width: 177px;
		border-right: 1px solid #cbccc4;
		background-color: #fff;
	}

	.axis {
		position: relative;
		flex: 1;
		min-width: 0;
		height: 16px;
	}

	.tick {
		position: absolute;
		top: 0;
		transform: translateX(-50%);
		font-size: 8px;
		line-height: 1.5;
		color: #292927;
		white-space: nowrap;
	}

	.event-row {
		display: flex;
		align-items: stretch;
		min-height: 52px;
		border-top: 1px solid #d5d6d0;
		border-bottom: 1px solid #d5d6d0;
	}

	.event-label {
		flex-shrink: 0;
		width: 177px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		padding: 4px 10px;
		border-right: 1px solid #cbccc4;
		background-color: #fff;
	}

	.event-type {
		margin: 0;
		font-size: 8px;
		line-height: 1.2;
		letter-spacing: 0.16px;
	}

	.event-title {
		margin: 0;
		font-size: 10px;
		line-height: 1.2;
		color: #292927;
		word-break: break-word;
	}

	.event-date {
		margin: 0;
		font-size: 8px;
		line-height: 1.2;
		color: rgba(29, 34, 38, 0.75);
	}

	.event-bar-area {
		position: relative;
		flex: 1;
		min-width: 0;
		margin: 16px 0;
		height: 20px;
		overflow: hidden;
	}
</style>
