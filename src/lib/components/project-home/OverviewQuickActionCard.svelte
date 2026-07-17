<script>
	/**
	 * @typedef {Object} Props
	 * @property {import('svelte').Component} iconComponent
	 * @property {string} title
	 * @property {string} description
	 * @property {() => void} onClick
	 */

	/** @type {Props} */
	let { iconComponent, title, description, onClick } = $props();
</script>

<button
	type="button"
	class="card h-100 border-secondary-subtle text-start w-100"
	style="border-radius: 1rem;"
	onclick={onClick}
>
	<div class="card-body d-flex flex-column gap-3 p-3 pb-5">
		<div
			class="d-inline-flex align-items-center justify-content-center bg-gray-200"
			style="width: 4rem; height: 4rem; border-radius: 1rem;"
		>
			<svelte:component this={iconComponent} size={32} stroke={0.9}></svelte:component>
		</div>
		<h3
			class="h3 mb-0"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			{title}
		</h3>
		<p class="mb-0 small text-body-secondary">{description}</p>
	</div>
</button>
