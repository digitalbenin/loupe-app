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

const ROLE = (key, prefix, firstPrefix) => ({ key, prefix, firstPrefix });
const SRC = (p, f) => ROLE('source', p, f ?? p);
const TGT = (p, f) => ROLE('target', p, f ?? p);
const INT = (p, f) => ROLE('intermediate', p, f ?? p);

const ACTOR_TEMPLATES_BY_TYPE = {
	auction: [SRC(', from '), TGT(' to '), INT(' via ')],
	barter: [SRC(', between '), TGT(' and '), INT(' through ')],
	'catalogued-for-auction': [SRC(', from '), TGT(' for '), INT(' through ')],
	celebration: [SRC(', with '), TGT(', for '), INT(', organized through ')],
	ceremony: [SRC(', with '), TGT(', for '), INT(', organized through ')],
	collected: [SRC(', from '), TGT(' by '), INT(' with ')],
	collection: [SRC(', from '), TGT(' into '), INT(' through ')],
	'colonial-exhibition': [SRC(', with contributions from '), TGT(', presented by '), INT(', organized through ')],
	commission: [SRC(', commissioned by '), TGT(', carried out by '), INT(', through ')],
	confiscated: [SRC(', from '), TGT(' by '), INT(' through ')],
	exchange: [SRC(', between '), TGT(' and '), INT(' through ')],
	exhibition: [SRC(', with contributions from '), TGT(', presented by '), INT(', organized through ')],
	endowment: [SRC(', from '), TGT(' for '), INT(' through ')],
	fair: [SRC(', with contributions from '), TGT(', presented by '), INT(', organized through ')],
	'field-collected': [SRC(', from '), TGT(' by '), INT(' with ')],
	looted: [SRC(', from '), TGT(' by ', ' by '), INT(' through ')],
	masquerade: [SRC(', with '), TGT(', for '), INT(', organized through ')],
	production: [SRC(', for '), TGT(' by ', ' by '), INT(' through ')],
	purchase: [SRC(', from '), TGT(' by ', ' by '), INT(' through ')],
	recovered: [SRC(', from '), TGT(' by '), INT(' through ')],
	'sacred-use': [SRC(', with '), TGT(', for '), INT(', guided by ')],
	sequestered: [SRC(', from '), TGT(' by '), INT(' through ')],
	stolen: [SRC(', from '), TGT(' by '), INT(' through ')]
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
		SRC(', with '), TGT(', with '), INT(', with ')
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