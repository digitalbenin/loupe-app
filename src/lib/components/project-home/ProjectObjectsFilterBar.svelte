<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import { EVENT_TYPE_SELECT_ITEMS } from '$lib/config/event-types.js';
	import ProjectHomeSearchFilters from './ProjectHomeSearchFilters.svelte';
	import ProjectFilterField from './ProjectFilterField.svelte';
	import ProjectFilterSelectedRow from './ProjectFilterSelectedRow.svelte';

	let {
		collections = [],
		collectionFacetCounts = {},
		eventTypeFacetCounts = {},
		actorFacetItems = [],
		selectedCollections = [],
		selectedEventTypes = [],
		selectedEventDateFrom = '',
		selectedEventDateTo = '',
		selectedActorIds = [],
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

	function toggleArrayValue(values, value) {
		const normalizedValue = String(value ?? '').trim();
		if (!normalizedValue) {
			return normalizeArrayValues(values);
		}

		const normalizedValues = normalizeArrayValues(values);
		if (normalizedValues.includes(normalizedValue)) {
			return normalizedValues.filter((entry) => entry !== normalizedValue);
		}

		return [...normalizedValues, normalizedValue];
	}

	const normalizedSelectedCollections = $derived(normalizeArrayValues(selectedCollections));
	const normalizedSelectedEventTypes = $derived(normalizeArrayValues(selectedEventTypes));
	const normalizedSelectedActorIds = $derived(normalizeArrayValues(selectedActorIds));
	const selectedFromValue = $derived(String(selectedEventDateFrom ?? '').trim());
	const selectedToValue = $derived(String(selectedEventDateTo ?? '').trim());

	let isCollectionModalOpen = $state(false);
	let isEventTypeModalOpen = $state(false);
	let isActorModalOpen = $state(false);
	let isDateModalOpen = $state(false);

	let draftCollections = $state([]);
	let draftEventTypes = $state([]);
	let draftActorIds = $state([]);
	let draftDateFrom = $state('');
	let draftDateTo = $state('');

	let actorSearchTerm = $state('');
	let collectionSearchTerm = $state('');
	let eventTypeSearchTerm = $state('');

	const selectedCollectionSet = $derived(new Set(normalizedSelectedCollections));
	const selectedEventTypeSet = $derived(new Set(normalizedSelectedEventTypes));
	const selectedActorSet = $derived(new Set(normalizedSelectedActorIds));

	const selectedCollectionRows = $derived.by(() =>
		collectionOptions.filter((option) => selectedCollectionSet.has(option.value))
	);
	const selectedEventTypeRows = $derived.by(() =>
		eventTypeOptions.filter((option) => selectedEventTypeSet.has(option.value))
	);
	const selectedActorRows = $derived.by(() =>
		actorFacetItems.filter((actorFacet) => selectedActorSet.has(actorFacet.id))
	);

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

	const collectionOptions = $derived(
		collections
			.map((collection) => ({
				value: collection,
				count: Number(collectionFacetCounts?.[collection] ?? 0),
				label: collection
			}))
			.sort((left, right) => {
				if (right.count !== left.count) {
					return right.count - left.count;
				}

				return left.value.localeCompare(right.value);
			})
	);

	const eventTypeOptions = $derived(
		(() => {
			const labelByValue = new Map(
				EVENT_TYPE_SELECT_ITEMS.map((eventType) => [eventType.value, eventType.label])
			);
			const countedOptions = Object.entries(eventTypeFacetCounts ?? {})
				.map(([value, rawCount]) => {
					const label = labelByValue.get(value);
					if (!label) return null;
					return { value, count: Number(rawCount ?? 0), label };
				})
				.filter(Boolean)
				.sort((left, right) => {
					if (right.count !== left.count) {
						return right.count - left.count;
					}
					return left.label.localeCompare(right.label);
				});

			const existingValues = new Set(countedOptions.map((option) => option.value));
			const missingOptions = EVENT_TYPE_SELECT_ITEMS
				.filter((eventType) => !existingValues.has(eventType.value))
				.map((eventType) => ({
					value: eventType.value,
					count: 0,
					label: eventType.label
				}));

			return [...countedOptions, ...missingOptions];
		})()
	);

	const actorOptions = $derived(
		actorFacetItems
			.filter((actorFacet) => {
				const term = actorSearchTerm.trim().toLowerCase();
				if (!term) return true;
				return String(actorFacet.name ?? '').toLowerCase().includes(term);
			})
			.sort((left, right) => {
				if (right.totalCount !== left.totalCount) {
					return right.totalCount - left.totalCount;
				}
				return String(left.name ?? '').localeCompare(String(right.name ?? ''));
			})
	);

	const filteredCollectionOptions = $derived(
		collectionOptions.filter((option) => {
			const term = collectionSearchTerm.trim().toLowerCase();
			if (!term) return true;
			return option.label.toLowerCase().includes(term);
		})
	);

	const filteredEventTypeOptions = $derived(
		eventTypeOptions.filter((option) => {
			const term = eventTypeSearchTerm.trim().toLowerCase();
			if (!term) return true;
			return option.label.toLowerCase().includes(term);
		})
	);

	function updateFilters(nextValues = {}) {
		onFiltersChange({
			collections: normalizedSelectedCollections,
			eventTypes: normalizedSelectedEventTypes,
			eventDateFrom: selectedFromValue,
			eventDateTo: selectedToValue,
			actorIds: normalizedSelectedActorIds,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms,
			...nextValues
		});
	}

	function openCollectionModal() {
		draftCollections = [...normalizedSelectedCollections];
		collectionSearchTerm = '';
		isCollectionModalOpen = true;
	}

	function applyCollectionFilter() {
		updateFilters({ collections: normalizeArrayValues(draftCollections) });
		isCollectionModalOpen = false;
	}

	function clearCollectionFilter() {
		draftCollections = [];
		updateFilters({ collections: [] });
		isCollectionModalOpen = false;
	}

	function removeSelectedCollection(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			collections: normalizedSelectedCollections.filter((entry) => entry !== normalizedValue)
		});
	}

	function openEventTypeModal() {
		draftEventTypes = [...normalizedSelectedEventTypes];
		eventTypeSearchTerm = '';
		isEventTypeModalOpen = true;
	}

	function applyEventTypeFilter() {
		updateFilters({ eventTypes: normalizeArrayValues(draftEventTypes) });
		isEventTypeModalOpen = false;
	}

	function clearEventTypeFilter() {
		draftEventTypes = [];
		updateFilters({ eventTypes: [] });
		isEventTypeModalOpen = false;
	}

	function removeSelectedEventType(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			eventTypes: normalizedSelectedEventTypes.filter((entry) => entry !== normalizedValue)
		});
	}

	function openActorModal() {
		draftActorIds = [...normalizedSelectedActorIds];
		actorSearchTerm = '';
		isActorModalOpen = true;
	}

	function applyActorFilter() {
		updateFilters({ actorIds: normalizeArrayValues(draftActorIds) });
		isActorModalOpen = false;
	}

	function clearActorFilter() {
		draftActorIds = [];
		updateFilters({ actorIds: [] });
		isActorModalOpen = false;
	}

	function removeSelectedActor(value) {
		const normalizedValue = String(value ?? '').trim();
		updateFilters({
			actorIds: normalizedSelectedActorIds.filter((entry) => entry !== normalizedValue)
		});
	}

	function openDateModal() {
		draftDateFrom = selectedFromValue;
		draftDateTo = selectedToValue;
		isDateModalOpen = true;
	}

	function applyDateFilter() {
		updateFilters({
			eventDateFrom: String(draftDateFrom ?? '').trim(),
			eventDateTo: String(draftDateTo ?? '').trim()
		});
		isDateModalOpen = false;
	}

	function clearDateFilter() {
		draftDateFrom = '';
		draftDateTo = '';
		updateFilters({ eventDateFrom: '', eventDateTo: '' });
		isDateModalOpen = false;
	}
</script>

<section class="card border-secondary-subtle">
	<div class="card-body">
		<div class="d-flex flex-column gap-3">
			{#key JSON.stringify([selectedSearchFields, selectedSearchTerms])}
				<ProjectHomeSearchFilters
					{selectedSearchFields}
					{selectedSearchTerms}
					onSearchesChange={updateFilters}
				/>
			{/key}

			<div class="row g-2 align-items-start">
			<div class="col-12 col-md-6 col-lg-3">
				<ProjectFilterField label="Object collection" onOpen={openCollectionModal}>
					{#if selectedCollectionRows.length === 0}
						<span class="small fw-semibold text-primary">+ add filter</span>
					{:else}
						{#each selectedCollectionRows as row (row.value)}
							<ProjectFilterSelectedRow text={`${row.label} (${row.count})`} onRemove={() => removeSelectedCollection(row.value)} />
						{/each}
						<span class="small fw-semibold text-primary">+ add filter</span>
					{/if}
				</ProjectFilterField>
			</div>

			<div class="col-12 col-md-6 col-lg-3">
				<ProjectFilterField label="Event type" onOpen={openEventTypeModal}>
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

			<div class="col-12 col-md-6 col-lg-3">
				<ProjectFilterField label="Event dates" onOpen={openDateModal}>
					{#if dateFilterSummary}
						<ProjectFilterSelectedRow text={dateFilterSummary} onRemove={clearDateFilter} />
					{:else}
						<span class="small fw-semibold text-primary">+ add date range</span>
					{/if}
				</ProjectFilterField>
			</div>

			<div class="col-12 col-md-6 col-lg-3">
				<ProjectFilterField label="Actor" onOpen={openActorModal}>
					{#if selectedActorRows.length === 0}
						<span class="small fw-semibold text-primary">+ add filter</span>
					{:else}
						{#each selectedActorRows as row (row.id)}
							<ProjectFilterSelectedRow text={`${row.name} (${row.totalCount})`} onRemove={() => removeSelectedActor(row.id)} />
						{/each}
						<span class="small fw-semibold text-primary">+ add filter</span>
					{/if}
				</ProjectFilterField>
			</div>
			</div>
		</div>
	</div>
</section>

<BaseModal bind:isOpen={isCollectionModalOpen} size="md">
	{#snippet header()}
		Collection Filter
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<input type="text" class="form-control" placeholder="Search collections" bind:value={collectionSearchTerm} />
			{#if filteredCollectionOptions.length === 0}
				<div class="small text-body-secondary">No collections match this search.</div>
			{:else}
				<div class="d-flex flex-column gap-2" style="max-height: 50vh; overflow: auto;">
					{#each filteredCollectionOptions as option (option.value)}
						<button
							type="button"
							class={`btn border-0 text-start d-flex align-items-center justify-content-between gap-2 w-100 ${draftCollections.includes(option.value) ? 'bg-primary-subtle' : 'bg-transparent'}`}
							onclick={() => (draftCollections = toggleArrayValue(draftCollections, option.value))}
						>
							<span class="text-black">{option.label}</span>
							<span class="badge text-bg-light text-dark border">{option.count}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/snippet}

	{#snippet actions()}
		<BaseButton class="btn btn-secondary btn-sm" text="Cancel" onClick={() => (isCollectionModalOpen = false)} />
		<BaseButton class="btn btn-outline-danger btn-sm" text="Clear" onClick={clearCollectionFilter} />
		<BaseButton class="btn btn-primary btn-sm" text="Apply" onClick={applyCollectionFilter} />
	{/snippet}
</BaseModal>

<BaseModal bind:isOpen={isEventTypeModalOpen} size="md">
	{#snippet header()}
		Event Type Filter
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<input type="text" class="form-control" placeholder="Search event types" bind:value={eventTypeSearchTerm} />
			{#if filteredEventTypeOptions.length === 0}
				<div class="small text-body-secondary">No event types match this search.</div>
			{:else}
				<div class="d-flex flex-column gap-2" style="max-height: 50vh; overflow: auto;">
					{#each filteredEventTypeOptions as option (option.value)}
						<button
							type="button"
							class={`btn border-0 text-start d-flex align-items-center justify-content-between gap-2 w-100 ${draftEventTypes.includes(option.value) ? 'bg-primary-subtle' : 'bg-transparent'}`}
							onclick={() => (draftEventTypes = toggleArrayValue(draftEventTypes, option.value))}
						>
							<span class="text-black">{option.label}</span>
							<span class="badge text-bg-light text-dark border">{option.count}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/snippet}

	{#snippet actions()}
		<BaseButton class="btn btn-secondary btn-sm" text="Cancel" onClick={() => (isEventTypeModalOpen = false)} />
		<BaseButton class="btn btn-outline-danger btn-sm" text="Clear" onClick={clearEventTypeFilter} />
		<BaseButton class="btn btn-primary btn-sm" text="Apply" onClick={applyEventTypeFilter} />
	{/snippet}
</BaseModal>

<BaseModal bind:isOpen={isActorModalOpen} size="lg">
	{#snippet header()}
		Actor Filter
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<input type="text" class="form-control" placeholder="Search actors" bind:value={actorSearchTerm} />

			{#if actorOptions.length === 0}
				<div class="small text-body-secondary">No actors match this search.</div>
			{:else}
				<div class="d-flex flex-column gap-2" style="max-height: 50vh; overflow: auto;">
					{#each actorOptions as actorFacet (actorFacet.id)}
						<button
							type="button"
							class={`btn border-0 text-start d-flex align-items-center justify-content-between gap-2 w-100 ${draftActorIds.includes(actorFacet.id) ? 'bg-primary-subtle' : 'bg-transparent'}`}
							onclick={() => (draftActorIds = toggleArrayValue(draftActorIds, actorFacet.id))}
						>
							<div class="d-flex flex-column align-items-start gap-1">
								<span class="fw-semibold text-black">{actorFacet.name}</span>
								<div class="d-flex flex-wrap gap-1">
									<span class="badge text-bg-light text-dark border">source {actorFacet.roleCounts.source ?? 0}</span>
									<span class="badge text-bg-light text-dark border">target {actorFacet.roleCounts.target ?? 0}</span>
									<span class="badge text-bg-light text-dark border">mention {actorFacet.roleCounts.intermediate ?? 0}</span>
								</div>
							</div>
							<span class="badge text-bg-light text-dark border">{actorFacet.totalCount}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/snippet}

	{#snippet actions()}
		<BaseButton class="btn btn-secondary btn-sm" text="Cancel" onClick={() => (isActorModalOpen = false)} />
		<BaseButton class="btn btn-outline-danger btn-sm" text="Clear" onClick={clearActorFilter} />
		<BaseButton class="btn btn-primary btn-sm" text="Apply" onClick={applyActorFilter} />
	{/snippet}
</BaseModal>

<BaseModal bind:isOpen={isDateModalOpen} size="md">
	{#snippet header()}
		Date Range Filter
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<div>
				<label class="form-label mb-1" for="modal-event-date-from">From</label>
				<input id="modal-event-date-from" type="date" class="form-control" bind:value={draftDateFrom} />
			</div>
			<div>
				<label class="form-label mb-1" for="modal-event-date-to">To</label>
				<input id="modal-event-date-to" type="date" class="form-control" bind:value={draftDateTo} />
			</div>
		</div>
	{/snippet}

	{#snippet actions()}
		<BaseButton class="btn btn-secondary btn-sm" text="Cancel" onClick={() => (isDateModalOpen = false)} />
		<BaseButton class="btn btn-outline-danger btn-sm" text="Clear" onClick={clearDateFilter} />
		<BaseButton class="btn btn-primary btn-sm" text="Apply" onClick={applyDateFilter} />
	{/snippet}
</BaseModal>
