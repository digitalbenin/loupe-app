<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let { entityStatuses = [], onSelect = () => {} } = $props();

	const loadErrors = $derived(entityStatuses.filter((entry) => entry.error));
	const hasSelectableEntities = $derived(
		entityStatuses.some((entry) => !entry.error && entry.count > 0)
	);
</script>

<div class="d-flex flex-column gap-3">
	<div>
		<h2 class="h4 mb-2">Choose what these assets belong to</h2>
		<p class="mb-0 text-body-secondary">
			Start by choosing whether this batch should be matched against objects or references.
		</p>
	</div>

	<div class="d-flex flex-row justify-content-start flex-wrap gap-2">
		{#each entityStatuses as entry (entry.entity)}
			<BaseButton
				type="button"
				class="btn btn-outline-primary"
				text={entry.label}
				icon={entry.icon}
				onclick={() => onSelect(entry.entity)}
				disabled={Boolean(entry.error) || entry.count === 0}
			/>
		{/each}
	</div>

	<div class="d-flex flex-wrap gap-3 small text-body-secondary">
		{#each entityStatuses as entry (entry.entity)}
			<span>
				<strong>{entry.label}:</strong>
				{entry.error ? entry.error : `${entry.count} available`}
			</span>
		{/each}
	</div>

	{#if loadErrors.length}
		<div class="alert alert-danger mb-0">
			{#each loadErrors as entry (entry.entity)}
				<div>{entry.label}: {entry.error}</div>
			{/each}
		</div>
	{/if}

	{#if !hasSelectableEntities}
		<div class="alert alert-warning mb-0">
			No objects or references are available in this project.
		</div>
	{/if}
</div>
