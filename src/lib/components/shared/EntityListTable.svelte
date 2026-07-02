<script>
	import ActorEntityListTable from '$lib/components/actors/ActorEntityListTable.svelte';
	import EventEntityListTable from '$lib/components/events/EventEntityListTable.svelte';
	import ObjectEntityListTable from '$lib/components/objects/ObjectEntityListTable.svelte';
	import ReferenceEntityListTable from '$lib/components/references/ReferenceEntityListTable.svelte';

	let {
		entity,
		records = [],
		labelFor,
		formatValue,
		showMediaPreview = false,
		selectedIds = [],
		allSelected = false,
		someSelected = false,
		onToggleRecord = () => {},
		onToggleAll = () => {},
		onOpen,
		onDelete
	} = $props();
</script>

<div class="card border-secondary-subtle">
	<div class="card-body p-0">
		{#if entity === 'objects'}
			<ObjectEntityListTable
				{records}
				{labelFor}
				{formatValue}
				{showMediaPreview}
				{selectedIds}
				{allSelected}
				{someSelected}
				onToggleRecord={onToggleRecord}
				onToggleAll={onToggleAll}
				onOpen={onOpen}
				onDelete={onDelete}
			/>
		{:else if entity === 'actors'}
			<ActorEntityListTable
				{records}
				{labelFor}
				{formatValue}
				{selectedIds}
				{allSelected}
				{someSelected}
				onToggleRecord={onToggleRecord}
				onToggleAll={onToggleAll}
				onOpen={onOpen}
				onDelete={onDelete}
			/>
		{:else if entity === 'events'}
			<EventEntityListTable
				{records}
				{labelFor}
				{formatValue}
				{selectedIds}
				{allSelected}
				{someSelected}
				onToggleRecord={onToggleRecord}
				onToggleAll={onToggleAll}
				onOpen={onOpen}
				onDelete={onDelete}
			/>
		{:else if entity === 'references'}
			<ReferenceEntityListTable
				{records}
				{labelFor}
				{formatValue}
				{showMediaPreview}
				{selectedIds}
				{allSelected}
				{someSelected}
				onToggleRecord={onToggleRecord}
				onToggleAll={onToggleAll}
				onOpen={onOpen}
				onDelete={onDelete}
			/>
		{/if}
	</div>
</div>
