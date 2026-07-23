<script>
	let { left, right, rightClass = '' } = $props();
</script>

<footer
	class="bg-white border-top border-secondary-subtle px-4 py-3 d-flex align-items-center justify-content-between sticky-bottom mx-n4"
	style="z-index: 1030;"
>
	<div class="d-flex align-items-center gap-2">
		{@render left?.()}
	</div>
	<div class="d-flex align-items-center gap-2 {rightClass}">
		{@render right?.()}
	</div>
</footer>
