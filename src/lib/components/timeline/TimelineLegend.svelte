<script>
	import BaseAlertDialog from '$lib/components/base/BaseAlertDialog.svelte';
	import { asset } from '$app/paths';
	import {
		EVENT_TYPE_OPTIONS,
		EVENT_TYPE_CATEGORY_VALUES,
		EVENT_TYPE_CATEGORY_COLORS,
		getEventTypeCategory
	} from '$lib/config/event-types.js';

	let { open = $bindable(false) } = $props();
	const categories = EVENT_TYPE_CATEGORY_VALUES.map((name) => ({
		name,
		color: EVENT_TYPE_CATEGORY_COLORS[name],
		text: EVENT_TYPE_OPTIONS.filter(({ value }) => getEventTypeCategory(value) === name)
			.map(({ title }) => title)
			.join(', ')
	})).filter(({ text }) => text);
</script>

<BaseAlertDialog bind:open size="lg">
	{#snippet title()}Legend{/snippet}
	{#snippet description()}
		<div class="legend-panel rounded border p-2">
			<div class="row g-3">
				<div class="col-md-6">
					<div class="fw-bold mb-2">Event type</div>
					<div class="mb-4">
						<img
							src={asset('/legend_event.png')}
							alt="An interval with a start date and end date, and a single date with the same start and end date"
							class="img-fluid w-100"
						/>
					</div>
					<div class="fw-bold mb-2">Date qualifiers</div>
					<div class="qualifier"><span class="swatch certain"></span>the date is certain</div>
					<div class="qualifier">
						<span class="swatch uncertain"></span>the date is uncertain/approximate
					</div>
					<div class="qualifier">
						<span class="swatch unknown"></span>the date is unknown or has an open start/end
					</div>
				</div>
				<div class="col-md-6">
					<div class="fw-bold mb-2">Event categories</div>
					{#each categories as category (category.name)}
						<div class="category">
							<span class="dot" style:background-color={category.color}></span><span
								>{category.text}</span
							>
						</div>
					{/each}
				</div>
			</div>
		</div>
		<p class="mt-2 mb-0">
			In order to preserve uncertainty we have developed a visual grammar to visualise provenance
			events. To know more about how we formatted dates, check the <a
				href="https://www.loc.gov/standards/datetime/"
				target="_blank"
				rel="noopener noreferrer">Extended Date/Time Format (EDTF) Specification</a
			>.
		</p>
	{/snippet}
	{#snippet footer()}<button class="btn btn-outline-secondary" onclick={() => (open = false)}
			>Close</button
		>{/snippet}
</BaseAlertDialog>

<style>
	.legend-panel {
		background: #f6f6f5;
		font-size: 0.9rem;
	}
	.qualifier {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin-bottom: 6px;
	}
	.swatch {
		width: 30px;
		height: 20px;
		border-radius: 6px;
		flex: none;
	}
	.certain {
		background: #000;
	}
	.uncertain {
		background: #808080;
	}
	.unknown {
		background: linear-gradient(to right, #fff, #000);
	}
	.category {
		display: flex;
		align-items: flex-start;
		gap: 5px;
		line-height: 1.2;
		margin-bottom: 7px;
	}
	.dot {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		flex: none;
	}
</style>
