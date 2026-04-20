<script>
	let { error = '', success = '', fileName = '' } = $props();
</script>

{#if error}
	<div class="alert alert-danger mb-0">{error}</div>
{:else if success}
	<div class="alert alert-success mb-0 d-flex flex-column gap-1">
		<div>{success}</div>
		{#if fileName}
			<div class="small">Downloaded file: {fileName}</div>
		{/if}
	</div>
{/if}