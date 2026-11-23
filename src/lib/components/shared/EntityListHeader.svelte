<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseSearch from '$lib/components/base/BaseSearch.svelte';
	import { IconCirclePlus, IconTableImport } from '@tabler/icons-svelte';

	let {
		title,
		singular,
		count = 0,
		searchValue = '',
		onSearchInput = () => {},
		onClearSearch = () => {},
		onCreate = () => {},
		importLabel = '',
		onImport = null,
		actions
	} = $props();

	const countLabel = $derived(
		`${count} ${count === 1 ? singular.toLowerCase() : title.toLowerCase()}`
	);
</script>

<div class="d-flex flex-column gap-3 px-4 py-3">
	<div
		class="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2"
	>
		<BaseSearch
			value={searchValue}
			placeholder={`Search ${title.toLowerCase()}...`}
			width="300px"
			borderClass="border-white"
			onInput={onSearchInput}
		/>
		<div class="d-flex flex-wrap gap-2 justify-content-md-end">
			{@render actions?.()}
			{#if onImport}
				<BaseButton
					class="btn btn-sm btn-primary"
					text="Import data"
					iconComponent={IconTableImport}
					onClick={onImport}
				/>
			{/if}
			<BaseButton
				class="btn btn-sm btn-primary"
				iconComponent={IconCirclePlus}
				text={`Create ${singular}`}
				onClick={onCreate}
			/>
		</div>
	</div>
	<div class="d-flex align-items-center justify-content-between">
		<p class="mb-0">{countLabel}</p>
	</div>
</div>
