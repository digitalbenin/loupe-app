<script>
	import { resolve } from '$app/paths';

	/**
	 * @type {{
	 *   icon: typeof import('@tabler/icons-svelte').IconNewSection
	 *   title: string
	 *   description: string
	 *   action?: Function | string
	 * }}
	 */
	let { icon: Icon, title, description, action } = $props();
</script>

{#if typeof action === 'string'}
	<div class="col-12 col-md-6 col-xl-3">
		<a
			href={resolve(action)}
			download
			class="bg-white border border-secondary-subtle rounded-4 p-3 d-flex flex-column gap-2 h-100 w-100 text-decoration-none text-body pb-5"
		>
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-3 align-self-start"
			>
				<Icon size={32} class="text-gray-800" />
			</div>
			<h3 class="fs-2 mb-0 fw-normal">{title}</h3>
			<p class="text-body small mb-0">{description}</p>
		</a>
	</div>
{:else if action}
	<div class="col-12 col-md-6 col-xl-3">
		<button
			onclick={action}
			class="bg-white border border-secondary-subtle rounded-4 p-3 d-flex flex-column gap-2 h-100 w-100 text-start border-1 pb-5"
		>
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-3 align-self-start"
			>
				<Icon size={32} class="text-gray-800" />
			</div>
			<h3 class="fs-2 mb-0 fw-normal">{title}</h3>
			<p class="text-body small mb-0">{description}</p>
		</button>
	</div>
{:else}
	<div class="col-12 col-md-6 col-xl-3">
		<div
			class="bg-white border border-secondary-subtle rounded-4 p-3 d-flex flex-column gap-2 h-100 w-100 pb-5"
		>
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-3 align-self-start"
			>
				<Icon size={32} class="text-gray-800" />
			</div>
			<h3 class="fs-2 mb-0 fw-normal">{title}</h3>
			<p class="text-body small mb-0">{description}</p>
		</div>
	</div>
{/if}
