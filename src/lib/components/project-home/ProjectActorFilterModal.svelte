<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import {
		formatObjectEventActorRoleFilter,
		normalizeObjectEventActorRoleFilters,
		parseObjectEventActorRoleFilter
	} from '$lib/utils/object-event-actor-filters.js';
	import { watch } from 'runed';

	let {
		isOpen = $bindable(false),
		actorFacetItems = [],
		selectedActorIds = [],
		selectedActorRoleFilters = [],
		onApply = () => {},
		onClear = () => {}
	} = $props();

	function normalizeArrayValues(values) {
		if (!Array.isArray(values)) {
			return [];
		}

		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	let draftActorIds = $state([]);
	let draftActorRoleFilters = $state([]);
	let actorSearchTerm = $state('');

	watch(
		() => isOpen,
		(open, wasOpen) => {
			if (open && !wasOpen) {
				draftActorIds = [...normalizeArrayValues(selectedActorIds)];
				draftActorRoleFilters = [...normalizeObjectEventActorRoleFilters(selectedActorRoleFilters)];
				actorSearchTerm = '';
			}
		}
	);

	const actorOptions = $derived(
		actorFacetItems
			.filter((actorFacet) => {
				const term = actorSearchTerm.trim().toLowerCase();
				if (!term) return true;
				return String(actorFacet.name ?? '')
					.toLowerCase()
					.includes(term);
			})
			.sort((left, right) => {
				if (right.totalCount !== left.totalCount) {
					return right.totalCount - left.totalCount;
				}

				return String(left.name ?? '').localeCompare(String(right.name ?? ''));
			})
	);

	function clearDraftActorRoleFiltersForActor(actorId) {
		const normalizedActorId = String(actorId ?? '').trim();
		draftActorRoleFilters = draftActorRoleFilters.filter((entry) => {
			const parsedFilter = parseObjectEventActorRoleFilter(entry);
			return parsedFilter?.actorId !== normalizedActorId;
		});
	}

	function toggleDraftActor(actorId) {
		const normalizedActorId = String(actorId ?? '').trim();
		if (!normalizedActorId) {
			return;
		}

		if (draftActorIds.includes(normalizedActorId)) {
			draftActorIds = draftActorIds.filter((entry) => entry !== normalizedActorId);
			return;
		}

		draftActorIds = [...draftActorIds, normalizedActorId];
		clearDraftActorRoleFiltersForActor(normalizedActorId);
	}

	function toggleDraftActorRole(actorId, roleKey, event) {
		event.stopPropagation();
		event.preventDefault();

		const filterValue = formatObjectEventActorRoleFilter(roleKey, actorId);
		if (!filterValue) {
			return;
		}

		draftActorIds = draftActorIds.filter((entry) => entry !== String(actorId ?? '').trim());
		if (draftActorRoleFilters.includes(filterValue)) {
			draftActorRoleFilters = draftActorRoleFilters.filter((entry) => entry !== filterValue);
			return;
		}

		draftActorRoleFilters = [...draftActorRoleFilters, filterValue];
	}

	function isDraftActorRoleSelected(actorId, roleKey) {
		return draftActorRoleFilters.includes(formatObjectEventActorRoleFilter(roleKey, actorId));
	}

	function isActorRowSelected(actorId) {
		return (
			draftActorIds.includes(actorId) ||
			OBJECT_EVENT_ACTOR_ROLES.some((role) => isDraftActorRoleSelected(actorId, role.key))
		);
	}

	function handleActorOptionKeydown(actorId, event) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			toggleDraftActor(actorId);
		}
	}

	function handleCancel() {
		isOpen = false;
	}

	function handleClear() {
		onClear();
		isOpen = false;
	}

	function handleApply() {
		onApply({
			actorIds: normalizeArrayValues(draftActorIds),
			actorRoles: normalizeObjectEventActorRoleFilters(draftActorRoleFilters)
		});
		isOpen = false;
	}
</script>

<BaseModal bind:isOpen size="lg">
	{#snippet header()}
		Event Actors Filter
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<input
				type="text"
				class="form-control"
				placeholder="Search event actors"
				bind:value={actorSearchTerm}
			/>

			{#if actorOptions.length === 0}
				<div class="small text-body-secondary">No event actors match this search.</div>
			{:else}
				<div class="d-flex flex-column gap-2 mb-2" style="max-height: 50vh; overflow: auto;">
					{#each actorOptions as actorFacet (actorFacet.id)}
						<div
							role="button"
							tabindex="0"
							class={`btn border-0 text-start d-flex align-items-center justify-content-between gap-2 w-100 ${isActorRowSelected(actorFacet.id) ? 'bg-primary-subtle' : 'bg-transparent'}`}
							onclick={() => toggleDraftActor(actorFacet.id)}
							onkeydown={(event) => handleActorOptionKeydown(actorFacet.id, event)}
						>
							<div class="d-flex flex-column align-items-start gap-1">
								<span class="fw-semibold text-black">{actorFacet.name}</span>
								<div class="d-flex flex-wrap gap-1">
									{#each OBJECT_EVENT_ACTOR_ROLES as role (role.key)}
										<button
											type="button"
											class={`actor-role-button badge border ${isDraftActorRoleSelected(actorFacet.id, role.key) ? 'bg-primary text-white border-primary' : 'bg-body-tertiary text-body-secondary border-secondary-subtle'}`}
											aria-pressed={isDraftActorRoleSelected(actorFacet.id, role.key)}
											onclick={(event) => toggleDraftActorRole(actorFacet.id, role.key, event)}
										>
											{String(role.label ?? role.key).toLowerCase()}
											{actorFacet.roleCounts[role.key] ?? 0}
										</button>
									{/each}
								</div>
							</div>
							<span class="badge text-bg-light text-dark border">{actorFacet.totalCount}</span>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/snippet}

	{#snippet actions()}
		<BaseButton class="btn btn-secondary btn-sm" text="Cancel" onClick={handleCancel} />
		<BaseButton class="btn btn-outline-danger btn-sm" text="Clear" onClick={handleClear} />
		<BaseButton class="btn btn-primary btn-sm" text="Apply" onClick={handleApply} />
	{/snippet}
</BaseModal>

<style>
	.actor-role-button {
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.btn.bg-transparent:hover,
	.btn.bg-transparent:focus-visible {
		background-color: var(--bs-light) !important;
	}

	.actor-role-button[aria-pressed='false']:hover,
	.actor-role-button[aria-pressed='false']:focus-visible {
		background-color: var(--bs-primary-bg-subtle) !important;
		border-color: var(--bs-primary-border-subtle) !important;
		color: var(--bs-primary-text-emphasis) !important;
	}

	.actor-role-button:focus-visible {
		outline: 0;
		box-shadow: 0 0 0 0.15rem rgba(var(--bs-primary-rgb), 0.25);
	}
</style>
