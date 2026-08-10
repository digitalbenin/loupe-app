<script>
	import { IconLink, IconSquareRoundedPlus } from '@tabler/icons-svelte';

	let { onCreateNew = () => {}, onLinkExisting = () => {} } = $props();
</script>

<!-- First step of the link-object-to-event flow: choose between creating a
     new event or linking an existing one (Figma "add link event"). -->
<div class="d-flex gap-3 align-items-center w-100">
	<button
		type="button"
		class="choose-card d-flex flex-column align-items-center gap-1 flex-grow-1 px-2 py-5 rounded-4 border cursor-pointer"
		onclick={onCreateNew}
	>
		<IconSquareRoundedPlus size={32} stroke={1.5} />
		<p class="fs-5 text-center mb-0">Create a new event</p>
	</button>

	<button
		type="button"
		class="choose-card d-flex flex-column align-items-center gap-1 flex-grow-1 px-2 py-5 rounded-4 border cursor-pointer"
		onclick={onLinkExisting}
	>
		<IconLink size={32} stroke={1.5} />
		<p class="fs-5 text-center mb-0">Link existing event</p>
	</button>
</div>

<style>
	/* Both cards are white by default; the primary-subtle tint (#99CCBF,
	   Figma primary/bg-subtle) appears only on hover. Colors live here
	   (not in bg-white/border-gray-500 utilities) because Bootstrap's
	   utilities are !important and would defeat the hover rule. */
	.choose-card {
		background-color: #ffffff;
		border-color: #d5d6d0;
	}

	.choose-card:hover {
		background-color: #99ccbf;
		border-color: #66b3a0;
	}
</style>
