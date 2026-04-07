import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';

const OBJECT_EVENT_ACTOR_ROLE_BY_KEY = new Map(
	OBJECT_EVENT_ACTOR_ROLES.map((role) => [role.key, role])
);

export function getObjectEventActorRole(roleKey) {
	const normalizedRoleKey = String(roleKey ?? '').trim();
	return OBJECT_EVENT_ACTOR_ROLE_BY_KEY.get(normalizedRoleKey) ?? null;
}

export function formatObjectEventActorRoleFilter(roleKey, actorId) {
	const role = getObjectEventActorRole(roleKey);
	const normalizedActorId = String(actorId ?? '').trim();

	if (!role || !normalizedActorId) {
		return '';
	}

	return `${role.key}:${normalizedActorId}`;
}

export function parseObjectEventActorRoleFilter(value) {
	const normalizedValue = String(value ?? '').trim();
	const separatorIndex = normalizedValue.indexOf(':');

	if (separatorIndex < 1) {
		return null;
	}

	const role = getObjectEventActorRole(normalizedValue.slice(0, separatorIndex));
	const actorId = normalizedValue.slice(separatorIndex + 1).trim();

	if (!role || !actorId) {
		return null;
	}

	return {
		value: `${role.key}:${actorId}`,
		actorId,
		roleKey: role.key,
		role
	};
}

export function normalizeObjectEventActorRoleFilters(values) {
	if (!Array.isArray(values)) {
		return [];
	}

	return Array.from(
		new Set(
			values
				.map((value) => parseObjectEventActorRoleFilter(value))
				.filter(Boolean)
				.map((entry) => entry.value)
		)
	);
}