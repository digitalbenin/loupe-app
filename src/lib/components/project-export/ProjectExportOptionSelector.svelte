<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';

	let { options = [], selectedKey = $bindable(), disabled = false, onSelect = null } = $props();

	function handleSelect(optionKey) {
		if (disabled) {
			return;
		}

		selectedKey = optionKey;
		onSelect?.(optionKey);
	}
</script>

<div class="d-flex flex-wrap gap-2">
	{#each options as option (option.key)}
		<BaseButton
			type="button"
			class={`btn btn-sm ${selectedKey === option.key ? 'btn-primary' : 'btn-outline-primary'}`}
			icon={option.icon}
			text={option.label}
			onClick={() => handleSelect(option.key)}
			disabled={disabled}
		/>
	{/each}
</div>