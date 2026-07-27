<script>
	import { IconX } from '@tabler/icons-svelte';

	let { item = { id: '', label: '' }, small = false, onRemove = () => {} } = $props();
</script>

<div
	class="w-100 d-flex align-items-center gap-2 rounded px-2 py-1 bg-secondary-subtle"
	style="min-width: 0; overflow: hidden;"
>
	<button
		type="button"
		aria-label="Remove {item.label}"
		class="w-100 btn btn-sm btn-link text-decoration-none p-0 d-inline-flex align-items-center justify-content-start"
		style="min-width: 0; overflow: hidden;"
		onclick={(e) => {
			e.stopPropagation();
			onRemove();
		}}
	>
		<IconX size={16} stroke={1} class="flex-shrink-0" />
		<span class="text-black text-truncate {small ? 'small' : ''}" style="min-width: 0;">
			{item.label}
		</span>
	</button>
</div>
