<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { PROJECT_HOME_SEARCH_FIELD_GROUPS } from '$lib/config/project-home-search-fields.js';
	import { watch } from 'runed';

	let {
		selectedSearchFields = [],
		selectedSearchTerms = [],
		onSearchesChange = () => {}
	} = $props();

	function createRow(field = 'all', term = '') {
		return {
			id: crypto.randomUUID(),
			field,
			term
		};
	}

	function normalizeRows(searchFields, searchTerms) {
		const fields = Array.isArray(searchFields) ? searchFields : [];
		const terms = Array.isArray(searchTerms) ? searchTerms : [];
		const rowCount = Math.max(fields.length, terms.length, 1);
		const rows = [];

		for (let index = 0; index < rowCount; index += 1) {
			const field = String(fields[index] ?? '').trim() || 'all';
			const term = String(terms[index] ?? '').trim();

			if (!term && rows.length === 0 && rowCount === 1) {
				rows.push(createRow(field, ''));
				continue;
			}

			if (field || term) {
				rows.push(createRow(field, term));
			}
		}

		return rows.length ? rows : [createRow()];
	}

	let draftRows = $state([createRow()]);

	watch([() => selectedSearchFields, () => selectedSearchTerms], ([fields, terms]) => {
		draftRows = normalizeRows(fields, terms);
	});

	function getActiveRows(rows = draftRows) {
		return rows
			.map((row) => ({
				field: String(row.field ?? '').trim() || 'all',
				term: String(row.term ?? '').trim()
			}))
			.filter((row) => row.term);
	}

	function emitSearches(rows = draftRows) {
		const activeRows = getActiveRows(rows);

		onSearchesChange({
			searchFields: activeRows.map((row) => row.field),
			searchTerms: activeRows.map((row) => row.term)
		});
	}

	function updateRow(rowId, updater) {
		draftRows = draftRows.map((row) => (row.id === rowId ? updater(row) : row));
	}

	function addRow() {
		draftRows = [...draftRows, createRow()];
	}

	function removeRow(rowId) {
		let nextRows = draftRows.filter((row) => row.id !== rowId);
		if (!nextRows.length) {
			nextRows = [createRow()];
		}

		draftRows = nextRows;
		emitSearches(nextRows);
	}

	function handleSubmit(event) {
		event.preventDefault();
		emitSearches();
	}
</script>

<form class="d-flex flex-column gap-2" onsubmit={handleSubmit}>
	<div class="d-flex flex-column gap-2">
		{#each draftRows as row (row.id)}
			<div class="input-group">
				<input
					type="text"
					class="form-control"
					placeholder="Free text search"
					value={row.term}
					oninput={(event) =>
						updateRow(row.id, (currentRow) => ({ ...currentRow, term: event.currentTarget.value }))}
				/>
				<select
					class="form-select"
					style="max-width: 17rem;"
					value={row.field}
					onchange={(event) =>
						updateRow(row.id, (currentRow) => ({
							...currentRow,
							field: event.currentTarget.value
						}))}
				>
					{#each PROJECT_HOME_SEARCH_FIELD_GROUPS as group (group.label ?? 'all')}
						{#if group.label}
							<optgroup label={group.label}>
								{#each group.options as option (option.value)}
									<option value={option.value}>{option.label}</option>
								{/each}
							</optgroup>
						{:else}
							{#each group.options as option (option.value)}
								<option value={option.value}>{option.label}</option>
							{/each}
						{/if}
					{/each}
				</select>
				<button
					type="button"
					class="btn btn-outline-secondary border-secondary-subtle"
					title="Remove search row"
					onclick={() => removeRow(row.id)}
				>
					<i class="bi bi-x-lg"></i>
				</button>
			</div>
		{/each}
	</div>

	<div class="d-flex flex-wrap gap-3 align-items-center">
		<BaseButton
			class="btn btn-sm btn-primary"
			icon="search"
			iconPosition="right"
			text="Search"
			type="submit"
		/>
		<BaseButton
			class="btn btn-link btn-sm p-0 fw-semibold text-decoration-none text-primary"
			text="+ add new search"
			onClick={addRow}
		/>
	</div>
</form>
