<script>
	import { resolve } from '$app/paths';
	import {
		EVENT_TYPE_LABELS,
		getEventTypeColor
	} from '$lib/config/event-types.js';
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
