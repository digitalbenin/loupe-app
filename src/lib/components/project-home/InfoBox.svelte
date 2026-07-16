<script>
	import { IconAlertTriangle } from '@tabler/icons-svelte';

	let {
		title = 'Where is my project and data stored?',
		icon: Icon = IconAlertTriangle,
		children
	} = $props();
</script>

<div class="bg-white border border-secondary-subtle rounded-3 p-4 d-flex flex-column gap-1 w-100">
	<div class="d-flex gap-2 align-items-center mb-2">
		<Icon size={16} class="flex-shrink-0" />
		<p class="fw-semibold fs-6 mb-0">{title}</p>
	</div>
	<div class="text-body-secondary small lh-sm">
		{@render children()}
	</div>
</div>
