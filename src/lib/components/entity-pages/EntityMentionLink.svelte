<script>
	import { resolve } from '$app/paths';

	let { projectId, entity, id = null, label = '—' } = $props();
</script>

{#if id}
	<a
		href={resolve(`/projects/${projectId}/${entity}/${id}`)}
		class="d-inline-flex align-items-center gap-1 text-decoration-underline text-black link-offset-2"
	>
		<span>{label}</span>
		<i class="bi bi-box-arrow-up-right small"></i>
	</a>
{:else}
	<span>{label}</span>
{/if}