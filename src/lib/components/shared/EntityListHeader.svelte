<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';

	let {
		title,
		icon,
		singular,
		searchValue = '',
		onSearchInput = () => {},
		onClearSearch = () => {},
		onCreate = () => {}
	} = $props();
</script>

<EntityPageHeader {title} {icon} />

<section
	class="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2 mb-3"
>
	<div class="w-100" style="max-width: 400px;">
		<div class="input-group">
			<span class="input-group-text">
				<i class="bi bi-search"></i>
			</span>
			<input
				id="entity-list-search"
				type="search"
				class="form-control"
				placeholder={`Search ${title.toLowerCase()}...`}
				aria-label={`Search ${title.toLowerCase()}`}
				value={searchValue}
				oninput={onSearchInput}
			/>
			{#if searchValue}
				<button type="button" class="btn btn-outline-secondary" onclick={onClearSearch}>
					Clear
				</button>
			{/if}
		</div>
	</div>

	<div class="d-flex justify-content-md-end">
		<BaseButton
			class="btn btn-sm btn-primary"
			icon="plus-circle"
			text={`Create ${singular}`}
			onClick={onCreate}
		/>
	</div>
</section>
