<script>
	import { resolve } from '$app/paths';
	import { Pagination } from 'bits-ui';

	let { page = $bindable(), pageSize, count, size, hrefBuilder = null } = $props();

	function getHref(nextPage) {
		return typeof hrefBuilder === 'function' ? hrefBuilder(nextPage) : undefined;
	}
</script>

<Pagination.Root {count} perPage={pageSize} bind:page>
	{#snippet children({ pages })}
		<ul class="pagination {size ? `pagination-${size}` : ''} mb-0">
			<Pagination.PrevButton forceMount>
				{#snippet child({ props })}
					<li class="page-item" class:disabled={props.disabled}>
						{#if hrefBuilder && !props.disabled}
							<a class="page-link" href={resolve(getHref(page - 1))} {...props}>Prev</a>
						{:else}
							<button class="page-link" {...props}>Prev</button>
						{/if}
					</li>
				{/snippet}
			</Pagination.PrevButton>

			{#each pages as buttonPage (buttonPage.key)}
				{#if buttonPage.type === 'ellipsis'}
					<li class="page-item disabled">
						<button class="page-link">...</button>
					</li>
				{:else}
					<Pagination.Page page={buttonPage} forceMount>
						{#snippet child({ props })}
							<li class="page-item" class:active={props['data-selected'] === ''}>
								{#if hrefBuilder}
									<a class="page-link" href={resolve(getHref(buttonPage.value))} {...props}>
										{buttonPage.value}
									</a>
								{:else}
									<button class="page-link" {...props}>{buttonPage.value}</button>
								{/if}
							</li>
						{/snippet}
					</Pagination.Page>
				{/if}
			{/each}

			<Pagination.NextButton forceMount>
				{#snippet child({ props })}
					<li class="page-item" class:disabled={props.disabled}>
						{#if hrefBuilder && !props.disabled}
							<a class="page-link" href={resolve(getHref(page + 1))} {...props}>Next</a>
						{:else}
							<button class="page-link" {...props}>Next</button>
						{/if}
					</li>
				{/snippet}
			</Pagination.NextButton>
		</ul>
	{/snippet}
</Pagination.Root>
