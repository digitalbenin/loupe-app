<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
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

	let {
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
		selectedSearchFields = [],
		selectedSearchTerms = [],
		onFiltersChange = () => {}
	} = $props();

	function normalizeArrayValues(values) {
		if (!Array.isArray(values)) {
			return [];
		}

		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	function compareFacetRows(left, right) {
		if (right.count !== left.count) {
			return right.count - left.count;
		}

		return String(left.label ?? left.value ?? '').localeCompare(String(right.label ?? right.value ?? ''));
	}

	function getSelectedOptionRows(options, selectedValues) {
		const selectedValueSet = new Set(selectedValues);
		return options.filter((option) => selectedValueSet.has(option.value));
	}

	const normalizedSelectedObjectIds = $derived(normalizeArrayValues(selectedObjectIds));
	const normalizedSelectedOwnerIds = $derived(normalizeArrayValues(selectedOwnerIds));
	const normalizedSelectedEventTypes = $derived(normalizeArrayValues(selectedEventTypes));
	const normalizedSelectedActorIds = $derived(normalizeArrayValues(selectedActorIds));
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

	const ownerOptions = $derived(
		ownerFacetItems
			.map((ownerFacet) => ({
				value: ownerFacet.id,
				label: ownerFacet.name,
				count: Number(ownerFacet.totalCount ?? 0)
			}))
			.sort(compareFacetRows)
	);
	const selectedObjectRows = $derived(getSelectedOptionRows(normalizedObjectOptions, normalizedSelectedObjectIds));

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
			...EVENT_TYPE_SELECT_ITEMS
				.filter((eventType) => !existingValues.has(eventType.value))
				.map((eventType) => ({
					value: eventType.value,
					label: eventType.label,
					count: 0
				}))
		];
	});

	const actorFacetById = $derived(new Map(actorFacetItems.map((actorFacet) => [actorFacet.id, actorFacet])));
	const selectedOwnerRows = $derived(getSelectedOptionRows(ownerOptions, normalizedSelectedOwnerIds));
	const selectedEventTypeRows = $derived(
		getSelectedOptionRows(eventTypeOptions, normalizedSelectedEventTypes)
	);
	const selectedActorFilterRows = $derived.by(() => {
		const rows = normalizedSelectedActorIds.map((actorId) => {
			const actorFacet = actorFacetById.get(actorId);
			const actorName = String(actorFacet?.name ?? actorId).trim() || actorId;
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
			const actorName = String(actorFacet?.name ?? parsedFilter.actorId).trim() || parsedFilter.actorId;
			const roleLabel = String(parsedFilter.role.label ?? parsedFilter.roleKey).toLowerCase();
			const roleCount = Number(actorFacet?.roleCounts?.[parsedFilter.roleKey] ?? 0);

			rows.push({
				key: `actor-role:${filterValue}`,
				text: roleCount > 0 ? `${actorName} (${roleLabel}: ${roleCount})` : `${actorName} (${roleLabel})`,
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

	const hasEventTypeFilter = $derived(selectedEventTypeRows.length > 0);
	const hasDateFilter = $derived(Boolean(dateFilterSummary));
	const hasActorFilter = $derived(selectedActorFilterRows.length > 0);
	const hasObjectFilter = $derived(selectedObjectRows.length > 0);
	const hasOwnerFilter = $derived(selectedOwnerRows.length > 0);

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
		updateFilters({ actorIds: [], actorRoles: [] });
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
				<div class="col-12 col-md-6 col-xl" style={`order: ${hasEventTypeFilter ? 1 : 0};`}>
					<ProjectFilterField label="Event type" onOpen={() => (isEventTypeModalOpen = true)}>
						{#if selectedEventTypeRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedEventTypeRows as row (row.value)}
								<ProjectFilterSelectedRow text={`${row.label} (${row.count})`} onRemove={() => removeSelectedEventType(row.value)} />
							{/each}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl" style={`order: ${hasDateFilter ? 1 : 0};`}>
					<ProjectFilterField label="Event dates" onOpen={() => (isDateModalOpen = true)}>
						{#if dateFilterSummary}
							<ProjectFilterSelectedRow text={dateFilterSummary} onRemove={clearDateFilter} />
						{:else}
							<span class="small fw-semibold text-primary">+ add date range</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl" style={`order: ${hasActorFilter ? 1 : 0};`}>
					<ProjectFilterField label="Event actors" onOpen={() => (isActorModalOpen = true)}>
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

				<div class="col-12 col-md-6 col-xl" style={`order: ${hasObjectFilter ? 1 : 0};`}>
					<ProjectFilterField label="Objects" onOpen={() => (isObjectModalOpen = true)}>
						{#if selectedObjectRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedObjectRows as row (row.value)}
								<ProjectFilterSelectedRow text={row.label} onRemove={() => removeSelectedObject(row.value)} />
							{/each}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{/if}
					</ProjectFilterField>
				</div>

				<div class="col-12 col-md-6 col-xl" style={`order: ${hasOwnerFilter ? 1 : 0};`}>
					<ProjectFilterField label="Object ownership" onOpen={() => (isOwnerModalOpen = true)}>
						{#if selectedOwnerRows.length === 0}
							<span class="small fw-semibold text-primary">+ add filter</span>
						{:else}
							{#each selectedOwnerRows as row (row.value)}
								<ProjectFilterSelectedRow text={`${row.label} (${row.count})`} onRemove={() => removeSelectedOwner(row.value)} />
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
