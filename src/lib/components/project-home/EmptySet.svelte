<script>
	/**
	 * @type {{
	 *   message?: string
	 *   children?: import('svelte').Snippet
	 * }}
	 */
	let { message = 'No projects yet', children } = $props();
</script>

<div
	class="border border-dashed border-secondary-subtle rounded-4 d-flex align-items-center justify-content-center py-5 px-4 w-100"
>
	{#if children}
		{@render children()}
	{:else}
		<p class="text-body-secondary small mb-0 text-center">{message}</p>
	{/if}
</div>
