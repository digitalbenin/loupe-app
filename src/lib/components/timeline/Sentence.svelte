<script lang="ts">
	import { buildProvenanceSentenceParts } from '$lib/utils/event-sentences-new.js';

	let { sentence, actor } = $props();

	const parts = $derived.by(() => buildProvenanceSentenceParts(sentence));
</script>

<span class="provenance-sentence">
	{#each parts as part, index (index)}
		{#if part.type === 'text'}
			{part.text}
		{:else if actor}
			{@render actor({
				text: part.text,
				role: part.role,
				index: part.index,
				slug: part.slug,
				_type: part._type
			})}
		{:else}
			<span>
				{part.text}
			</span>
		{/if}
	{/each}
</span>
