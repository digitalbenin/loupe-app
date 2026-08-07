<script>
	let { label = '' } = $props();
</script>

<div class="report-section-header">
	<div class="line"></div>
	<p class="label">{label}</p>
</div>

<style>
	.report-section-header {
		display: flex;
		flex-direction: column;
		gap: 10px;
		width: 100%;
	}

	.line {
		height: 0;
		border-top: 1px solid #292927;
		width: 100%;
	}

	.label {
		margin: 0;
		font-size: 10px;
		font-weight: 400;
		line-height: 1.2;
		letter-spacing: 0.2px;
		text-transform: uppercase;
		color: #292927;
	}
</style>
