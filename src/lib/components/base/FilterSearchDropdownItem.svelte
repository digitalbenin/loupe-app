<script>
	import { DropdownMenu } from 'bits-ui';

	let {
		item = { id: '', label: '', count: null },
		selected = false,
		closeOnSelect = true,
		onToggle = () => {}
	} = $props();

	const hasCount = $derived(Number.isFinite(Number(item.count)));
</script>

<DropdownMenu.Item
	class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2 {selected
		? 'bg-primary-subtle'
		: ''}"
	{closeOnSelect}
	onclick={onToggle}
>
	<input
		type="checkbox"
		class="form-check-input m-0 flex-shrink-0"
		checked={selected}
		onchange={onToggle}
		onclick={(e) => e.stopPropagation()}
	/>
	<span class="text-truncate">{item.label}</span>
	{#if hasCount}
		<span class="badge text-bg-light text-dark border ms-auto">{item.count}</span>
	{/if}
</DropdownMenu.Item>
