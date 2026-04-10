<script>
	import { resolve } from '$app/paths';
	import { schemePastel1, schemePastel2 } from 'd3-scale-chromatic';
	import { EVENT_TYPE_LABELS, EVENT_TYPE_VALUES } from '$lib/config/event-types.js';
	import {
		getEventDatePhrase,
		getGeneratedObjectEventSentence,
		isUnknownEventTitle
	} from '$lib/utils/event-sentences.js';

	let {
		projectId,
		eventId,
		eventType = '',
		eventTitle = '',
		eventDateEdtf = '',
		eventLocationStart = '',
		eventLocationEnd = '',
		actorGroups = []
	} = $props();

	const PASTEL_PALETTE = [...schemePastel1, ...schemePastel2];

	const eventTypeLabel = $derived(EVENT_TYPE_LABELS[eventType] ?? eventType ?? 'Unknown');

	const eventDatePhrase = $derived(getEventDatePhrase(eventDateEdtf));

	const title = $derived.by(() => {
		const normalizedTitle = String(eventTitle ?? '').trim();
		if (normalizedTitle && !isUnknownEventTitle(normalizedTitle)) {
			return normalizedTitle;
		}

		return getGeneratedObjectEventSentence({
			type: eventType,
			dateEdtf: eventDateEdtf,
			locationStart: eventLocationStart,
			locationEnd: eventLocationEnd,
			actorGroups
		});
	});

	function getStringHash(value) {
		let hash = 0;
		for (let i = 0; i < value.length; i += 1) {
			hash = (hash << 5) - hash + value.charCodeAt(i);
			hash |= 0;
		}

		return Math.abs(hash);
	}

	function getEventTypeColor(type) {
		const normalizedType = String(type ?? '').trim();
		if (!normalizedType) {
			return '#f8f9fa';
		}

		const knownTypeIndex = EVENT_TYPE_VALUES.indexOf(normalizedType);
		const index = knownTypeIndex >= 0 ? knownTypeIndex : getStringHash(normalizedType);
		return PASTEL_PALETTE[index % PASTEL_PALETTE.length];
	}

	const tileBackgroundColor = $derived(getEventTypeColor(eventType));
	const tileStyle = $derived(`background-color: ${tileBackgroundColor}; border-color: rgba(0, 0, 0, 0.12);`);
</script>

<a
	href={resolve(`/projects/${projectId}/events/${eventId}`)}
	class="project-event-tile d-flex flex-column gap-1 text-decoration-none text-black border rounded-3 p-2"
	style={tileStyle}
>
	<span class="small fw-semibold text-uppercase text-body-secondary text-break">{eventTypeLabel}</span>
	<span class="small text-break">{title}</span>
	<span class="small text-body-secondary text-break pt-2">{eventDatePhrase}</span>
</a>

<style>
	.project-event-tile {
		flex: 0 1 13rem;
		min-width: 11rem;
		max-width: 16rem;
	}
</style>
