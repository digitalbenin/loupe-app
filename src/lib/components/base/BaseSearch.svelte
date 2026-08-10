<script>
	import { IconSearch } from '@tabler/icons-svelte';

	let {
		value = $bindable(''),
		placeholder = 'Search',
		width = '300px',
		height = '42px',
		borderClass = 'border-secondary-subtle',
		onInput = () => {}
	} = $props();
</script>

<div
	class="border {borderClass} rounded-2 d-flex bg-white"
	style={`width: ${width}; height: ${height};`}
>
	<input
		type="text"
		class="form-control border-0 shadow-none"
		{placeholder}
		bind:value
		oninput={(event) => onInput(event)}
	/>
	<div class="d-flex align-items-center px-3 bg-white rounded">
		<IconSearch size={16} class="text-body-secondary" />
	</div>
</div>
