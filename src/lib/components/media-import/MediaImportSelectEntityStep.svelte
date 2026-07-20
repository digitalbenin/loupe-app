<script>
	import { IconBox, IconBooks } from '@tabler/icons-svelte';

	let { entityStatuses = [], selectedEntity = '', onSelect = () => {} } = $props();

	const loadErrors = $derived(entityStatuses.filter((entry) => entry.error));
	const hasSelectableEntities = $derived(
		entityStatuses.some((entry) => !entry.error && entry.count > 0)
	);

	function handleSelect(entity) {
		const status = entityStatuses.find((entry) => entry.entity === entity);
		if (!status || status.error || status.count === 0) return;
		onSelect(entity);
	}

	function getEntityIcon(entity) {
		return entity === 'objects' ? IconBox : IconBooks;
	}
</script>

<div class="bg-white rounded-2 p-4 d-flex flex-column gap-4">
	<div class="d-flex flex-column gap-1">
		<h3 class="h3 mb-0">Choose what these assets belong to</h3>
		<p class="mb-0 text-body-secondary">
			Start by choosing whether this batch should be matched against objects or references.
		</p>
	</div>

	<div class="d-flex gap-2 flex-wrap">
		{#each entityStatuses as entry (entry.entity)}
			{@const IconComponent = getEntityIcon(entry.entity)}
			{@const disabled = Boolean(entry.error) || entry.count === 0}
			{@const isSelected = selectedEntity === entry.entity}
			<button
				type="button"
				class="d-flex gap-2 align-items-center p-2 rounded-4 border"
				class:bg-secondary={isSelected}
				class:bg-white={!isSelected}
				class:border-secondary-subtle={!isSelected}
				class:border-secondary={isSelected}
				class:text-white={isSelected}
				class:text-body-secondary={!isSelected}
				class:opacity-50={disabled}
				style="cursor: {disabled ? 'not-allowed' : 'pointer'};"
				onclick={() => handleSelect(entry.entity)}
				{disabled}
			>
				<IconComponent size={32} stroke={1.5} />
				<span class="fw-normal">{entry.label}</span>
			</button>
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
