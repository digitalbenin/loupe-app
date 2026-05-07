<script>
	import edtf, { parse } from 'edtf';
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getDateFromDateTime } from '$lib/utils/timeline.js';
	import { getEventDatePhrase } from '$lib/utils/event-sentences.js';
	import { IsInViewport } from 'runed';
	const { event, xScale, simple, root } = $props();

	let targetNode = $state();
	const inViewport = new IsInViewport(() => targetNode, {
		get root() {
			return root;
		}
	});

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
						start:
							partsedEdtf.lower === Infinity
								? Infinity
								: partsedEdtf.lower?.min
									? getDateFromDateTime(partsedEdtf.lower?.min)
									: null,
						end:
							partsedEdtf.lower === Infinity
								? Infinity
								: partsedEdtf.lower?.max
									? getDateFromDateTime(partsedEdtf.lower?.max)
									: null
					},
					{
						start:
							partsedEdtf.upper === Infinity
								? Infinity
								: partsedEdtf.upper?.min
									? getDateFromDateTime(partsedEdtf.upper?.min)
									: null,
						end:
							partsedEdtf.upper === Infinity
								? Infinity
								: partsedEdtf.upper?.max
									? getDateFromDateTime(partsedEdtf.upper?.max)
									: null
					}
				]
			};
		}
	});

	const intervalOpenUnkwnown = 100;
	const intervalWidth = $derived.by(() => {
		if (parsedEDTF.type === 'Interval') {
			const start = parsedEDTF.valuesParsed[0];
			const end = parsedEDTF.valuesParsed[1];
			if (start.end && end.start) {
				return {
					width: xScale(end.start) - xScale(start.end),
					type: 'defined',
					position: 'between',
					start: xScale(start.end)
				};
			} else if (start.start === Infinity && start.end === Infinity) {
				return {
					width: intervalOpenUnkwnown,
					type: 'open',
					position: 'start',
					start: xScale(end.start) - intervalOpenUnkwnown
				};
			} else if (end.start === Infinity && end.end === Infinity) {
				return {
					width: intervalOpenUnkwnown,
					type: 'open',
					position: 'end',
					start: xScale(start.end)
				};
			} else if (!start.start && !start.end) {
				return {
					width: intervalOpenUnkwnown,
					type: 'unknown',
					position: 'start',
					start: xScale(end.start) - intervalOpenUnkwnown
				};
			} else if (!end.start && !end.end) {
				return {
					width: intervalOpenUnkwnown,
					type: 'unknown',
					position: 'end',
					start: xScale(start.end)
				};
			} else {
				return false;
			}
		} else {
			return false;
		}
	});

	const eventDatePhrase = $derived.by(() => getEventDatePhrase(event.eventDateEdtf));
	$inspect(inViewport.current);
</script>

<div title={eventDatePhrase}>
	{#if parsedEDTF.values}
		{#if intervalWidth}
			<div
				bind:this={targetNode}
				class="position-absolute interval h-100 border-start border-end border-white border-2"
				style="
				--color-type:{getEventTypeColor(event.eventType)};
                left: {intervalWidth.start}px;
                width: {intervalWidth.width}px;
            "
				class:open-start={intervalWidth.type === 'open' && intervalWidth.position === 'start'}
				class:open-end={intervalWidth.type === 'open' && intervalWidth.position === 'end'}
				class:unknown-start={intervalWidth.type === 'unknown' && intervalWidth.position === 'start'}
				class:unknown-end={intervalWidth.type === 'unknown' && intervalWidth.position === 'end'}
				class:defined={intervalWidth.type === 'defined'}
			></div>
		{/if}
		{#each parsedEDTF.valuesParsed as value, i}
			{#if value.start && value.end && value.start !== Infinity && value.end !== Infinity}
				{@const width = xScale(value.end) - xScale(value.start)}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					bind:this={targetNode}
					class="position-absolute span h-100"
					style="
				--color-type:{getEventTypeColor(event.eventType)};
                left: {xScale(value.start)}px;
                width: {width}px;
            "
					onclick={() => {
						console.log(parsedEDTF);
					}}
					class:approximate={(parsedEDTF.approximate || parsedEDTF.values[i].approximate) &&
						!simple}
					class:uncertain={(parsedEDTF.uncertain || parsedEDTF.values[i].uncertain) && !simple}
					class:unspecified={(parsedEDTF.unspecified || parsedEDTF.values[i].unspecified) &&
						!simple}
					class:simple={simple &&
						(parsedEDTF.approximate ||
							parsedEDTF.uncertain ||
							parsedEDTF.unspecified ||
							parsedEDTF.values[i].approximate ||
							parsedEDTF.values[i].uncertain ||
							parsedEDTF.values[i].unspecified)}
				></div>
				{#if parsedEDTF.valuesParsed.length === 1 || i}
					<div
						class="position-absolute"
						style="
				--color-type:{getEventTypeColor(event.eventType)};
                left: {xScale(value.end) + 4}px;
                
            "
					>
						{event.eventType}
					</div>
				{/if}
			{/if}
		{/each}
	{/if}
</div>

<style>
	.interval {
		box-sizing: border-box;
		overflow: visible;
	}

	.open-start {
		background-color: var(--color-type);
		clip-path: polygon(20% 0%, 100% 0%, 100% 100%, 20% 100%, 0% 50%);
	}

	.open-end {
		background-color: var(--color-type);
		clip-path: polygon(0% 0%, 80% 0%, 100% 50%, 80% 100%, 0% 100%);
	}

	.unknown-start {
		background: linear-gradient(
			-90deg,
			rgb(from var(--color-type) r g b / 1),
			rgb(from var(--color-type) r g b / 0)
		);
	}

	.unknown-end {
		background: linear-gradient(
			90deg,
			rgb(from var(--color-type) r g b / 1),
			rgb(from var(--color-type) r g b / 0)
		);
	}

	.defined {
		background-color: var(--color-type);
	}
	.span {
		background-color: var(--color-type);
		min-width: 1.5px;
		box-sizing: border-box;
	}
	.approximate {
		background-color: rgb(from var(--color-type) r g b / 0.5) !important;
		border: 0.5px solid var(--color-type);
	}
	.uncertain {
		background-color: var(--color-type) !important;
		filter: blur(2px);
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

	.simple {
		background-color: rgb(from var(--color-type) r g b / 0.5) !important;
		border: 0.5px solid var(--color-type);
	}
</style>
