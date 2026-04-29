<script>
	import edtf, { parse } from 'edtf';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getDateFromDateTime } from '$lib/utils/timeline.js';
	const { event, xScale } = $props();

	const parsedEDTF = $derived.by(() => {
		const parsed = parse(event.eventDateEdtf);
		const partsedEdtf = edtf(event.eventDateEdtf);
		if (parsed.type === 'Date') {
			return {
				...parsed,
				valuesParsed: [
					{
						start: getDateFromDateTime(partsedEdtf.min),
						end: getDateFromDateTime(partsedEdtf.max)
					}
				]
			};
		} else if (parsed.type === 'Interval') {
			return {
				...parsed,
				valuesParsed: [
					{
						start: partsedEdtf.lower?.min ? getDateFromDateTime(partsedEdtf.lower?.min) : null,
						end: partsedEdtf.lower?.max ? getDateFromDateTime(partsedEdtf.lower?.max) : null
					},
					{
						start: partsedEdtf.upper?.min ? getDateFromDateTime(partsedEdtf.upper?.min) : null,
						end: partsedEdtf.upper?.max ? getDateFromDateTime(partsedEdtf.upper?.max) : null
					}
				]
			};
		}
	});
	// $inspect(parsedEDTF);
</script>

{#if parsedEDTF.values}
	{#each parsedEDTF.valuesParsed as value, i}
		{#if value.start && value.end}
			{@const width = xScale(value.end) - xScale(value.start)}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				class="position-absolute span h-100"
				style="
				--color-type:{getEventTypeColor(event.eventType)};
                left: {xScale(value.start)}px;
                width: {width}px;
            "
				onclick={() => {
					console.log(parsedEDTF);
				}}
				class:approximate={parsedEDTF.approximate || parsedEDTF.values[i].approximate}
				class:uncertain={parsedEDTF.uncertain || parsedEDTF.values[i].uncertain}
				class:unspecified={parsedEDTF.unspecified || parsedEDTF.values[i].unspecified}
			></div>
		{/if}
	{/each}
{/if}

<style>
	.span {
		background-color: var(--color-type);
	}
	.approximate {
		opacity: 0.5;
		background-color: var(--color-type) !important;
	}
	.uncertain {
		background-color: var(--color-type) !important;
		filter: blur(4px);
	}
	.unspecified {
		border: 1px solid var(--color-type);
		background: repeating-linear-gradient(
			to right,
			var(--color-type),
			var(--color-type) 5px,
			white 5px,
			white 10px
		) !important;
	}
</style>
