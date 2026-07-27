<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import FilterSearchDropdown from '$lib/components/base/FilterSearchDropdown.svelte';
	import { watch } from 'runed';
	import { EVENT_TYPE_SELECT_ITEMS } from '$lib/config/event-types.js';
	import ProjectDateFilterDropdown from './ProjectDateFilterDropdown.svelte';
	import ProjectHomeSearchFilters from './ProjectHomeSearchFilters.svelte';
	import ActorFilterDropdown from './ActorFilterDropdown.svelte';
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

	// Single generic label cache for ALL filter types. When cross-filters exclude
	// an option from facet results, the cached label keeps the badge visible.
	let labelCache = $state({});

	const normalizedObjectIds = $derived(normalizeStringArray(selectedObjectIds));
	const normalizedOwnerIds = $derived(normalizeStringArray(selectedOwnerIds));
	const normalizedEventTypes = $derived(normalizeStringArray(selectedEventTypes));
	let advancedSearchOpen = $state(false);

	const normalizedObjectOptions = $derived(
		objectOptions
			.map((opt) => ({
				value: String(opt.value ?? '').trim(),
				label: String(opt.label ?? opt.value ?? '').trim()
			}))
			.filter((opt) => opt.value && opt.label)
	);

	const ownerOptions = $derived(
		ownerFacetItems
			.map((f) => ({ value: f.id, label: f.name, count: Number(f.totalCount ?? 0) }))
			.sort((a, b) => (b.count !== a.count ? b.count - a.count : a.label.localeCompare(b.label)))
	);

	const eventTypeOptions = $derived.by(() => {
		const labelByValue = new Map(EVENT_TYPE_SELECT_ITEMS.map((t) => [t.value, t.label]));
		const counted = Object.entries(eventTypeFacetCounts ?? {})
			.map(([value, rawCount]) => {
				const label = labelByValue.get(value);
				return label ? { value, label, count: Number(rawCount ?? 0) } : null;
			})
			.filter(Boolean)
			.sort((a, b) => (b.count !== a.count ? b.count - a.count : a.label.localeCompare(b.label)));
		const existing = new Set(counted.map((o) => o.value));
		return [
			...counted,
			...EVENT_TYPE_SELECT_ITEMS.filter((t) => !existing.has(t.value)).map((t) => ({
				value: t.value,
				label: t.label,
				count: 0
			}))
		];
	});

	// Label cache: keep filter badges visible even when cross-filters remove them from facet results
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

	watch(
		() => projectId,
		() => {
			labelCache = {};
		}
	);

	const objectDropdownItems = $derived.by(() => {
		const items = normalizedObjectOptions.map((opt) => ({ id: opt.value, label: opt.label }));
		const ids = new Set(items.map((i) => i.id));
		for (const id of normalizedObjectIds) {
			if (!ids.has(id) && labelCache[id]) items.push({ id, label: labelCache[id] });
		}
		return items;
	});

	const ownerDropdownItems = $derived.by(() => {
		const items = ownerOptions.map((opt) => ({
			id: opt.value,
			label: opt.label,
			count: opt.count
		}));
		const ids = new Set(items.map((i) => i.id));
		for (const id of normalizedOwnerIds) {
			if (!ids.has(id) && labelCache[id]) items.push({ id, label: labelCache[id], count: 0 });
		}
		return items;
	});

	const eventTypeDropdownItems = $derived(
		eventTypeOptions.map((opt) => ({ id: opt.value, label: opt.label, count: opt.count }))
	);

	function updateFilters(nextValues = {}) {
		onFiltersChange({
			objectIds: normalizedObjectIds,
			ownerIds: normalizedOwnerIds,
			eventTypes: normalizedEventTypes,
			eventDateFrom: String(selectedEventDateFrom ?? '').trim(),
			eventDateTo: String(selectedEventDateTo ?? '').trim(),
			actorIds: normalizeStringArray(selectedActorIds),
			actorRoles: selectedActorRoleFilters,
			searchFields: selectedSearchFields,
			searchTerms: selectedSearchTerms,
			...nextValues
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
				<div class="col-12 col-md-6 col-xl" style="min-width: 0;">
					<FilterSearchDropdown
						items={eventTypeDropdownItems}
						selectedIds={normalizedEventTypes}
						onChange={(values) => updateFilters({ eventTypes: values })}
						selectedLabels={labelCache}
						label="Event type"
						placeholder="Search event types..."
						single={false}
						size="sm"
					/>
				</div>

				<div class="col-12 col-md-6 col-xl" style="min-width: 0;">
					<ProjectDateFilterDropdown
						fromValue={selectedEventDateFrom}
						toValue={selectedEventDateTo}
						onApply={({ eventDateFrom, eventDateTo }) =>
							updateFilters({ eventDateFrom, eventDateTo })}
						onClear={() => updateFilters({ eventDateFrom: '', eventDateTo: '' })}
						size="sm"
					/>
				</div>

				<div class="col-12 col-md-6 col-xl" style="min-width: 0;">
					<ActorFilterDropdown
						{actorFacetItems}
						{selectedActorIds}
						{selectedActorRoleFilters}
						{selectedActorAndMode}
						{labelCache}
						onChange={(values) => updateFilters(values)}
					/>
				</div>

				<div class="col-12 col-md-6 col-xl" style="min-width: 0;">
					<FilterSearchDropdown
						items={objectDropdownItems}
						selectedIds={normalizedObjectIds}
						onChange={(values) => updateFilters({ objectIds: values })}
						selectedLabels={labelCache}
						label="Objects"
						placeholder="Search objects..."
						single={false}
						size="sm"
					/>
				</div>

				<div class="col-12 col-md-6 col-xl" style="min-width: 0;">
					<FilterSearchDropdown
						items={ownerDropdownItems}
						selectedIds={normalizedOwnerIds}
						onChange={(values) => updateFilters({ ownerIds: values })}
						selectedLabels={labelCache}
						label="Object ownership"
						placeholder="Search ownership..."
						align="end"
						single={false}
						size="sm"
					/>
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
