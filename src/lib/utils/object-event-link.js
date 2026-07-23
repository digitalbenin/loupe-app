import { jsonValueToEntries, urlListValueToEntries } from './form-utils.js';

export function mergeFixedValue(list, fixedValue) {
	return fixedValue
		? Array.from(new Set([fixedValue, ...(Array.isArray(list) ? list : [])]))
		: list;
}

export function cloneSelectOptions(options = {}) {
	return {
		objects: [...(options.objects ?? [])],
		events: [...(options.events ?? [])],
		actors: [...(options.actors ?? [])],
		references: [...(options.references ?? [])]
	};
}

export function getEventOptionLabel(record) {
	return String(record?.title ?? '').trim() || 'untitled';
}

export function getActorOptionLabel(record) {
	return String(record?.name ?? '').trim() || 'untitled';
}

export function getReferenceOptionLabel(record) {
	return String(record?.title ?? '').trim() || 'untitled';
}

export function createInitialEventState(fields, currentProjectId = '') {
	return Object.fromEntries([
		['projectId', currentProjectId ?? ''],
		...fields.map((field) => [field.name, ''])
	]);
}

export function createInitialEventStateFrom(fields, getProjectId) {
	return createInitialEventState(fields, getProjectId());
}

export function createInitialActorState(fields, currentProjectId = '') {
	return Object.fromEntries([
		['projectId', currentProjectId ?? ''],
		...fields.map((field) => [
			field.name,
			field.type === 'json'
				? jsonValueToEntries(null)
				: field.type === 'url-list'
					? urlListValueToEntries(null)
					: ''
		])
	]);
}

export function createInitialActorStateFrom(fields, getProjectId) {
	return createInitialActorState(fields, getProjectId());
}

export function getInitialActorIds(role, link, fixedActorRole, fixedActorId) {
	const fallbackActorIds = role.key === 'intermediate' ? (link?.actorIds ?? []) : [];
	const initialValues = link?.[role.idsField] ?? fallbackActorIds;
	const fixedValue = fixedActorRole === role.key ? fixedActorId : null;
	return mergeFixedValue(initialValues, fixedValue) ?? [];
}

export function createInitialLinkState(
	fixedObjectId,
	fixedEventId,
	fixedActorId,
	fixedActorRole,
	fixedReferenceId,
	link,
	projectId,
	roles
) {
	return {
		objectId: fixedObjectId ?? link?.objectId ?? '',
		eventId: fixedEventId ?? link?.eventId ?? '',
		...Object.fromEntries(
			roles.map((role) => [
				role.idsField,
				getInitialActorIds(role, link, fixedActorRole, fixedActorId)
			])
		),
		referenceIds: mergeFixedValue(link?.referenceIds ?? [], fixedReferenceId) ?? [],
		notes: link?.notes ?? '',
		projectId
	};
}
