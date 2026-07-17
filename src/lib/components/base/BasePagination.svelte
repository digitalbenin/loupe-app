<script>
	import { resolve } from '$app/paths';
	import { Pagination } from 'bits-ui';
	import { IconChevronLeft, IconChevronRight } from '@tabler/icons-svelte';

	let { page = $bindable(), pageSize, count, hrefBuilder = null } = $props();

	function getHref(nextPage) {
		return typeof hrefBuilder === 'function' ? hrefBuilder(nextPage) : undefined;
	}
</script>

<Pagination.Root {count} perPage={pageSize} bind:page>
	{#snippet children({ pages })}
		<ul class="pagination mb-0">
			<Pagination.PrevButton forceMount>
				{#snippet child({ props })}
					<li class="page-item" class:disabled={props.disabled}>
						{#if hrefBuilder && !props.disabled}
							<a class="page-link" href={resolve(getHref(page - 1))} {...props}>
								<IconChevronLeft size={16} stroke={1.5}></IconChevronLeft>
							</a>
						{:else}
							<button class="page-link" {...props}>
								<IconChevronLeft size={16} stroke={1.5}></IconChevronLeft>
							</button>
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
							<a class="page-link" href={resolve(getHref(page + 1))} {...props}>
								<IconChevronRight size={16} stroke={1.5}></IconChevronRight>
							</a>
						{:else}
							<button class="page-link" {...props}>
								<IconChevronRight size={16} stroke={1.5}></IconChevronRight>
							</button>
						{/if}
					</li>
				{/snippet}
			</Pagination.NextButton>
		</ul>
	{/snippet}
</Pagination.Root>

<style>
	.pagination {
		--bs-pagination-color: #003326;
		--bs-pagination-bg: transparent;
		--bs-pagination-border-color: #97a0b7;
		--bs-pagination-hover-color: #003326;
		--bs-pagination-hover-bg: #f5f5f3;
		--bs-pagination-hover-border-color: #97a0b7;
		--bs-pagination-focus-color: #003326;
		--bs-pagination-focus-bg: #f5f5f3;
		--bs-pagination-focus-border-color: #97a0b7;
		--bs-pagination-active-color: #fff;
		--bs-pagination-active-bg: var(--bs-primary);
		--bs-pagination-active-border-color: var(--bs-primary);
		--bs-pagination-disabled-color: #97a0b7;
		--bs-pagination-disabled-bg: transparent;
		--bs-pagination-disabled-border-color: #97a0b7;
		--bs-pagination-padding-x: 0.8125rem;
		--bs-pagination-padding-y: 0.4375rem;
		--bs-pagination-border-radius: 0;
	}
	.pagination :global(.page-item:first-child .page-link) {
		border-top-left-radius: 0.375rem;
		border-bottom-left-radius: 0.375rem;
	}
	.pagination :global(.page-item:last-child .page-link) {
		border-top-right-radius: 0.375rem;
		border-bottom-right-radius: 0.375rem;
	}
</style>
