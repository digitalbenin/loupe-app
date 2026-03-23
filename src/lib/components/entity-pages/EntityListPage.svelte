<script>
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import { deleteEntityRecord } from '$lib/entities/actions.js';

	let { data } = $props();

	let isDeleting = $state(false);
	let recordToDelete = $state(null);
	let showDeleteDialog = $state(false);
	let deleteError = $state('');

	const fieldLabels = $derived(
		Object.fromEntries(data.config.fields.map((field) => [field.name, field.label]))
	);

	function labelFor(column) {
		return (
			fieldLabels[column] ??
			column.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase())
		);
	}

	function formatValue(value) {
		if (value == null || value === '') {
			return '—';
		}

		if (Array.isArray(value)) {
			return value.join(', ');
		}

		if (typeof value === 'object') {
			return JSON.stringify(value);
		}

		return value;
	}

	async function handleDelete() {
		if (!recordToDelete) return;
		isDeleting = true;
		deleteError = '';

		try {
			await deleteEntityRecord(data.entity, recordToDelete.id);
			await invalidateAll();
			showDeleteDialog = false;
			recordToDelete = null;
		} catch (error) {
			deleteError = error.message || String(error);
		} finally {
			isDeleting = false;
		}
	}

	function promptDelete(record) {
		recordToDelete = record;
		showDeleteDialog = true;
	}
</script>

<svelte:head>
	<title>{data.config.label}</title>
</svelte:head>

<section
	class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3"
>
	<div class="d-flex flex-column gap-2">
		<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">{data.config.label}</p>
		<h1 class="mb-0 d-inline-flex align-items-center gap-2 fs-2 fw-bold">
			<span
				class="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center p-3 lh-1"
			>
				<i class={`bi bi-${data.config.icon}`}></i>
			</span>
			{data.config.label}
		</h1>
	</div>
	<BaseButton
		class="btn btn-sm btn-primary"
		icon="plus-circle"
		text={`Create ${data.config.singular}`}
		onClick={() => goto(resolve(`/projects/${data.projectId}/${data.entity}/create`))}
	/>
</section>

{#if data.listError}
	<div class="alert alert-danger">{data.listError}</div>
{:else if data.records.length === 0}
	<div class="card border-secondary-subtle">
		<div class="card-body">
			<h2 class="h4">No {data.config.label.toLowerCase()} yet.</h2>
			<p class="mb-0 text-body-secondary">Create the first record for this project.</p>
		</div>
	</div>
{:else}
	<div class="card border-secondary-subtle">
		<div class="card-body table-responsive">
			<table class="table align-middle mb-0">
				<thead>
					<tr>
						{#each data.config.listColumns as column (column)}
							<th>{labelFor(column)}</th>
						{/each}
						<th class="">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each data.records as record (record.id)}
						<tr>
							{#each data.config.listColumns as column (column)}
								<td>{formatValue(record[column])}</td>
							{/each}
							<td class="text-nowrap d-flex flex-row gap-2">
								<BaseButton
									class="btn btn-sm btn-outline-primary"
									icon="box-arrow-up-right"
									text="Open"
									onClick={() =>
										goto(resolve(`/projects/${data.projectId}/${data.entity}/${record.id}`))}
								/>
								<BaseButton
									class="btn btn-sm btn-danger ms-2"
									icon="trash"
									text="Delete"
									onClick={() => promptDelete(record)}
								/>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{/if}

<BaseAlertDialog bind:open={showDeleteDialog}>
	{#snippet title()}
		Delete {data.config.singular}?
	{/snippet}
	{#snippet description()}
		Are you sure you want to delete this {data.config.singular.toLowerCase()}? This action cannot be undone.
	{/snippet}
	<div class="mt-3">
		{#if deleteError}
			<div class="alert alert-danger py-2">{deleteError}</div>
		{/if}
	</div>
	{#snippet footer()}
		<BaseButton
			text="Cancel"
			class="btn btn-secondary"
			disabled={isDeleting}
			onClick={() => {
				showDeleteDialog = false;
				recordToDelete = null;
			}}
		/>
		<BaseButton
			text="Delete"
			icon="trash"
			class="btn btn-danger"
			loading={isDeleting}
			onClick={handleDelete}
		/>
	{/snippet}
</BaseAlertDialog>
