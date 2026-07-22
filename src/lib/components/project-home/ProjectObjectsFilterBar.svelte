<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { watch } from 'runed';
	import { IconCirclesRelation } from '@tabler/icons-svelte';
	import { EVENT_TYPE_SELECT_ITEMS } from '$lib/config/event-types.js';
	import {
		normalizeObjectEventActorRoleFilters,
		parseObjectEventActorRoleFilter
	} from '$lib/utils/object-event-actor-filters.js';
	import ProjectActorFilterModal from './ProjectActorFilterModal.svelte';
	import ProjectDateRangeFilterModal from './ProjectDateRangeFilterModal.svelte';
	import ProjectFilterField from './ProjectFilterField.svelte';
	import ProjectFilterMultiSelectModal from './ProjectFilterMultiSelectModal.svelte';
	import ProjectFilterSelectedRow from './ProjectFilterSelectedRow.svelte';
	import ProjectHomeSearchFilters from './ProjectHomeSearchFilters.svelte';
	import { normalizeStringArray } from '$lib/utils/payload.js';

	let {
		projectId = '',
		objectOptions = [],
		ownerFacetItems = [],
		eventTypeFacetCounts = {},
		actorFacetItems = [],
		selectedObjectIds = [],
		selectedOwnerIds = [],
		selectedEventTypes = [],
		selectedEventDateFrom = '',
		selectedEventDateTo = '',
		selectedActorIds = [],
		selectedActorRoleFilters = [],
		selectedActorAndMode = false,
		selectedSearchFields = [],
		selectedSearchTerms = [],
		onFiltersChange = () => {}
	} = $props();

	function compareFacetRows(left, right) {
		if (right.count !== left.count) {
			return right.count - left.count;
		}

		return String(left.label ?? left.value ?? '').localeCompare(
			String(right.label ?? right.value ?? '')
		);
	}

	// Single generic label cache for ALL filter types. When cross-filters (date,
	// event type, text search, actor) exclude an option from facet results, the
	// cached label keeps the filter chip visible with a proper title. Populated
	// from every option/actor source below.
	let labelCache = $state({});

	function getSelectedOptionRows(options, selectedValues, labelCache) {
		const selectedValueSet = new Set(selectedValues);
		const matched = options.filter((option) => selectedValueSet.has(option.value));

		// Append any selected values that disappeared due to cross-filters,
		// using the cached label so the chip still shows the object title.
		if (labelCache) {
			const foundValues = new Set(matched.map((m) => m.value));
			for (const value of selectedValues) {
				if (!foundValues.has(value) && labelCache[value]) {
					matched.push({ value, label: labelCache[value] });
				}
			}
		}

		return matched;
	}

	const normalizedSelectedObjectIds = $derived(normalizeStringArray(selectedObjectIds));
	const normalizedSelectedOwnerIds = $derived(normalizeStringArray(selectedOwnerIds));
	const normalizedSelectedEventTypes = $derived(normalizeStringArray(selectedEventTypes));
	const normalizedSelectedActorIds = $derived(normalizeStringArray(selectedActorIds));
	const normalizedSelectedActorRoleFilters = $derived(
		normalizeObjectEventActorRoleFilters(selectedActorRoleFilters)
	);
	const selectedFromValue = $derived(String(selectedEventDateFrom ?? '').trim());
	const selectedToValue = $derived(String(selectedEventDateTo ?? '').trim());

	let isObjectModalOpen = $state(false);
	let isOwnerModalOpen = $state(false);
	let isEventTypeModalOpen = $state(false);
	let isActorModalOpen = $state(false);
	let isDateModalOpen = $state(false);
	let advancedSearchOpen = $state(false);

	const normalizedObjectOptions = $derived(
		objectOptions
			.map((option) => ({
				value: String(option.value ?? '').trim(),
				label: String(option.label ?? option.value ?? '').trim()
			}))
			.filter((option) => option.value && option.label)
	);

	// Populate the generic label cache whenever any options arrive, so filter
	// chips stay visible even when cross-filters exclude them from facet results.
	watch(
		() => [normalizedObjectOptions, ownerOptions, actorFacetItems],
		([objects, owners, actors]) => {
			for (const opt of objects) labelCache[opt.value] = opt.label;
			for (const opt of owners) labelCache[opt.value] = opt.label;
			for (const actor of actors) {
				if (actor.name) labelCache[actor.id] = actor.name;
			}
		}
	);

	// Reset label cache when switching projects so stale labels from the
	// previous project don't leak into filter chips.
	watch(
		() => projectId,
		() => {
			labelCache = {};
		}
	);

	const ownerOptions = $derived(
		ownerFacetItems
			.map((ownerFacet) => ({
				value: ownerFacet.id,
				label: ownerFacet.name,
				count: Number(ownerFacet.totalCount ?? 0)
			}))
			.sort(compareFacetRows)
	);
	const selectedObjectRows = $derived(
		getSelectedOptionRows(normalizedObjectOptions, normalizedSelectedObjectIds, labelCache)
	);

	const eventTypeOptions = $derived.by(() => {
		const labelByValue = new Map(
			EVENT_TYPE_SELECT_ITEMS.map((eventType) => [eventType.value, eventType.label])
		);
		const countedOptions = Object.entries(eventTypeFacetCounts ?? {})
			.map(([value, rawCount]) => {
				const label = labelByValue.get(value);
				if (!label) return null;

				return { value, label, count: Number(rawCount ?? 0) };
			})
			.filter(Boolean)
			.sort(compareFacetRows);

		const existingValues = new Set(countedOptions.map((option) => option.value));

		return [
			...countedOptions,
			...EVENT_TYPE_SELECT_ITEMS.filter((eventType) => !existingValues.has(eventType.value)).map(
				(eventType) => ({
					value: eventType.value,
					label: eventType.label,
					count: 0
				})
			)
		];
	});

	const actorFacetById = $derived(
		new Map(actorFacetItems.map((actorFacet) => [actorFacet.id, actorFacet]))
	);
	const selectedOwnerRows = $derived(
		getSelectedOptionRows(ownerOptions, normalizedSelectedOwnerIds, labelCache)
	);
	const selectedEventTypeRows = $derived(
		getSelectedOptionRows(eventTypeOptions, normalizedSelectedEventTypes)
	);
	const selectedActorFilterRows = $derived.by(() => {
		const rows = normalizedSelectedActorIds.map((actorId) => {
			const actorFacet = actorFacetById.get(actorId);
			const actorName =
				String(actorFacet?.name ?? labelCache[actorId] ?? actorId).trim() || actorId;
			const totalCount = Number(actorFacet?.totalCount ?? 0);

			return {
				key: `actor:${actorId}`,
				text: totalCount > 0 ? `${actorName} (${totalCount})` : actorName,
				removeValue: actorId,
				type: 'actor'
			};
		});

		for (const filterValue of normalizedSelectedActorRoleFilters) {
			const parsedFilter = parseObjectEventActorRoleFilter(filterValue);
			if (!parsedFilter) {
				continue;
			}

			const actorFacet = actorFacetById.get(parsedFilter.actorId);
			const actorName =
				String(
					actorFacet?.name ?? labelCache[parsedFilter.actorId] ?? parsedFilter.actorId
				).trim() || parsedFilter.actorId;
			const roleLabel = String(parsedFilter.role.label ?? parsedFilter.roleKey).toLowerCase();
			const roleCount = Number(actorFacet?.roleCounts?.[parsedFilter.roleKey] ?? 0);

			rows.push({
				key: `actor-role:${filterValue}`,
				text:
					roleCount > 0
						? `${actorName} (${roleLabel}: ${roleCount})`
						: `${actorName} (${roleLabel})`,
				removeValue: filterValue,
				type: 'actor-role'
			});
		}

		return rows;
	});

	const dateFilterSummary = $derived.by(() => {
		if (selectedFromValue && selectedToValue) {
			return `${selectedFromValue} to ${selectedToValue}`;
		}

		if (selectedFromValue) {
			return `from ${selectedFromValue}`;
		}

		if (selectedToValue) {
			return `to ${selectedToValue}`;
		}

		return '';
	});

	function updateFilters(nextValues = {}) {
		onFiltersChange({
			objectIds: normalizedSelectedObjectIds,
			ownerIds: normalizedSelectedOwnerIds,
			eventTypes: normalizedSelectedEventTypes,
			eventDateFrom: selectedFromValue,
			eventDateTo: selectedToValue,
			actorIds: normalizedSelectedActorIds,
			actorRoles: normalizedSelectedActorRoleFilters,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms,
			...nextValues
		});
	}

	function clearObjectFilter() {
		updateFilters({ objectIds: [] });
	}

	function clearOwnerFilter() {
		updateFilters({ ownerIds: [] });
	}

	function clearEventTypeFilter() {
		updateFilters({ eventTypes: [] });
	}

	function clearActorFilter() {
		updateFilters({ actorIds: [], actorRoles: [], actorAndMode: false });
	}

	function handleToggleActorAndMode() {
		updateFilters({ actorAndMode: !Boolean(selectedActorAndMode) });
	}

	function clearDateFilter() {
		updateFilters({ eventDateFrom: '', eventDateTo: '' });
	}

	function removeSelectedOwner(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			ownerIds: normalizedSelectedOwnerIds.filter((entry) => entry !== normalizedValue)
		});
	}

	function removeSelectedObject(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			objectIds: normalizedSelectedObjectIds.filter((entry) => entry !== normalizedValue)
		});
	}

	function removeSelectedEventType(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			eventTypes: normalizedSelectedEventTypes.filter((entry) => entry !== normalizedValue)
		});
	}

	function removeSelectedActor(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			actorIds: normalizedSelectedActorIds.filter((entry) => entry !== normalizedValue)
		});
	}

	function removeSelectedActorRole(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			actorRoles: normalizedSelectedActorRoleFilters.filter((entry) => entry !== normalizedValue)
		});
	}

	function toggleAdvancedSearch() {
		advancedSearchOpen = !advancedSearchOpen;
	}
</script>

<section class="card border-secondary-subtle">
	<div class="card-body">
		<div class="d-flex flex-column gap-2">
			<div class="row g-2 align-items-start">
				<div class="col-12 col-md-6 col-xl">
					<ProjectFilterField label="Event type" onOpen={() => (isEventTypeModalOpen = true)}>
						{#if selectedEventTypeRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedEventTypeRows as row (row.value)}
								<ProjectFilterSelectedRow
									text={`${row.label} (${row.count})`}
									onRemove={() => removeSelectedEventType(row.value)}
								/>
							{/each}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl">
					<ProjectFilterField label="Event dates" onOpen={() => (isDateModalOpen = true)}>
						{#if dateFilterSummary}
							<ProjectFilterSelectedRow text={dateFilterSummary} onRemove={clearDateFilter} />
						{:else}
							<span class="small fw-semibold text-primary">+ add date range</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl">
					<ProjectFilterField label="Event actors" onOpen={() => (isActorModalOpen = true)}>
						{#snippet extra()}
							<button
								type="button"
								class="btn btn-sm py-0 px-1 border-0"
								class:text-primary={selectedActorAndMode}
								class:text-secondary={!selectedActorAndMode}
								onclick={(e) => {
									e.stopPropagation();
									handleToggleActorAndMode();
								}}
							>
								<IconCirclesRelation size={14} />
							</button>
						{/snippet}
						{#if selectedActorFilterRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedActorFilterRows as row (row.key)}
								<ProjectFilterSelectedRow
									text={row.text}
									onRemove={row.type === 'actor'
										? () => removeSelectedActor(row.removeValue)
										: () => removeSelectedActorRole(row.removeValue)}
								/>
							{/each}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl">
					<ProjectFilterField label="Objects" onOpen={() => (isObjectModalOpen = true)}>
						{#if selectedObjectRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedObjectRows as row (row.value)}
								<ProjectFilterSelectedRow
									text={row.label}
									onRemove={() => removeSelectedObject(row.value)}
								/>
							{/each}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl">
					<ProjectFilterField label="Object ownership" onOpen={() => (isOwnerModalOpen = true)}>
						{#if selectedOwnerRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedOwnerRows as row (row.value)}
								<ProjectFilterSelectedRow
									text={`${row.label} (${row.count})`}
									onRemove={() => removeSelectedOwner(row.value)}
								/>
							{/each}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{/if}
					</ProjectFilterField>
				</div>
			</div>

			<div class="d-flex flex-column gap-2">
				<div class="d-flex justify-content-end">
					<BaseButton
						class="btn btn-link btn-sm p-0 m-0 text-decoration-none"
						icon={advancedSearchOpen ? 'chevron-up' : 'chevron-down'}
						text="Advanced objects search"
						onClick={toggleAdvancedSearch}
					/>
				</div>

				{#if advancedSearchOpen}
					{#key JSON.stringify([selectedSearchFields, selectedSearchTerms])}
						<ProjectHomeSearchFilters
							{selectedSearchFields}
							{selectedSearchTerms}
							onSearchesChange={updateFilters}
						/>
					{/key}
				{/if}
			</div>
		</div>
	</div>
</section>

<ProjectFilterMultiSelectModal
	bind:isOpen={isObjectModalOpen}
	title="Objects Filter"
	searchPlaceholder="Search objects"
	emptyMessage="No objects match this search."
	options={normalizedObjectOptions}
	selectedValues={normalizedSelectedObjectIds}
	onApply={(values) => updateFilters({ objectIds: values })}
	onClear={clearObjectFilter}
/>

<ProjectFilterMultiSelectModal
	bind:isOpen={isOwnerModalOpen}
	title="Object Ownership Filter"
	searchPlaceholder="Search object ownership"
	emptyMessage="No object ownership values match this search."
	options={ownerOptions}
	selectedValues={normalizedSelectedOwnerIds}
	onApply={(values) => updateFilters({ ownerIds: values })}
	onClear={clearOwnerFilter}
/>

<ProjectFilterMultiSelectModal
	bind:isOpen={isEventTypeModalOpen}
	title="Event Type Filter"
	searchPlaceholder="Search event types"
	emptyMessage="No event types match this search."
	options={eventTypeOptions}
	selectedValues={normalizedSelectedEventTypes}
	onApply={(values) => updateFilters({ eventTypes: values })}
	onClear={clearEventTypeFilter}
/>

<ProjectActorFilterModal
	bind:isOpen={isActorModalOpen}
	{actorFacetItems}
	selectedActorIds={normalizedSelectedActorIds}
	selectedActorRoleFilters={normalizedSelectedActorRoleFilters}
	onApply={({ actorIds, actorRoles }) => updateFilters({ actorIds, actorRoles })}
	onClear={clearActorFilter}
/>

<ProjectDateRangeFilterModal
	bind:isOpen={isDateModalOpen}
	fromValue={selectedFromValue}
	toValue={selectedToValue}
	onApply={({ eventDateFrom, eventDateTo }) => updateFilters({ eventDateFrom, eventDateTo })}
	onClear={clearDateFilter}
/>
