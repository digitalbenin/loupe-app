<script>
	import { IconSearch } from '@tabler/icons-svelte';

	let { value = $bindable(''), placeholder = 'Search', width = '300px' } = $props();
</script>

<div class="border border-secondary-subtle rounded-2 d-flex bg-white" style={`width: ${width};`}>
	<input type="text" class="form-control border-0 shadow-none" {placeholder} bind:value />
	<div class="d-flex align-items-center px-3 bg-white rounded">
		<IconSearch size={16} class="text-body-secondary" />
	</div>
</div>
