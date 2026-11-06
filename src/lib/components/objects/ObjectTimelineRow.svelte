<script>
	import { getTimelineStoreContext } from '$lib/components/timeline/timeline.store.svelte.js';
	import {
		parseEdtfDate,
		parseIntervalWidthLegacy as parseIntervalWidth,
		parseTotalWidthLegacy as parseTotalWidth,
		formatParsedEdtfDate,
		isInterval,
		safeParseEDTF
	} from '$lib/components/timeline/timelineUtils.js';
	import TimelineSpanDate from '$lib/components/timeline/TimeLineSpanDate.svelte';
	import TimelineSpanInterval from '$lib/components/timeline/TimelineSpanInterval.svelte';
	import { EVENT_TYPE_LABELS, getEventTypeBadgeStyle } from '$lib/config/event-types.js';
	import { getEventDateLabel } from '$lib/utils/event-sentences.js';

	const { link, expanded = false, onToggle = () => {} } = $props();
	const timelineStore = getTimelineStoreContext();

	const BAR_HEIGHT = 20;

	const typeLabel = $derived(EVENT_TYPE_LABELS[link.eventType] ?? link.eventType ?? '—');
	const badgeStyle = $derived(getEventTypeBadgeStyle(link.eventType));
	const dateLabel = $derived(getEventDateLabel(link.eventDateEdtf).replace(/\s+to\s+/, '–'));

	const parsed = $derived(parseEdtfDate(link));
	const totalWidth = $derived(parseTotalWidth(parsed, timelineStore.scale));
	const intervalWidth = $derived(parseIntervalWidth(parsed, timelineStore.scale));
	const laneWidth = $derived(timelineStore.vizViewportWidth);
	/*new*/

	const parsedDate = $derived.by(() => {
		return safeParseEDTF(link.eventDateEdtf);
	});

	const formattedDate = $derived(parsedDate ? formatParsedEdtfDate(parsedDate) : undefined);

	const isIntervalEDTF = $derived.by(() => {
		return isInterval(parsedDate);
	});
	/*end*/

	// parseTotalWidth can resolve to NaN when an interval's unknown/open start
	// maps to Infinity. Derive the label geometry from the shape that is
	// actually rendered instead: the interval block plus the endpoint markers.
	const shapeStart = $derived.by(() => {
		if (Number.isFinite(totalWidth?.start)) return Math.max(0, totalWidth.start);
		if (Number.isFinite(intervalWidth?.start)) return Math.max(0, intervalWidth.start);
		return 0;
	});

	const shapeEnd = $derived.by(() => {
		if (Number.isFinite(totalWidth?.start) && Number.isFinite(totalWidth?.width)) {
			return Math.max(0, totalWidth.start + totalWidth.width);
		}
		// Open/unknown intervals render from their interval block to the lane
		// end, so any right-side space is exhausted.
		if (parsed?.type === 'Interval' && intervalWidth) {
			return laneWidth;
		}
		return 0;
	});

	const barStart = $derived(shapeStart);
	const barWidth = $derived(Math.max(0, shapeEnd - shapeStart));
	function isPointMarker(valueParsed) {
		if (!valueParsed?.start || !valueParsed?.end) return false;
		return timelineStore.scale(valueParsed.end) - timelineStore.scale(valueParsed.start) <= 1;
	}

	const hasStartPointMarker = $derived(
		parsed?.type === 'Interval'
			? isPointMarker(parsed.valuesParsed?.[0])
			: isPointMarker(parsed?.valuesParsed?.[0])
	);
	const hasEndPointMarker = $derived(
		parsed?.type === 'Interval'
			? isPointMarker(parsed.valuesParsed?.[1])
			: isPointMarker(parsed?.valuesParsed?.[0])
	);
	// A point marker is a 10px dot centered on its date coordinate. Its label
	// needs 5px beyond that edge; normal spans retain the Figma's 4px gap.
	const beforeLabelGap = $derived(hasStartPointMarker ? 10 : 4);
	const afterLabelGap = $derived(hasEndPointMarker ? 10 : 4);
	const labelAnchorWidth = $derived(parsed?.type === 'Date' && hasEndPointMarker ? 0 : barWidth);
	const estimatedLabelWidth = $derived(Math.min(dateLabel.length * 7, 112));
	const rightLabelSpace = $derived(
		Math.max(0, laneWidth - barStart - labelAnchorWidth - afterLabelGap)
	);
	const leftLabelSpace = $derived(Math.max(0, barStart - beforeLabelGap));

	// The label is bounded by the lane. Move it left as soon as the right-side
	// space cannot hold it, then truncate it to the available space.
	const labelBefore = $derived(rightLabelSpace < estimatedLabelWidth && leftLabelSpace > 0);
	const labelMaxWidth = $derived(labelBefore ? leftLabelSpace : rightLabelSpace);
</script>

<div
	class="d-flex align-items-stretch gap-2 bg-body-tertiary border border-secondary-subtle"
	class:bg-secondary-subtle={expanded}
>
	<button
		type="button"
		class="btn d-flex flex-column align-items-start gap-1 flex-shrink-0 m-0 p-2 rounded-0 bg-white text-body text-start"
		style="width: 273px;"
		onclick={onToggle}
		aria-expanded={expanded}
		aria-label={`${typeLabel}: ${link.eventTitle || 'Untitled event'}`}
	>
		<span class="badge rounded-2 fw-normal px-2 py-1 lh-1 text-nowrap" style={badgeStyle}>
			{typeLabel}
		</span>
		<span
			class="min-w-0 overflow-hidden"
			style="height: 42px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;"
			>{link.eventTitle || 'Untitled event'}</span
		>
	</button>

	<div
		class="align-self-stretch flex-grow-1 min-w-0 p-2 position-relative overflow-hidden"
		style="min-height: 40px;"
	>
		{#if formattedDate}
			<div
				class="bar-shape position-absolute d-flex align-items-center"
				style={`inset-inline-start: ${barStart}px; top: 50%; height: 20px; transform: translateY(-50%);`}
			>
				{#if isIntervalEDTF}
					{#if parsedDate.values[0] && parsedDate.values[0] !== Infinity}
						<TimelineSpanDate
							event={link}
							valueParsed={formattedDate[0]}
							uncertain={parsedDate.values[0].uncertain}
							approximate={parsedDate.values[0].approximate}
							unspecified={parsedDate.values[0].unspecified}
							position="start"
						/>
					{/if}
					<TimelineSpanInterval event={link} {intervalWidth} {parsedDate} />
					{#if parsedDate.values[1] && parsedDate.values[1] !== Infinity}
						<TimelineSpanDate
							event={link}
							valueParsed={formattedDate[1]}
							uncertain={parsedDate.values[1].uncertain}
							approximate={parsedDate.values[1].approximate}
							unspecified={parsedDate.values[1].unspecified}
							position="end"
						/>
					{/if}
				{:else}
					<TimelineSpanDate
						event={link}
						valueParsed={formattedDate[0]}
						uncertain={parsedDate.uncertain}
						approximate={parsedDate.approximate}
						unspecified={parsedDate.unspecified}
					/>
				{/if}
			</div>
			{#if labelBefore}
				<span
					class="position-absolute top-50 small lh-1 text-black text-nowrap text-truncate"
					style={`inset-inline-start: ${barStart - beforeLabelGap + 4}px; max-width: ${labelMaxWidth}px; transform: translate(calc(-100% - 4px), -50%);`}
					>{dateLabel}</span
				>
			{/if}
			{#if !labelBefore}
				<span
					class="position-absolute top-50 small lh-1 text-black text-nowrap text-truncate"
					style={`inset-inline-start: ${barStart + labelAnchorWidth + afterLabelGap}px; max-width: ${labelMaxWidth}px; transform: translateY(-50%);`}
					>{dateLabel}</span
				>
			{/if}
		{/if}
	</div>
</div>
