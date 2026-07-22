<script>
	import { IconBox, IconUsersGroup, IconCalendarEvent, IconBooks } from '@tabler/icons-svelte';
	import { ENTITY_CONFIG } from '$lib/config/entities.js';

	let { entities = [], definitions = {}, onSelect = () => {} } = $props();

	const entityIcons = {
		objects: IconBox,
		actors: IconUsersGroup,
		events: IconCalendarEvent,
		references: IconBooks
	};

	let selectedEntity = $state('');

	function handleSelect(entity) {
		selectedEntity = entity;
		onSelect(entity);
	}
</script>

<div class="d-flex flex-column gap-4">
	<div>
		<h3
			class="h3 mb-2"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			Choose what to import
		</h3>
		<p class="text-secondary mb-0">
			Start by choosing whether this batch imports objects, actors, events, or references.
		</p>
	</div>

	<div class="d-flex gap-2">
		{#each entities as entity (entity)}
			{@const IconComponent = entityIcons[entity] ?? IconBox}
			<button
				type="button"
				class="d-inline-flex align-items-center gap-2 p-2 border rounded-4 btn btn-transparent"
				class:btn-secondary={selectedEntity === entity}
				onclick={() => handleSelect(entity)}
			>
				<IconComponent
					size={32}
					class={selectedEntity === entity ? 'text-white' : 'text-secondary'}
				/>
				<span>{definitions[entity]?.label ?? ENTITY_CONFIG[entity]?.label ?? entity}</span>
			</button>
		{/each}
	</div>
</div>
