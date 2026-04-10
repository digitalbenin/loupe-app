import { EVENT_TYPE_LABELS } from '$lib/config/event-types.js';
import { formatEdtfValueForDisplay } from '$lib/utils/edtf.js';

export const UNKNOWN_EVENT_TITLES = new Set(['unknown', 'unkown']);

const EVENT_INTROS = {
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

const ACTOR_TEMPLATES_BY_TYPE = {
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
		{ key: 'target', prefix: ' by ', firstPrefix: ' by ' },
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

export function isUnknownEventTitle(value) {
	const normalized = String(value ?? '').trim();
	return normalized ? UNKNOWN_EVENT_TITLES.has(normalized.toLocaleLowerCase()) : false;
}

export function getEventDateLabel(value) {
	if (!value) {
		return '—';
	}

	return formatEdtfValueForDisplay(value);
}

export function getEventDatePhrase(value) {
	const label = getEventDateLabel(value);
	return label === '—' ? 'an unknown date' : label;
}

export function getLocationPhrase(locationStart, locationEnd) {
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

export function getEventIntro(type) {
	return EVENT_INTROS[type] ?? `${EVENT_TYPE_LABELS[type] ?? type ?? 'This event'} is documented here`;
}

export function getAllActors(groups) {
	const actorsByKey = new Map();

	for (const group of Array.isArray(groups) ? groups : []) {
		for (const actor of Array.isArray(group?.actors) ? group.actors : []) {
			const actorId = String(actor?.id ?? '').trim();
			const actorName = String(actor?.name ?? '').trim();
			const key = actorId || actorName;

			if (!key || actorsByKey.has(key)) {
				continue;
			}

			actorsByKey.set(key, actor);
		}
	}

	return Array.from(actorsByKey.values());
}

export function getAllActorNames(groups) {
	return getAllActors(groups)
		.map((actor) => String(actor?.name ?? actor?.id ?? '').trim())
		.filter(Boolean);
}

export function buildActorSentenceParts(type, groups) {
	const groupsByKey = new Map((Array.isArray(groups) ? groups : []).map((group) => [group.key, group]));
	const template = ACTOR_TEMPLATES_BY_TYPE[String(type ?? '').trim()] ?? [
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

export function getGeneratedObjectEventSentence({
	type,
	dateEdtf,
	locationStart,
	locationEnd,
	actorGroups
}) {
	if (String(type ?? '').trim() === 'unknown') {
		const actorNames = getAllActorNames(actorGroups);
		const actorPhrase = actorNames.length ? actorNames.join(', ') : 'no named actors';
		const locationPhrase = getLocationPhrase(locationStart, locationEnd);
		const datePhrase = getEventDatePhrase(dateEdtf);

		return `The object is recorded in connection with ${actorPhrase}, ${locationPhrase}, dated ${datePhrase}.`;
	}

	const intro = getEventIntro(type);
	const datePhrase = getEventDatePhrase(dateEdtf);
	const locationPhrase = getLocationPhrase(locationStart, locationEnd);
	const actorParts = buildActorSentenceParts(type, actorGroups);
	const actorPhrase = actorParts.length
		? actorParts
			.map((part) => `${part.prefix}${part.actors.map((actor) => actor.name).join(', ')}`)
			.join('')
		: ', with no named actors';

	return `${intro}, dated ${datePhrase}, ${locationPhrase}${actorPhrase}.`;
}