<script>
	import { invalidateAll } from '$app/navigation';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import { createEntityRecord, deleteEntityRecord } from '$lib/entities/actions.js';

	let { relations, relationsError, record, entity, selectOptions, config, projectId } = $props();

	const relationRows = $derived(
		Array.isArray(relations) ? relations : relations ? [relations] : []
	);

	function formatValue(value) {
		if (value == null || value === '') return '—';
		if (Array.isArray(value)) return value.join(', ');
		if (typeof value === 'object') return JSON.stringify(value, null, 2);
		return value;
	}

	let isAddingLink = $state(false);
	let linking = $state(false);
	let linkError = $state('');
	let linkFormState = $state({
		objectId: '',
		eventId: '',
		actorId: '',
		referenceId: '',
		notes: ''
	});

	function startAddingLink() {
		linkFormState = { objectId: '', eventId: '', actorId: '', referenceId: '', notes: '' };
		if (entity === 'objects') linkFormState.objectId = record.id;
		if (entity === 'events') linkFormState.eventId = record.id;
		if (entity === 'actors') linkFormState.actorId = record.id;
		if (entity === 'references') linkFormState.referenceId = record.id;

		if (config.projectScoped) {
			linkFormState.projectId = projectId;
		}

		linkError = '';
		isAddingLink = true;
	}

	async function saveLink() {
		linkError = '';
		linking = true;
		try {
			await createEntityRecord('object-events', linkFormState, []);
			await invalidateAll();
			isAddingLink = false;
		} catch (error) {
			linkError = error.message || String(error);
		} finally {
			linking = false;
		}
	}

	async function deleteLink(linkId) {
		if (confirm('Are you sure you want to remove this link?')) {
			try {
				await deleteEntityRecord('object-events', linkId);
				await invalidateAll();
			} catch (err) {
				alert(err.message || String(err));
			}
		}
	}
</script>

<div class="card border-secondary-subtle">
	<div
		class="card-header bg-transparent border-bottom-0 pt-3 pb-0 d-flex justify-content-between align-items-center"
	>
		<h2 class="h4 mb-0"><i class="bi bi-diagram-3 me-2"></i>Linked entities</h2>
		<BaseButton
			class="btn btn-sm btn-outline-secondary"
			icon="link"
			text="Add Link"
			onClick={startAddingLink}
		/>
	</div>

	<div class="card-body">
		{#if relationsError}
			<div class="alert alert-danger">{relationsError}</div>
		{:else if relationRows.length === 0}
			<p class="mb-0 text-body-secondary">No linked entities found.</p>
		{:else}
			<div class="list-group">
				{#each relationRows as relation, i (relation.id ?? `${JSON.stringify(relation)}-${i}`)}
					<div class="list-group-item d-flex gap-3 justify-content-between align-items-start py-3">
						<div class="w-100 flex-grow-1">
							<div class="d-flex flex-column gap-2">
								{#each Object.entries(relation) as [key, value] (key)}
									{#if key !== 'id'}
										<div class="row g-2">
											<div class="col-12 col-sm-3 fw-semibold text-body-secondary">{key}</div>
											<div class="col-12 col-sm-9 text-break">{formatValue(value)}</div>
										</div>
									{/if}
								{/each}
							</div>
						</div>
						<BaseButton
							class="btn btn-sm btn-outline-danger border-0"
							icon="trash"
							title="Remove Link"
							onClick={() => deleteLink(relation.id)}
						/>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

<BaseAlertDialog bind:open={isAddingLink}>
	{#snippet title()}Add Link{/snippet}
	{#snippet description()}Link an object, event, actor or reference together.{/snippet}
	<div class="vstack gap-3 mt-3">
		{#if linkError}
			<div class="alert alert-danger py-2">{linkError}</div>
		{/if}
		<div>
			<label class="form-label fw-semibold mb-1" for="link-object">Object</label>
			<BaseSelect
				id="link-object"
				bind:value={linkFormState.objectId}
				options={selectOptions?.objects ?? []}
				placeholder="Select Object..."
				customClass="w-100"
				disabled={entity === 'objects'}
			/>
		</div>
		<div>
			<label class="form-label fw-semibold mb-1" for="link-event">Event</label>
			<BaseSelect
				id="link-event"
				bind:value={linkFormState.eventId}
				options={selectOptions?.events ?? []}
				placeholder="Select Event..."
				customClass="w-100"
				disabled={entity === 'events'}
			/>
		</div>
		<div>
			<label class="form-label fw-semibold mb-1" for="link-actor">Actor (optional)</label>
			<BaseSelect
				id="link-actor"
				bind:value={linkFormState.actorId}
				options={selectOptions?.actors ?? []}
				placeholder="Select Actor..."
				customClass="w-100"
				disabled={entity === 'actors'}
			/>
		</div>
		<div>
			<label class="form-label fw-semibold mb-1" for="link-ref">Reference (optional)</label>
			<BaseSelect
				id="link-ref"
				bind:value={linkFormState.referenceId}
				options={selectOptions?.references ?? []}
				placeholder="Select Reference..."
				customClass="w-100"
				disabled={entity === 'references'}
			/>
		</div>
		<div>
			<label class="form-label fw-semibold mb-1" for="link-notes">Notes (optional)</label>
			<BaseTextArea id="link-notes" rows={2} bind:value={linkFormState.notes} customClass="w-100" />
		</div>
	</div>

	{#snippet footer()}
		<BaseButton
			class="btn btn-outline-secondary"
			text="Cancel"
			onClick={() => (isAddingLink = false)}
		/>
		<BaseButton class="btn btn-primary" text="Create Link" loading={linking} onClick={saveLink} />
	{/snippet}
</BaseAlertDialog>
