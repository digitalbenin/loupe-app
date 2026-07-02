<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import { watch } from 'runed';

	let {
		isOpen = $bindable(false),
		title = '',
		searchPlaceholder = '',
		emptyMessage = '',
		options = [],
		selectedValues = [],
		onApply = () => {},
		onClear = () => {},
		size = 'md'
	} = $props();

	function normalizeArrayValues(values) {
		if (!Array.isArray(values)) {
			return [];
		}

		return Array.from(new Set(values.map((value) => String(value ?? '').trim()).filter(Boolean)));
	}

	function toggleArrayValue(values, value) {
		const normalizedValue = String(value ?? '').trim();
		if (!normalizedValue) {
			return normalizeArrayValues(values);
		}

		const normalizedValues = normalizeArrayValues(values);
		if (normalizedValues.includes(normalizedValue)) {
			return normalizedValues.filter((entry) => entry !== normalizedValue);
		}

		return [...normalizedValues, normalizedValue];
	}

	let draftSelectedValues = $state([]);
	let searchTerm = $state('');

	watch(
		() => isOpen,
		(open, wasOpen) => {
			if (open && !wasOpen) {
				draftSelectedValues = [...normalizeArrayValues(selectedValues)];
				searchTerm = '';
			}
		}
	);

	const filteredOptions = $derived(
		options.filter((option) => {
			const term = searchTerm.trim().toLowerCase();
			if (!term) return true;
			return String(option.label ?? '')
				.toLowerCase()
				.includes(term);
		})
	);

	function handleCancel() {
		isOpen = false;
	}

	function handleClear() {
		onClear();
		isOpen = false;
	}

	function handleApply() {
		onApply(normalizeArrayValues(draftSelectedValues));
		isOpen = false;
	}
</script>

<BaseModal bind:isOpen {size}>
	{#snippet header()}
		{title}
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<input
				type="text"
				class="form-control"
				placeholder={searchPlaceholder}
				bind:value={searchTerm}
			/>
			{#if filteredOptions.length === 0}
				<div class="small text-body-secondary">{emptyMessage}</div>
			{:else}
				<div class="d-flex flex-column gap-2" style="max-height: 50vh; overflow: auto;">
					{#each filteredOptions as option (option.value)}
						<button
							type="button"
							class={`btn border-0 text-start d-flex align-items-center justify-content-between gap-2 w-100 ${draftSelectedValues.includes(option.value) ? 'bg-primary-subtle' : 'bg-transparent'}`}
							onclick={() =>
								(draftSelectedValues = toggleArrayValue(draftSelectedValues, option.value))}
						>
							<span class="text-black">{option.label}</span>
							{#if Number.isFinite(Number(option.count))}
								<span class="badge text-bg-light text-dark border">{option.count}</span>
							{/if}
						</button>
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
	.btn.bg-transparent:hover,
	.btn.bg-transparent:focus-visible {
		background-color: var(--bs-light) !important;
	}
</style>
