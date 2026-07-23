<script>
	import { invalidateAll } from '$app/navigation';
	import { IconLink, IconPencil, IconUnlink } from '@tabler/icons-svelte';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSearch from '$lib/components/base/BaseSearch.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import EntityListMediaPreview from '$lib/components/shared/EntityListMediaPreview.svelte';
	import EntityListSelectionCheckbox from '$lib/components/shared/EntityListSelectionCheckbox.svelte';
	import EntityMentionLink from '$lib/components/shared/EntityMentionLink.svelte';
	import ObjectEventLinkDialog from '$lib/components/shared/ObjectEventLinkDialog.svelte';
	import { deleteObjectEventLink } from '$lib/api/object-events.js';

	let { linkedObjects = [], linkedDataError = '', eventId, projectId, selectOptions } = $props();

	let search = $state('');
	let selectedIds = $state([]);
	let showAddDialog = $state(false);
	let showEditDialog = $state(false);
	let showDeleteDialog = $state(false);
	let showBulkDeleteDialog = $state(false);
	let selectedLink = $state(null);
	let bulkDeleteIds = $state([]);
	let addDialogKey = $state(0);
	let editDialogKey = $state(0);
	let deleteError = $state('');
	let deleting = $state(false);
	let bulkDeleting = $state(false);
	let bulkDeleteError = $state('');

	const filteredObjects = $derived.by(() => {
		if (!search.trim()) return linkedObjects;
		const term = search.toLowerCase();
		return linkedObjects.filter((link) => (link.object?.title || '').toLowerCase().includes(term));
	});

	const allSelected = $derived(
		filteredObjects.length > 0 && filteredObjects.every((link) => selectedIds.includes(link.id))
	);
	const someSelected = $derived(
		filteredObjects.some((link) => selectedIds.includes(link.id)) && !allSelected
	);
	const selectedCount = $derived(selectedIds.length);

	function getActorGroups(link) {
		return OBJECT_EVENT_ACTOR_ROLES.map((role) => ({
			key: role.key,
			label: role.label,
			actors: Array.isArray(link?.[role.actorsField]) ? link[role.actorsField] : []
		}));
	}

	function promptEdit(link) {
		selectedLink = link;
		editDialogKey += 1;
		showEditDialog = true;
	}

	function openAddDialog() {
		addDialogKey += 1;
		showAddDialog = true;
	}

	function promptDelete(link) {
		selectedLink = link;
		deleteError = '';
		showDeleteDialog = true;
	}

	async function handleDelete() {
		if (!selectedLink) return;
		deleting = true;
		deleteError = '';

		try {
			await deleteObjectEventLink(selectedLink.id);
			showDeleteDialog = false;
			selectedIds = selectedIds.filter((id) => id !== selectedLink?.id);
			selectedLink = null;
			await invalidateAll();
		} catch (error) {
			deleteError = error.message || String(error);
		} finally {
			deleting = false;
		}
	}

	function toggleRecord(linkId, checked) {
		selectedIds = checked
			? Array.from(new Set([...selectedIds, linkId]))
			: selectedIds.filter((id) => id !== linkId);
	}

	function toggleAll(checked) {
		selectedIds = checked
			? Array.from(new Set([...selectedIds, ...filteredObjects.map((l) => l.id)]))
			: selectedIds.filter((id) => !filteredObjects.some((l) => l.id === id));
	}

	function promptBulkDelete() {
		if (!selectedCount) return;
		bulkDeleteError = '';
		bulkDeleteIds = [...selectedIds];
		showBulkDeleteDialog = true;
	}

	async function handleBulkDelete() {
		if (!bulkDeleteIds.length) return;
		bulkDeleting = true;
		bulkDeleteError = '';

		try {
			for (const id of bulkDeleteIds) {
				await deleteObjectEventLink(id);
			}
			selectedIds = [];
			bulkDeleteIds = [];
			showBulkDeleteDialog = false;
			await invalidateAll();
		} catch (error) {
			bulkDeleteError = error.message || String(error);
		} finally {
			bulkDeleting = false;
		}
	}

	function handleCancelBulkDelete() {
		bulkDeleteError = '';
		bulkDeleteIds = [];
		showBulkDeleteDialog = false;
	}
</script>

<div class="d-flex flex-column gap-3">
	<!-- Toolbar -->
	<div class="d-flex flex-column gap-2">
		<p
			class="mb-0 text-uppercase small fw-semibold"
			style="letter-spacing: 0.24px; font-size: 12px;"
		>
			Connected objects ({linkedObjects.length})
		</p>
		<div class="d-flex justify-content-between align-items-center gap-3">
			<BaseSearch bind:value={search} placeholder="Search objects..." width="260px" />
			<BaseButton
				class="btn btn-sm btn-primary"
				iconComponent={IconLink}
				text="Link object"
				onClick={openAddDialog}
			/>
		</div>
	</div>

	{#if linkedDataError}
		<div class="alert alert-danger">{linkedDataError}</div>
	{:else if linkedObjects.length === 0}
		<p class="mb-0 text-body-secondary">No connected objects found.</p>
	{:else if filteredObjects.length === 0}
		<p class="mb-0 text-body-secondary">No matching objects.</p>
	{:else}
		{#if selectedCount > 0}
			<div class="card border-secondary-subtle">
				<div
					class="card-body d-flex justify-content-between align-items-center gap-3 flex-wrap py-2"
				>
					<p class="mb-0 small text-body-secondary">
						<strong>{selectedCount}</strong> connection{selectedCount === 1 ? '' : 's'} selected
					</p>
					<BaseButton
						class="btn btn-sm btn-outline-danger"
						icon="trash"
						text="Delete selected"
						disabled={bulkDeleting}
						onClick={promptBulkDelete}
					/>
				</div>
			</div>
		{/if}

		<!-- Table header -->
		<div
			class="d-flex align-items-center gap-2 px-2 py-2 small fw-semibold text-body-secondary border-bottom border-secondary-subtle"
		>
			<div class="d-flex align-items-center gap-2" style="width: 30px; flex-shrink: 0;">
				<EntityListSelectionCheckbox
					checked={allSelected}
					indeterminate={someSelected}
					onChange={toggleAll}
				/>
			</div>
			<span style="flex: 1 1 0; min-width: 0;">Object</span>
			<span style="flex: 1 1 0; min-width: 0;">Actors</span>
			<span style="flex: 1 1 0; min-width: 0;">References</span>
			<span style="width: 170px; flex-shrink: 0;"></span>
		</div>

		<!-- Object cards -->
		<div class="d-flex flex-column">
			{#each filteredObjects as link (link.id)}
				{@const actorGroups = getActorGroups(link)}
				<div class="d-flex align-items-start gap-2 px-2 py-3 border-bottom border-secondary-subtle">
					<div class="d-flex align-items-center gap-2" style="width: 30px; flex-shrink: 0;">
						<EntityListSelectionCheckbox
							checked={selectedIds.includes(link.id)}
							onChange={(checked) => toggleRecord(link.id, checked)}
						/>
					</div>

					<!-- Object column -->
					<div class="d-flex align-items-center gap-2" style="flex: 1 1 0; min-width: 0;">
						{#if link.object?.media?.length}
							<EntityListMediaPreview media={link.object.media} size={39} />
						{:else}
							<div
								class="bg-body-tertiary rounded flex-shrink-0"
								style="min-width: 37px; height: 39px;"
							></div>
						{/if}
						<div class="min-w-0">
							{#if link.object}
								<a
									href={`/projects/${projectId}/objects/${link.object.id}`}
									class="fw-semibold text-decoration-none text-black text-truncate"
								>
									{link.object.title || 'untitled'}
								</a>
							{:else}
								<span class="text-body-secondary">—</span>
							{/if}
						</div>
					</div>

					<!-- Actors -->
					<div style="flex: 1 1 0; min-width: 0;">
						<div class="d-flex flex-column gap-1">
							{#each actorGroups as actorGroup}
								<p class="mb-0 small">
									<span class="text-body-secondary">{actorGroup.label}: </span>
									{#if actorGroup.actors.length}
										{#each actorGroup.actors as actor, i}
											<a
												href={`/projects/${projectId}/actors/${actor.id}`}
												class="text-decoration-underline text-black">{actor.name}</a
											>{#if i < actorGroup.actors.length - 1},
											{/if}
										{/each}
									{:else}
										<span class="text-body-secondary">–</span>
									{/if}
								</p>
							{/each}
						</div>
					</div>

					<!-- References -->
					<div style="flex: 1 1 0; min-width: 0;">
						{#if link.references?.length}
							<div class="vstack gap-1">
								{#each link.references as ref (ref.id)}
									<div class="d-flex align-items-center gap-1">
										{#if ref.media?.length}
											<EntityListMediaPreview media={ref.media} size={27} />
										{/if}
										<a
											href={`/projects/${projectId}/references/${ref.id}`}
											class="text-decoration-underline text-black small text-truncate"
											>{ref.title}</a
										>
									</div>
								{/each}
							</div>
						{:else}
							<span class="text-body-secondary small">—</span>
						{/if}
					</div>

					<!-- Actions -->
					<div
						class="d-flex flex-column gap-1 flex-shrink-0 py-1 px-2 align-items-end"
						style="width: 170px; flex-shrink: 0;"
					>
						<BaseButton
							class="btn btn-sm btn-outline-secondary text-nowrap"
							iconComponent={IconPencil}
							text="Edit connection"
							onClick={() => promptEdit(link)}
						/>
						<BaseButton
							class="btn btn-sm btn-outline-danger"
							iconComponent={IconUnlink}
							text="Unlink"
							style="width: fit-content;"
							onClick={() => promptDelete(link)}
						/>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

{#key addDialogKey}
	<ObjectEventLinkDialog
		bind:open={showAddDialog}
		{projectId}
		{selectOptions}
		fixedEventId={eventId}
		linkedObjectsCount={linkedObjects.length}
		onSaved={() => invalidateAll()}
	/>
{/key}

{#key editDialogKey}
	<ObjectEventLinkDialog
		bind:open={showEditDialog}
		{projectId}
		{selectOptions}
		fixedEventId={eventId}
		link={selectedLink}
		linkedObjectsCount={linkedObjects.length}
		onSaved={() => {
			selectedLink = null;
			invalidateAll();
		}}
	/>
{/key}

<DeleteEntityDialog
	bind:open={showDeleteDialog}
	singular="Link"
	loading={deleting}
	error={deleteError}
	onConfirm={handleDelete}
	onCancel={() => {
		selectedLink = null;
		showDeleteDialog = false;
	}}
/>

<DeleteEntityDialog
	bind:open={showBulkDeleteDialog}
	singular="connection"
	count={bulkDeleteIds.length}
	loading={bulkDeleting}
	error={bulkDeleteError}
	onConfirm={handleBulkDelete}
	onCancel={handleCancelBulkDelete}
/>
