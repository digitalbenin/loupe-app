<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';

	let { entities = [], definitions = {}, onSelect = () => {} } = $props();
</script>

<div class="d-flex flex-column gap-3">
	<div>
		<h2 class="h4 mb-2">Choose what this CSV contains</h2>
		<p class="mb-0 text-body-secondary">
			Start by choosing whether this batch imports objects, actors, events, or references.
		</p>
	</div>

	<div class="d-flex flex-row justify-content-start flex-wrap gap-2">
		{#each entities as entity (entity)}
			<BaseButton
				type="button"
				class="btn btn-outline-primary"
				text={definitions[entity].label}
				icon={ENTITY_CONFIG[entity].icon}
				onclick={() => onSelect(entity)}
			/>
		{/each}
	</div>
</div>
