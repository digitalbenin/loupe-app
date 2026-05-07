<script>
	const { imgSrc, inventoryNumber, eventsNumber } = $props();
</script>

<div class="p-2">
	<div class="d-flex gap-2">
		<div
			class="rounded flex-shrink-0 flex-grow-0 overflow-hidden"
			style="width: 50px; height: 50px"
		>
			<img
				src={imgSrc}
				alt={inventoryNumber}
				class="object-fit-cover"
				width="100%"
				height="100%"
				loading="lazy"
			/>
		</div>
		<div class="overflow-hidden">
			<div class=" text-truncate">
				{inventoryNumber}{inventoryNumber}{inventoryNumber}{inventoryNumber}
			</div>
			<div class="badge text-bg-secondary fw-normal">{eventsNumber} events</div>
		</div>
	</div>
</div>
