<script>
	import { resolve } from '$app/paths';
	import { schemePastel1, schemePastel2 } from 'd3-scale-chromatic';
	import { EVENT_TYPE_LABELS, EVENT_TYPE_VALUES } from '$lib/config/event-types.js';
	import { formatEdtfValueForDisplay } from '$lib/utils/edtf.js';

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
	const UNKNOWN_EVENT_TITLES = new Set(['unknown', 'unkown']);

	const eventTypeLabel = $derived(EVENT_TYPE_LABELS[eventType] ?? eventType ?? 'Unknown');

	function getEventTitleState(value) {
		const normalized = String(value ?? '').trim();
		if (!normalized) {
			return 'empty';
		}

		return UNKNOWN_EVENT_TITLES.has(normalized.toLocaleLowerCase()) ? 'unknown' : 'known';
	}

	function getEventDatePhrase(value) {
		const label = value ? formatEdtfValueForDisplay(value) : '—';
		return label === '—' ? 'an unknown date' : label;
	}

	const eventDatePhrase = $derived(getEventDatePhrase(eventDateEdtf));

	function getLocationPhrase(locationStart, locationEnd) {
		const start = String(locationStart ?? '').trim();
		const end = String(locationEnd ?? '').trim();

		if (start && end) {
			return start === end ? `in ${start}` : `from ${start} to ${end}`;
		}

		if (start) {
			return `in ${start}`;
		}

		if (end) {
			return `in ${end}`;
		}

		return 'at an unspecified location';
	}

	function getEventIntro(type) {
		const intros = {
			auction: 'An auction took place',
			barter: 'A barter took place',
			bequest: 'The item passed by bequest',
			'catalogued-for-auction': 'The item was catalogued for auction',
			celebration: 'A celebration took place',
			ceremony: 'A ceremony took place',
			collected: 'The item was collected',
			collection: 'The item entered a collection',
			'colonial-exhibition': 'The item appeared in a colonial exhibition',
			commission: 'The item was commissioned',
			confiscated: 'The item was confiscated',
			damage: 'The item was damaged',
			destroyed: 'The item was destroyed',
			donation: 'The item was donated',
			endowment: 'The item became part of an endowment',
			exchange: 'An exchange took place',
			exhibition: 'The item was exhibited',
			fair: 'The item was shown at a fair',
			'field-collected': 'The item was collected in the field',
			gift: 'The item was given as a gift',
			inheritance: 'The item passed by inheritance',
			loan: 'The item was loaned',
			'long-term-loan': 'The item was placed on long-term loan',
			looted: 'The item was looted',
			lost: 'The item was lost',
			masquerade: 'The item was used in a masquerade',
			production: 'The item was produced',
			'promised-gift': 'The item was promised as a gift',
			purchase: 'The item was purchased',
			rental: 'The item was rented',
			recovered: 'The item was recovered',
			rehoused: 'The item was rehoused',
			restitution: 'The item was restituted',
			'return-of-loan': 'The item was returned from loan',
			'sacred-use': 'The item was used in a sacred context',
			sale: 'The item was sold',
			sequestered: 'The item was sequestered',
			stolen: 'The item was stolen',
			transfer: 'The item was transferred',
			unknown: 'This event records an unspecified occurrence'
		};

		return intros[type] ?? `${EVENT_TYPE_LABELS[type] ?? type ?? 'This event'} is documented here`;
	}

	function buildActorSentenceParts(type, groups) {
		const groupsByKey = new Map((Array.isArray(groups) ? groups : []).map((group) => [group.key, group]));

		const templatesByType = {
			auction: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' via ', firstPrefix: ', with ' }
			],
			barter: [
				{ key: 'source', prefix: ', between ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' and ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			bequest: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'catalogued-for-auction': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			collection: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' into ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			collected: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' with ', firstPrefix: ', with ' }
			],
			'field-collected': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' with ', firstPrefix: ', with ' }
			],
			commission: [
				{ key: 'source', prefix: ', commissioned by ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', carried out by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', through ', firstPrefix: ', with ' }
			],
			production: [
				{ key: 'source', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ' by ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			donation: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			gift: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'promised-gift': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			endowment: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			exchange: [
				{ key: 'source', prefix: ', between ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' and ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			exhibition: [
				{ key: 'source', prefix: ', with contributions from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', presented by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			fair: [
				{ key: 'source', prefix: ', with contributions from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', presented by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			'colonial-exhibition': [
				{ key: 'source', prefix: ', with contributions from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', presented by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			inheritance: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			loan: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'long-term-loan': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'return-of-loan': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			rental: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			purchase: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ' by ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			sale: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			transfer: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			restitution: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			recovered: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			rehoused: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			confiscated: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			looted: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ' by ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			stolen: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			sequestered: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			celebration: [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			ceremony: [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			masquerade: [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			'sacred-use': [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', guided by ', firstPrefix: ', with ' }
			]
		};

		const template = templatesByType[String(type ?? '').trim()] ?? [
			{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
			{ key: 'target', prefix: ', with ', firstPrefix: ', with ' },
			{ key: 'intermediate', prefix: ', with ', firstPrefix: ', with ' }
		];

		return template.reduce((parts, entry) => {
			const actors = Array.isArray(groupsByKey.get(entry.key)?.actors)
				? groupsByKey.get(entry.key).actors
				: [];

			if (!actors.length) {
				return parts;
			}

			const isFirstVisiblePart = parts.length === 0;
			parts.push({
				prefix: isFirstVisiblePart
					? (entry.key === 'source' ? entry.prefix : (entry.firstPrefix ?? entry.prefix))
					: entry.prefix,
				actors
			});

			return parts;
		}, []);
	}

	function getAllActorNames(groups) {
		const seen = new Set();
		const names = [];

		for (const group of Array.isArray(groups) ? groups : []) {
			for (const actor of Array.isArray(group?.actors) ? group.actors : []) {
				const actorId = String(actor?.id ?? '').trim();
				const actorName = String(actor?.name ?? '').trim();
				const key = actorId || actorName;

				if (!key || seen.has(key)) {
					continue;
				}

				seen.add(key);
				names.push(actorName || key);
			}
		}

		return names;
	}

	function getGeneratedEventSentence(type, dateEdtf, locationStart, locationEnd, groups) {
		if (String(type ?? '').trim() === 'unknown') {
			const actorNames = getAllActorNames(groups);
			const actorPhrase = actorNames.length ? actorNames.join(', ') : 'no named actors';
			const locationPhrase = getLocationPhrase(locationStart, locationEnd);
			const datePhrase = getEventDatePhrase(dateEdtf);

			return `The object is recorded in connection with ${actorPhrase}, ${locationPhrase}, dated ${datePhrase}.`;
		}

		const intro = getEventIntro(type);
		const datePhrase = getEventDatePhrase(dateEdtf);
		const locationPhrase = getLocationPhrase(locationStart, locationEnd);
		const actorParts = buildActorSentenceParts(type, groups);

		const actorPhrase = actorParts.length
			? actorParts
				.map((part) => `${part.prefix}${part.actors.map((actor) => actor.name).join(', ')}`)
				.join('')
			: ', with no named actors';

		return `${intro}, dated ${datePhrase}, ${locationPhrase}${actorPhrase}.`;
	}

	const title = $derived.by(() => {
		const normalizedTitle = String(eventTitle ?? '').trim();
		if (getEventTitleState(normalizedTitle) === 'known') {
			return normalizedTitle;
		}

		return getGeneratedEventSentence(
			eventType,
			eventDateEdtf,
			eventLocationStart,
			eventLocationEnd,
			actorGroups
		);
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
