<script>
	import ProjectExportPage from '$lib/components/project-export/ProjectExportPage.svelte';

	let { data } = $props();
</script>

<ProjectExportPage projectId={data.projectId} />