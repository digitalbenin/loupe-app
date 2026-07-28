<script>
	import FilterSearchDropdown from '$lib/components/base/FilterSearchDropdown.svelte';
	import FilterSearchDropdownBadge from '$lib/components/base/FilterSearchDropdownBadge.svelte';
	import { IconCirclesRelation } from '@tabler/icons-svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import {
		formatObjectEventActorRoleFilter,
		normalizeObjectEventActorRoleFilters,
		parseObjectEventActorRoleFilter
	} from '$lib/utils/object-event-actor-filters.js';
	import { normalizeStringArray } from '$lib/utils/payload.js';

	let {
		actorFacetItems = [],
		selectedActorIds = [],
		selectedActorRoleFilters = [],
		selectedActorAndMode = false,
		labelCache = {},
		onChange = () => {}
	} = $props();

	const normalizedActorIds = $derived(normalizeStringArray(selectedActorIds));
	const normalizedActorRoleFilters = $derived(
		normalizeObjectEventActorRoleFilters(selectedActorRoleFilters)
	);

	const actorFacetById = $derived(new Map(actorFacetItems.map((a) => [a.id, a])));

	const dropdownItems = $derived.by(() => {
		const items = actorFacetItems
			.map((actor) => ({
				id: actor.id,
				label: actor.name,
				count: Number(actor.totalCount ?? 0),
				roleCounts: actor.roleCounts
			}))
			.sort((a, b) => {
				if (b.count !== a.count) return b.count - a.count;
				return String(a.label ?? '').localeCompare(String(b.label ?? ''));
			});
		const itemIds = new Set(items.map((i) => i.id));
		for (const id of normalizedActorIds) {
			if (!itemIds.has(id) && labelCache[id]) {
				items.push({ id, label: labelCache[id], count: 0, roleCounts: {} });
			}
		}
		return items;
	});

	const selectedLabels = $derived.by(() => {
		const labels = { ...labelCache };
		for (const filterValue of normalizedActorRoleFilters) {
			const parsed = parseObjectEventActorRoleFilter(filterValue);
			if (!parsed) continue;
			const facet = actorFacetById.get(parsed.actorId);
			const actorName =
				String(facet?.name ?? labelCache[parsed.actorId] ?? parsed.actorId).trim() ||
				parsed.actorId;
			const roleLabel = String(parsed.role.label ?? parsed.roleKey).toLowerCase();
			const roleCount = Number(facet?.roleCounts?.[parsed.roleKey] ?? 0);
			labels[filterValue] =
				roleCount > 0 ? `${actorName} (${roleLabel}: ${roleCount})` : `${actorName} (${roleLabel})`;
		}
		return labels;
	});

	function isRoleSelected(actorId, roleKey) {
		return normalizedActorRoleFilters.includes(formatObjectEventActorRoleFilter(roleKey, actorId));
	}

	function handleToggleRole(actorId, roleKey) {
		const filterValue = formatObjectEventActorRoleFilter(roleKey, actorId);
		if (!filterValue) return;
		const nextActorIds = normalizedActorIds.filter((id) => id !== actorId);
		const nextActorRoles = normalizedActorRoleFilters.includes(filterValue)
			? normalizedActorRoleFilters.filter((v) => v !== filterValue)
			: [...normalizedActorRoleFilters, filterValue];
		onChange({ actorIds: nextActorIds, actorRoles: nextActorRoles });
	}

	function handleDropdownChange(combinedIds) {
		const actorIds = [];
		const actorRoles = [];
		for (const id of combinedIds) {
			if (String(id).includes(':')) {
				actorRoles.push(id);
			} else {
				actorIds.push(id);
			}
		}
		// Broad selection clears role filters for the same actor
		const cleanedActorRoles = actorRoles.filter((roleFilter) => {
			const parsed = parseObjectEventActorRoleFilter(roleFilter);
			return parsed && !actorIds.includes(parsed.actorId);
		});
		onChange({ actorIds, actorRoles: cleanedActorRoles });
	}

	function handleToggleAndMode() {
		onChange({ actorAndMode: !Boolean(selectedActorAndMode) });
	}
</script>

<FilterSearchDropdown
	items={dropdownItems}
	selectedIds={[...normalizedActorIds, ...normalizedActorRoleFilters]}
	onChange={handleDropdownChange}
	{selectedLabels}
	label="Event actors"
	placeholder="Search event actors..."
	width="calc(var(--bits-floating-anchor-width) * 2)"
	single={false}
	size="sm"
>
	{#snippet labelAction()}
		<button
			type="button"
			class="btn btn-sm py-0 px-1 border-0"
			class:text-primary={selectedActorAndMode}
			class:text-secondary={!selectedActorAndMode}
			onclick={(e) => {
				e.stopPropagation();
				handleToggleAndMode();
			}}
		>
			<IconCirclesRelation size={14} />
		</button>
	{/snippet}

	{#snippet item({ item: actorFacet, selected, toggle })}
		<div class="d-flex flex-column gap-1 w-100 mt-3 px-2">
			<div class="d-flex align-items-center gap-2">
				<input
					type="checkbox"
					class="form-check-input m-0 flex-shrink-0"
					checked={selected}
					onchange={toggle}
					onclick={(e) => e.stopPropagation()}
				/>
				<span class="fw-semibold text-black text-truncate">{actorFacet.label}</span>
				<span class="badge text-bg-light text-dark border ms-auto">{actorFacet.count}</span>
			</div>
			<div class="d-flex flex-wrap gap-1">
				{#each OBJECT_EVENT_ACTOR_ROLES as role (role.key)}
					<button
						type="button"
						class="badge border {isRoleSelected(actorFacet.id, role.key)
							? 'bg-primary text-white border-primary'
							: 'bg-body-tertiary text-body-secondary border-secondary-subtle'}"
						onclick={(e) => {
							e.stopPropagation();
							handleToggleRole(actorFacet.id, role.key);
						}}
					>
						{String(role.label ?? role.key).toLowerCase()}
						{actorFacet.roleCounts?.[role.key] ?? 0}
					</button>
				{/each}
			</div>
		</div>
	{/snippet}

	{#snippet selectedItem({ item, remove })}
		<FilterSearchDropdownBadge {item} small onRemove={remove} />
	{/snippet}
</FilterSearchDropdown>
